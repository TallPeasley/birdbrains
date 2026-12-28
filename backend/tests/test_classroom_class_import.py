import io

import pytest
from PIL import Image

from birdbrains import classroom as classroom_module
from birdbrains.classroom import PDF_TYPE, GoogleSession
from birdbrains.photo_prep import pdf_pages
from conftest import auth, photo
from test_billing_classroom import TOKEN, FakeClassroom


def make_pdf(pages=1):
    imgs = [Image.open(io.BytesIO(photo())) for _ in range(pages)]
    buf = io.BytesIO()
    imgs[0].save(buf, "PDF", save_all=True, append_images=imgs[1:])
    return buf.getvalue()


@pytest.fixture
def google(client, deps):
    deps.classroom = FakeClassroom()
    for uid in ("rivera", "lee"):
        client.post("/me", json={"role": "teacher", "agreed": True, "name": uid}, headers=auth(uid))
        client.post(f"/internal/users/{uid}/plan", json={"plan": "max"}, headers=TOKEN)
        client.post("/classroom/beta", json={"googleEmail": f"{uid}@school.test"}, headers=auth(uid))
        client.post("/internal/classroom-beta", json={"uid": uid, "status": "approved"}, headers=TOKEN)
        deps.store.put("googletokens", uid, {"uid": uid, "refreshToken": "refresh-1"})
    return deps.classroom


def import_class(client, course_id="c1"):
    return client.post(f"/classroom/courses/{course_id}/import", json={"course": "MPM2D"}, headers=auth("rivera"))


def import_work(client):
    return client.post("/classroom/courses/c1/coursework/w1/import",
                       json={"course": "MPM2D", "unitTopic": "Quadratics"}, headers=auth("rivera")).json()


def test_whole_class(client, deps, google):
    got = import_class(client).json()
    assert got["name"] == "MPM2D-01" and [w["id"] for w in got["work"]] == ["w1"]
    grades = {s["name"]: (s["grades"][0]["state"], s["grades"][0]["assignedGrade"]) for s in got["students"]}
    assert grades == {"Ana Silva": ("TURNED_IN", None), "Ben Okoro": ("RETURNED", 17),
                      "Cy Tran": ("CREATED", None), "Di Wu": ("TURNED_IN", None)}
    roster = client.get("/teacher/students", headers=auth("rivera")).json()
    assert [s["name"] for s in roster] == ["Ana Silva", "Ben Okoro", "Cy Tran", "Di Wu"]
    # Hand-ins join the same students, and importing again makes no second copy.
    ids = {s["studentId"] for s in roster}
    assert {i["studentId"] for i in import_work(client)["imported"]} <= ids
    import_class(client)
    assert {s["studentId"] for s in client.get("/teacher/students", headers=auth("rivera")).json()} == ids
    assert len(client.get("/classroom/classes", headers=auth("rivera")).json()) == 1
    # Nobody else sees it, and only the teacher's own classes can be imported.
    assert client.get("/classroom/classes", headers=auth("lee")).json() == []
    assert import_class(client, "someone-elses").status_code == 404


def test_students_who_left(client, deps, google):
    import_class(client)
    import_work(client)  # Ana and Ben now have work in Quark
    google.student_names = lambda course_id: {"g_di": "Di Wu"}
    assert [s["name"] for s in import_class(client).json()["students"]] == ["Di Wu"]
    # Cy had no work and goes; Ana and Ben keep their uploads and their place on the list.
    names = [s["name"] for s in client.get("/teacher/students", headers=auth("rivera")).json()]
    assert names == ["Ana Silva", "Ben Okoro", "Di Wu"]


def test_disconnect_deletes_grades_and_keeps_students(client, deps, google):
    import_class(client)
    assert client.delete("/classroom", headers=auth("rivera")).status_code == 204
    assert deps.store.query("classroomgrades", "teacherUid", "rivera") == []
    assert client.get("/classroom/classes", headers=auth("rivera")).json() == []
    assert len(client.get("/teacher/students", headers=auth("rivera")).json()) == 4


def test_deleting_the_teacher_deletes_the_class(client, deps, google):
    import_class(client)
    client.delete("/me", headers=auth("rivera"))
    for collection in ("classroomclasses", "classroomgrades", "rosters"):
        assert deps.store.query(collection, "teacherUid", "rivera") == []


def test_pdf_hand_ins(client, deps, google):
    files = {"f_ana": make_pdf(2), "f_ben": make_pdf(8), "f_pdf": b"%PDF-broken"}
    google.download = lambda file_id: (files[file_id], PDF_TYPE)
    res = import_work(client)
    pages = {i["studentName"]: len(deps.store.get("submissions", i["submissionId"])["files"]) for i in res["imported"]}
    assert pages == {"Ana Silva": 2, "Ben Okoro": 6}
    assert res["partial"] == [{"studentName": "Ben Okoro", "reason": "only the first 6 pages were read"}]
    assert {"studentName": "Di Wu", "reason": "No photo or PDF attached"} in res["skipped"]
    assert {s["reason"] for s in import_work(client)["skipped"]} >= {"Already imported"}


def test_pdf_pages():
    pages, total = pdf_pages(make_pdf(3), 2)
    assert len(pages) == 2 and total == 3
    with Image.open(io.BytesIO(pages[0])) as img:
        assert img.format == "JPEG" and min(img.size) >= 1080
    with pytest.raises(ValueError):
        pdf_pages(b"not a pdf", 2)


def test_google_responses_are_read(monkeypatch):
    import json

    pages = [{"studentSubmissions": [{"userId": "u", "courseWorkId": "w", "state": "RETURNED", "assignedGrade": 0, "late": True}],
              "nextPageToken": "n"},
             {"studentSubmissions": [{"userId": "v", "courseWorkId": "w", "state": "CREATED"}]}]
    seen = []

    def call(req, limit=None):
        seen.append(req.full_url)
        return json.dumps(pages[len(seen) - 1]).encode()

    monkeypatch.setattr(classroom_module, "_call", call)
    assert GoogleSession("t").class_grades("c") == [
        {"userId": "u", "workId": "w", "state": "RETURNED", "assignedGrade": 0, "late": True},
        {"userId": "v", "workId": "w", "state": "CREATED", "assignedGrade": None, "late": False}]
    assert "/courses/c/courseWork/-/studentSubmissions" in seen[0] and "pageToken=n" in seen[1]
