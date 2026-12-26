"""Deterministic stand-ins for Gemini, used for local runs and tests so the whole
backend works without a cloud project. Output is the spec's completing-the-square
example regardless of the photo; other subjects get a short written answer graded with
that subject's own codes and checks."""
from __future__ import annotations

from typing import Optional, Sequence

from . import subject_grading, subjects
from .batch_engine import FlaggedGrading
from .pipeline import ImageRef, Meter, SubmissionContext, aggregate_question_gradings
from .schemas import (
    QuestionGradingOutput,
    Stage1TranscriptionOutput,
    Stage2GradingAndAffectOutput,
    WorksheetContent,
)

_PROBLEM = "Convert y = 2x^2 + 12x + 5 to vertex form and state the vertex."

_LINES = [
    ("y = 2x^2 + 12x + 5", ["CLEAN_CONTINUOUS_FLOW"]),
    ("y = 2(x^2 + 6x) + 5", ["CLEAN_CONTINUOUS_FLOW"]),
    ("y = 2(x^2 + 6x + 9 - 9) + 5", ["REPEATED_REWRITES"]),
    ("y = 2(x + 3)^2 - 9 + 5", ["HEAVY_SCRATCHOUT_DENSITY"]),
    ("y = 2(x + 3)^2 - 4", ["HEAVY_SCRATCHOUT_DENSITY", "MARGIN_QUESTION_MARKS"]),
]


