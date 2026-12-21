"""Turn stored pipeline records into the JSON contracts the frontend consumes."""
from __future__ import annotations

import re
from collections import Counter
from datetime import datetime
from typing import Optional

from .questions import strip_label, written_label
from . import curricula
from .codes import ALL_CODES, LEGACY_CODES
from .plans import has_feature, normalize_plan
from .quirks import PILLARS, checks_for, pillar_status, question_pillars, upload_check_statuses, upload_pillar_counts
from .schemas import (
    AffectStateEnum,
    ApiGrading,
    ApiParentSummary,
    ApiQuestionDiagnostic,
    ApiWorksheet,
    EQAOLevel,
    PillarEnum,
    QuestionGradingOutput,
    Stage2GradingAndAffectOutput,
    StudentLedger,
    WorksheetContent,
)

# Ontario achievement levels: Level 1 50-59%, Level 2 60-69%, Level 3 70-79%
# (the provincial standard), Level 4 80-100%.
LEVEL_FLOORS = [(0.80, EQAOLevel.LEVEL_4), (0.70, EQAOLevel.LEVEL_3), (0.60, EQAOLevel.LEVEL_2)]
FRICTION_ALERT_STATES = {
    AffectStateEnum.HIGH_FRICTION_FRUSTRATION,
    AffectStateEnum.COGNITIVE_OVERLOAD_AVOIDANCE,
}
MAX_TRAJECTORY_WEEKS = 8
MAX_ALERTS = 5



# Student-facing text never shows the internal error codes (PRC-03 ...): the model is
# told not to write them, and any that slip through are swapped for the plain name.
PLAIN_MISTAKE_NAMES = {c.id: c.plain_name.lower() for c in ALL_CODES.values()}
PLAIN_MISTAKE_NAMES.update({old: PLAIN_MISTAKE_NAMES[new] for old, new in LEGACY_CODES.items()})
# Any current id, any old id, and any leftover dash-style id the model might invent.
_ANY_CODE = "(?:" + "|".join(sorted(PLAIN_MISTAKE_NAMES, key=len, reverse=True)) + r"|(?:CON|STR|PRC|FAC|COM|TST)-0[1-9])"
_BRACKETED_CODE = re.compile(r"\s*[(\[]\s*" + _ANY_CODE + r"\s*[)\]]")
_CODE = re.compile(r"\b" + _ANY_CODE + r"\b")
_PROSE_KEYS = {"explanation", "description", "note", "discrepancyNote", "resubstitutionCheck", "feedback",
               "supportiveFramingMessage", "answerVerification", "keyStepDescription",
               "actionableParentInsight", "evidence"}


def plain(text: Optional[str]) -> Optional[str]:
    """Swap any error code in a sentence for its plain name. A bracketed code after a
    description, as in "sign dropped (PRC-03)", is just removed."""
    if not text:
        return text
    text = _BRACKETED_CODE.sub("", text)
    return _CODE.sub(lambda m: PLAIN_MISTAKE_NAMES.get(m.group(0), "mistake"), text)


def _plain_prose(value):
    """Apply ``plain`` to every prose field of an API payload (codes in id fields stay)."""
    if isinstance(value, dict):
        return {k: plain(v) if k in _PROSE_KEYS and isinstance(v, str) else _plain_prose(v)
                for k, v in value.items()}
    if isinstance(value, list):
        return [_plain_prose(v) for v in value]
    return value


def dominant_affect(stage2: Stage2GradingAndAffectOutput) -> AffectStateEnum:
    """The affect state of the entity the student had the most friction with."""
    if stage2.sentiment_entities:
        return max(stage2.sentiment_entities, key=lambda e: e.friction_intensity).affect_state
    if stage2.aggregate_valence >= 0.3:
        return AffectStateEnum.CONFIDENT_MASTERY
    if stage2.aggregate_valence <= -0.45:
        return AffectStateEnum.HIGH_FRICTION_FRUSTRATION
    return AffectStateEnum.PRODUCTIVE_STRUGGLE


def _without_question_number(latex: str, question_number: str) -> str:
    """"2. AB = 5" in question 2 -> "AB = 5". Sub-part labels ("a)") are kept."""
    return strip_label(latex) if written_label(latex) == (question_number or "").lower() else latex


