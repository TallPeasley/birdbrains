"""The three plans (Free, Premium, Max) and which features each one unlocks.

This file is the only place that says what a plan includes; the API checks
``has_feature`` and the site mirrors this table in ``lib/plans.ts``. Each plan
includes everything in the plans below it.

Accounts stored before Premium and Max existed say ``"pro"``: that is Premium.
"""
from __future__ import annotations

from typing import Optional

PLANS: tuple[str, ...] = ("free", "premium", "max")
PLAN_NAMES = {"free": "Free", "premium": "Premium", "max": "Max"}
PAID_PLANS = ("premium", "max")
LEGACY = {"pro": "premium"}

# Feature -> the lowest plan that has it. Free features are listed too, so the
# table reads the same as the Plans page.
FEATURES: dict[str, str] = {
    # Free
    "photo_upload": "free",
    "stage1_transcription": "free",
    "error_diagnosis": "free",
    "error_trace": "free",
    "carry_forward": "free",
    "binders": "free",  # unlimited saving without a check
    "upload_history": "free",
    "privacy_scrub": "free",
    "parent_dashboard": "free",
    "worksheets": "free",  # 3-stage remedial worksheets (online practice)
    "nightly_worksheets": "free",
    "worksheet_pdf": "free",
    "mastery_charts": "free",
    # Premium
    "unlimited_uploads": "premium",  # unlimited AI checks; saving is unlimited on every plan
    "mastery_forecast": "premium",  # EQAO level forecast
    "deep_diagnosis": "premium",  # same model as Free, with a higher thinking level
    "affect_telemetry": "premium",
    "adaptive_scaffolding": "premium",  # tiers 5-7: de-escalation, speed bump, progressive fade
    "scaffolding_widgets": "premium",  # tier 1-4 widgets
    "parent_friction_alerts": "premium",
    "slides_upload": "premium",  # .pptx decks and long screenshots
    "bulk_upload": "premium",  # up to 25 files in one batch
    "chrome_extension": "premium",  # not released, so the site does not list it
    "lms_integration": "premium",  # Canvas / Brightspace / Microsoft Education
    # Max
    "textbook_assist": "max",
    "google_classroom": "max",
    "teacher_reports": "max",  # class overview and multi-student cohort reports
}


def normalize_plan(plan: Optional[str]) -> str:
    """A stored or requested plan name as one of ``PLANS`` (unknown means Free)."""
    plan = LEGACY.get(plan or "", plan or "")
    return plan if plan in PLANS else "free"


def plan_rank(plan: Optional[str]) -> int:
    return PLANS.index(normalize_plan(plan))


def has_feature(plan: Optional[str], feature: str) -> bool:
    return plan_rank(plan) >= PLANS.index(FEATURES[feature])


def required_plan(feature: str) -> str:
    return FEATURES[feature]


def best_plan(plans) -> str:
    """The highest of several plans (a student covered by a parent and a teacher)."""
    return max((normalize_plan(p) for p in plans), key=PLANS.index, default="free")


def features_for(plan: Optional[str]) -> list[str]:
    return [f for f in FEATURES if has_feature(plan, f)]
