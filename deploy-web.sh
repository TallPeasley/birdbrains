#!/usr/bin/env bash
# Build the BirdBrains site and publish it to Firebase Hosting.
#
#   ./deploy-web.sh [gcp-project-id]
#
# Since 2026-12-09 the API (Cloud Run `quark-api`), Firestore, Storage, sign-in and the site all live in
# boson-quark (custom domain https://quark.study; https://boson-quark.web.app keeps working). The site is
# published to every Firebase project in HOSTING_PROJECTS (default: the project itself). The old project
# birdbrain-514606 is a fallback copy; never point quark.study at it. quark.boson.systems and
# www.quark.study are Firebase redirects to https://quark.study, set up in the console.
# Before quark.study is connected in Firebase Hosting, run with
# SITE_URL=https://boson-quark.web.app ./deploy-web.sh so Stripe and Classroom send people back
# to an address that works.
#
# Run only from Maalik's PC, in Boson Sites\bb-deploy-clean moved to origin/main first
# (git fetch origin; git checkout --detach origin/main), after he types "go" in the deploy thread.
# Never from bb-deploy-main: it holds unsaved work, and a deploy from it overwrote quark.study on 2026-12-11.
# The script refuses to run when the checkout has local changes or isn't at origin/main
# (ALLOW_LOCAL_BUILD=1 skips that check). Needs gcloud, node 20+ and npm, signed in as a project owner. It:
#   1. reads the API URL from Cloud Run and the Firebase web config from Firebase,
#   2. builds the static site with those values,
#   3. lets the API accept calls from the new address (CORS) and send people back to it,
#   4. deploys to boson-quark (https://quark.study, https://boson-quark.web.app) and https://<project>.web.app.
# Safe to run again; each run is one new Hosting release (roll back in the console).
set -euo pipefail

PROJECT="${1:-boson-quark}"
REGION="northamerica-northeast1"
SERVICE="${SERVICE:-quark-api}"
HOSTING_PROJECTS="${HOSTING_PROJECTS:-$PROJECT}"
# quark.study must use the API and database in boson-quark. Between 2026-12-12 and 2026-12-23 it was
# published against the old project by mistake, which split the data and cut it off from Stripe.
case " $HOSTING_PROJECTS " in *" boson-quark "*)
  if [ "$PROJECT" != boson-quark ]; then
    echo "Refusing to publish quark.study with the API and sign-in of $PROJECT. Run ./deploy-web.sh with no project." >&2
    exit 1
  fi ;;
esac
SITE="${SITE_URL:-https://quark.study}"
SITE="${SITE%/}"
# Every address the site is served from may call the API.
ORIGINS="https://quark.study,https://www.quark.study,https://planck.boson.systems,https://boson-planck.web.app,https://boson-planck.firebaseapp.com"  # Planck reads the growth dashboard API
for h in $HOSTING_PROJECTS; do ORIGINS="$ORIGINS,https://$h.web.app,https://$h.firebaseapp.com"; done
case ",$ORIGINS," in *",$SITE,"*) ;; *) ORIGINS="$ORIGINS,$SITE" ;; esac
cd "$(dirname "$0")"

# Only ship what is on GitHub main: refuse a checkout with local edits or another commit.
if [ "${ALLOW_LOCAL_BUILD:-}" != "1" ]; then
  git fetch -q origin main
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "This checkout has local changes. Deploy from a clean checkout of origin/main (bb-deploy-clean)." >&2
    exit 1
  fi
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    echo "This checkout is not at origin/main. Run: git checkout --detach origin/main, then rerun." >&2
    exit 1
  fi
fi

# Python 3 for small JSON reads. On Windows "python3" is often a Microsoft Store stub that does
# nothing, so try each name and keep the first that really runs (Git Bash usually has only "py").
PY=""
for c in python3 python "py -3"; do
  if $c -c 'import sys; sys.exit(0 if sys.version_info[0] == 3 else 1)' >/dev/null 2>&1; then PY="$c"; break; fi
done
[ -n "$PY" ] || { echo "Python 3 not found (tried python3, python, py -3). Install it or add it to PATH." >&2; exit 1; }

gcloud config set project "$PROJECT" >/dev/null
gcloud services enable firebasehosting.googleapis.com firebase.googleapis.com >/dev/null

echo "== Reading the API URL and Firebase web config"
API_URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
TOKEN="$(gcloud auth print-access-token)"
FB="https://firebase.googleapis.com/v1beta1/projects/$PROJECT/webApps"
APP="$(curl -fsS -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" "$FB" \
  | $PY -c 'import json,sys; a=json.load(sys.stdin).get("apps",[]); print(a[0]["name"] if a else "", end="")')"
if [ -z "$APP" ]; then
  echo "No Firebase web app found. Firebase console > Project settings > Your apps > add a Web app, then rerun." >&2
  exit 1
fi
CONFIG="$(curl -fsS -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" \
  "https://firebase.googleapis.com/v1beta1/$APP/config")"
cfg() { $PY -c "import json,sys; print(json.loads(sys.argv[1]).get(sys.argv[2],''), end='')" "$CONFIG" "$1"; }

export NEXT_PUBLIC_API_URL="$API_URL"
export NEXT_PUBLIC_FIREBASE_API_KEY="$(cfg apiKey)"
# Domain named on Google's sign-in screen: auth.quark.study is connected to boson-quark's Hosting
# (docs/DEPLOY.md, "Sign-in domain"). For another project, set FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com.
export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="${FIREBASE_AUTH_DOMAIN:-$([ "$PROJECT" = boson-quark ] && echo auth.quark.study || cfg authDomain)}"
export NEXT_PUBLIC_FIREBASE_PROJECT_ID="$(cfg projectId)"
echo "   API: $NEXT_PUBLIC_API_URL"
echo "   Firebase project: $NEXT_PUBLIC_FIREBASE_PROJECT_ID (sign-in domain $NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN)"

echo "== Building the site"
npm ci --no-audit --no-fund
npm run build

echo "== Pointing the API at the site address ($SITE)"
# ^;^ switches gcloud's list separator so the comma-separated origin list survives.
gcloud run services update "$SERVICE" --region "$REGION" \
  --update-env-vars "^;^BIRDBRAINS_CORS_ORIGINS=$ORIGINS;BIRDBRAINS_SITE_URL=$SITE" >/dev/null

# Uses your gcloud sign-in. If firebase-tools asks you to log in, run: npx firebase-tools login --no-localhost
for h in $HOSTING_PROJECTS; do
  echo "== Deploying to Firebase Hosting: $h"
  npx --yes firebase-tools@14 deploy --only hosting --project "$h" --non-interactive
done

echo
echo "Site is live at: $SITE"
for h in $HOSTING_PROJECTS; do echo "         and at: https://$h.web.app"; done
