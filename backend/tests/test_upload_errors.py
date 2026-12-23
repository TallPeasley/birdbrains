import io
import re
from pathlib import Path
from types import SimpleNamespace

from PIL import Image

from birdbrains.fake import FakePipeline
from birdbrains.schemas import Stage1TranscriptionOutput
from birdbrains.upload_errors import UPLOAD_ERRORS, classify_pipeline_error
from conftest import auth, photo, upload


def code_of(r):
    return r.json()["code"]


def test_photo_problems_carry_codes_and_a_next_step(client, family):
    sid = family["studentId"]
    r = upload(client, sid, data={"sharpnessScore": "10"})
    assert r.status_code == 422 and code_of(r) == 101 and r.json()["retake"] is True and "detail" in r.json()
    r = upload(client, sid, files=[("files", ("s.jpg", photo(640, 480), "image/jpeg"))])
    assert code_of(r) == 102
    r = upload(client, sid, files=[("files", ("x.jpg", b"not an image", "image/jpeg"))])
    assert code_of(r) == 104
    buf = io.BytesIO(); Image.new("RGB", (1600, 1200)).save(buf, "BMP")
    assert code_of(upload(client, sid, files=[("files", ("x.bmp", buf.getvalue(), "image/bmp"))])) == 105
    same = photo()
    assert upload(client, sid, files=[("files", ("a.jpg", same, "image/jpeg"))]).status_code == 201
    dup = upload(client, sid, files=[("files", ("a.jpg", same, "image/jpeg"))])
    assert dup.status_code == 409 and code_of(dup) == 108 and dup.headers["location"].startswith("/submissions/")


def test_free_limit_keeps_its_detail_and_gains_a_code(client, family, deps):
    deps.free_monthly_limit = 1
    sid = family["studentId"]
    assert upload(client, sid).status_code == 201
    r = upload(client, sid)
    assert r.status_code == 402 and r.json()["detail"] == "FREE_LIMIT_REACHED" and code_of(r) == 402


def test_unreadable_page_reports_why(client, family, deps):
    class Pipe(FakePipeline):
        def run_stage1(self, ctx, images, meter=None):
            out = super().run_stage1(ctx, images, meter)
            return out.model_copy(update={"requires_hitl": True, "unreadable_reason": "QUESTIONS_NOT_VISIBLE"})

    deps.pipeline = Pipe()
    sub = upload(client, family["studentId"]).json()
    done = client.post(f"/submissions/{sub['submissionId']}/process", headers=auth("alex")).json()
    assert done["submission"]["status"] == "NEEDS_RETAKE" and done["submission"]["failureCode"] == 204


def test_unreadable_page_without_a_reason_is_201(client, family, deps):
    class Pipe(FakePipeline):
        def run_stage1(self, ctx, images, meter=None):
            return super().run_stage1(ctx, images, meter).model_copy(update={"requires_hitl": True})

    deps.pipeline = Pipe()
    sub = upload(client, family["studentId"]).json()
    done = client.post(f"/submissions/{sub['submissionId']}/process", headers=auth("alex")).json()
    assert done["submission"]["failureCode"] == 201


def test_grading_failures_map_to_5xx_codes(client, family, deps):
    class Boom(FakePipeline):
        def run_stage2(self, *a, **k):
            raise TimeoutError("slow")

    deps.pipeline = Boom()
    sub = upload(client, family["studentId"]).json()
    r = client.post(f"/submissions/{sub['submissionId']}/process", headers=auth("alex"))
    assert r.status_code == 502 and code_of(r) == 503 and r.json()["ours"] is True
    assert deps.store.get("submissions", sub["submissionId"])["failureCode"] == 503


def test_classify_pipeline_error():
    http = lambda c, msg="": type("ClientError", (Exception,), {"code": c})(msg)
    assert classify_pipeline_error(http(404)) == 501        # model retired or not in this region
    assert classify_pipeline_error(http(403)) == 501
    assert classify_pipeline_error(http(429)) == 502
    assert classify_pipeline_error(http(504)) == 503
    assert classify_pipeline_error(ValueError("bad json")) == 504
    assert classify_pipeline_error(RuntimeError("?")) == 505


def test_codes_are_unique_and_in_series():
    for code, info in UPLOAD_ERRORS.items():
        assert code == info.code and 100 <= code <= 999 and info.title and info.message and info.action
    assert Stage1TranscriptionOutput.model_fields["unreadable_reason"]


def test_frontend_table_matches_backend():
    ts = (Path(__file__).parents[2] / "lib" / "uploadErrors.ts").read_text()
    assert set(map(int, re.findall(r"^\s{2}(\d{3}): \{", ts, re.M))) == set(UPLOAD_ERRORS)


