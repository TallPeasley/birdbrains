#!/usr/bin/env python3
"""Send the thank-you email (with the feedback link) to people who already pay.

New subscribers get it from the Stripe webhook. This tool sends it once to everyone
who subscribed before that existed. Run it from the ``backend`` folder on a computer
with ``gcloud`` signed in to the project (Maalik's PC, or Cloud Shell):

    python tools/thank_existing_subscribers.py --project birdbrain-514606            # list only
    python tools/thank_existing_subscribers.py --project birdbrain-514606 --send \\
      --feedback-url https://forms.example/quark

Without ``--send`` it only lists who would get one (uid, plan, masked address) and
sends nothing. Who counts: accounts on Premium or Max that have a Stripe customer
(so not testers, and not children covered by a parent). The address is the Stripe
customer's email. Anyone who already got a thank-you email, from checkout or from an
earlier run, is skipped, so running it twice is safe.

Keys: ``STRIPE_SECRET_KEY`` and ``RESEND_API_KEY`` from the environment, else from
Secret Manager (``birdbrains-stripe-secret-key``, ``birdbrains-resend-api-key``).
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Optional

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from birdbrains.mailer import DEFAULT_FEEDBACK_URL, DEFAULT_SENDER, Mailer, MailError, thank_you_email  # noqa: E402
from birdbrains.plans import normalize_plan  # noqa: E402

STRIPE_VERSION = "2025-03-31.basil"  # keep in step with birdbrains/billing.py


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def mask(email: str) -> str:
    name, _, domain = email.partition("@")
    return f"{name[:1]}***@{domain}"


def paying_users(store) -> list[dict]:
    seen, out = set(), []
    for value in ("premium", "max", "pro"):  # "pro" is the old name for Premium
        for u in store.query("users", "plan", value):
            if u.get("stripeCustomerId") and u["uid"] not in seen:
                seen.add(u["uid"])
                out.append(u)
    return sorted(out, key=lambda u: u["uid"])


def backfill(store, customer_email: Callable[[str], Optional[str]], mailer: Optional[Mailer],
             feedback_url: str, site_url: str, send: bool, out=print) -> dict:
    """Returns counts: ``sent``, ``would_send``, ``already``, ``no_email``, ``failed``."""
    counts = dict.fromkeys(("sent", "would_send", "already", "no_email", "failed"), 0)
    for u in paying_users(store):
        uid, plan = u["uid"], normalize_plan(u.get("plan"))
        if store.query("thankyouemails", "uid", uid):
            counts["already"] += 1
            continue
        to = customer_email(u["stripeCustomerId"])
        if not to:
            counts["no_email"] += 1
            out(f"  {uid} ({plan}): no email on the Stripe customer, skipped")
            continue
        if not send:
            counts["would_send"] += 1
            out(f"  {uid} ({plan}): would send to {mask(to)}")
            continue
        key = f"existing-{uid}"
        if not store.add_to_counter("thankyouemails", key, 1, limit=1,
                                    fields={"uid": uid, "plan": plan, "at": now_iso(), "existing": True}):
            counts["already"] += 1
            continue
        subject, text, html_body = thank_you_email(plan, u.get("name", ""), feedback_url, site_url, existing=True)
        try:
            mailer.send(to, subject, text, html_body, idempotency_key=f"thanks-{key}")
            counts["sent"] += 1
            out(f"  {uid} ({plan}): sent to {mask(to)}")
        except MailError as e:
            store.delete("thankyouemails", key)  # let a later run try again
            counts["failed"] += 1
            out(f"  {uid} ({plan}): FAILED ({e})")
    return counts


def secret(env_name: str, secret_name: str, project: str) -> str:
    if os.environ.get(env_name):
        return os.environ[env_name]
    try:
        return subprocess.run(["gcloud", "secrets", "versions", "access", "latest", f"--secret={secret_name}",
                               f"--project={project}"], check=True, capture_output=True, text=True,
                              shell=os.name == "nt").stdout.strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        sys.exit(f"Set {env_name}, or create the {secret_name} secret first.")


def stripe_email(key: str) -> Callable[[str], Optional[str]]:
    def get(customer_id: str) -> Optional[str]:
        req = urllib.request.Request(f"https://api.stripe.com/v1/customers/{urllib.parse.quote(customer_id)}",
                                     headers={"Authorization": f"Bearer {key}", "Stripe-Version": STRIPE_VERSION})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                c = json.load(r)
        except urllib.error.HTTPError as e:
            print(f"  Stripe customer {customer_id}: HTTP {e.code}", file=sys.stderr)
            return None
        return None if c.get("deleted") else c.get("email")
    return get


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--project", default="birdbrain-514606")
    ap.add_argument("--send", action="store_true", help="really send (default: list only)")
    ap.add_argument("--feedback-url", default=os.environ.get("BIRDBRAINS_FEEDBACK_URL"))
    ap.add_argument("--site-url", default=os.environ.get("BIRDBRAINS_SITE_URL", "https://quark.study"))
    ap.add_argument("--sender", default=os.environ.get("BIRDBRAINS_EMAIL_FROM", DEFAULT_SENDER))
    args = ap.parse_args()

    feedback = args.feedback_url or DEFAULT_FEEDBACK_URL
    if args.send and not args.feedback_url:
        print("Refusing to send with the placeholder feedback link. Pass --feedback-url.", file=sys.stderr)
        return 2

    from birdbrains.store import FirestoreStore

    store = FirestoreStore(args.project)
    emails = stripe_email(secret("STRIPE_SECRET_KEY", "birdbrains-stripe-secret-key", args.project))
    mailer = None
    if args.send:
        from birdbrains.mailer import ResendMailer

        mailer = ResendMailer(secret("RESEND_API_KEY", "birdbrains-resend-api-key", args.project), args.sender)
    print(f"{'Sending' if args.send else 'Dry run (add --send to send)'}; feedback link: {feedback}")
    c = backfill(store, emails, mailer, feedback, args.site_url.rstrip("/"), args.send)
    print(", ".join(f"{k.replace('_', ' ')}: {v}" for k, v in c.items()))
    return 1 if c["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