def step_diagnostics(stage2: Stage2GradingAndAffectOutput) -> list[dict]:
    """Every step on the page in order, each numbered from 1 within its question and
    without the student's own "a)" / "2." label when the page has several questions."""
    multi = len(stage2.question_analyses) > 1
    if stage2.question_analyses:
        out = []
        for q in stage2.question_analyses:
            for s in q.step_evaluations:
                out.append(dict(
                    stepNumber=len(out) + 1, questionLabel=q.question_number if multi else "",
                    questionStepNumber=s.step_number,
                    studentInput=_without_question_number(s.student_latex, q.question_number),
                    isCorrect=s.is_correct, pillarImpacted=s.pillar,
                    isCarryForwardProtected=s.is_carry_forward_consistent, explanation=s.explanation,
                ))
        return out
    counts: Counter = Counter()
    out = []
    for s in stage2.step_evaluations:
        counts[s.question_label] += 1
        out.append(dict(
            stepNumber=s.step_number, questionLabel=s.question_label, questionStepNumber=counts[s.question_label],
            studentInput=strip_label(s.student_latex) if stage2.questions else s.student_latex,
            isCorrect=s.is_correct, pillarImpacted=s.pillar,
            isCarryForwardProtected=s.is_carry_forward_consistent, explanation=s.explanation,
        ))
    return out


def page_questions(stage2: Stage2GradingAndAffectOutput) -> list[dict]:
    """The printed questions on the page, in order."""
    if stage2.question_analyses:
        multi = len(stage2.question_analyses) > 1
        return [dict(label=q.question_number if multi else "", text=q.problem_statement)
                for q in stage2.question_analyses if multi or q.problem_statement]
    return [dict(label=q.label, text=q.printed_text) for q in stage2.questions]


def _api_checks(checks, labels=None) -> list[dict]:
    return [dict(checkId=c.check_id, status=c.status, stepNumber=c.step_number, evidence=c.evidence,
                 questionLabel=(labels or {}).get(c.check_id) or "")
            for c in checks]


def question_pillar_quirks(q: QuestionGradingOutput) -> list[dict]:
    """All six pillars for one question (empty on gradings made before the checks)."""
    if not q.requirement_checks:
        return []
    return [dict(pillar=p, status=r["status"], met=r["met"], tested=r["tested"], checks=_api_checks(r["checks"]))
            for p, r in question_pillars(q).items()]


def grading_pillar_quirks(stage2: Stage2GradingAndAffectOutput) -> list[dict]:
    """All six pillars for a whole upload, checks rolled up across its questions."""
    qs = stage2.question_analyses
    if not any(q.requirement_checks for q in qs):
        return []
    statuses = upload_check_statuses(qs)
    counts = upload_pillar_counts(qs)  # met / applied, added up over every question
    # The evidence shown for a check on the upload comes from the question its status came from.
    out = []
    for p in PILLARS:
        checks = []
        for cid, check in checks_for(qs).items():
            if check.pillar != p:
                continue
            status, label = statuses[cid]
            source = next((c for q in qs if (label is None or q.question_number == label)
                           for c in q.requirement_checks if c.check_id == cid and c.status == status), None)
            checks.append(dict(checkId=cid, status=status, questionLabel=label or "",
                               stepNumber=source.step_number if source else None,
                               evidence=source.evidence if source else ""))
        met, tested = counts[p]
        out.append(dict(pillar=p, status=pillar_status(met, tested), met=met, tested=tested, checks=checks))
    return out


def _to_api_question_diagnostic(q: QuestionGradingOutput) -> ApiQuestionDiagnostic:
    roots = [e for e in q.identified_errors if not e.is_cascading_consequence]
    per_pillar = Counter(e.pillar for e in roots)
    return ApiQuestionDiagnostic(
        questionNumber=q.question_number,
        problemStatement=q.problem_statement,
        totalScore=round(sum(min(p.earned_score, p.max_score) for p in q.pillar_scores), 2),
        maxPossibleScore=round(sum(p.max_score for p in q.pillar_scores), 2),
        answerKey=dict(
            methodUsed=q.answer_key.method_used,
            steps=[
                dict(
                    stepNumber=s.step_number,
                    description=s.description,
                    expectedMath=s.expected_math,
                    isKeyStep=s.is_key_step,
                )
                for s in q.answer_key.steps
            ],
            finalAnswer=q.answer_key.final_answer,
            answerVerification=q.answer_key.answer_verification,
        ),
        finalAnswerVerification=dict(
            studentFinalAnswer=q.final_answer_verification.student_final_answer,
            resubstitutionCheck=q.final_answer_verification.resubstitution_check,
            satisfiesInitialQuestion=q.final_answer_verification.satisfies_initial_question,
            discrepancyNote=q.final_answer_verification.discrepancy_note,
        ),
        keyStepChecks=[
            dict(
                keyStepNumber=c.key_step_number,
                keyStepDescription=c.key_step_description,
                expectedMath=c.expected_math,
                status=c.status,
                matchedStudentSteps=list(c.matched_student_steps),
                note=c.note,
            )
            for c in q.key_step_checks
        ],
        stepDiagnostics=[
            dict(
                stepNumber=s.step_number,
                questionLabel=q.question_number,
                questionStepNumber=s.step_number,
                studentInput=_without_question_number(s.student_latex, q.question_number),
                isCorrect=s.is_correct,
                pillarImpacted=s.pillar,
                isCarryForwardProtected=s.is_carry_forward_consistent,
                explanation=s.explanation,
            )
            for s in q.step_evaluations
        ],
        entityExtractions=[
            dict(misconceptionId=e.error_code, description=e.description, severity=e.severity)
            for e in roots
        ],
        pillarBreakdowns=[
            dict(
                pillar=p.pillar,
                maxScore=p.max_score,
                earnedScore=min(p.earned_score, p.max_score),
                errorCount=per_pillar.get(p.pillar, 0),
                feedback=p.feedback,
            )
            for p in q.pillar_scores
        ],
        supportiveFramingMessage=q.supportive_framing_message,
        pillarQuirks=question_pillar_quirks(q),
    )


