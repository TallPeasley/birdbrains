"""Where visitors and accounts come from (attribution.py and its routes)."""
from datetime import datetime, timezone

import pytest

from birdbrains import attribution as A

from conftest import auth

KEY = {"X-Growth-Key": "g-key"}


@pytest.fixture
def growth(deps):
    deps.growth_key = "g-key"
    return deps


@pytest.mark.parametrize("touch, expected", [
    (None, "Direct"),
    ({}, "Direct"),
    ({"ref": "ABC1234", "source": "google", "medium": "cpc"}, "Referral code"),
    ({"source": "google", "medium": "cpc"}, "Paid"),
    ({"clickIds": ["gclid"]}, "Paid"),
    ({"source": "newsletter", "medium": "email"}, "Email"),
    ({"source": "instagram"}, "Social"),
    ({"referrerHost": "l.facebook.com"}, "Social"),
    ({"referrerHost": "www.google.com"}, "Organic search"),
    ({"referrerHost": "schoolboard.example.ca"}, "Referral link"),
    ({"source": "flyer", "campaign": "fall"}, "Campaign"),
])
def test_channel(touch, expected):
    assert A.channel(touch) == expected


def test_signup_keeps_touches_and_referrer(client, growth):
    inviter = client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth("pat")).json()
    code = inviter["referralCode"]
    assert code and client.get("/me", headers=auth("pat")).json()["referralCode"] == code

    body = {"role": "student", "agreed": True, "birthMonth": "2008-05", "name": "Sam", "course": "ccss.g8.math", "attribution": {
        "first": {"source": "instagram", "medium": "social", "campaign": "back-to-school",
                  "landingPath": "/", "at": "2026-11-01T10:00:00Z"},
        "last": {"ref": code, "landingPath": "/plans"}}}
    r = client.post("/me", json=body, headers=auth("sam"))
    assert r.status_code in (200, 201), r.text
    stored = growth.store.get("users", "sam")
    assert stored["attribution"]["channel"] == "Social"  # credited to the first touch
    assert stored["attribution"]["first"]["campaign"] == "back-to-school"
    assert stored["referredBy"] == "pat"


def test_bad_touch_values_are_refused(client):
    body = {"role": "parent", "agreed": True, "name": "X", "attribution": {"first": {"ref": "<script>"}}}
    assert client.post("/me", json=body, headers=auth("x")).status_code == 422


def test_visits_are_anonymous_and_once_a_day(client, growth):
    touch = {"source": "google", "medium": "cpc", "campaign": "launch", "landingPath": "/"}
    for _ in range(3):
        assert client.post("/attribution/visit", json={"visitorId": "v_" + "a" * 16, "touch": touch}).status_code == 204
    client.post("/attribution/visit", json={"visitorId": "v_" + "b" * 16, "touch": {"referrerHost": "www.bing.com"}})
    visits = growth.store.query_since("visits", "at", "2000-01-01")
    assert len(visits) == 2 and {v["channel"] for v in visits} == {"Paid", "Organic search"}
    assert all("ip" not in v and "userAgent" not in v for v in visits)
    assert client.post("/attribution/visit", json={"visitorId": "nope", "touch": {}}).status_code == 422
    # No visitor id means no consent, so the visit is refused and nothing is stored.
    assert client.post("/attribution/visit", json={"touch": {"landingPath": "/"}}).status_code == 422
    assert len(growth.store.query_since("visits", "at", "2000-01-01")) == 2


def test_dashboard_needs_the_growth_key(client, deps):
    assert client.get("/internal/attribution").status_code == 503  # not configured
    deps.growth_key = "g-key"
    assert client.get("/internal/attribution").status_code == 401
    assert client.get("/internal/attribution", headers={"X-Growth-Key": "wrong"}).status_code == 401
    # A signed-in user's token is not enough.
    assert client.get("/internal/attribution", headers=auth("someone")).status_code == 401


def test_dashboard_summary(client, growth):
    client.post("/attribution/visit", json={"visitorId": "v_" + "c" * 16,
                                            "touch": {"source": "google", "medium": "cpc", "campaign": "launch"}})
    client.post("/attribution/visit", json={"visitorId": "v_" + "d" * 16, "touch": {}})
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Ann", "attribution": {
        "first": {"source": "google", "medium": "cpc", "campaign": "launch"}}}, headers=auth("ann"))
    client.post("/me", json={"role": "student", "agreed": True, "birthMonth": "2008-05", "name": "Old", "course": "MPM2D"}, headers=auth("old"))
    s = client.get("/internal/attribution?days=7", headers=KEY).json()
    assert s["totals"]["visits"] == 2 and s["totals"]["signups"] == 2 and s["totals"]["conversion"] == 1.0
    ch = {c["channel"]: c for c in s["channels"]}
    assert ch["Paid"]["visits"] == 1 and ch["Paid"]["signups"] == 1 and ch["Paid"]["conversion"] == 1.0
    assert ch["Direct"]["signups"] == 1  # no attribution sent
    assert s["campaigns"][0]["campaign"] == "launch"
    assert s["daily"][-1]["signups"] == 2
    recent = s["recentSignups"]
    assert len(recent) == 2 and {r["name"] for r in recent} == {"Ann", "Old"}  # owner-only view (growth key)
    assert client.get("/internal/attribution?days=0", headers=KEY).status_code == 422


