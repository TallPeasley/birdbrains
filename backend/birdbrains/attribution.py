"""Where Quark's visitors and accounts come from.

The site records a *touch* for each arrival: the UTM tags and referral code in the link,
the host of the page that linked to Quark, the landing page, and which ad click ids
were present (never their values). With the visitor's consent it keeps the first and
latest touch in first-party cookies and sends one anonymous visit a day; at sign-up it
sends both touches with the registration (see lib/attribution.ts).

Visits and clicks hold no name, email, IP address or user agent. ``summary`` is what the
growth dashboard in Planck reads, through ``GET /internal/attribution``; its sign-up lists
carry each account's name and sign-in email, for the owner only (growth key).
"""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Iterable, Optional

CHANNELS = ("Referral code", "Paid", "Email", "Social", "Organic search", "Referral link", "Campaign", "Direct")

_SEARCH = ("google.", "bing.", "duckduckgo.", "yahoo.", "ecosia.", "baidu.", "yandex.", "search.brave.")
_SOCIAL = ("facebook.", "instagram.", "t.co", "twitter.", "x.com", "linkedin.", "lnkd.in", "reddit.",
           "tiktok.", "youtube.", "pinterest.", "snapchat.", "threads.net", "whatsapp.", "discord.")
_SOCIAL_SOURCES = {"facebook", "fb", "instagram", "ig", "twitter", "x", "linkedin", "reddit", "tiktok",
                   "youtube", "pinterest", "snapchat", "threads", "whatsapp", "discord"}
_PAID_MEDIUMS = {"cpc", "ppc", "paid", "paidsearch", "paid_search", "paid-social", "paid_social", "display",
                 "cpm", "ads", "ad"}


def _host_matches(host: str, needles: Iterable[str]) -> bool:
    host = host.lower()
    return any(n in host for n in needles)


def channel(touch: Optional[dict]) -> str:
    """Sort one touch into a marketing channel (first match wins, in CHANNELS order)."""
    if not touch:
        return "Direct"
    source = (touch.get("source") or "").lower()
    medium = (touch.get("medium") or "").lower()
    host = (touch.get("referrerHost") or "").lower()
    if touch.get("ref"):
        return "Referral code"
    if touch.get("clickIds") or medium in _PAID_MEDIUMS:
        return "Paid"
    if medium in {"email", "e-mail", "newsletter"}:
        return "Email"
    if medium in {"social", "social-media", "sm"} or source in _SOCIAL_SOURCES or _host_matches(host, _SOCIAL):
        return "Social"
    if medium == "organic" or (host and _host_matches(host, _SEARCH)):
        return "Organic search"
    if host:
        return "Referral link"
    if source or touch.get("campaign"):
        return "Campaign"
    return "Direct"


def source_label(touch: Optional[dict]) -> str:
    """'source / medium' for tagged links, else the referring host, else '(direct)'."""
    if not touch:
        return "(direct)"
    if touch.get("source"):
        return f"{touch['source']} / {touch.get('medium') or '(none)'}"
    if touch.get("ref"):
        return f"ref:{touch['ref']}"
    return touch.get("referrerHost") or "(direct)"


def since_iso(days: int, now: Optional[datetime] = None) -> str:
    now = now or datetime.now(timezone.utc)
    start = (now - timedelta(days=days)).replace(hour=0, minute=0, second=0, microsecond=0)
    return start.isoformat()  # same format as api.now_iso, so string comparison works


def _day(iso: str) -> str:
    return (iso or "")[:10]


def link_key(touch: Optional[dict]) -> Optional[str]:
    """Which tracked link a touch came from: its utm_source (lower case), else its
    campaign, else ``ref:<code>``. None for untagged arrivals."""
    if not touch:
        return None
    if touch.get("source"):
        return touch["source"].strip().lower()
    if touch.get("campaign"):
        return touch["campaign"].strip().lower()
    if touch.get("ref"):
        return f"ref:{touch['ref']}"
    return None


def is_test_account(u: dict) -> bool:
    """Accounts that are not real customers: testing accounts (POST /internal/testers),
    the smoke test's "Smoke ..." accounts, and accounts flagged ``internal``."""
    return (u.get("tester") is True or u.get("internal") is True
            or str(u.get("name") or "").startswith("Smoke "))


def is_paid(u: dict) -> bool:
    """A paying customer: on a paid plan *and* billed through Stripe. A plan set by the
    admin override (POST /internal/users/{uid}/plan) or a testing account's Max view is
    not a payment, and neither is a Stripe customer id alone (it is made when checkout
    starts, before anyone pays)."""
    return (not is_test_account(u) and u.get("plan") in ("pro", "premium", "max")
            and bool(u.get("stripeCustomerId")))