def to_api_grading(record: dict) -> ApiGrading:
    stage2 = Stage2GradingAndAffectOutput.model_validate(record["stage2"])
    roots = [e for e in stage2.identified_errors if not e.is_cascading_consequence]
    per_pillar = Counter(e.pillar for e in roots)
    plan = normalize_plan(record.get("plan", "premium"))  # gradings made before plans existed count as paid
    pro = has_feature(plan, "affect_telemetry")
    question_analyses = [_to_api_question_diagnostic(q) for q in stage2.question_analyses]
    return _plain_grading(ApiGrading(
        gradingId=record["gradingId"],
        submissionId=record["submissionId"],
        studentId=record["studentId"],
        topic=record["unitTopic"],
        totalScore=round(sum(min(p.earned_score, p.max_score) for p in stage2.pillar_scores), 2),
        maxPossibleScore=round(sum(p.max_score for p in stage2.pillar_scores), 2),
        affectState=dominant_affect(stage2) if pro else None,  # mood is a Premium feature
        supportiveFramingMessage=stage2.supportive_framing_message,
        pillarBreakdowns=[
            dict(pillar=p.pillar, maxScore=p.max_score, earnedScore=min(p.earned_score, p.max_score),
                 errorCount=per_pillar.get(p.pillar, 0), feedback=p.feedback)
            for p in stage2.pillar_scores
        ],
        questionAnalyses=question_analyses,
        stepDiagnostics=step_diagnostics(stage2),
        questions=page_questions(stage2),
        entityExtractions=[
            dict(misconceptionId=e.error_code, description=e.description, severity=e.severity) for e in roots
        ],
        pillarQuirks=grading_pillar_quirks(stage2),
        scaffoldingMode=record["scaffoldingMode"] if pro else None,
        gradedAt=record["gradedAt"],
        plan=plan,
        course=record.get("course"),
        subject=record.get("subject") or "math",  # gradings made before other subjects existed
        worksheetStatus=record.get("worksheetStatus"),
    ))


def _plain_grading(grading: ApiGrading) -> ApiGrading:
    """The grading with no error codes in its sentences."""
    return ApiGrading.model_validate(_plain_prose(grading.model_dump()))


def to_api_worksheet(record: dict) -> ApiWorksheet:
    from .math_lint import tidy_worksheet

    # Repairs apply to worksheets saved before they existed too (e.g. one blank for a
    # whole sum under a root, Nov 25), so nobody has to remake a sheet to get them.
    content = tidy_worksheet(WorksheetContent.model_validate(record["content"]))
    return ApiWorksheet(
        worksheetId=record["worksheetId"],
        gradingId=record["gradingId"],
        title=content.title,
        targetConcept=content.target_concept,
        sectionA_DiagnosticMirror=[
            dict(previousStepText=m.previous_step_text, originalStepText=m.original_step_text,
                 wrongPart=m.wrong_part, correctPart=m.correct_part, whatWentWrong=m.what_went_wrong,
                 annotatedCorrection=m.annotated_correction, keyTakeaway=m.key_takeaway)
            for m in content.diagnostic_mirror
        ],
        sectionB_FadedScaffolding=[
            dict(stepNumber=s.step_number, prompt=s.prompt, scaffoldingType=s.scaffolding_type,
                 givenContent=s.given_content, blankPlaceholder=s.blank_placeholder, hint=s.hint)
            for s in content.faded_scaffolding
        ],
        sectionC_IndependentTransfer=dict(
            problemId=f"tp_{record['worksheetId'][4:]}",
            problemStatement=content.independent_transfer.problem_statement,
            targetPillarFocus=content.independent_transfer.target_pillar_focus,
            metacognitiveChecklist=content.independent_transfer.metacognitive_checklist,
            answer=content.independent_transfer.answer,
            workedSolution=content.independent_transfer.worked_solution,
        ),
        sectionD_PracticeSet=[
            dict(number=i, problemStatement=p.problem_statement, difficulty=p.difficulty, answer=p.answer,
                 workedSolution=p.worked_solution)
            for i, p in enumerate(content.practice_set, 1)
        ],
    )


