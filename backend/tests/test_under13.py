"""Sign-up asks students their age. Under 13, a parent must approve before anything works."""
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from birdbrains.api import GUARDIAN_DAYS, TERMS_VERSION

from conftest import auth, upload

BATCH = {"X-Batch-Token": "s3cret"}
KID = {"role": "student", "ageBand": "under13", "agreed": True, "name": "Robin", "course": "MPM2D"}


def sign_up(client, uid="robin", **change):
    return client.post("/me", json=KID | change, headers=auth(uid))


def parent(client, uid="pat"):
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth(uid))


def test_sign_up_needs_an_age_and_agreement(client):
    assert sign_up(client, ageBand=None).status_code == 422
    assert sign_up(client, ageBand="11").status_code == 422
    assert sign_up(client, agreed=False).status_code == 422
    assert client.post("/me", json={"role": "parent", "name": "Pat"}, headers=auth("pat")).status_code == 422
    assert client.get("/me", headers=auth("robin")).status_code == 403  # nothing was made


def test_13_and_over_need_no_approval(client):
    for uid, band in (("teen", "13to17"), ("adult", "18plus")):
        me = sign_up(client, uid, ageBand=band).json()
        assert me["needsGuardian"] is False
        assert upload(client, me["studentId"], uid=uid).status_code == 201


def test_under_13_is_locked_until_a_parent_agrees(client, deps):
    me = sign_up(client, attribution={"first": {"source": "x", "at": "2026-12-01T00:00:00Z"}}).json()
    sid, kid = me["studentId"], auth("robin")
    assert me["needsGuardian"] is True and me["linkCode"]
    assert "attribution" not in deps.store.get("users", "robin")
    assert client.get("/me", headers=kid).json()["needsGuardian"] is True
    assert upload(client, sid, uid="robin").status_code == 403
    for method, path in (("get", f"/students/{sid}/gradings"), ("get", f"/students/{sid}/saved"), ("get", "/me/classes"),
                         ("patch", "/me"), ("post", "/phone-uploads"), ("post", "/billing/checkout")):
        assert getattr(client, method)(path, headers=kid, **({} if method == "get" else {"json": {"name": "R"}})).status_code == 403, path
    # Signing up again does not change the answer.
    assert sign_up(client, ageBand="18plus").json()["needsGuardian"] is True

    parent(client)
    code = {"linkCode": me["linkCode"]}
    assert client.post("/me/children", json=code, headers=auth("pat")).status_code == 409
    assert client.get(f"/students/{sid}/gradings", headers=auth("pat")).status_code == 404  # still not linked
    r = client.post("/me/children", json=code | {"guardianConsent": True}, headers=auth("pat"))
    assert r.json()["childStudentIds"] == [sid]
    assert client.get("/me", headers=kid).json()["needsGuardian"] is False
    assert upload(client, sid, uid="robin").status_code == 201
    kept = deps.store.get("users", "robin")["guardianConsent"]
    assert kept["uid"] == "pat" and kept["version"] == TERMS_VERSION and kept["at"]


def test_a_child_or_teacher_cannot_approve(client):
    me = sign_up(client).json()
    body = {"linkCode": me["linkCode"], "guardianConsent": True}
    assert client.post("/me/children", json=body, headers=auth("robin")).status_code == 403
    client.post("/me", json={"role": "teacher", "agreed": True, "name": "T"}, headers=auth("t"))
    assert client.post("/me/children", json=body, headers=auth("t")).status_code == 403
    assert client.post("/teacher/students", json={"linkCode": me["linkCode"]}, headers=auth("t")).status_code == 409
    assert client.get("/me", headers=auth("robin")).json()["needsGuardian"] is True


def test_a_waiting_child_can_delete_the_account(client):
    sign_up(client)
    assert client.delete("/me", headers=auth("robin")).status_code == 204
    assert client.get("/me", headers=auth("robin")).status_code == 403


def test_accounts_nobody_approves_are_deleted(client, deps):
    old = (datetime.now(timezone.utc) - timedelta(days=GUARDIAN_DAYS + 1)).isoformat()
    for uid in ("late", "approved"):
        sign_up(client, uid)
        deps.store.put("users", uid, deps.store.get("users", uid) | {"createdAt": old})
    parent(client)
    client.post("/me/children", headers=auth("pat"),
                json={"linkCode": deps.store.get("users", "approved")["linkCode"], "guardianConsent": True})
    sign_up(client, "recent")
    assert client.post("/internal/batch/worksheets/submit", headers=BATCH).status_code == 200
    assert deps.store.get("users", "late") is None
    assert deps.store.get("users", "approved") and deps.store.get("users", "recent")


def test_terms_version_matches_the_page():
    page = (Path(__file__).resolve().parents[2] / "lib" / "terms.ts").read_text(encoding="utf-8")
    assert re.search(r"TERMS_VERSION = '([\d-]+)'", page)[1] == TERMS_VERSION
