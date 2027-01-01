"""Check a diagnosis mode scoring form, or put a private one in our own storage bucket.

    python -m tools.diagnosis_form check my-form.json
    python -m tools.diagnosis_form upload my-form.json --bucket <bucket> --project boson-quark

Run from backend/. ``check`` stays on this computer. ``upload`` needs a gcloud sign-in, and refuses a form
with no ``allowed_uids``, so a private process is never shown to every testing account. Keep private forms
out of this repository: diagnosis-forms-private/ is ignored by git. See docs/DIAGNOSIS.md.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from birdbrains.diagnosis import PRIVATE_PREFIX, DiagnosisForm, builtin_forms


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("action", choices=["check", "upload"])
    ap.add_argument("file", type=Path)
    ap.add_argument("--bucket")
    ap.add_argument("--project")
    args = ap.parse_args()
    try:
        form = DiagnosisForm.model_validate_json(args.file.read_text("utf-8"))
    except ValueError as e:
        print(f"Not valid: {e}")
        return 1
    print(f"{form.name} (version {form.version}): {len(form.areas)} areas, {len(form.items)} items")
    if args.action == "check":
        return 0
    if form.id in builtin_forms():
        print(f"{form.id} is the id of a built-in form. Pick another.")
        return 1
    if not form.allowed_uids:
        print("Add allowed_uids: the accounts that may see this form.")
        return 1
    if not args.bucket:
        ap.error("upload needs --bucket")
    from birdbrains.storage import GcsStorage

    GcsStorage(args.bucket, args.project).write_bytes(f"{PRIVATE_PREFIX}{form.id}.json",
                                                      form.model_dump_json(indent=1).encode(), "application/json")
    print(f"Uploaded for {len(form.allowed_uids)} account(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