def eqao_forecast(ledger: StudentLedger) -> tuple[Optional[EQAOLevel], float]:
    """Level from the observation-weighted mean of maths strand masteries (the tests this
    forecasts are maths tests). None when there is no maths work.

    Confidence is a heuristic, not a statistical interval: it grows with the
    number of graded submissions (up to 10) and with distance from the nearest
    level boundary, and is capped at 95.
    """
    counts = Counter(o.strand for o in ledger.history if curricula.strand_subject(o.strand) == "math")
    total = sum(counts.values())
    if not total:
        return None, 0.0
    overall = sum(ledger.mastery_by_strand[s] * n for s, n in counts.items()) / total
    level = next((lvl for floor, lvl in LEVEL_FLOORS if overall >= floor), EQAOLevel.LEVEL_1)
    margin = min(abs(overall - floor) for floor, _ in LEVEL_FLOORS)
    confidence = 50 + 3 * min(total, 10) + 150 * min(margin, 0.10)
    return level, round(min(confidence, 95.0), 0)


def _trajectories(ledger: StudentLedger) -> dict[str, list[dict]]:
    """End-of-week EWMA mastery per strand, weeks counted from the first submission."""
    if not ledger.history:
        return {}
    start = datetime.fromisoformat(ledger.history[0].observed_at)
    by_strand: dict[str, dict[int, float]] = {}
    for o in ledger.history:  # chronological, so later observations overwrite the week
        week = (datetime.fromisoformat(o.observed_at) - start).days // 7 + 1
        by_strand.setdefault(o.strand, {})[week] = o.mastery_after
    return {
        strand: [
            {"weekLabel": f"Wk {w}", "score": round(m * 100, 1)}
            for w, m in sorted(weeks.items())[-MAX_TRAJECTORY_WEEKS:]
        ]
        for strand, weeks in by_strand.items()
    }


def graded_subjects(gradings: list[dict]) -> list[str]:
    return sorted({g.get("subject") or "math" for g in gradings})


def parent_summary(profile: dict, ledger: StudentLedger, gradings: list[dict],
                   include_affect: bool = True) -> Optional[ApiParentSummary]:
    """None when the student has no graded work yet. Friction alerts are a Premium
    feature: only shown when ``include_affect`` and only from paid gradings."""
    if not ledger.history:
        return None
    level, confidence = eqao_forecast(ledger)
    trajectories = _trajectories(ledger)

    error_counts: Counter = Counter()
    alerts = []
    for g in sorted(gradings, key=lambda g: g["gradedAt"], reverse=True):
        stage2 = Stage2GradingAndAffectOutput.model_validate(g["stage2"])
        error_counts.update(e.pillar for e in stage2.identified_errors if not e.is_cascading_consequence)
        affect = dominant_affect(stage2)
        pro_grading = has_feature(g.get("plan", "premium"), "affect_telemetry")
        if (include_affect and pro_grading and affect in FRICTION_ALERT_STATES and stage2.parent_insight
                and len(alerts) < MAX_ALERTS):
            alerts.append(
                dict(detectedDate=g["gradedAt"][:10], frictionLevel=affect, topicContext=g["unitTopic"],
                     actionableParentInsight=plain(stage2.parent_insight))
            )
    total_errors = sum(error_counts.values())
    distribution = [
        dict(pillar=p, percentageOfTotalErrors=round(100 * error_counts[p] / total_errors, 1))
        for p in sorted(PillarEnum, key=lambda p: -error_counts[p])
        if total_errors and error_counts[p]
    ]
    return ApiParentSummary(
        studentId=profile["studentId"],
        studentName=profile["name"],
        course=profile.get("course") or gradings[0]["course"],
        overallEqaoForecast=level,
        eqaoForecastConfidence=confidence,
        strandMasteries=[
            dict(strandName=s, currentEWMAMastery=round(m, 3), historicalTrajectory=trajectories.get(s, []))
            for s, m in ledger.mastery_by_strand.items()
        ],
        subjects=graded_subjects(gradings),
        pillarErrorDistribution=distribution,
        cognitiveFrictionAlerts=alerts,
    )