def _printed_only(ctx, images, meter=None, reason=None):
    """Two printed multiple-choice questions, read clearly, with nothing written on them."""
    return Stage1TranscriptionOutput.model_validate({
        "submission_id": ctx.submission_id, "overall_ocr_confidence": 0.98, "requires_hitl": True,
        "unreadable_reason": reason,
        "questions": [{"question_number": "11", "problem_statement": "Find the line. (A) y = -4x + 2 (B) y = 4x + 2"},
                      {"question_number": "12", "problem_statement": "Find the perpendicular line."}]})


def test_questions_without_student_work_are_208_not_bad_handwriting(client, family, deps):
    """2026-12-21: a printed test page was called "handwriting unclear" and retaken for nothing."""
    for reason in (None, "BLANK_PAGE", "HANDWRITING_UNCLEAR"):
        deps.pipeline = SimpleNamespace(run_stage1=lambda c, i, meter=None, r=reason: _printed_only(c, i, reason=r))
        sub = upload(client, family["studentId"]).json()
        done = client.post(f"/submissions/{sub['submissionId']}/process", headers=auth("alex")).json()
        assert done["submission"]["status"] == "NEEDS_RETAKE" and done["submission"]["failureCode"] == 208, reason


def test_a_photo_that_was_never_graded_can_be_sent_again(client, family, deps):
    sid, same = family["studentId"], [("files", ("a.jpg", photo(), "image/jpeg"))]
    good = deps.pipeline
    deps.pipeline = SimpleNamespace(run_stage1=_printed_only)
    first = upload(client, sid, files=same).json()["submissionId"]
    client.post(f"/submissions/{first}/process", headers=auth("alex"))
    deps.pipeline = good
    again = upload(client, sid, files=same)
    assert again.status_code == 201
    second = again.json()["submissionId"]
    assert client.post(f"/submissions/{second}/process", headers=auth("alex")).json()["submission"]["status"] == "GRADED"
    dup = upload(client, sid, files=same)
    assert dup.status_code == 409 and dup.json()["submissionId"] == second  # graded now: open that one


def _process(client, sub):
    return client.post(f"/submissions/{sub}/process", headers=auth("alex"))


def _used(client, sid):
    return client.get(f"/students/{sid}/usage", headers=auth("alex")).json()["usedThisMonth"]


class _Down(FakePipeline):
    def run_stage2(self, *a, **k):
        raise TimeoutError("slow")


def test_failed_uploads_do_not_use_the_monthly_allowance(client, family, deps):
    deps.free_monthly_limit = 1
    sid, good = family["studentId"], deps.pipeline
    for pipeline in (SimpleNamespace(run_stage1=_printed_only), _Down()):
        deps.pipeline = pipeline
        for _ in range(2):
            r = upload(client, sid)
            assert r.status_code == 201
            _process(client, r.json()["submissionId"])
            _process(client, r.json()["submissionId"])  # failing twice gives one slot back, not two
            assert _used(client, sid) == 0
    deps.pipeline = good
    sub = upload(client, sid).json()["submissionId"]
    assert _process(client, sub).json()["submission"]["status"] == "GRADED"
    assert _used(client, sid) == 1
    assert upload(client, sid).status_code == 402
    assert [c["count"] for c in deps.store.query("usagecounters", "studentId", sid)] == [1]


def test_a_retry_that_works_counts_and_cannot_pass_the_cap(client, family, deps):
    deps.free_monthly_limit = 1
    sid, good = family["studentId"], deps.pipeline
    deps.pipeline = _Down()
    a = upload(client, sid).json()["submissionId"]
    assert _process(client, a).status_code == 502
    b = upload(client, sid).json()["submissionId"]
    assert _process(client, b).status_code == 502
    deps.pipeline = good
    assert _process(client, a).json()["submission"]["status"] == "GRADED"
    assert _used(client, sid) == 1
    assert _process(client, b).status_code == 402
    more = client.post(f"/submissions/{b}/photos", headers=auth("alex"), files=[("files", ("c.jpg", photo(), "image/jpeg"))])
    assert more.status_code == 402 and len(deps.store.get("submissions", b)["files"]) == 1
    assert _process(client, a).status_code == 200  # a finished one still opens


def test_a_graded_upload_keeps_its_slot_when_added_photos_fail(client, family, deps):
    deps.free_monthly_limit = 1
    sid = family["studentId"]
    sub = upload(client, sid).json()["submissionId"]
    _process(client, sub)
    deps.pipeline = SimpleNamespace(run_stage1=_printed_only)
    client.post(f"/submissions/{sub}/photos", headers=auth("alex"), files=[("files", ("c.jpg", photo(), "image/jpeg"))])
    assert _used(client, sid) == 1 and upload(client, sid).status_code == 402


def test_failures_from_before_the_change_are_given_back(client, family, deps):
    deps.free_monthly_limit = 1
    sid = family["studentId"]
    sub = upload(client, sid).json()["submissionId"]
    deps.store.put("submissions", sub, deps.store.get("submissions", sub) | {"status": "NEEDS_RETAKE", "failureCode": 201})
    assert _used(client, sid) == 0
    assert upload(client, sid).status_code == 201
    assert upload(client, sid).status_code == 402
