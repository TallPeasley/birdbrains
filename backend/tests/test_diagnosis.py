"""Diagnosis mode: forms, scoring in code, hand scores, and who can see what."""
import json

import pytest
from conftest import auth, photo
from test_testers import make_tester

from birdbrains import diagnosis as dg

GENERIC = "generic-writing"


def form(**changes):
    return {"id": "tiny", "version": 1, "name": "Tiny",
            "areas": [{"id": "a", "name": "A", "next_step": "Do A."}, {"id": "b", "name": "B", "next_step": "Do B."}],
            "items": [
                {"id": "a1", "area": "a", "name": "A1", "look_for": "x",
                 "levels": [{"score": 0, "label": "no"}, {"score": 2, "label": "yes"}]},
                {"id": "b1", "area": "b", "name": "B1", "look_for": "x", "method": "count",
                 "levels": [{"score": 0, "label": "many", "max_percent": 100}, {"score": 1, "label": "some", "max_percent": 10},
                            {"score": 2, "label": "none", "max_percent": 0}]}],
            "bands": [{"id": "low", "name": "Low", "min_percent": 0}, {"id": "high", "name": "High", "min_percent": 80}],
            "patterns": [{"when": {"a": "high", "b": "low"}, "says": "A ahead of B."}]} | changes


def reading(*ratings, text="the cat sat"):
    return dg.Reading(readable=True, text=text, ratings=[dg.Rating(**r) for r in ratings])


def test_the_built_in_form_is_valid_and_makes_no_medical_claim():
    generic = dg.builtin_forms()[GENERIC]
    text = generic.model_dump_json().lower()
    for word in ("dyslexia", "dysgraphia", "adhd", "disorder", "disability", "diane", "alphabetter", "hidden genius"):
        assert word not in text
    assert not generic.allowed_uids


@pytest.mark.parametrize("change", [
    {"bands": [{"id": "high", "name": "High", "min_percent": 80}]},
    {"patterns": [{"when": {"zzz": "low"}, "says": "?"}]},
    {"areas": [{"id": "a", "name": "A"}]},
    {"areas": form()["areas"] + [{"id": "c", "name": "C"}]},
    {"items": form()["items"] + [form()["items"][0]]},
])
def test_a_form_that_does_not_fit_together_is_refused(change):
    with pytest.raises(ValueError):
        dg.DiagnosisForm.model_validate(form(**change))


@pytest.mark.parametrize("found,out_of,score", [(0, 50, 2), (5, 50, 1), (6, 50, 0), (90, 50, 0), (3, 0, None), (3, None, None)])
def test_counts_become_scores_in_code(found, out_of, score):
    f = dg.DiagnosisForm.model_validate(form())
    # The model's own score for a count item is ignored: what it listed is counted.
    out = dg.score_item(f.items[1], dg.Rating(item_id="b1", score=2, evidence=["cat"] * found, out_of=out_of), "the cat sat")
    assert out["score"] == score and out["check"] is (score is None)


def test_words_are_counted_from_the_page_and_made_up_mistakes_dont_count():
    spelling = next(i for i in dg.builtin_forms()[GENERIC].items if i.id == "spelling_accuracy")
    out = dg.score_item(spelling, dg.Rating(item_id="x", out_of=999, evidence=["calld", "elefant"]), "my dog is calld Max he is ok")
    assert (out["count"], out["outOf"], out["evidence"], out["check"]) == (1, 8, ["calld"], True)


def test_start_band_and_pattern():
    f = dg.DiagnosisForm.model_validate(form())
    out = dg.score_reading(f, reading({"item_id": "a1", "score": 2}, {"item_id": "b1", "evidence": ["cat"] * 9, "out_of": 10}))
    assert [a["bandId"] for a in out["areas"]] == ["high", "low"]
    assert out["start"] == {"areaId": "b", "name": "B", "nextStep": "Do B."}
    assert out["patterns"] == ["A ahead of B."]
    strong = dg.score_reading(f, reading({"item_id": "a1", "score": 2}, {"item_id": "b1", "out_of": 10}))
    assert strong["start"] is None and strong["patterns"] == []
    both = dg.score_reading(f, reading({"item_id": "a1", "score": 0}, {"item_id": "b1", "evidence": ["cat"] * 9, "out_of": 10}))
    assert both["start"]["areaId"] == "a"  # a tie goes to the area taught first


def test_missing_off_scale_and_invented_ratings_are_flagged_not_trusted():
    f = dg.DiagnosisForm.model_validate(form())
    out = dg.score_reading(f, reading({"item_id": "a1", "score": 1}))
    assert [(i["score"], i["check"]) for i in out["items"]] == [(None, True), (None, True)]
    assert out["areas"][0]["bandName"] == "Not enough to tell" and out["start"] is None
    item = dg.score_item(f.items[0], dg.Rating(item_id="a1", score=2, evidence=["The  CAT", "a dog"]), "the cat\nsat")
    assert item["evidence"] == ["The  CAT"] and item["check"] is True
    fine = dg.score_item(f.items[0], dg.Rating(item_id="a1", score=2, evidence=["cat ... mat."]), "the cat\nsat on a mat")
    assert fine["evidence"] and fine["check"] is False
    cant = dg.score_item(f.items[0], dg.Rating(item_id="a1", can_judge=False), "the cat")
    assert cant["score"] is None and cant["check"] is False