class FakePipeline:
    detected: Optional[str] = None  # what detect_subject answers; None means "not sure"

    def detect_subject(self, images: Sequence[ImageRef], options: Sequence[str],
                       meter: Optional[Meter] = None) -> Optional[str]:
        return self.detected if self.detected in options else None

    def run_stage1(self, ctx: SubmissionContext, images: Sequence[ImageRef],
                   meter: Optional[Meter] = None) -> Stage1TranscriptionOutput:
        import time

        if meter is not None:
            meter.record("stage1", "fake", time.monotonic())
        prose = _PROSE.get(subjects.family(ctx.course.info.subject))
        lines = prose["lines"] if prose else _LINES
        n = len(lines)
        line_dicts = [
            {
                "line_number": i + 1,
                "raw_latex": latex,
                "bounding_box_normalized": [0.08, i / n, 0.92, (i + 1) / n],
                "confidence_score": 0.94,
                "visual_affect_markers": markers,
            }
            for i, (latex, markers) in enumerate(lines)
        ]
        return Stage1TranscriptionOutput.model_validate(
            {
                "submission_id": ctx.submission_id,
                "overall_ocr_confidence": 0.94,
                "detected_unit": prose["unit"] if prose else "Completing the Square",
                "detected_topic": prose["topic"] if prose else "Vertex form",
                "questions": [
                    {
                        "question_number": "1",
                        "problem_statement": prose["problem"] if prose else _PROBLEM,
                        "lines": line_dicts,
                    }
                ],
                "lines": line_dicts,
                "requires_hitl": False,
            }
        )

    def run_stage2(self, ctx: SubmissionContext, stage1: Stage1TranscriptionOutput, plan: str = "premium",
                   meter: Optional[Meter] = None) -> Stage2GradingAndAffectOutput:
        import time

        if meter is not None:
            meter.record("stage2", "fake", time.monotonic())
        free = plan == "free"
        questions = stage1.resolved_questions()
        subject = subject_grading.grading_subject(ctx.course.value, ctx.unit_topic)
        if subject != "math":
            return aggregate_question_gradings(
                ctx.submission_id, [_fake_prose_question(subject, q, free) for q in questions], free=free)
        q0 = questions[0] if questions else None
        q_lines = q0.lines if q0 and q0.lines else stage1.lines

        def latex_at(n: int) -> str:
            if 1 <= n <= len(q_lines):
                return q_lines[n - 1].raw_latex
            return _LINES[n - 1][0]

        def step(n, ok, cf, pillar, code, why):
            return {
                "step_number": n,
                "student_latex": latex_at(n),
                "is_correct": ok,
                "is_carry_forward_consistent": cf,
                "pillar": pillar,
                "error_code": code,
                "explanation": why,
            }

        q_out = QuestionGradingOutput.model_validate(
            {
                "question_number": q0.question_number if q0 else "1",
                "problem_statement": (q0.problem_statement if q0 and q0.problem_statement else _PROBLEM),
                "answer_key": {
                    "method_used": "Completing the square",
                    "steps": [
                        {
                            "step_number": 1,
                            "description": "Factor the leading coefficient 2 from the x^2 and x terms.",
                            "expected_math": "y = 2(x^2 + 6x) + 5",
                            "is_key_step": True,
                        },
                        {
                            "step_number": 2,
                            "description": "Complete the square inside the bracket by adding and subtracting (6/2)^2 = 9.",
                            "expected_math": "y = 2(x^2 + 6x + 9 - 9) + 5",
                            "is_key_step": True,
                        },
                        {
                            "step_number": 3,
                            "description": "Remove -9 from the bracket and multiply it by the leading coefficient 2.",
                            "expected_math": "y = 2(x + 3)^2 - 18 + 5",
                            "is_key_step": True,
                        },
                        {
                            "step_number": 4,
                            "description": "Combine the constant terms to write the completed vertex form.",
                            "expected_math": "y = 2(x + 3)^2 - 13",
                            "is_key_step": True,
                        },
                        {
                            "step_number": 5,
                            "description": "State the vertex coordinates from vertex form.",
                            "expected_math": "(-3, -13)",
                            "is_key_step": True,
                        },
                    ],
                    "final_answer": "y = 2(x + 3)^2 - 13, vertex (-3, -13)",
                    "answer_verification": (
                        "Expanding 2(x + 3)^2 - 13 = 2(x^2 + 6x + 9) - 13 = 2x^2 + 12x + 18 - 13 = 2x^2 + 12x + 5, "
                        "which matches the original equation."
                    ),
                },
                "final_answer_verification": {
                    "student_final_answer": latex_at(5),
                    "resubstitution_check": (
                        "Expanding the student's final equation gives 2(x + 3)^2 - 4 = 2x^2 + 12x + 18 - 4 = "
                        "2x^2 + 12x + 14, which does not equal the original equation 2x^2 + 12x + 5."
                    ),
                    "satisfies_initial_question": False,
                    "discrepancy_note": (
                        "The expanded constant is 14 instead of 5 because -9 was not multiplied by 2 when leaving "
                        "the bracket in step 4; the vertex point was also omitted."
                    ),
                },
                "key_step_checks": [
                    {
                        "key_step_number": 1,
                        "key_step_description": "Factor 2 from the first two terms.",
                        "expected_math": "y = 2(x^2 + 6x) + 5",
                        "status": "PRESENT",
                        "matched_student_steps": [1, 2],
                        "note": "Accurately copied and factored out 2.",
                    },
                    {
                        "key_step_number": 2,
                        "key_step_description": "Complete the square inside the bracket using +9 - 9.",
                        "expected_math": "y = 2(x^2 + 6x + 9 - 9) + 5",
                        "status": "PRESENT",
                        "matched_student_steps": [3],
                        "note": "Correctly added and subtracted 9 inside the bracket.",
                    },
                    {
                        "key_step_number": 3,
                        "key_step_description": "Multiply -9 by the outer factor 2 when removing it from the bracket.",
                        "expected_math": "y = 2(x + 3)^2 - 18 + 5",
                        "status": "PRESENT_WITH_ERROR",
                        "matched_student_steps": [4],
                        "note": "Removed -9 without multiplying by 2.",
                    },
                    {
                        "key_step_number": 4,
                        "key_step_description": "Combine constants to finish vertex form.",
                        "expected_math": "y = 2(x + 3)^2 - 13",
                        "status": "PRESENT_WITH_ERROR",
                        "matched_student_steps": [5],
                        "note": "Consistent carry-forward combination (-9 + 5 = -4), but off due to step 4.",
                    },
                    {
                        "key_step_number": 5,
                        "key_step_description": "State the vertex coordinates.",
                        "expected_math": "(-3, -13)",
                        "status": "MISSING",
                        "matched_student_steps": [],
                        "note": "Vertex coordinates were not written as a concluding point.",
                    },
                ],
                "step_evaluations": [
                    step(1, True, False, None, None, "Original equation correctly written."),
                    step(2, True, False, None, None, "Factored 2 out of the first two terms accurately."),
                    step(3, True, False, None, None, "Completed the square inside the bracket using (6/2)^2 = 9."),
                    step(4, False, False, "PRC", "PRC_SIGN_OR_FACTOR_DROPPED",
                         "The -9 leaving the bracket was not multiplied by the outer factor of 2. It should be -18."),
                    step(5, True, True, "PRC", "PRC_SIGN_OR_FACTOR_DROPPED",
                         "Carry-forward protection: -9 + 5 = -4 is consistent with step 4, so no marks are lost here."),
                ],
                "identified_errors": [
                    {
                        "pillar": "PRC",
                        "error_code": "PRC_SIGN_OR_FACTOR_DROPPED",
                        "description": "Did not distribute the leading coefficient to the term removed from the bracket.",
                        "target_entity": "distributing a leading coefficient",
                        "is_cascading_consequence": False,
                        "severity": "HIGH",
                    },
                    {
                        "pillar": "PRC",
                        "error_code": "PRC_SIGN_OR_FACTOR_DROPPED",
                        "description": "Final constant is off because of the step 4 slip.",
                        "target_entity": "vertex form constant",
                        "is_cascading_consequence": True,
                        "severity": "LOW",
                    },
                ],
                "requirement_checks": fake_checks({
                    "QK_CON_RULE_APPLIED": ("MET", 3, "You completed the square inside the bracket with (6/2)^2 = 9."),
                    "QK_CON_BALANCED": ("MET", 2, "You kept the equation equal when you factored out the 2."),
                    "QK_CON_EXPLAINED_WHY": ("MISSED", None, "Say why you add and subtract 9."),
                    "QK_STR_SMART_METHOD": ("MET", None, "Completing the square was the right plan for vertex form."),
                    "QK_PRC_EVERY_STEP_SHOWN": ("MISSED", None, "The vertex was not written at the end."),
                    "QK_PRC_SIGNS_CARRIED": ("MISSED", 4, "The -9 leaving the bracket lost its factor of 2."),
                    "QK_PRC_FULLY_SIMPLIFIED": ("MET", 5, "You combined the constants into one number."),
                    "QK_FAC_ACCURATE_ARITHMETIC": ("MET", None, "Every calculation you did was right."),
                    "QK_FAC_NEGATIVES_HANDLED": ("MET", 5, "-9 + 5 = -4 was handled correctly."),
                    "QK_COM_CONCLUSION_WRITTEN": ("MISSED", None, "Finish by stating the vertex."),
                    "QK_COM_NEAT_WORK": ("MET", None, "One step per line, easy to follow."),
                    "QK_COM_CORRECT_NOTATION": ("MET", None, "Brackets and equals signs used correctly."),
                    "QK_TST_KEPT_GOING": ("MET", None, "You worked the question through to the end."),
                    "QK_TST_CHECKED_ANSWER": ("MISSED", None, "Expand your answer to check it matches."),
                    "QK_TST_ANSWERED_ALL_PARTS": ("MISSED", None, "The question also asked for the vertex."),
                }),
                "sentiment_entities": [] if free else [
                    {"entity_name": "completing the square", "valence_score": 0.4,
                     "friction_intensity": 0.3, "affect_state": "PRODUCTIVE_STRUGGLE"},
                    {"entity_name": "distributing a leading coefficient", "valence_score": -0.6,
                     "friction_intensity": 0.8, "affect_state": "HIGH_FRICTION_FRUSTRATION"},
                ],
                "aggregate_valence": 0.0 if free else -0.3,
                "aggregate_friction": 0.0 if free else 0.6,
                "recommended_scaffolding_mode": "STANDARD_PROGRESSIVE_FADE",
                "pillar_scores": [
                    {"pillar": "CON", "max_score": 2, "earned_score": 2,
                     "feedback": "You clearly understand how vertex form is built."},
                    {"pillar": "STR", "max_score": 2, "earned_score": 2,
                     "feedback": "Completing the square was the right plan here."},
                    {"pillar": "PRC", "max_score": 2, "earned_score": 0.5,
                     "feedback": "One slip when taking -9 out of the bracket in step 4."},
                    {"pillar": "FAC", "max_score": 2, "earned_score": 2, "feedback": "Your arithmetic was accurate throughout."},
                    {"pillar": "COM", "max_score": 1, "earned_score": 0.5,
                     "feedback": "State the vertex as a point at the end."},
                    {"pillar": "TST", "max_score": 1, "earned_score": 1,
                     "feedback": "You worked the question through to the end."},
                ],
                "supportive_framing_message": (
                    "Great persistence! You set up the square correctly and your thinking about vertex form is solid. "
                    "One thing to watch: anything leaving the bracket gets multiplied by the number outside."
                ),
                "parent_insight": (
                    "The ideas are understood; the frustration comes from one repeated multiplication slip. "
                    "Ask them to say the bracket multiplication step out loud before writing it."
                ),
            }
        )
        return aggregate_question_gradings(ctx.submission_id, [q_out], free=free)