def test_summary_window_and_paid():
    now = datetime(2026, 11, 28, 12, tzinfo=timezone.utc)
    users = [
        {"createdAt": "2026-11-27T10:00:00+00:00", "role": "parent", "plan": "pro", "stripeCustomerId": "cus_1",
         "attribution": {"first": {"ref": "ABC1234"}}},
        {"createdAt": "2026-10-01T10:00:00+00:00", "role": "student"},  # outside 7 days
    ]
    s = A.summary(users, [], 7, now)
    assert s["totals"]["signups"] == 1 and s["totals"]["paid"] == 1
    assert s["referralCodes"] == [{"code": "ABC1234", "signups": 1, "paid": 1}]
    assert s["totals"]["conversion"] is None  # no visits to divide by
    assert len(s["daily"]) == 8


def test_tagged_link_clicks_count_without_cookies(client, growth):
    komo = {"source": "komo", "medium": "partner", "campaign": "komo", "landingPath": "/",
            "referrerHost": "news.example.com"}
    for consented in (False, False, True):
        assert client.post("/attribution/click", json={"touch": komo, "consented": consented}).status_code == 204
    # Untagged arrivals are not clicks on anyone's link.
    client.post("/attribution/click", json={"touch": {"referrerHost": "www.google.com"}})
    clicks = growth.store.query_since("clicks", "at", "2000-01-01")
    assert len(clicks) == 3
    assert all(set(c) <= {"source", "medium", "campaign", "landingPath", "referrerHost", "at", "consented",
                          "channel", "clickIds"} for c in clicks)  # no visitor id, IP or user agent
    assert client.post("/attribution/click", json={"touch": {"ref": "bad code!"}}).status_code == 422


def test_link_summary_for_a_partner(client, growth):
    komo = {"source": "Komo", "medium": "partner", "campaign": "komo", "referrerHost": "news.example.com"}
    for consented in (False, True):
        client.post("/attribution/click", json={"touch": komo, "consented": consented})
    client.post("/attribution/visit", json={"visitorId": "v_" + "k" * 16, "touch": komo})
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Kim", "attribution": {"first": komo}}, headers=auth("kim"))
    s = client.get("/internal/attribution?days=7", headers=KEY).json()
    row = next(r for r in s["links"] if r["link"] == "komo")
    assert row["clicks"] == 2 and row["cookieClicks"] == 1 and row["visits"] == 1 and row["signups"] == 1
    assert row["conversion"] == 0.5 and row["firstClick"] <= row["lastClick"]
    assert row["referrers"] == [{"host": "news.example.com", "clicks": 2}] and row["mediums"] == ["partner"]
    assert row["daily"][-1]["clicks"] == 2 and s["daily"][-1]["clicks"] == 2 and s["totals"]["clicks"] == 2
    assert len(s["recentClicks"]) == 2 and s["recentClicks"][0]["link"] == "komo"


def test_test_accounts_and_unbilled_plans_are_not_customers():
    now = datetime(2026, 11, 28, 12, tzinfo=timezone.utc)
    at = "2026-11-27T10:00:00+00:00"
    users = [
        {"createdAt": at, "role": "student", "plan": "max", "tester": True, "stripeCustomerId": "cus_t"},
        {"createdAt": at, "role": "parent", "name": "Smoke Parent", "plan": "premium"},
        {"createdAt": at, "role": "student", "plan": "premium"},  # admin override, never billed
        {"createdAt": at, "role": "parent", "plan": "free", "stripeCustomerId": "cus_x"},  # checkout not finished
        {"createdAt": at, "role": "parent", "plan": "premium", "stripeCustomerId": "cus_p"},
    ]
    s = A.summary(users, [], 7, now)
    assert s["totals"]["signups"] == 3
    assert s["totals"]["paid"] == 1
    assert s["totals"]["testAccountsExcluded"] == 2
    assert [u["paid"] for u in s["recentSignups"]].count(True) == 1


def test_signups_show_people_and_test_accounts_can_be_marked_and_deleted(client, growth):
    client.post("/me", json={"role": "parent", "agreed": True, "name": "Real Parent"}, headers=auth("realp"))
    stu = client.post("/me", json={"role": "student", "agreed": True, "birthMonth": "2008-05", "name": "Test Kid", "course": "MPM2D"}, headers=auth("kid")).json()
    s = client.get("/internal/attribution", headers=KEY).json()
    people = {u["uid"]: u for u in s["recentSignups"]}
    assert people["realp"]["name"] == "Real Parent" and people["realp"]["email"] == "realp@dev.local"
    assert s["totals"]["signups"] == 2

    assert client.delete("/internal/accounts/kid", headers=KEY).status_code == 409  # not marked yet
    assert client.post("/internal/accounts/kid/test", json={"test": True}).status_code == 401  # needs the key
    assert client.post("/internal/accounts/kid/test", json={"test": True}, headers=KEY).json()["test"] is True
    s = client.get("/internal/attribution", headers=KEY).json()
    assert s["totals"]["signups"] == 1 and [u["uid"] for u in s["testAccounts"]] == ["kid"]

    assert client.delete("/internal/accounts/kid", headers=KEY).status_code == 204
    assert growth.store.get("users", "kid") is None
    assert growth.store.get("linkcodes", stu["linkCode"]) is None
    assert client.get("/internal/attribution", headers=KEY).json()["testAccounts"] == []
    assert client.delete("/internal/accounts/kid", headers=KEY).status_code == 404