# ---------------------------------------------------------------------------- API
@pytest.fixture
def tester(client, family):
    make_tester(client, uid="alex")
    return family["studentId"]


def send(client, sid, uid="alex", form_id=GENERIC, data=None, **extra):
    return client.post("/diagnosis", data={"studentId": sid, "formId": form_id, **extra},
                       files=[("files", ("p.jpg", data or photo(), "image/jpeg"))], headers=auth(uid))


def test_only_testing_accounts_see_it(client, family):
    sid = family["studentId"]
    assert client.get("/diagnosis/forms").status_code == 401
    assert client.get("/diagnosis/forms", headers=auth("alex")).status_code == 404
    assert client.get(f"/students/{sid}/diagnosis", headers=auth("alex")).status_code == 404
    assert send(client, sid).status_code == 404
    make_tester(client, uid="stranger")
    assert send(client, sid, uid="stranger").status_code == 404


def test_check_hand_scores_and_agreement(client, tester, deps):
    r = send(client, tester, label=" Page 1 ")
    assert r.status_code == 201, r.text
    check = r.json()
    assert check["label"] == "Page 1" and check["start"]["areaId"] == "spelling" and "cost" not in check
    assert check["patterns"]
    url = f"/diagnosis/{check['checkId']}/hand-scores"
    mine = {i["id"]: i["score"] for i in check["items"] if i["score"] is not None}
    first = next(iter(mine))
    mine[first] -= 1
    assert client.put(url, json={"scores": mine}, headers=auth("alex")).json()["items"] == check["items"]
    for bad in ({first: 99}, {"nope": 1}, {first: -1}):
        assert client.put(url, json={"scores": bad}, headers=auth("alex")).status_code == 422
    listed = client.get(f"/students/{tester}/diagnosis", headers=auth("alex")).json()
    [a] = listed["agreement"]
    assert (a["pages"], a["compared"], a["same"], a["withinOne"], a["higher"]) == (1, len(mine), len(mine) - 1, len(mine), 1)
    assert client.delete(f"/diagnosis/{check['checkId']}", headers=auth("alex")).status_code == 204
    assert client.get(f"/students/{tester}/diagnosis", headers=auth("alex")).json() == {"checks": [], "agreement": []}
    assert deps.storage.delete_prefix(f"submissions/{tester}") == 0


def test_private_form_is_seen_only_by_its_accounts(client, tester, deps):
    make_tester(client, uid="jordan")
    private = form(id="private-one", allowed_uids=["alex"])
    deps.storage.write_text("diagnosis-forms/private-one.json", json.dumps(private))
    deps.storage.write_text("diagnosis-forms/broken.json", "{")
    deps.storage.write_text("diagnosis-forms/imposter.json", json.dumps(form(id=GENERIC, name="Imposter", allowed_uids=["alex"])))
    names = lambda uid: [f["name"] for f in client.get("/diagnosis/forms", headers=auth(uid)).json()]  # noqa: E731
    assert names("alex") == ["Generic writing check", "Tiny"] and names("jordan") == ["Generic writing check"]
    check = send(client, tester, form_id="private-one").json()
    assert check["formId"] == "private-one"
    # Jordan is Alex's parent and may see Alex's work, but not this form or its results.
    assert send(client, tester, uid="jordan", form_id="private-one").status_code == 404
    assert client.get(f"/students/{tester}/diagnosis", headers=auth("jordan")).json()["checks"] == []
    assert client.delete(f"/diagnosis/{check['checkId']}", headers=auth("jordan")).status_code == 404


def test_a_failed_or_unreadable_page_keeps_nothing(client, tester, deps, capsys):
    class Broken:
        def read(self, form, images, meter=None):
            raise ValueError("secret form text")

    class Blank:
        def read(self, form, images, meter=None):
            return dg.Reading(readable=False, unreadable_reason="BLANK_PAGE")

    for reader, status, code in ((Broken(), 502, 504), (Blank(), 422, 202)):
        deps.diagnosis = reader
        r = send(client, tester)
        assert (r.status_code, r.json()["code"]) == (status, code)
    assert "secret form text" not in capsys.readouterr().out
    assert deps.store.query("diagnosischecks", "studentId", tester) == []
    assert deps.storage.delete_prefix(f"submissions/{tester}") == 0


def test_deleting_the_student_deletes_their_checks(client, tester, deps):
    send(client, tester)
    assert client.delete(f"/students/{tester}", headers=auth("alex")).status_code == 204
    assert deps.store.query("diagnosischecks", "studentId", tester) == []