_PROSE = {
    "science": {
        "unit": "", "topic": "Osmosis in cells",
        "problem": "Explain why a plant cell becomes firm in pure water.",
        "lines": [("Water moves into the cell by osmosis.", ["CLEAN_CONTINUOUS_FLOW"]),
                  ("It moves because the cell wants water.", ["REPEATED_REWRITES"]),
                  ("The vacuole fills up and the cell gets firm.", ["CLEAN_CONTINUOUS_FLOW"])],
    },
    "writing": {
        "unit": "", "topic": "Opinion paragraph",
        "problem": "Should schools start later? Write a paragraph that gives your opinion and supports it.",
        "lines": [("Schools should start later because students need more sleep.", ["CLEAN_CONTINUOUS_FLOW"]),
                  ("Many students are tired, they fall asleep in class.", ["REPEATED_REWRITES"]),
                  ("This shows that later is better.", ["CLEAN_CONTINUOUS_FLOW"])],
    },
}


def _fake_prose_question(subject: str, q, free: bool) -> QuestionGradingOutput:
    """Line 2 is marked with the subject's first Procedure code; everything else is fine."""
    from .quirks import CHECK_SETS

    code = next(c for c in subjects.load(subject)["codes"] if c["pillar"] == "PRC")
    checks = CHECK_SETS[subjects.family(subject)].values()
    first_met = next(c.id for c in checks if c.pillar == "CON")
    missed = {c.id for c in checks if code["id"] in c.opposes}
    return QuestionGradingOutput.model_validate({
        "question_number": q.question_number, "problem_statement": q.problem_statement,
        "answer_key": {
            "method_used": "Claim, reason, explanation",
            "steps": [{"step_number": 1, "description": "Answer the question directly.", "expected_math": "", "is_key_step": True},
                      {"step_number": 2, "description": "Give a reason and explain it.", "expected_math": "", "is_key_step": True}],
            "final_answer": "A direct answer with a reason that is explained.",
            "answer_verification": "The question asks for an answer and support for it.",
        },
        "final_answer_verification": {
            "student_final_answer": q.lines[0].raw_latex if q.lines else "None / incomplete",
            "resubstitution_check": "The response answers the question, and the reason needs more explanation.",
            "satisfies_initial_question": False, "discrepancy_note": "The reason is stated but not explained.",
        },
        "key_step_checks": [
            {"key_step_number": 1, "key_step_description": "Answer the question directly.", "expected_math": "",
             "status": "PRESENT", "matched_student_steps": [1], "note": "Clear first sentence."},
            {"key_step_number": 2, "key_step_description": "Give a reason and explain it.", "expected_math": "",
             "status": "PRESENT_WITH_ERROR", "matched_student_steps": [2], "note": "The reason is not explained."}],
        "step_evaluations": [
            {"step_number": l.line_number, "student_latex": l.raw_latex, "is_correct": l.line_number != 2,
             "is_carry_forward_consistent": False, "pillar": "PRC" if l.line_number == 2 else None,
             "error_code": code["id"] if l.line_number == 2 else None,
             "explanation": code["student_help"] if l.line_number == 2 else "Clear and on topic."}
            for l in q.lines],
        "identified_errors": [{"pillar": "PRC", "error_code": code["id"], "description": code["student_help"],
                               "target_entity": "explaining a reason", "is_cascading_consequence": False, "severity": "MEDIUM"}],
        "requirement_checks": [
            {"check_id": c.id, "status": "MISSED" if c.id in missed else "MET" if c.id == first_met else "NOT_TESTED",
             "step_number": 1 if c.id == first_met else None,
             "evidence": c.earned_line if c.id == first_met else c.how_to_earn if c.id in missed else ""} for c in checks],
        "sentiment_entities": [] if free else [{"entity_name": "explaining a reason", "valence_score": 0.2,
                                                "friction_intensity": 0.4, "affect_state": "PRODUCTIVE_STRUGGLE"}],
        "aggregate_valence": 0.0 if free else 0.2, "aggregate_friction": 0.0 if free else 0.4,
        "recommended_scaffolding_mode": "STANDARD_PROGRESSIVE_FADE",
        "pillar_scores": [{"pillar": p, "max_score": n, "earned_score": n - 1 if p == "PRC" else n,
                           "feedback": "One reason needs more explanation." if p == "PRC" else "Solid here."}
                          for p, n in subjects.pillar_max_scores(subject).items()],
        "supportive_framing_message": "You answered the question right away. Next, say why your reason matters.",
        "parent_insight": "Ask 'how do you know?' after each reason.",
    })


