"""Free months: a code from a social post or a reply turns on Premium for 30 days.

No card is asked for and Stripe is not involved, so nothing can be charged. The month is
kept on the account (``freeMonth``) and read by ``account_plan``; when its end time passes
the account is simply on its stored plan again, with nothing to switch off.

A code is either shared (one code, up to ``maxUses`` people) or personal (``maxUses`` 1).
Uses are counted in ``offeruses`` in one locked step, so a code never goes over its limit.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from .plans import normalize_plan, plan_rank

FREE_MONTH_PLAN = "premium"
FREE_MONTH_DAYS = 30


def clean_code(code: str) -> str:
    return "".join(ch for ch in code.upper() if ch.isalnum())


def offer_status(offer: Optional[dict], uses: int) -> str:
    """``open``, ``ended`` (used up or stopped) or ``unknown``."""
    if not offer:
        return "unknown"
    return "open" if offer.get("active") and uses < offer["maxUses"] else "ended"


def start_free_month(code: str, now: Optional[datetime] = None) -> dict:
    now = now or datetime.now(timezone.utc)
    return {"code": code, "plan": FREE_MONTH_PLAN, "startedAt": now.isoformat(),
            "endsAt": (now + timedelta(days=FREE_MONTH_DAYS)).isoformat()}


def running(account: dict) -> Optional[dict]:
    """The account's free month while it lasts."""
    month = account.get("freeMonth")
    if month and datetime.fromisoformat(month["endsAt"]) > datetime.now(timezone.utc):
        return month
    return None


def free_month_view(account: dict) -> Optional[dict]:
    """What the site shows: ``active`` only while the month is what gives the plan."""
    month = account.get("freeMonth")
    if not month:
        return None
    paid = plan_rank(normalize_plan(account.get("plan"))) >= plan_rank(month["plan"])
    return {"endsAt": month["endsAt"], "active": bool(running(account)) and not paid, "paid": paid}
