"""Grading for subjects other than maths: codes, checks, prompts, ledger and the API."""
import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from birdbrains import pipeline as P
from birdbrains import quirks as Q
from birdbrains import subject_grading as G
from birdbrains import subjects
from birdbrains.codes import ALL_CODES, CODES
from birdbrains.curricula import strand_subject
from birdbrains.fake import FakePipeline
from birdbrains.schemas import CourseEnum, QuestionGradingOutput

from conftest import auth, photo, upload

ROOT = Path(__file__).parents[2]
GRADED = [*subjects.subject_ids(), "science"]
COURSE = {"science": "on.g9.science"}


def ctx(subject, topic=""):
    return P.SubmissionContext("sub_abcdefghijkl", CourseEnum(COURSE.get(subject, f"us_other.g10.{subject}")), topic)


def fake_question(subject, topic=""):
    c = ctx(subject, topic)
    fake = FakePipeline()
    s1 = fake.run_stage1(c, [])
    return s1, fake.run_stage2(c, s1).question_analyses[0]


@pytest.mark.parametrize("family", ["science", "writing"])
def test_four_checks_per_pillar(family):
    checks = Q.CHECK_SETS[family].values()
    for p in subjects.PILLAR_IDS:
        assert sum(c.pillar == p for c in checks) == 4
    for c in checks:
        assert c.plain_name and c.earned_line and c.how_to_earn and c.description
        known = {code for s in GRADED if subjects.family(s) == family for code in subjects.codes_by_id(s)}
        assert c.opposes and set(c.opposes) <= known, c.id


def test_check_ids_are_unique_across_families():
    assert len(Q.ALL_CHECKS) == 24 * 3


@pytest.mark.parametrize("subject", GRADED)
def test_a_request_offers_only_the_subjects_own_codes_and_checks(subject):
    _, q = fake_question(subject)
    schema = G.response_schema(subject)
    assert schema.model_validate_json(q.model_dump_json())
    assert G.parse_grading(subject, q.model_dump_json()) == q

    data = json.loads(q.model_dump_json())
    foreign = next(c for c in ALL_CODES if c not in subjects.codes_by_id(subject))
    data["identified_errors"][0]["error_code"] = foreign
    with pytest.raises(ValidationError):
        schema.model_validate(data)
    data = json.loads(q.model_dump_json())
    data["requirement_checks"][0]["check_id"] = next(iter(Q.QUIRKS))
    with pytest.raises(ValidationError):
        schema.model_validate(data)


def test_maths_requests_do_not_mention_other_subjects():
    schema = json.dumps(G.response_schema("math").model_json_schema())
    assert "QK_SCI_" not in schema and "QK_WRI_" not in schema
    assert not [c for c in ALL_CODES if c not in CODES and f"|{c}|" in schema]
    assert P.stage2_context("math") == (P.STAGE2_SYSTEM, P.cached_context_text())


@pytest.mark.parametrize("subject", GRADED)
def test_prompts_are_filled_in(subject):
    system, context = P.stage2_context(subject)
    for text in (system, G.stage1_system(subject)):
        for slot in ("subject_name", "line_rules", "method", "carry", "errors", "max_scores"):
            assert "{" + slot + "}" not in text
        assert "\u2014" not in text
    for code in subjects.codes_by_id(subject):
        assert code in context
    for cid in Q.CHECK_SETS[subjects.family(subject)]:
        assert cid in context
    for p in subjects.load(subject)["pillars"]:
        assert f"{p['id']} {p['max_score']}" in system and p["name"] in context
    if subjects.family(subject) == "writing":
        assert "one entry per sentence" in G.stage1_system(subject).lower()
        assert "do not write the essay" in system


def test_general_science_uses_the_matched_topics_list():
    assert G.grading_subject("on.g9.science", "Photosynthesis and respiration") == "biology"
    assert G.grading_subject("on.g9.science", "nothing like a topic") == "science"
    assert G.grading_subject("MPM2D", "Photosynthesis") == "math"
    union = set(subjects.codes_by_id("science"))
    for s in subjects.SCIENCES:
        assert set(subjects.codes_by_id(s)) <= union


