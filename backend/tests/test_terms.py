"""Sign-up records which version of the Terms of Use someone agreed to."""
import re
from pathlib import Path

from birdbrains.api import TERMS_VERSION

from conftest import auth


def test_sign_up_needs_agreement(client, deps):
    for body in ({"role": "parent", "name": "Pat"}, {"role": "teacher", "name": "Pat"},
                 {"role": "student", "birthMonth": "2008-05", "name": "Pat"}):
        assert client.post("/me", json=body, headers=auth("pat")).status_code == 422
        assert deps.store.get("users", "pat") is None
    assert client.post("/me", json={"role": "parent", "agreed": True, "name": "Pat"}, headers=auth("pat")).status_code == 200
    kept = deps.store.get("users", "pat")["termsAgreed"]
    assert kept["version"] == TERMS_VERSION and kept["at"]


def test_version_matches_the_page():
    page = (Path(__file__).resolve().parents[2] / "lib" / "terms.ts").read_text(encoding="utf-8")
    assert re.search(r"TERMS_VERSION = '([\d-]+)'", page)[1] == TERMS_VERSION
