"""The grader score: did the answers check out, and was the work shown.

Shown beside the skills score (the pillar points, 2/2/2/2/1/1 per maths question).
Each question is worth 10 (Maalik, 2026-12-01):

* 6 for a final answer that checks out (``final_answer_verification``);
* 4 for work shown, in proportion to the key steps that are PRESENT or
  EQUIVALENT_METHOD (PRESENT_WITH_ERROR counts half, MISSING nothing). A question
  with no key steps gives all 10 to the answer.

A blank question scores 0. Everything comes from fields the grader already returns,
so older gradings get a grader score too.
"""
from __future__ import annotations

from typing import TYPE_CHECKING, Sequence

if TYPE_CHECKING:  # pragma: no cover
    from .schemas import QuestionGradingOutput

QUESTION_POINTS = 10.0
ANSWER_POINTS = 6.0
WORK_POINTS = QUESTION_POINTS - ANSWER_POINTS
_STEP_CREDIT = {"PRESENT": 1.0, "EQUIVALENT_METHOD": 1.0, "PRESENT_WITH_ERROR": 0.5, "MISSING": 0.0}


def is_blank(q: "QuestionGradingOutput") -> bool:
    return not q.step_evaluations or any(
        e.error_code == "TST_BLANK" and not e.is_cascading_consequence for e in q.identified_errors
    )


def answer_correct(q: "QuestionGradingOutput") -> bool:
    return not is_blank(q) and bool(q.final_answer_verification.satisfies_initial_question)


def work_shown(q: "QuestionGradingOutput") -> float | None:
    """Share of key steps shown, 0 to 1, or None when the question has no key steps."""
    if not q.key_step_checks:
        return None
    return sum(_STEP_CREDIT.get(c.status, 0.0) for c in q.key_step_checks) / len(q.key_step_checks)


def question_grader_score(q: "QuestionGradingOutput") -> float:
    """0 to 10 for one question."""
    if is_blank(q):
        return 0.0
    shown = work_shown(q)
    if shown is None:
        return QUESTION_POINTS if answer_correct(q) else 0.0
    return round((ANSWER_POINTS if answer_correct(q) else 0.0) + WORK_POINTS * shown, 2)


def grader_summary(questions: Sequence["QuestionGradingOutput"]) -> dict:
    """graderScore / graderMax (points), answersCorrect / questionCount for a page."""
    qs = list(questions)
    return dict(
        graderScore=round(sum(question_grader_score(q) for q in qs), 2),
        graderMax=QUESTION_POINTS * len(qs),
        answersCorrect=sum(1 for q in qs if answer_correct(q)),
        questionCount=len(qs),
    )