def fake_checks(given: dict) -> list[dict]:
    """All 24 quirk checks: the given ones, the rest NOT_TESTED."""
    from .quirks import CHECKS

    out = []
    for cid in CHECKS:
        status, step, evidence = given.get(cid, ("NOT_TESTED", None, ""))
        out.append({"check_id": cid, "status": status, "step_number": step, "evidence": evidence})
    return out


def fake_worksheet(item: FlaggedGrading) -> WorksheetContent:
    return WorksheetContent.model_validate(
        {
            "title": "Mastering Leading Coefficients in Completing the Square",
            "target_concept": "Distributing the outer factor when a term leaves the bracket.",
            "diagnostic_mirror": [
                {
                    "previous_step_text": "y = 2(x^2 + 6x + 9 - 9) + 5",
                    "original_step_text": "y = 2(x + 3)^2 - 9 + 5",
                    "wrong_part": "- 9",
                    "correct_part": "- 18",
                    "what_went_wrong": (
                        "The -9 was inside the bracket, so the 2 outside multiplies it too: "
                        "it should leave the bracket as 2 * (-9) = -18, not -9."
                    ),
                    "annotated_correction": "y = 2(x + 3)^2 - (2 * 9) + 5  =>  y = 2(x + 3)^2 - 18 + 5",
                    "key_takeaway": "Any number leaving the bracket must be multiplied by the factor outside.",
                }
            ],
            "faded_scaffolding": [
                {"step_number": 1, "prompt": "Convert y = 3x^2 + 12x + 1 to vertex form.", "scaffolding_type": "GIVEN",
                 "given_content": "Group and factor out 3: y = 3(x^2 + 4x) + 1",
                 "hint": "Check the factoring by redistributing in your head."},
                {"step_number": 2, "prompt": "Complete the square inside the bracket.",
                 "scaffolding_type": "PARTIAL_BLANK", "given_content": "y = 3(x^2 + 4x + [ __ ] - [ __ ]) + 1",
                 "blank_placeholder": "4", "hint": "Half of 4 is 2. Square it."},
                {"step_number": 3, "prompt": "Take the negative term out of the bracket.",
                 "scaffolding_type": "PARTIAL_BLANK", "given_content": "y = 3(x + 2)^2 - (3 * [ __ ]) + 1",
                 "blank_placeholder": "4", "hint": "Multiply the term you remove by 3."},
                {"step_number": 4, "prompt": "Simplify the constants.", "scaffolding_type": "INDEPENDENT",
                 "given_content": "y = 3(x + 2)^2 - 11", "hint": "Combine -12 and +1."},
            ],
            "independent_transfer": {
                "problem_statement": "Convert y = -4x^2 + 24x - 7 into vertex form and state the maximum point.",
                "target_pillar_focus": "PRC",
                "metacognitive_checklist": [
                    "I factored out -4 correctly in the first step.",
                    "I multiplied the value removed from the bracket by -4.",
                    "I checked my vertex by expanding back to standard form.",
                ],
                "answer": "y = -4(x - 3)^2 + 29, maximum point (3, 29)",
                "worked_solution": "$y = -4(x^2 - 6x) - 7$ ; $y = -4(x^2 - 6x + 9 - 9) - 7$ ; "
                                   "$y = -4(x - 3)^2 + 36 - 7$ ; $y = -4(x - 3)^2 + 29$",
            },
            "practice_set": [
                {"problem_statement": f"Write $y = {a}$ in vertex form.", "difficulty": d, "answer": ans,
                 "worked_solution": sol}
                for a, d, ans, sol in [
                    ("x^2 + 4x + 1", "WARM_UP", "y = (x + 2)^2 - 3", "$y = (x^2 + 4x + 4 - 4) + 1$ ; $y = (x + 2)^2 - 3$"),
                    ("x^2 - 6x + 2", "WARM_UP", "y = (x - 3)^2 - 7", "$y = (x^2 - 6x + 9 - 9) + 2$ ; $y = (x - 3)^2 - 7$"),
                    ("2x^2 + 4x + 5", "WARM_UP", "y = 2(x + 1)^2 + 3", "$y = 2(x^2 + 2x + 1 - 1) + 5$ ; $y = 2(x + 1)^2 + 3$"),
                    ("2x^2 + 12x + 7", "CORE", "y = 2(x + 3)^2 - 11", "$y = 2(x^2 + 6x + 9 - 9) + 7$ ; $y = 2(x + 3)^2 - 11$"),
                    ("3x^2 - 12x + 4", "CORE", "y = 3(x - 2)^2 - 8", "$y = 3(x^2 - 4x + 4 - 4) + 4$ ; $y = 3(x - 2)^2 - 8$"),
                    ("-2x^2 + 8x - 1", "CORE", "y = -2(x - 2)^2 + 7", "$y = -2(x^2 - 4x + 4 - 4) - 1$ ; $y = -2(x - 2)^2 + 7$"),
                    ("4x^2 + 24x + 30", "STRETCH", "y = 4(x + 3)^2 - 6", "$y = 4(x^2 + 6x + 9 - 9) + 30$ ; $y = 4(x + 3)^2 - 6$"),
                    ("-3x^2 - 18x - 20", "STRETCH", "y = -3(x + 3)^2 + 7", "$y = -3(x^2 + 6x + 9 - 9) - 20$ ; $y = -3(x + 3)^2 + 7$"),
                ]
            ],
        }
    )


class FakeBatchEngine:
    """Completes instantly: ``collect`` returns a worksheet for every grading."""

    def __init__(self) -> None:
        self._pending: dict[str, list[FlaggedGrading]] = {}

    def submit(self, items: list[FlaggedGrading]) -> Optional[dict]:
        if not items:
            return None
        name = f"fake-batch-{len(self._pending) + 1}"
        self._pending[name] = items
        return {"name": name, "outputPrefix": "", "gradingIds": [i.grading_id for i in items],
                "state": "SUBMITTED", "submittedAt": ""}

    def generate_now(self, item: FlaggedGrading, core_only: bool = False) -> WorksheetContent:
        ws = fake_worksheet(item)
        return ws.model_copy(update={"practice_set": []}) if core_only else ws

    def generate_practice(self, item: FlaggedGrading, core: WorksheetContent):
        return fake_worksheet(item).practice_set

    def collect(self, job: dict):
        items = self._pending.pop(job["name"], [])
        return {i.grading_id: fake_worksheet(i) for i in items}, []
