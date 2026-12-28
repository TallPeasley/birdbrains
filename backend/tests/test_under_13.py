"""Under-13s need a parent: no sign-up of their own, and a child a parent adds and manages."""
from datetime import datetime, timezone

import pytest

from birdbrains.api import under_13

from conftest import auth

NEW = {"name": "Mia", "course": "on.g4.math", "consent": True}


def month(years_ago, shift=0):
    now = datetime.now(timezone.utc)
    n = (now.year - years_ago) * 12 + now.month - 1 + shift
    return f"{n // 12}-{n % 12 + 1:02d}"


@pytest.mark.parametrize("born,young", [(month(9), True), (month(13), True), (month(13, 1), True), (month(13, -1), False), (month(16), False)])
def test_age_by_month(born, young):
    assert under_13(born) is young


def test_a_child_cannot_sign_up_alone(client, deps, monkeypatch):
    gone = []
    monkeypatch.setattr(deps.auth, "delete_user", gone.append)
    r = client.post("/me", json={"role": "student", "agreed": True, "name": "Mia", "birthMonth": month(9)}, headers=auth("mia"))
    assert (r.status_code, r.json()["detail"]) == (403, "PARENT_REQUIRED")
    assert gone == ["mia"] and deps.store.get("users", "mia") is None
    assert client.post("/me", json={"role": "student", "agreed": True, "name": "Mia"}, headers=auth("mia")).status_code == 422
    r = client.post("/me", json={"role": "student", "agreed": True, "name": "Teo", "birthMonth": month(15)}, headers=auth("teo"))
    assert r.status_code == 200 and "birthMonth" not in deps.store.get("users", "teo")


def test_a_parent_adds_and_manages_a_child(client, deps):
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth("pat"))
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Stranger"}, headers=auth("stranger"))
    assert client.post("/me/children/new", json=NEW | {"consent": False}, headers=auth("pat")).status_code == 422
    assert client.post("/me/children/new", json=NEW, headers=auth("alex")).status_code == 403  # students can't

    me = client.post("/me/children/new", json=NEW, headers=auth("pat")).json()
    sid = me["childStudentIds"][0]
    assert me["children"] == [{"studentId": sid, "name": "Mia", "course": "on.g4.math", "managed": True}]
    record = deps.store.query("users", "studentId", sid)[0]
    assert record["consent"]["by"] == "pat" and record["consent"]["version"]
    assert client.get(f"/students/{sid}/usage", headers=auth("pat")).status_code == 200
    assert client.get(f"/students/{sid}/usage", headers=auth("stranger")).status_code == 404

    change = {"name": "Mia K", "course": "on.g5.math"}
    assert client.patch(f"/me/children/{sid}", json=change, headers=auth("stranger")).status_code == 404
    assert client.patch(f"/me/children/{sid}", json=change, headers=auth("pat")).json()["children"][0]["course"] == "on.g5.math"

    assert client.delete("/me", headers=auth("pat")).status_code == 204  # takes the child with it
    assert deps.store.query("users", "studentId", sid) == []


def test_deleting_one_child_and_the_limit(client):
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth("pat"))
    for _ in range(10):
        me = client.post("/me/children/new", json=NEW, headers=auth("pat")).json()
    assert client.post("/me/children/new", json=NEW, headers=auth("pat")).status_code == 409
    assert client.delete(f"/students/{me['childStudentIds'][0]}", headers=auth("pat")).status_code == 204
    assert len(client.get("/me", headers=auth("pat")).json()["childStudentIds"]) == 9