def test_scores_use_the_subjects_own_points():
    _, q = fake_question("english")
    wrong = q.model_copy(update={"pillar_scores": [
        p.model_copy(update={"max_score": 10.0, "earned_score": 5.0}) for p in q.pillar_scores]})
    fixed = G.fix_scores("english", wrong)
    assert {p.pillar.value: p.max_score for p in fixed.pillar_scores} == subjects.pillar_max_scores("english")
    assert sum(p.earned_score for p in fixed.pillar_scores) == 5.0


class Stub:
    """Answers with the given question for either stage and keeps the requests."""

    def __init__(self, s1, q):
        self.calls, self.caches_made = [], []
        self.models = SimpleNamespace(generate_content=self._generate)
        self.caches = SimpleNamespace(create=self._cache)
        self.s1, self.q = s1, q

    def _generate(self, model, contents, config):
        self.calls.append((contents, config))
        out = self.s1 if config.response_schema.__name__.startswith("Stage1") else self.q
        return SimpleNamespace(text=out.model_dump_json())

    def _cache(self, model, config):
        self.caches_made.append(config)
        return SimpleNamespace(name=f"cachedContents/{len(self.caches_made)}")


def test_pipeline_sends_the_subjects_prompts_and_keeps_a_cache_per_subject():
    s1, q = fake_question("english")
    client = Stub(s1, q)
    pipe = P.GeminiPipeline(client=client)
    pipe.run_stage1(ctx("english"), [])
    assert client.calls[0][1].system_instruction == G.stage1_system("english")
    out = pipe.run_stage2(ctx("english"), s1)
    pipe.run_stage2(ctx("english"), s1)
    assert len(client.caches_made) == 1
    assert client.caches_made[0].system_instruction == G.stage2_system("english")
    assert len(out.question_analyses[0].requirement_checks) == 24
    assert all(c.check_id.startswith("QK_WRI_") for c in out.question_analyses[0].requirement_checks)

    s1b, qb = fake_question("biology")
    client.q = qb
    pipe.run_stage2(ctx("biology"), s1b)
    assert len(client.caches_made) == 2
    assert client.caches_made[1].system_instruction == G.stage2_system("biology")


def test_a_weak_essay_with_no_single_wrong_sentence_is_not_a_contradiction():
    _, q = fake_question("english")
    q = q.model_copy(update={"step_evaluations": [
        s.model_copy(update={"is_correct": True, "pillar": None, "error_code": None}) for s in q.step_evaluations]})
    assert P.question_contradictions(q, "english") == []


# ------------------------------------------------------------------- the API
def grade(client, student_id, uid="alex", **data):
    r = upload(client, student_id, uid=uid, data={"unitTopic": "", "course": "MPM2D"} | data)
    assert r.status_code == 201, r.text
    done = client.post(f"/submissions/{r.json()['submissionId']}/process", headers=auth(uid))
    assert done.status_code == 200, done.text
    return done.json()


@pytest.mark.parametrize("subject,course", [
    ("english", "on.g10.english"), ("history_geography", "on.g10.history_geography"), ("science", "on.g10.science")])
def test_upload_picks_the_subject_for_one_page(client, family, subject, course):
    done = grade(client, family["studentId"], subject=subject)
    g = done["grading"]
    assert done["submission"]["course"] == course and g["course"] == course
    assert subjects.family(g["subject"]) == subjects.family(subject)
    assert g["maxPossibleScore"] == 10 and g["totalScore"] == 9
    assert len([c for p in g["pillarQuirks"] for c in p["checks"]]) == 24
    assert g["worksheetStatus"] == "NOT_OFFERED"
    assert client.get("/me", headers=auth("alex")).json()["course"] == "MPM2D"  # the account is unchanged