def summary(users: list[dict], visits: list[dict], days: int, now: Optional[datetime] = None,
            clicks: Optional[list[dict]] = None, emails: Optional[dict[str, str]] = None) -> dict:
    """The dashboard payload: totals, channels (visits, sign-ups, conversion, paid),
    first-touch sources and campaigns, referral codes, referring sites, landing pages, a
    daily series, the latest sign-ups (role, course, channel, name and sign-in email), and tracked
    links (a partner's link: every click on it, cookie visits, sign-ups, paid, and its
    latest clicks).

    Sign-ups are credited to their first touch (how they first found Quark); the latest
    touch is reported beside it."""
    now = now or datetime.now(timezone.utc)
    start = since_iso(days, now)
    users = [u for u in users if (u.get("createdAt") or "") >= start]
    test_accounts = [u for u in users if is_test_account(u)]
    excluded = len(test_accounts)
    users = [u for u in users if not is_test_account(u)]
    emails = emails or {}

    def person(u: dict) -> dict:
        """Who signed up: for the owner's dashboard only (behind the growth key)."""
        return {"uid": u.get("uid"), "name": u.get("name"), "email": emails.get(u.get("uid") or ""),
                "test": is_test_account(u)}
    visits = [v for v in visits if (v.get("at") or "") >= start]
    clicks = [c for c in (clicks or []) if (c.get("at") or "") >= start]

    def first(u: dict) -> Optional[dict]:
        a = u.get("attribution") or {}
        return a.get("first") or a.get("last")

    ch_visits = Counter(v.get("channel") or channel(v) for v in visits)
    ch_signups: Counter = Counter()
    ch_paid: Counter = Counter()
    ch_last: Counter = Counter()
    sources: dict[str, Counter] = defaultdict(Counter)
    campaigns: dict[str, Counter] = defaultdict(Counter)
    referrers: dict[str, Counter] = defaultdict(Counter)
    landings: dict[str, Counter] = defaultdict(Counter)
    roles = Counter()
    for v in visits:
        sources[source_label(v)]["visits"] += 1
        if v.get("campaign"):
            campaigns[v["campaign"]]["visits"] += 1
        if v.get("referrerHost"):
            referrers[v["referrerHost"]]["visits"] += 1
        if v.get("landingPath"):
            landings[v["landingPath"]]["visits"] += 1
    for u in users:
        t = first(u)
        ch = channel(t)
        paid = is_paid(u)
        ch_signups[ch] += 1
        ch_paid[ch] += paid
        last = (u.get("attribution") or {}).get("last")
        ch_last[channel(last) if last else ch] += 1
        roles[u.get("role", "unknown")] += 1
        sources[source_label(t)]["signups"] += 1
        sources[source_label(t)]["paid"] += paid
        if t and t.get("campaign"):
            campaigns[t["campaign"]]["signups"] += 1
            campaigns[t["campaign"]]["paid"] += paid
        if t and t.get("referrerHost"):
            referrers[t["referrerHost"]]["signups"] += 1
        if t and t.get("landingPath"):
            landings[t["landingPath"]]["signups"] += 1

    def rate(signups: int, visits_: int) -> Optional[float]:
        return round(signups / visits_, 4) if visits_ else None

    def table(d: dict[str, Counter], key: str, limit: int = 25) -> list[dict]:
        rows = [{key: k, "visits": c["visits"], "signups": c["signups"], "paid": c["paid"],
                 "conversion": rate(c["signups"], c["visits"])} for k, c in d.items()]
        rows.sort(key=lambda r: (-r["signups"], -r["visits"], r[key]))
        return rows[:limit]

    referral_codes = Counter()
    referral_paid = Counter()
    for u in users:
        code = (first(u) or {}).get("ref") or ((u.get("attribution") or {}).get("last") or {}).get("ref")
        if code:
            referral_codes[code] += 1
            referral_paid[code] += is_paid(u)

    links: dict[str, dict] = {}

    def link(key: str) -> dict:
        return links.setdefault(key, {"link": key, "clicks": 0, "cookieClicks": 0, "visits": 0, "signups": 0,
                                      "paid": 0, "firstClick": None, "lastClick": None,
                                      "daily": Counter(), "mediums": Counter(), "referrers": Counter()})

    for c in clicks:
        k = link_key(c)
        if not k:
            continue
        row = link(k)
        row["clicks"] += 1
        row["cookieClicks"] += bool(c.get("consented"))
        at = c.get("at") or ""
        row["firstClick"] = min(filter(None, [row["firstClick"], at]), default=None)
        row["lastClick"] = max(filter(None, [row["lastClick"], at]), default=None)
        row["daily"][_day(at)] += 1
        if c.get("medium"):
            row["mediums"][c["medium"]] += 1
        if c.get("referrerHost"):
            row["referrers"][c["referrerHost"]] += 1
    for v in visits:
        k = link_key(v)
        if k:
            link(k)["visits"] += 1
    for u in users:
        k = link_key(first(u))
        if k:
            row = link(k)
            row["signups"] += 1
            row["paid"] += is_paid(u)

    series = []
    d0 = datetime.fromisoformat(start)
    by_day_v = Counter(_day(v.get("at", "")) for v in visits)
    by_day_s = Counter(_day(u.get("createdAt", "")) for u in users)
    by_day_c = Counter(_day(c.get("at", "")) for c in clicks if link_key(c))
    days_list = []
    for i in range(days + 1):
        day = (d0 + timedelta(days=i)).date().isoformat()
        if day > now.date().isoformat():
            break
        days_list.append(day)
        series.append({"day": day, "visits": by_day_v[day], "signups": by_day_s[day], "clicks": by_day_c[day]})

    link_rows = []
    for row in links.values():
        link_rows.append(row | {
            "conversion": rate(row["signups"], row["clicks"]),
            "daily": [{"day": day, "clicks": row["daily"][day]} for day in days_list],
            "mediums": [m for m, _ in row["mediums"].most_common(5)],
            "referrers": [{"host": h, "clicks": n} for h, n in row["referrers"].most_common(10)],
        })
    link_rows.sort(key=lambda r: (-r["clicks"], -r["signups"], r["link"]))
    recent_clicks = [c for c in sorted(clicks, key=lambda c: c.get("at", ""), reverse=True) if link_key(c)][:100]

    recent = sorted(users, key=lambda u: u.get("createdAt", ""), reverse=True)[:25]
    return {
        "days": days,
        "since": start,
        "generatedAt": now.isoformat().replace("+00:00", "Z"),
        "totals": {
            "visits": len(visits),
            "clicks": sum(by_day_c.values()),
            "signups": len(users),
            "paid": sum(ch_paid.values()),
            "conversion": rate(len(users), len(visits)),
            "byRole": dict(roles),
            "testAccountsExcluded": excluded,
        },
        "channels": [
            {"channel": c, "visits": ch_visits[c], "signups": ch_signups[c], "lastTouchSignups": ch_last[c],
             "paid": ch_paid[c], "conversion": rate(ch_signups[c], ch_visits[c])}
            for c in CHANNELS if ch_visits[c] or ch_signups[c] or ch_last[c]
        ],
        "sources": table(sources, "source"),
        "campaigns": table(campaigns, "campaign"),
        "referrers": table(referrers, "host"),
        "landingPages": table(landings, "path", 15),
        "referralCodes": [{"code": k, "signups": n, "paid": referral_paid[k]}
                          for k, n in referral_codes.most_common(25)],
        "daily": series,
        "links": link_rows[:50],
        "recentClicks": [
            {"at": c.get("at"), "link": link_key(c), "source": c.get("source"), "medium": c.get("medium"),
             "campaign": c.get("campaign"), "content": c.get("content"), "referrerHost": c.get("referrerHost"),
             "landingPath": c.get("landingPath"), "consented": bool(c.get("consented"))}
            for c in recent_clicks
        ],
        "recentSignups": [
            {"at": u.get("createdAt"), "role": u.get("role"), "course": u.get("course"),
             "channel": channel(first(u)), "source": source_label(first(u)),
             "campaign": (first(u) or {}).get("campaign"),
             "paid": is_paid(u)} | person(u)
            for u in recent
        ],
        "testAccounts": [
            {"at": u.get("createdAt"), "role": u.get("role"), "plan": u.get("plan")} | person(u)
            for u in sorted(test_accounts, key=lambda u: u.get("createdAt", ""), reverse=True)[:50]
        ],
        "notes": [
            "Visits count every arrival (once per visitor per day when cookies are allowed, or anonymously without cookies).",
            "Clicks count every arrival on a tagged link (utm_source, utm_campaign or ref), with or "
            "without cookies, and cannot be joined up into a person; a reload counts again.",
            "Sign-ups are credited to their first touch; lastTouchSignups credits the latest one.",
            "Accounts made before attribution was added count as Direct.",
            f"Test accounts are left out ({excluded} in this period). Paid means a paid plan billed through Stripe.",
        ],
    }
