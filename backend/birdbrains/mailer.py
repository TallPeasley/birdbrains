"""Outgoing email: one thank-you note after someone buys Premium or Max.

Sent through Resend's HTTPS API (no SDK). With no ``RESEND_API_KEY`` there is no
mailer and the API logs that it skipped the email, so tests and local runs need
nothing set up.
"""
from __future__ import annotations

import html
import json
import logging
import urllib.error
import urllib.request
from typing import Optional, Protocol

log = logging.getLogger("birdbrains.mailer")

DEFAULT_SENDER = "Quark by Boson <hello@quark.study>"
# Placeholder until there is a real feedback form: set BIRDBRAINS_FEEDBACK_URL.
DEFAULT_FEEDBACK_URL = "mailto:feedback@quark.study?subject=Quark%20feedback"


class MailError(Exception):
    pass


class Mailer(Protocol):
    def send(self, to: str, subject: str, text: str, html_body: str, idempotency_key: Optional[str] = None) -> None:
        """Send one email or raise ``MailError``."""


class ResendMailer:
    API = "https://api.resend.com/emails"

    def __init__(self, api_key: str, sender: str = DEFAULT_SENDER) -> None:
        self._key, self._sender = api_key, sender

    def send(self, to: str, subject: str, text: str, html_body: str, idempotency_key: Optional[str] = None) -> None:
        body = json.dumps({"from": self._sender, "to": [to], "subject": subject,
                           "text": text, "html": html_body}).encode()
        headers = {"Authorization": f"Bearer {self._key}", "Content-Type": "application/json",
                   "User-Agent": "quark-api"}
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key  # Resend drops a repeat within 24 hours
        req = urllib.request.Request(self.API, data=body, method="POST", headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=15):
                return
        except urllib.error.HTTPError as e:
            raise MailError(f"Resend returned {e.code}") from None
        except OSError as e:
            raise MailError(f"Resend unreachable: {e}") from None


PLAN_LABELS = {"premium": "Premium", "max": "Max"}


def thank_you_email(plan: str, name: str, feedback_url: str, site_url: str,
                    existing: bool = False) -> tuple[str, str, str]:
    """``(subject, text, html)`` for the note sent after a paid checkout. ``existing``:
    the wording for someone who subscribed before these emails existed."""
    label = PLAN_LABELS.get(plan, "Premium")
    first = (name or "").split(" ")[0].strip()
    hello = f"Hi {first}," if first else "Hi,"
    subject = f"Thanks for choosing Quark {label}"
    opening = (f"Thank you for being a Quark {label} subscriber." if existing
               else f"Thank you for subscribing to Quark {label}. Your plan is active now.")
    account = f"{site_url}/account"
    text = (
        f"{hello}\n\n"
        f"{opening}\n\n"
        "Quark is still young, and what you tell us shapes what we build next. "
        f"If something works well, or doesn't, we'd love to hear it:\n{feedback_url}\n\n"
        f"You can manage your plan anytime from your account page: {account}\n\n"
        "Thanks again,\nThe Quark team at Boson\n"
    )
    e = html.escape
    html_body = (
        f"<p>{e(hello)}</p>"
        f"<p>{e(opening)}</p>"
        "<p>Quark is still young, and what you tell us shapes what we build next. "
        "If something works well, or doesn't, we'd love to hear it:</p>"
        f'<p><a href="{e(feedback_url)}">Share feedback</a></p>'
        f'<p>You can manage your plan anytime from <a href="{e(account)}">your account page</a>.</p>'
        "<p>Thanks again,<br>The Quark team at Boson</p>"
    )
    return subject, text, html_body