def test_worksheets_are_not_made_for_other_subjects(client, family):
    g = grade(client, family["studentId"], subject="english")["grading"]
    r = client.get(f"/gradings/{g['gradingId']}/worksheet", headers=auth("alex"))
    assert r.status_code == 404 and r.json()["detail"] == "WORKSHEET_NOT_OFFERED"
    r = client.post(f"/gradings/{g['gradingId']}/worksheet/generate", headers=auth("alex"))
    assert r.status_code == 409
    queued = client.post("/internal/batch/worksheets/submit", headers={"X-Batch-Token": "s3cret"})
    assert queued.json()["submitted"] == 0


def test_forecast_and_strands_keep_subjects_apart(client, family):
    sid = family["studentId"]
    grade(client, sid, subject="english")
    s = client.get(f"/students/{sid}/parent-summary", headers=auth("jordan"))
    assert s.status_code == 200, s.text
    body = s.json()
    assert body["overallEqaoForecast"] is None and body["subjects"] == ["english"]
    assert all(strand_subject(m["strandName"]) == "english" for m in body["strandMasteries"])
    grade(client, sid)
    body = client.get(f"/students/{sid}/parent-summary", headers=auth("jordan")).json()
    assert body["overallEqaoForecast"] and body["subjects"] == ["english", "math"]


def test_tallies_show_only_the_kinds_of_work_sent(client, family):
    sid = family["studentId"]
    checks = lambda: [c["checkId"] for p in client.get(f"/students/{sid}/quirks", headers=auth("alex")).json() for c in p["checks"]]
    assert set(checks()) == set(Q.QUIRKS)
    grade(client, sid, subject="english")
    assert set(checks()) == set(Q.CHECK_SETS["writing"])
    grade(client, sid)
    assert set(checks()) == set(Q.CHECK_SETS["writing"]) | set(Q.QUIRKS)


def test_a_parents_upload_uses_the_childs_grade(client):
    kid = client.post("/me", json={"role": "student", "agreed": True, "birthMonth": "2008-05", "name": "Ali", "course": "on.g4.math"}, headers=auth("kid")).json()
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth("pat"))
    client.post("/me/children", json={"linkCode": kid["linkCode"]}, headers=auth("pat"))
    for extra, course in (({}, "on.g4.math"), ({"subject": "english"}, "on.g4.english")):
        r = client.post("/submissions", headers=auth("pat"),
                        data={"studentId": kid["studentId"], "sharpnessScore": "82", **extra},
                        files=[("files", ("p.jpg", photo(), "image/jpeg"))])
        assert r.status_code == 201 and r.json()["course"] == course


def test_phone_uploads_carry_the_subject(client, family, deps):
    r = client.post("/phone-uploads", headers=auth("alex"),
                    json={"kind": "new", "studentId": family["studentId"], "subject": "chemistry"})
    assert r.status_code == 201, r.text
    assert CourseEnum(deps.store.get("phoneuploads", r.json()["sessionId"])["course"]).info.subject == "chemistry"


def test_a_page_sent_under_the_wrong_subject_can_be_sent_again(client, family, deps):
    page = photo()
    send = lambda **d: upload(client, family["studentId"], data=d, files=[("files", ("p.jpg", page, "image/jpeg"))])
    first = send()
    assert first.status_code == 201
    assert send(subject="english").status_code == 409
    record = deps.store.get("submissions", first.json()["submissionId"])
    deps.store.put("submissions", record["submissionId"], record | {"status": "NEEDS_RETAKE", "failureCode": 203})
    assert send(subject="english").status_code == 201


def test_site_subject_data_is_fresh():
    spec = importlib.util.spec_from_file_location("site", ROOT / "backend" / "tools" / "site_subject_data.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert (ROOT / "lib" / "generated" / "subjects.json").read_text(encoding="utf-8") == mod.render()


def test_stored_gradings_accept_every_subject():
    for s in GRADED:
        _, q = fake_question(s)
        assert QuestionGradingOutput.model_validate_json(q.model_dump_json()) == q
