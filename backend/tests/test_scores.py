"""The grader score (answers that check out + key steps shown) and the pillar-max guard."""
from __future__ import annotations

from birdbrains import scores as S
from birdbrains.pipeline import PILLAR_MAX, enforce_pillar_max
from birdbrains.schemas import PillarScore, QuestionGradingOutput


def _q(correct=True, key_steps=("PRESENT", "PRESENT"), blank=False, number="1"):
    steps = [] if blank else [{"step_number": 1, "student_latex": "x = 3", "is_correct": correct,
                               "is_carry_forward_consistent": False, "pillar": None if correct else "FAC",
                               "error_code": None if correct else "FAC_ARITHMETIC_SLIP", "explanation": "e"}]
    errors = [] if correct and not blank else [{
        "pillar": "TST" if blank else "FAC", "error_code": "TST_BLANK" if blank else "FAC_ARITHMETIC_SLIP",
        "description": "d", "target_entity": "t", "is_cascading_consequence": False}]
    return QuestionGradingOutput.model_validate({
        "question_number": number, "problem_statement": "Solve 2x = 6",
        "answer_key": {"method_used": "divide", "steps": [], "final_answer": "x = 3", "answer_verification": "ok"},
        "final_answer_verification": {"student_final_answer": "x = 3", "resubstitution_check": "",
                                      "satisfies_initial_question": correct and not blank, "discrepancy_note": ""},
        "key_step_checks": [{"key_step_number": i + 1, "key_step_description": "k", "expected_math": "m",
                             "status": st, "matched_student_steps": [], "note": ""} for i, st in enumerate(key_steps)],
        "step_evaluations": steps, "identified_errors": errors, "requirement_checks": [],
        "pillar_scores": [], "sentiment_entities": [], "aggregate_valence": 0, "aggregate_friction": 0,
        "recommended_scaffolding_mode": "STANDARD_PROGRESSIVE_FADE",
        "supportive_framing_message": "", "parent_insight": "",
    })


def test_question_grader_score():
    assert S.question_grader_score(_q()) == 10
    assert S.question_grader_score(_q(key_steps=("PRESENT", "MISSING"))) == 8
    assert S.question_grader_score(_q(correct=False)) == 4
    assert S.question_grader_score(_q(key_steps=("PRESENT_WITH_ERROR", "EQUIVALENT_METHOD"))) == 9
    assert S.question_grader_score(_q(key_steps=())) == 10
    assert S.question_grader_score(_q(correct=False, key_steps=())) == 0
    assert S.question_grader_score(_q(blank=True)) == 0


def test_kelsey_page_three_of_five():
    qs = [_q(number=str(i)) for i in range(1, 4)] + [_q(correct=False, number=str(i)) for i in (4, 5)]
    assert S.grader_summary(qs) == dict(graderScore=38.0, graderMax=50.0, answersCorrect=3, questionCount=5)


def test_pillar_max_is_enforced():
    out = enforce_pillar_max([
        PillarScore(pillar="CON", max_score=5, earned_score=5, feedback=""),
        PillarScore(pillar="COM", max_score=1, earned_score=3, feedback=""),
        PillarScore(pillar="PRC", max_score=4, earned_score=3, feedback=""),
    ])
    assert [(p.max_score, p.earned_score) for p in out] == [(2, 2), (1, 1), (2, 1.5)]
    assert sum(PILLAR_MAX.values()) == 10
