"""Work kept in a binder without being checked (POST /students/{id}/saved)."""
import io
import zipfile

import pytest

from conftest import auth, photo, upload
from test_batches import PDF, deck


def docx() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", "<w/>")
    return buf.getvalue()


def save(client, sid, uid="alex", files=None, **data):
    files = files if files is not None else [("files", ("notes.pdf", PDF, "application/pdf"))]
    return client.post(f"/students/{sid}/saved", data=data, files=files, headers=auth(uid))


def test_saving_never_counts_and_works_when_checks_run_out(client, family, deps):
    deps.free_monthly_limit = 1
    sid = family["studentId"]
    assert upload(client, sid).status_code == 201
    assert upload(client, sid).status_code == 402
    for _ in range(12):
        assert save(client, sid, subject="english").status_code == 201
    assert client.get(f"/students/{sid}/usage", headers=auth("alex")).json()["usedThisMonth"] == 1
    assert len(client.get(f"/students/{sid}/saved", headers=auth("alex")).json()) == 12


def test_files_come_back_and_photos_are_scrubbed_first(client, family, deps):
    seen = []
    scrub = deps.scrubber.scrub
    deps.scrubber.scrub = lambda data, fmt: seen.append(fmt) or scrub(data, fmt)
    files = [("files", ("a.jpg", photo(400, 300), "image/jpeg")), ("files", ("n.docx", docx(), "x/y")),
             ("files", ("s.pptx", deck("Hi"), "x/y")), ("files", ("p.pdf", PDF, "x/y"))]
    r = save(client, family["studentId"], files=files, title=" Unit 3 notes ").json()
    assert r["title"] == "Unit 3 notes" and seen == ["JPEG"]
    assert [f["mimeType"].split("/")[0] for f in r["files"]] == ["image", "application", "application", "application"]
    got = client.get(f"/saved/{r['savedId']}/files/3", headers=auth("jordan"))
    assert got.content == PDF and got.headers["x-content-type-options"] == "nosniff"
    assert client.get(f"/saved/{r['savedId']}/files/4", headers=auth("alex")).status_code == 404


@pytest.mark.parametrize("data", [b"<html><script>", b"MZ\x90", b"PK\x03\x04nope"])
def test_other_file_types_are_refused(client, family, data):
    r = save(client, family["studentId"], files=[("files", ("x.pdf", data, "application/pdf"))])
    assert (r.status_code, r.json()["code"]) == (422, 105)


def test_rename_move_delete(client, family, deps):
    sid = family["studentId"]
    r = save(client, sid).json()
    assert (r["title"], r["course"]) == ("notes", "MPM2D")
    url = f"/saved/{r['savedId']}"
    moved = client.patch(url, json={"title": "Essay", "subject": "english"}, headers=auth("alex")).json()
    assert moved["title"] == "Essay" and moved["course"].endswith("g10.english")
    assert client.patch(url, json={"subject": "nope"}, headers=auth("alex")).status_code == 422
    assert client.delete(url, headers=auth("alex")).status_code == 204
    assert client.get(f"/students/{sid}/saved", headers=auth("alex")).json() == []
    with pytest.raises(FileNotFoundError):
        deps.storage.read_bytes(f"binders/{sid}/saved/{r['savedId']}/0.pdf")


def test_strangers_see_nothing(client, family):
    sid = family["studentId"]
    url = f"/saved/{save(client, sid).json()['savedId']}"
    assert save(client, sid, uid="stranger").status_code == 404
    assert client.get(f"/students/{sid}/saved", headers=auth("stranger")).status_code == 404
    assert client.get(f"{url}/files/0", headers=auth("stranger")).status_code == 404
    assert client.patch(url, json={"title": "x"}, headers=auth("stranger")).status_code == 404
    assert client.delete(url, headers=auth("stranger")).status_code == 404


def test_delete_my_data_removes_saved_work(client, family, deps):
    sid = family["studentId"]
    r = save(client, sid).json()
    assert client.delete(f"/students/{sid}", headers=auth("jordan")).status_code == 204
    assert deps.store.get("savedwork", r["savedId"]) is None
    with pytest.raises(FileNotFoundError):
        deps.storage.read_bytes(f"binders/{sid}/saved/{r['savedId']}/0.pdf")


def test_checked_photos_are_kept_and_can_be_deleted(client, family, deps):
    """Family uploads go outside submissions/, the folder the bucket empties after 90 days."""
    sid = family["studentId"]
    sub = upload(client, sid).json()["submissionId"]
    path = deps.store.get("submissions", sub)["files"][0]["path"]
    assert path.startswith(f"binders/{sid}/")
    url = f"/submissions/{sub}/files"
    assert client.delete(url, headers=auth("alex")).status_code == 409  # not checked yet
    grading = client.post(f"/submissions/{sub}/process", headers=auth("alex")).json()["grading"]
    assert client.delete(url, headers=auth("stranger")).status_code == 404
    assert client.delete(url, headers=auth("alex")).status_code == 204
    with pytest.raises(FileNotFoundError):
        deps.storage.read_bytes(path)
    assert client.get(f"/gradings/{grading['gradingId']}", headers=auth("alex")).status_code == 200


