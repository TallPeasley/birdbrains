"""Request authentication.

Production verifies Firebase Auth ID tokens. ``BIRDBRAINS_AUTH=dev`` accepts
``Authorization: Bearer dev:<uid>`` instead and exists only for local runs and
tests; the app refuses to start in that mode on Cloud Run.
"""
from __future__ import annotations

import logging
import re
from typing import Optional, Protocol

from fastapi import HTTPException


log = logging.getLogger(__name__)


class Authenticator(Protocol):
    def verify(self, token: str) -> str:
        """Return the caller's uid or raise HTTPException(401)."""

    def delete_user(self, uid: str) -> None:
        """Remove the sign-in account (used by delete-my-data)."""

    def create_custom_token(self, uid: str, claims: dict | None = None) -> str:
        """Mint a sign-in token for SSO callbacks."""

    def uid_for_email(self, email: str) -> Optional[str]:
        """The uid signed in with this email, or None (used by admin routes)."""

    def emails_for_uids(self, uids: list[str]) -> dict[str, str]:
        """uid -> sign-in email, for the owner's growth dashboard. Missing uids are left out."""


class DevAuthenticator:
    _UID = re.compile(r"^dev:([A-Za-z0-9_-]{1,64})$")

    def verify(self, token: str) -> str:
        m = self._UID.match(token)
        if not m:
            raise HTTPException(401, "Invalid dev token")
        return m.group(1)

    def delete_user(self, uid: str) -> None:
        pass

    def create_custom_token(self, uid: str, claims: dict | None = None) -> str:
        safe = re.sub(r"[^A-Za-z0-9_-]", "_", uid)[:64]
        return f"dev:{safe}"

    def uid_for_email(self, email: str) -> Optional[str]:
        """Dev accounts have no emails: ``alex@anything`` is uid ``alex``."""
        m = self._UID.match("dev:" + email.split("@", 1)[0])
        return m.group(1) if m else None

    def emails_for_uids(self, uids: list[str]) -> dict[str, str]:
        return {u: f"{u}@dev.local" for u in uids}


class FirebaseAuthenticator:
    def __init__(self, project: str | None = None) -> None:
        import firebase_admin

        try:
            self._app = firebase_admin.get_app()
        except ValueError:
            self._app = firebase_admin.initialize_app(options={"projectId": project} if project else None)

    def verify(self, token: str) -> str:
        from firebase_admin import auth

        try:
            return auth.verify_id_token(token, app=self._app)["uid"]
        except Exception:
            raise HTTPException(401, "Invalid or expired sign-in token")

    def delete_user(self, uid: str) -> None:
        from firebase_admin import auth

        try:
            auth.delete_user(uid, app=self._app)
        except auth.UserNotFoundError:
            pass

    def create_custom_token(self, uid: str, claims: dict | None = None) -> str:
        from firebase_admin import auth

        raw = auth.create_custom_token(uid, developer_claims=claims, app=self._app)
        return raw.decode("utf-8") if isinstance(raw, bytes) else raw

    def uid_for_email(self, email: str) -> Optional[str]:
        from firebase_admin import auth

        try:
            return auth.get_user_by_email(email.strip(), app=self._app).uid
        except (auth.UserNotFoundError, ValueError):
            return None
        except Exception:
            raise HTTPException(503, "Could not look up sign-in accounts. The API's service account needs "
                                     "roles/firebaseauth.admin: rerun backend/deploy.sh.")

    def emails_for_uids(self, uids: list[str]) -> dict[str, str]:
        from firebase_admin import auth

        out: dict[str, str] = {}
        try:
            for i in range(0, len(uids), 100):
                res = auth.get_users([auth.UidIdentifier(u) for u in uids[i:i + 100]], app=self._app)
                out.update({r.uid: r.email for r in res.users if r.email})
        except Exception:
            log.exception("Could not look up sign-in emails for the growth dashboard")
        return out
