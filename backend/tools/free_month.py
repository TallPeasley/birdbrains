#!/usr/bin/env python3
"""Make, list and stop free-month codes (POST/GET/PATCH /internal/offers).

    python tools/free_month.py list
    python tools/free_month.py shared IGFREE --source instagram --people 100
    python tools/free_month.py personal --source youtube --count 20    # one link per person
    python tools/free_month.py stop IGFREE                             # or: start IGFREE
    python tools/free_month.py limit IGFREE --people 200

Needs gcloud signed in to the boson-quark project: it looks up the API address and the
batch token itself, and never prints the token. Stopping a code does not end months that
have already started. The steps for each app are in docs/FREE_MONTH.md.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys

import httpx

PROJECT = "boson-quark"
SITE = "https://quark.study"


def gcloud(*args: str) -> str:
    exe = shutil.which("gcloud") or sys.exit("gcloud is not installed")
    return subprocess.run([exe, *args, "--project", PROJECT], check=True, capture_output=True, text=True).stdout.strip()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--url", help="API base URL (default: the live one)")
    ap.add_argument("--batch-token", help="default: read from Secret Manager")
    sub = ap.add_subparsers(dest="do", required=True)
    sub.add_parser("list")
    shared = sub.add_parser("shared", help="one code many people can use")
    shared.add_argument("code")
    shared.add_argument("--source", required=True)
    shared.add_argument("--people", type=int, required=True)
    personal = sub.add_parser("personal", help="codes that each work once")
    personal.add_argument("--source", required=True)
    personal.add_argument("--count", type=int, required=True)
    for name in ("stop", "start", "limit"):
        p = sub.add_parser(name)
        p.add_argument("code")
        if name == "limit":
            p.add_argument("--people", type=int, required=True)
    a = ap.parse_args()

    url = a.url or gcloud("run", "services", "list", "--filter=metadata.name=quark-api", "--format=value(status.url)")
    token = a.batch_token or gcloud("secrets", "versions", "access", "latest", "--secret=birdbrains-batch-token")
    http = httpx.Client(base_url=url.rstrip("/"), headers={"X-Batch-Token": token}, timeout=60)
    if a.do == "list":
        r = http.get("/internal/offers")
    elif a.do == "shared":
        r = http.post("/internal/offers", json={"code": a.code.upper(), "source": a.source, "maxUses": a.people})
    elif a.do == "personal":
        r = http.post("/internal/offers", json={"source": a.source, "count": a.count})
    else:
        r = http.patch(f"/internal/offers/{a.code}",
                       json={"maxUses": a.people} if a.do == "limit" else {"active": a.do == "start"})
    if r.is_error:
        print(f"Failed ({r.status_code}): {r.text}", file=sys.stderr)
        return 1
    rows = r.json() if isinstance(r.json(), list) else [r.json()]
    if a.do == "personal":
        for o in rows:
            print(f"{SITE}/free-month?code={o['code']}&utm_source={o['source']}&utm_medium=social&utm_campaign=free-month")
        return 0
    print(f"{'code':<12}{'source':<12}{'status':<9}{'used':>10}{'running':>9}{'paid':>6}")
    for o in rows:
        used = f"{o['uses']}/{o['maxUses']}"
        print(f"{o['code']:<12}{o['source']:<12}{o['status']:<9}{used:>10}{o['running']:>9}{o['paid']:>6}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