def test_older_checked_work_can_be_read(client, family, deps):
    sid = family["studentId"]
    sub = upload(client, sid).json()["submissionId"]
    g = client.post(f"/submissions/{sub}/process", headers=auth("alex")).json()["grading"]
    row = deps.store.get("gradings", g["gradingId"])
    for i in range(54):
        deps.store.put("gradings", f"grd_old{i}", row | {"gradingId": f"grd_old{i}", "gradedAt": f"2025-01-01T00:00:{i:02d}+00:00"})
    first, rest = (client.get(f"/students/{sid}/gradings?skip={n}", headers=auth("alex")).json() for n in (0, 50))
    assert (len(first), len(rest)) == (50, 5) and first[0]["gradingId"] == g["gradingId"]
    assert len({x["gradingId"] for x in first + rest}) == 55


def later(monkeypatch, days):
    """Move the API's clock forward."""
    from datetime import datetime, timedelta

    from birdbrains import api

    class Later(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime.now(tz) + timedelta(days=days)

    monkeypatch.setattr(api, "datetime", Later)


NIGHTLY = {"X-Batch-Token": "test-batch-token"}


def nightly(client, deps):
    deps.batch_token = NIGHTLY["X-Batch-Token"]
    assert client.post("/internal/batch/worksheets/submit", headers=NIGHTLY).status_code == 200


def test_saved_work_goes_on_the_date_the_family_chose(client, family, deps, monkeypatch):
    sid, me = family["studentId"], auth("alex")
    short = save(client, sid, keepDays=30).json()
    kept = save(client, sid).json()
    assert short["deleteOn"] and kept["deleteOn"] is None
    assert save(client, sid, keepDays=31).status_code == 422
    later(monkeypatch, 29)
    nightly(client, deps)
    assert client.get(f"/saved/{short['savedId']}/files/0", headers=me).status_code == 200
    later(monkeypatch, 31)
    # Hidden the moment the date passes, and really deleted that night.
    assert [w["savedId"] for w in client.get(f"/students/{sid}/saved", headers=me).json()] == [kept["savedId"]]
    assert client.get(f"/saved/{short['savedId']}/files/0", headers=me).status_code == 404
    nightly(client, deps)
    assert deps.store.get("savedwork", short["savedId"]) is None
    with pytest.raises(Exception):
        deps.storage.read_bytes(f"binders/{sid}/saved/{short['savedId']}/0.pdf")
    assert client.get(f"/saved/{kept['savedId']}/files/0", headers=me).status_code == 200


def test_the_length_can_be_changed(client, family, deps, monkeypatch):
    sid, me = family["studentId"], auth("alex")
    w = save(client, sid, keepDays=30).json()
    assert client.patch(f"/saved/{w['savedId']}", json={"title": "New"}, headers=me).json()["deleteOn"] == w["deleteOn"]
    assert client.patch(f"/saved/{w['savedId']}", json={"keepDays": 7}, headers=me).status_code == 422
    assert client.patch(f"/saved/{w['savedId']}", json={"keepDays": 0}, headers=me).json()["deleteOn"] is None
    later(monkeypatch, 400)
    nightly(client, deps)
    assert client.get(f"/saved/{w['savedId']}/files/0", headers=me).status_code == 200


def test_blur_can_be_turned_off_for_saved_photos_only(client, family, deps):
    from PIL import Image

    seen = []
    scrub = deps.scrubber.scrub
    deps.scrubber.scrub = lambda data, fmt: seen.append(fmt) or scrub(data, fmt)
    img, buf, exif = Image.new("RGB", (400, 300), "white"), io.BytesIO(), Image.Exif()
    exif[0x010F] = "SecretPhone"
    img.save(buf, "JPEG", exif=exif)
    w = save(client, family["studentId"], blurNames="false", files=[("files", ("a.jpg", buf.getvalue(), "image/jpeg"))]).json()
    assert seen == []
    got = client.get(f"/saved/{w['savedId']}/files/0", headers=auth("alex")).content
    assert b"SecretPhone" in buf.getvalue() and b"SecretPhone" not in got
    assert upload(client, family["studentId"]).status_code == 201 and seen


def test_photos_of_checked_work_can_have_a_date(client, family, deps, monkeypatch):
    sid, me = family["studentId"], auth("alex")
    sub = upload(client, sid).json()["submissionId"]
    assert client.patch(f"/submissions/{sub}/files", json={"keepDays": 30}, headers=me).status_code == 409
    client.post(f"/submissions/{sub}/process", headers=me)
    got = client.get(f"/submissions/{sub}", headers=me).json()
    assert got["canKeep"] and got["deleteOn"] is None
    assert client.patch(f"/submissions/{sub}/files", json={"keepDays": 30}, headers=auth("stranger")).status_code in (403, 404)
    assert client.patch(f"/submissions/{sub}/files", json={"keepDays": 30}, headers=me).json()["deleteOn"]
    later(monkeypatch, 31)
    assert client.get(f"/submissions/{sub}", headers=me).json()["fileUrls"] == []
    assert client.get(f"/submissions/{sub}/files/0", headers=me).status_code == 410
    nightly(client, deps)
    assert deps.store.get("submissions", sub)["files"] == []
    assert len(client.get(f"/students/{sid}/gradings", headers=me).json()) == 1
