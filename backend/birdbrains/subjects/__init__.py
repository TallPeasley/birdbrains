"""Error-code taxonomies for subjects other than maths.

One JSON file per subject sits next to this module (chemistry.json, ...). They
follow the shape of the maths list in ``error_codes.json``: six pillars with the
same ids (CON STR PRC FAC COM TST), and codes with readable ids whose prefix is
their pillar. Pillar names, scopes and points are set per subject.

``science`` has no file of its own: it is the four science lists together, used when
a general science page matches no single topic. Grading with these lists is in
``subject_grading.py``. See docs/SUBJECT_TAXONOMIES.md.

This module must not import ``codes`` (``codes`` imports it).
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

_DIR = Path(__file__).parent

PILLAR_IDS = ("CON", "STR", "PRC", "FAC", "COM", "TST")
SCIENCES = ("biology", "chemistry", "physics", "earth_science")


def subject_ids() -> list[str]:
    """Every subject with a taxonomy file, e.g. ['biology', 'chemistry', ...]."""
    return sorted(p.stem for p in _DIR.glob("*.json"))


def family(subject: str) -> str:
    """Which set of instructions and checks a subject uses: math, science or writing."""
    if subject == "math":
        return "math"
    return "science" if subject == "science" or subject in SCIENCES else "writing"


def _all_sciences() -> dict:
    """The four science lists as one. A code in several lists is kept once."""
    parts = [load(s) for s in SCIENCES]
    codes: dict[str, dict] = {}
    for p in parts:
        for c in p["codes"]:
            codes.setdefault(c["id"], c)
    return {
        "subject": "science", "name": "Science", "courses": sorted({c for p in parts for c in p["courses"]}),
        "pillars": [
            {**pillar, "scope": " ".join(dict.fromkeys(
                q["scope"] for p in parts for q in p["pillars"] if q["id"] == pillar["id"]))}
            for pillar in parts[0]["pillars"]
        ],
        "decision_order": ["Is an idea wrong (CON)?", "Is the idea right but the plan, set-up or test wrong (STR)?",
                           "Is the plan right but a step of the method wrong (PRC)?",
                           "Is it a slip in a number, unit, label, term or fact (FAC)?",
                           "Is the science right but the answer not what was asked, unlabelled or unexplained (COM)?",
                           "Or is it how the test was handled (TST)?"],
        "codes": sorted(codes.values(), key=lambda c: PILLAR_IDS.index(c["pillar"])),
    }


@lru_cache(maxsize=None)
def load(subject: str) -> dict:
    if subject == "science":
        return _all_sciences()
    path = _DIR / f"{subject}.json"
    if not path.is_file():
        raise KeyError(f"no taxonomy for subject {subject!r}")
    return json.loads(path.read_text(encoding="utf-8"))


def codes_by_id(subject: str) -> dict[str, dict]:
    return {c["id"]: c for c in load(subject)["codes"]}


def pillar_max_scores(subject: str) -> dict[str, int]:
    """Points per pillar on one question (they add up to 10)."""
    return {p["id"]: p["max_score"] for p in load(subject)["pillars"]}


def slip_pillars(subject: str) -> frozenset[str]:
    """Pillars whose errors count as slips, not gaps."""
    return frozenset(p["id"] for p in load(subject)["pillars"] if p["slip"])


def taxonomy_text(subject: str) -> str:
    """Prompt-ready text for a subject, in the same layout as the maths taxonomy. The
    combined science list leaves out the "not to confuse" lines to stay short."""
    t = load(subject)
    lines = [
        f"# Six-Pillar Error Taxonomy: {t['name']}",
        "",
        f"Every root-cause error is assigned exactly one pillar and exactly one of the {len(t['codes'])}",
        "error codes below. The code's three-letter prefix IS its pillar. Never invent a",
        "code outside this list.",
        "",
        "To choose the pillar, ask in order: " + " ".join(t["decision_order"]),
    ]
    for p in t["pillars"]:
        lines += ["", f"## {p['id']}: {p['name']}", p["scope"]]
        for c in t["codes"]:
            if c["pillar"] != p["id"]:
                continue
            lines.append(f"- {c['id']} ({c['name']}): {c['description']} Example: {c['example']}")
            for ta in c["tell_apart"] if subject != "science" else []:
                lines.append(f"  - Not to confuse: {ta['how']}")
    return "\n".join(lines) + "\n"
