#!/usr/bin/env python3
"""Set up Stripe for Quark (formerly BirdBrains) in one go, sandbox first, then live.

Run it on a computer that has ``gcloud`` signed in to the BirdBrains project
(Maalik's PC, or Cloud Shell), from the ``backend`` folder:

    python tools/stripe_setup.py --project birdbrain-514606            # Premium 15, Max 29 CAD
    python tools/stripe_setup.py --premium-price 15 --max-price 29     # same, spelled out

It asks for the Stripe secret key without showing it (or reads STRIPE_SECRET_KEY),
then, in whichever mode that key belongs to (sandbox ``sk_test_`` or live ``sk_live_``):

1. finds or creates the two paid plans, each a product with a monthly CAD price:
   "Quark Premium" (lookup key ``birdbrains_pro_monthly``: it was "Quark Pro", which is
   renamed, so Pro subscribers become Premium) and "Quark Max" (``quark_max_monthly``).
   A different amount makes a new price and moves the lookup key to it; existing
   subscribers keep their old price,
2. creates the customer portal settings (change card, invoices, switch between Premium
   and Max with proration, cancel at period end),
3. points a webhook endpoint at ``<API URL>/billing/webhook`` with the events the API
   reads. An old endpoint at that URL is replaced, because Stripe shows a signing
   secret only once, when the endpoint is made,
4. writes the key, webhook signing secret, both price ids and the portal settings id
   to Secret Manager (new versions if they exist).

Nothing is printed except ids. Then redeploy the API (``./deploy.sh``) so it reads them.
Run it again with the live key before launch.
"""
from __future__ import annotations

import argparse
import getpass
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
from decimal import Decimal

API = "https://api.stripe.com/v1"
STRIPE_VERSION = "2025-03-31.basil"  # keep in step with birdbrains/billing.py
# plan -> (lookup key, product name, description). Premium keeps Pro's lookup key so
# the old Pro product and its subscribers carry over.
PLANS = {
    "premium": ("birdbrains_pro_monthly", "Quark Premium",
                "Unlimited uploads, deep diagnosis, mood-aware scaffolding, mastery forecast, slides and bulk uploads."),
    "max": ("quark_max_monthly", "Quark Max",
            "Everything in Premium, plus textbook assist, Google Classroom sync and teacher class reports."),
}
REGION = "northamerica-northeast1"
DEFAULT_API_URL = "https://birdbrains-api-28737473918.northamerica-northeast1.run.app"
DEFAULT_SITE_URL = "https://quark.study"
EVENTS = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
]


class Stripe:
    def __init__(self, key: str) -> None:
        self.key = key

    def call(self, method: str, path: str, fields: list[tuple[str, str]] | None = None) -> dict:
        headers = {"Authorization": f"Bearer {self.key}", "Stripe-Version": STRIPE_VERSION}
        data = None
        url = f"{API}{path}"
        if method == "POST":
            data = urllib.parse.urlencode(fields or []).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
            headers["Idempotency-Key"] = str(uuid.uuid4())
        elif fields:
            url += "?" + urllib.parse.urlencode(fields)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=data, method=method, headers=headers),
                                        timeout=30) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            err = json.load(e).get("error", {})
            detail = ", ".join(f"{k}={err[k]}" for k in ("type", "code", "param") if err.get(k))
            rid = e.headers.get("Request-Id", "")
            sys.exit(f"Stripe {method} {path} failed ({e.code}): {err.get('message', '')} [{detail}] request {rid}")


def gcloud() -> str:
    exe = shutil.which("gcloud") or shutil.which("gcloud.cmd")
    if not exe:
        sys.exit("gcloud is not installed or not on PATH.")
    return exe


def put_secret(project: str, name: str, value: str) -> None:
    g = gcloud()
    exists = subprocess.run([g, "secrets", "describe", name, "--project", project],
                            capture_output=True).returncode == 0
    cmd = ([g, "secrets", "versions", "add", name, "--data-file=-", "--project", project] if exists else
           [g, "secrets", "create", name, "--data-file=-", "--project", project,
            "--replication-policy=user-managed", f"--locations={REGION}"])
    done = subprocess.run(cmd, input=value.encode(), capture_output=True)
    if done.returncode:
        sys.exit(f"Could not save secret {name}: {done.stderr.decode().strip()}")
    print(f"   secret {name}: {'new version' if exists else 'created'}")


