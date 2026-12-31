"""Free months of Premium started with a code (offers.py)."""
from datetime import datetime, timedelta, timezone

from conftest import auth

ADMIN = {"X-Batch-Token": "s3cret"}


def make(client, **body):
    r = client.post("/internal/offers", json={"source": "instagram"} | body, headers=ADMIN)
    assert r.status_code == 201, r.text
    return r.json()


def start(client, uid, code="IGFREE"):
    return client.post("/me/free-month", json={"code": code}, headers=auth(uid))


def end_month(deps, uid, days_ago=1):
    user = deps.store.get("users", uid)
    user["freeMonth"]["endsAt"] = (datetime.now(timezone.utc) - timedelta(days=days_ago)).isoformat()
    deps.store.put("users", uid, user)


def plan(client, student_id, uid):
    return client.get(f"/students/{student_id}/usage", headers=auth(uid)).json()["plan"]


def test_a_month_of_premium_that_ends_by_itself(client, family, deps):
    make(client, code="IGFREE", maxUses=5)
    sid = family["studentId"]
    assert client.get("/offers/ig-free").json() == {"status": "open", "plan": "premium", "days": 30}
    me = start(client, "alex", " igfree ").json()
    assert me["plan"] == "premium" and me["freeMonth"]["active"] and not me["hasBilling"]
    left = datetime.fromisoformat(me["freeMonth"]["endsAt"]) - datetime.now(timezone.utc)
    assert timedelta(days=29, hours=23) < left <= timedelta(days=30)
    usage = client.get(f"/students/{sid}/usage", headers=auth("alex")).json()
    assert usage["plan"] == "premium" and usage["monthlyLimit"] is None
    assert deps.store.get("users", "alex")["plan"] == "free"  # the stored plan is what Stripe sets
    end_month(deps, "alex")
    me = client.get("/me", headers=auth("alex")).json()
    assert me["plan"] == "free" and me["freeMonth"]["active"] is False
    assert client.get(f"/students/{sid}/usage", headers=auth("alex")).json()["monthlyLimit"] == deps.free_monthly_limit
    assert start(client, "alex").json()["detail"] == "FREE_MONTH_USED"  # once per account, even after it ended


def test_a_parents_month_covers_the_child(client, family):
    make(client, code="IGFREE", maxUses=5)
    assert start(client, "jordan").status_code == 200
    assert plan(client, family["studentId"], "alex") == "premium"
    assert start(client, "alex").json()["detail"] == "ALREADY_COVERED"
    assert client.get("/internal/offers", headers=ADMIN).json()[0]["uses"] == 1  # a refusal uses nothing up


def test_codes_run_out_stop_and_can_be_wrong(client, family):
    make(client, code="IGFREE", maxUses=1)
    assert start(client, "stranger").status_code == 200
    r = start(client, "alex")
    assert (r.status_code, r.json()["detail"]) == (410, "CODE_ENDED")
    assert client.get("/offers/IGFREE").json()["status"] == "ended"
    client.patch("/internal/offers/IGFREE", json={"maxUses": 2, "active": False}, headers=ADMIN)
    assert start(client, "alex").json()["detail"] == "CODE_ENDED"
    assert client.get("/me", headers=auth("stranger")).json()["plan"] == "premium"  # a started month goes on
    client.patch("/internal/offers/IGFREE", json={"active": True}, headers=ADMIN)
    assert start(client, "alex").status_code == 200
    for wrong in ("NOPE", "---"):
        assert start(client, "jordan", wrong).json()["detail"] in ("CODE_UNKNOWN", "ALREADY_COVERED")
        assert client.get(f"/offers/{wrong}").json()["status"] == "unknown"


def test_personal_codes_work_once(client, family):
    codes = [o["code"] for o in make(client, count=3)]
    assert len(set(codes)) == 3
    assert start(client, "stranger", codes[0]).status_code == 200
    assert start(client, "alex", codes[0]).status_code == 410
    assert start(client, "alex", codes[1]).status_code == 200


def test_only_the_batch_token_makes_codes(client, family):
    assert client.post("/internal/offers", json={"source": "x", "code": "MINE1"}, headers=auth("alex")).status_code == 401
    assert client.get("/internal/offers").status_code == 401
    assert client.patch("/internal/offers/IGFREE", json={"active": True}).status_code == 401
    make(client, code="IGFREE", maxUses=1)
    assert client.post("/internal/offers", json={"source": "x", "code": "IGFREE"}, headers=ADMIN).status_code == 409
    client.patch("/me", json={"name": "Alex", "freeMonth": {"endsAt": "2099-01-01"}}, headers=auth("alex"))
    assert client.get("/me", headers=auth("alex")).json()["plan"] == "free"


def test_can_subscribe_during_a_free_month(client, family, deps):
    class Billing:
        def checkout_url(self, *args, **kwargs):
            return "https://checkout.test"

    deps.billing = Billing()
    make(client, code="IGFREE", maxUses=5)
    start(client, "alex")
    assert client.post("/billing/checkout", json={"plan": "premium"}, headers=auth("alex")).json() == {"url": "https://checkout.test"}
    user = deps.store.get("users", "alex") | {"plan": "premium", "stripeCustomerId": "cus_1"}
    deps.store.put("users", "alex", user)
    end_month(deps, "alex")
    me = client.get("/me", headers=auth("alex")).json()
    assert me["plan"] == "premium" and me["freeMonth"]["paid"] is True
    offer = client.get("/internal/offers", headers=ADMIN).json()[0]
    assert (offer["uses"], offer["running"], offer["paid"]) == (1, 0, 1)
