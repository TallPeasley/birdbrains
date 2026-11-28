"""Premium and Max subscriptions through Stripe Checkout.

The API never sees card details: it creates a Checkout or Billing Portal session
and the browser goes to Stripe. Stripe then calls ``POST /billing/webhook``; that
signed event is the only thing that changes a plan.

Uses Stripe's HTTPS API directly (form-encoded), so there is no SDK to pin. The
API version is pinned with the ``Stripe-Version`` header instead.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from typing import Optional, Protocol

log = logging.getLogger("birdbrains.billing")

WEBHOOK_TOLERANCE_SECONDS = 300
ACTIVE_STATUSES = {"active", "trialing", "past_due"}  # past_due keeps the plan while Stripe retries the card
# Pinned so changing the account's default API version in the dashboard cannot change
# what these calls send or return. Bump on purpose, after reading Stripe's changelog.
STRIPE_API_VERSION = "2025-03-31.basil"
PRICE_CACHE_SECONDS = 3600


class BillingError(Exception):
    pass


class Billing(Protocol):
    def checkout_url(self, uid: str, customer_id: Optional[str], success_url: str, cancel_url: str,
                     email: Optional[str] = None, plan: str = "premium") -> str: ...

    def switch_plan(self, customer_id: str, plan: str) -> bool:
        """Move the customer's live subscription to ``plan``'s price (prorated).
        False when there is no live subscription to move (send them to Checkout)."""

    def price_plans(self) -> dict[str, str]:
        """Stripe price id -> plan name, to read which plan a subscription is on."""

    def portal_url(self, customer_id: str, return_url: str) -> str: ...

    def price_info(self) -> dict:
        """Each paid plan's price for display: ``{"premium": {amount, currency,
        interval}, "max": {...}}``, amount in cents (None when not set up)."""

    def cancel_subscriptions(self, customer_id: str) -> int:
        """Cancel every live subscription of a customer now (account deleted). Returns how many."""

    def parse_webhook(self, payload: bytes, signature_header: str) -> dict:
        """Return the verified event or raise ``BillingError``."""


def verify_signature(payload: bytes, header: str, secret: str, now: Optional[float] = None) -> None:
    """Stripe-Signature: ``t=<unix>,v1=<hex hmac of "t.payload">`` (several v1 allowed)."""
    parts = [p.split("=", 1) for p in header.split(",") if "=" in p]
    stamp = next((v for k, v in parts if k == "t"), None)
    sigs = [v for k, v in parts if k == "v1"]
    if not stamp or not stamp.isdigit() or not sigs:
        raise BillingError("malformed signature header")
    if abs((now if now is not None else time.time()) - int(stamp)) > WEBHOOK_TOLERANCE_SECONDS:
        raise BillingError("signature timestamp outside tolerance")
    expected = hmac.new(secret.encode(), stamp.encode() + b"." + payload, hashlib.sha256).hexdigest()
    if not any(hmac.compare_digest(expected, s) for s in sigs):
        raise BillingError("signature mismatch")


class StripeBilling:
    API = "https://api.stripe.com/v1"

    def __init__(self, secret_key: str, webhook_secret: str, price_id: str,
                 portal_configuration: Optional[str] = None, max_price_id: Optional[str] = None,
                 automatic_tax: bool = False) -> None:
        """``price_id`` is Premium (it was the one Pro price, so old subscribers stay on
        it); ``max_price_id`` is Max (None: Max cannot be bought yet). ``automatic_tax``
        has Stripe Tax add sales tax at checkout; it needs Stripe Tax set up in the
        dashboard (origin address and registrations) or checkout fails."""
        self._key, self._webhook_secret = secret_key, webhook_secret
        self._prices = {"premium": price_id, **({"max": max_price_id} if max_price_id else {})}
        self._portal_config = portal_configuration  # None: the account's default portal settings
        self._price_cache: Optional[tuple[float, dict]] = None
        self._automatic_tax = automatic_tax

    def _request(self, method: str, path: str, fields: Optional[dict[str, str]] = None) -> dict:
        headers = {"Authorization": f"Bearer {self._key}", "Stripe-Version": STRIPE_API_VERSION}
        data = None
        if method == "POST":
            data = urllib.parse.urlencode(fields or {}).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
            headers["Idempotency-Key"] = str(uuid.uuid4())
        elif fields:
            path = f"{path}?{urllib.parse.urlencode(fields)}"
        req = urllib.request.Request(f"{self.API}{path}", data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            # Stripe's message names the bad parameter (never the key): log it for debugging.
            try:
                err = json.load(e).get("error", {})
                log.warning("Stripe %s %s -> %s %s: %s", method, path.split("?")[0], e.code,
                            err.get("code") or err.get("type"), err.get("message"))
            except (ValueError, AttributeError, OSError):
                pass
            raise BillingError(f"Stripe returned {e.code}") from None
        except OSError as e:
            raise BillingError(f"Stripe unreachable: {e}") from None

    def _post(self, path: str, fields: dict[str, str]) -> dict:
        return self._request("POST", path, fields)

    def _get(self, path: str, fields: Optional[dict[str, str]] = None) -> dict:
        return self._request("GET", path, fields)

    def _price_for(self, plan: str) -> str:
        if plan not in self._prices:
            raise BillingError(f"No Stripe price is set up for {plan}")
        return self._prices[plan]

    def price_plans(self) -> dict[str, str]:
        return {price: plan for plan, price in self._prices.items()}

    def checkout_url(self, uid: str, customer_id: Optional[str], success_url: str, cancel_url: str,
                     email: Optional[str] = None, plan: str = "premium") -> str:
        fields = {
            "mode": "subscription",
            "line_items[0][price]": self._price_for(plan),
            "line_items[0][quantity]": "1",
            "client_reference_id": uid,
            "metadata[uid]": uid,
            "metadata[plan]": plan,
            "subscription_data[metadata][uid]": uid,
            "subscription_data[metadata][plan]": plan,
            "success_url": success_url,
            "cancel_url": cancel_url,
            "allow_promotion_codes": "true",
        }
        if customer_id:
            fields["customer"] = customer_id
        elif email:
            fields["customer_email"] = email  # prefilled; Stripe creates the customer
        if self._automatic_tax:
            # Tax depends on where the buyer is, so ask for a billing address, and let
            # businesses add a GST/HST number. The subscription keeps automatic tax on
            # renewals and on Premium <-> Max switches.
            fields["automatic_tax[enabled]"] = "true"
            fields["billing_address_collection"] = "required"
            fields["tax_id_collection[enabled]"] = "true"
            if customer_id:
                fields["customer_update[address]"] = "auto"
                fields["customer_update[name]"] = "auto"
        return self._post("/checkout/sessions", fields)["url"]

    def switch_plan(self, customer_id: str, plan: str) -> bool:
        price = self._price_for(plan)
        subs = self._get("/subscriptions", {"customer": customer_id, "status": "all", "limit": "100"})
        live = [x for x in subs.get("data", []) if x.get("status") in ACTIVE_STATUSES]
        if not live:
            return False
        sub = live[0]
        items = (sub.get("items") or {}).get("data") or []
        if not items:
            return False
        self._post(f"/subscriptions/{urllib.parse.quote(sub['id'])}", {
            "items[0][id]": items[0]["id"],
            "items[0][price]": price,
            "proration_behavior": "create_prorations",
            "metadata[plan]": plan,
        })
        return True

    def portal_url(self, customer_id: str, return_url: str) -> str:
        fields = {"customer": customer_id, "return_url": return_url}
        if self._portal_config:
            fields["configuration"] = self._portal_config
        return self._post("/billing_portal/sessions", fields)["url"]

    def price_info(self) -> dict:
        now = time.time()
        if self._price_cache and now - self._price_cache[0] < PRICE_CACHE_SECONDS:
            return self._price_cache[1]
        info = {}
        for plan in ("premium", "max"):
            if plan not in self._prices:
                info[plan] = {"amount": None, "currency": None, "interval": None}
                continue
            price = self._get(f"/prices/{urllib.parse.quote(self._prices[plan])}")
            info[plan] = {"amount": price.get("unit_amount"), "currency": price.get("currency"),
                          "interval": (price.get("recurring") or {}).get("interval")}
        self._price_cache = (now, info)
        return info

    def cancel_subscriptions(self, customer_id: str) -> int:
        subs = self._get("/subscriptions", {"customer": customer_id, "status": "all", "limit": "100"})
        live = [s["id"] for s in subs.get("data", []) if s.get("status") not in ("canceled", "incomplete_expired")]
        for sub_id in live:
            self._request("DELETE", f"/subscriptions/{urllib.parse.quote(sub_id)}")
        return len(live)

    def parse_webhook(self, payload: bytes, signature_header: str) -> dict:
        verify_signature(payload, signature_header, self._webhook_secret)
        try:
            return json.loads(payload)
        except ValueError:
            raise BillingError("webhook body is not JSON") from None


def _paid_plan(name: Optional[str]) -> str:
    """A plan named in metadata; "pro" and anything unknown read as Premium."""
    return name if name in ("premium", "max") else "premium"


def plan_change(event: dict, price_plans: Optional[dict[str, str]] = None
                ) -> Optional[tuple[Optional[str], Optional[str], str]]:
    """Map a Stripe event to ``(uid, customer_id, plan)``, or None if it does not
    change a plan. ``uid`` may be None for subscription events (look up by customer).
    Which paid plan: the subscription's price (``price_plans``: price id -> plan), so a
    switch made in the billing portal counts; else the ``plan`` metadata; else Premium."""
    obj = event.get("data", {}).get("object", {})
    kind = event.get("type")
    meta = obj.get("metadata") or {}
    if kind in ("checkout.session.completed", "checkout.session.async_payment_succeeded") \
            and obj.get("mode") == "subscription":
        if obj.get("payment_status") in ("paid", "no_payment_required"):
            return obj.get("client_reference_id"), obj.get("customer"), _paid_plan(meta.get("plan"))
        return None
    if kind in ("customer.subscription.updated", "customer.subscription.deleted", "customer.subscription.created"):
        active = kind != "customer.subscription.deleted" and obj.get("status") in ACTIVE_STATUSES
        if not active:
            return meta.get("uid"), obj.get("customer"), "free"
        prices = [((i.get("price") or {}).get("id")) for i in (obj.get("items") or {}).get("data") or []]
        by_price = [price_plans[p] for p in prices if price_plans and p in price_plans]
        plan = "max" if "max" in by_price else by_price[0] if by_price else _paid_plan(meta.get("plan"))
        return meta.get("uid"), obj.get("customer"), plan
    return None
