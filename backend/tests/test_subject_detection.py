"""Working out a page's subject, and moving a page graded under the wrong one."""
from types import SimpleNamespace

import pytest

from birdbrains import curricula
from birdbrains import mastery_affect_ledger as L
from birdbrains import pipeline as P
from birdbrains import subject_grading as G
from birdbrains.fake import FakePipeline
from birdbrains.schemas import CourseEnum, StudentLedger

from conftest import auth, photo


def send(client, sid, uid="alex", **data):
    r = client.post("/submissions", headers=auth(uid), data={"studentId": sid, "sharpnessScore": "82", **data},
                    files=[("files", ("p.jpg", photo(), "image/jpeg"))])
    assert r.status_code == 201, r.text
    return r.json()["submissionId"]


def check(client, submission_id, uid="alex"):
    r = client.post(f"/submissions/{submission_id}/process", headers=auth(uid))
    assert r.status_code == 200, r.text
    return r.json()


def move(client, submission_id, subject, uid="alex"):
    return client.post(f"/submissions/{submission_id}/subject", json={"subject": subject}, headers=auth(uid))


def subject_of(result):
    return CourseEnum(result["submission"]["course"]).info.subject


def test_auto_files_the_page_in_the_subject_it_is_about(client, family, deps):
    deps.pipeline.detected = "english"
    out = check(client, send(client, family["studentId"], subject="auto"))
    assert subject_of(out) == "english" and out["grading"]["subject"] == "english"
    assert out["submission"]["subjectDetected"] is True


def test_an_unsure_guess_stays_in_the_students_own_subject(client, family):
    out = check(client, send(client, family["studentId"], subject="auto"))
    assert subject_of(out) == "math" and out["submission"]["subjectDetected"] is False


def test_a_failed_guess_never_fails_the_upload(client, family, deps, monkeypatch):
    def boom(*a, **k):
        raise TimeoutError
    monkeypatch.setattr(deps.pipeline, "detect_subject", boom)
    out = check(client, send(client, family["studentId"], subject="auto"))
    assert out["submission"]["status"] == "GRADED" and subject_of(out) == "math"


def test_a_picked_subject_is_never_guessed_over(client, family, deps, monkeypatch):
    monkeypatch.setattr(deps.pipeline, "detect_subject", lambda *a, **k: pytest.fail("asked"))
    assert subject_of(check(client, send(client, family["studentId"], subject="chemistry"))) == "chemistry"
    assert subject_of(check(client, send(client, family["studentId"]))) == "math"


def test_a_worksheet_answer_stays_math(client, family, deps):
    gid = check(client, send(client, family["studentId"]))["grading"]["gradingId"]
    deps.pipeline.detected = "english"
    sid = send(client, family["studentId"], subject="auto", worksheetGradingId=gid, worksheetProblem="1")
    assert subject_of(check(client, sid)) == "math"
    assert move(client, sid, "english").status_code == 422


def test_phone_photos_are_sorted_too(client, family, deps):
    deps.pipeline.detected = "english"
    link = client.post("/phone-uploads", headers=auth("alex"),
                       json={"kind": "new", "studentId": family["studentId"], "subject": "auto"}).json()
    r = client.post(f"/phone/{link['sessionId']}/photos", headers={"X-Upload-Token": link["token"]},
                    files=[("files", ("p.jpg", photo(), "image/jpeg"))])
    assert r.json()["state"] == "DONE", r.text
    sub = deps.store.query("submissions", "studentId", family["studentId"])[0]
    assert CourseEnum(sub["course"]).info.subject == "english"


def test_options_match_the_binders_a_student_sees():
    young = curricula.detectable_subjects("on.g4.math")
    assert "science" in young and "biology" not in young
    assert {"math", "english"} <= set(curricula.detectable_subjects("ccss.g7.math"))
    assert "biology" in curricula.detectable_subjects("us_other.g10.biology")
    for course in ("MPM2D", "MTH1W", "ccss.g7.math", "eng.y10.physics", "on.g4.math"):
        for s in curricula.detectable_subjects(course):
            assert CourseEnum(curricula.course_for_subject(course, s)).info.gradable


@pytest.mark.parametrize("answer,expected", [
    ('{"subject": "english", "confidence": "SURE"}', "english"),
    ('{"subject": "english", "confidence": "UNSURE"}', None),
    ('{"subject": "music", "confidence": "SURE"}', None)])