def ensure_price(s: Stripe, lookup: str, name: str, about: str, cents: int) -> dict:
    """The active monthly CAD price under ``lookup`` at ``cents``, made if needed;
    its product is renamed to ``name`` if it still has an old name. ``product`` is an id."""
    found = s.call("GET", "/prices", [("lookup_keys[]", lookup), ("active", "true"), ("expand[]", "data.product")])
    old = found.get("data", [])
    price = next((p for p in old if p.get("unit_amount") == cents and p.get("currency") == "cad"), None)
    product = (price or (old[0] if old else {})).get("product")
    if product:
        product_id = product["id"]
        if product.get("name") != name:
            s.call("POST", f"/products/{product_id}", [("name", name), ("description", about)])
            print(f"   product {product_id}: renamed to {name}")
    else:
        product_id = s.call("POST", "/products", [("name", name), ("description", about)])["id"]
        print(f"   product {product_id}: {name} created")
    if price:
        print(f"   price {price['id']}: {name} already there (${cents / 100:.2f} CAD / month)")
        return {"id": price["id"], "product": product_id}
    price = s.call("POST", "/prices", [
        ("product", product_id), ("currency", "cad"), ("unit_amount", str(cents)),
        ("recurring[interval]", "month"), ("lookup_key", lookup), ("transfer_lookup_key", "true"),
    ])
    print(f"   price {price['id']}: {name} created (${cents / 100:.2f} CAD / month)")
    return {"id": price["id"], "product": product_id}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--project", default="birdbrain-514606")
    ap.add_argument("--premium-price", default="15", help="Premium price per month in CAD (default 15)")
    ap.add_argument("--max-price", default="29", help="Max price per month in CAD (default 29)")
    ap.add_argument("--api-url", default=DEFAULT_API_URL)
    ap.add_argument("--site-url", default=DEFAULT_SITE_URL)
    ap.add_argument("--dry-run", action="store_true", help="Set up Stripe but do not write Secret Manager")
    args = ap.parse_args()

    key = os.environ.get("STRIPE_SECRET_KEY") or getpass.getpass("Stripe secret key (sk_test_... or sk_live_...): ")
    # Ctrl+V in a Windows console can add invisible control characters: keep only key characters.
    key = re.sub(r"[^A-Za-z0-9_]", "", key)
    if not key.startswith(("sk_test_", "sk_live_", "rk_test_", "rk_live_")):
        sys.exit("That does not look like a Stripe secret key (it should start with sk_test_ or sk_live_).")
    mode = "LIVE" if "_live_" in key else "sandbox"
    s = Stripe(key)
    print(f"== Stripe {mode}")

    # 1. Products and prices
    prices = {}
    products = {}
    for plan, (lookup, name, about) in PLANS.items():
        cents = int((Decimal(getattr(args, f"{plan}_price")) * 100).to_integral_value())
        price = ensure_price(s, lookup, name, about, cents)
        prices[plan], products[plan] = price["id"], price["product"]

    # 2. Customer portal
    portal = s.call("POST", "/billing_portal/configurations", [
        ("business_profile[headline]", "Manage your Quark plan"),
        ("default_return_url", f"{args.site_url}/account"),
        ("features[payment_method_update][enabled]", "true"),
        ("features[invoice_history][enabled]", "true"),
        ("features[customer_update][enabled]", "true"),
        ("features[customer_update][allowed_updates][]", "email"),
        ("features[customer_update][allowed_updates][]", "address"),
        ("features[subscription_cancel][enabled]", "true"),
        ("features[subscription_cancel][mode]", "at_period_end"),
        ("features[subscription_update][enabled]", "true"),
        ("features[subscription_update][default_allowed_updates][]", "price"),
        ("features[subscription_update][proration_behavior]", "create_prorations"),
    ] + [f for i, plan in enumerate(PLANS) for f in (
        (f"features[subscription_update][products][{i}][product]", products[plan]),
        (f"features[subscription_update][products][{i}][prices][]", prices[plan]),
    )])
    print(f"   portal settings {portal['id']}: created")

    # 3. Webhook endpoint
    hook_url = f"{args.api_url.rstrip('/')}/billing/webhook"
    for ep in s.call("GET", "/webhook_endpoints", [("limit", "100")]).get("data", []):
        if ep.get("url") == hook_url:
            s.call("DELETE", f"/webhook_endpoints/{ep['id']}")
            print(f"   old webhook {ep['id']}: replaced")
    fields = [("url", hook_url), ("description", "Quark API: sets the plan"),
              ("api_version", STRIPE_VERSION)] + [("enabled_events[]", e) for e in EVENTS]
    hook = s.call("POST", "/webhook_endpoints", fields)
    print(f"   webhook {hook['id']}: {hook_url}")

    # 4. Secret Manager
    if args.dry_run:
        print("== Dry run: Secret Manager not changed. The webhook secret is lost; run again without --dry-run.")
        return
    print(f"== Secret Manager ({args.project})")
    put_secret(args.project, "birdbrains-stripe-secret-key", key)
    put_secret(args.project, "birdbrains-stripe-webhook-secret", hook["secret"])
    put_secret(args.project, "birdbrains-stripe-price-id", prices["premium"])  # STRIPE_PRICE_ID
    put_secret(args.project, "birdbrains-stripe-max-price-id", prices["max"])  # STRIPE_MAX_PRICE_ID
    put_secret(args.project, "birdbrains-stripe-portal-config", portal["id"])
    print(f"\nDone ({mode}). Redeploy the API (./deploy.sh {args.project}) so it reads the new secrets.")


if __name__ == "__main__":
    main()