def test_the_model_may_only_answer_with_an_offered_subject(answer, expected):
    calls = []

    def generate(model, contents, config):
        calls.append((contents, config))
        return SimpleNamespace(text=answer)
    pipe = P.GeminiPipeline(client=SimpleNamespace(models=SimpleNamespace(generate_content=generate)))
    images = [P.ImageRef("gs://b/x.jpg", "image/jpeg")] * 5
    meter = P.Meter()
    assert pipe.detect_subject(images, ["math", "english"], meter) == expected
    contents, config = calls[0]
    assert len(contents[0].parts) == 3  # two photos are enough to tell
    assert "- english: English" in config.system_instruction and "chemistry:" not in config.system_instruction
    assert meter.summary()["calls"][0]["stage"] == "subject"


# ------------------------------------------------------------------ changing it
def test_moving_a_page_grades_it_again_and_fixes_the_progress(client, family, deps):
    sid = family["studentId"]
    first = check(client, send(client, sid))
    second = check(client, send(client, sid))
    used = client.get(f"/students/{sid}/usage", headers=auth("alex")).json()["usedThisMonth"]
    r = move(client, first["submission"]["submissionId"], "english")
    assert r.status_code == 200, r.text
    out = r.json()
    assert subject_of(out) == "english" and out["grading"]["subject"] == "english"
    assert deps.store.get("gradings", first["grading"]["gradingId"]) is None
    assert client.get(f"/students/{sid}/usage", headers=auth("alex")).json()["usedThisMonth"] == used

    ledger = StudentLedger.model_validate(deps.store.get("ledgers", sid))
    assert [o.submission_id for o in ledger.history] == [x["submission"]["submissionId"] for x in (first, second)]
    by_subject = [curricula.strand_subject(o.strand) for o in ledger.history]
    assert by_subject == ["english", "math"]
    assert set(ledger.mastery_by_strand) == {o.strand for o in ledger.history}
    assert ledger.history[1].mastery_after == ledger.history[1].score_fraction  # now the only math page


def test_a_move_that_fails_changes_nothing(client, family, deps, monkeypatch):
    done = check(client, send(client, family["studentId"]))
    sub_id, gid = done["submission"]["submissionId"], done["grading"]["gradingId"]
    ledger = deps.store.get("ledgers", family["studentId"])
    real = FakePipeline.run_stage1

    def not_english(self, ctx, images, meter=None):
        return real(self, ctx, images, meter).model_copy(update={"requires_hitl": True, "unreadable_reason": "NOT_MATH"})
    monkeypatch.setattr(FakePipeline, "run_stage1", not_english)
    r = move(client, sub_id, "english")
    assert r.status_code == 200 and r.json()["grading"] is None

    def boom(*a, **k):
        raise TimeoutError
    monkeypatch.setattr(FakePipeline, "run_stage1", boom)
    assert move(client, sub_id, "english").status_code == 502
    after = client.get(f"/submissions/{sub_id}", headers=auth("alex")).json()
    assert after == done["submission"]
    assert client.get(f"/gradings/{gid}", headers=auth("alex")).status_code == 200
    assert deps.store.get("ledgers", family["studentId"]) == ledger
    assert deps.store.get("transcriptions", sub_id)


def test_who_may_move_a_page_and_how_often(client, family, deps):
    sub_id = send(client, family["studentId"])
    assert move(client, sub_id, "english").status_code == 409  # not checked yet
    check(client, sub_id)
    assert move(client, sub_id, "english", uid="stranger").status_code in (403, 404)
    assert move(client, sub_id, "music").status_code == 422
    assert move(client, sub_id, "math").status_code == 200  # already there: nothing to do
    for s in ("english", "math", "english"):
        assert move(client, sub_id, s).status_code == 200
    assert move(client, sub_id, "math").status_code == 422
    client.delete(f"/submissions/{sub_id}/files", headers=auth("alex"))
    assert move(client, sub_id, "math").status_code == 410


def test_replacing_a_page_that_never_counted_does_nothing(client, family, deps):
    check(client, send(client, family["studentId"]))
    ledger = StudentLedger.model_validate(deps.store.get("ledgers", family["studentId"]))
    c = P.SubmissionContext("sub_abcdefghijkl", CourseEnum.MPM2D, "")
    fake = FakePipeline()
    assert L.replace_observation(ledger, fake.run_stage2(c, fake.run_stage1(c, [])), "Other") == ledger


def test_detect_prompt_has_no_empty_slots():
    assert "{" not in G.detect_system(["math", "history_geography"])
