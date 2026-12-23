#!/usr/bin/env bash
# One-time setup: every merge to main that touches the API or the site deploys itself.
#
#   cd ~/birdbrains && git pull && ./deploy/setup-auto-deploy.sh [gcp-project-id]
#
# Run in Cloud Shell as a project owner, after backend/deploy.sh and deploy-web.sh have
# worked once. Safe to run again. No key is created: the build runs as its own service
# account and nobody, including Claude, ever holds a credential for it.
#
# What it does:
#   1. enables Cloud Build, Artifact Registry, Cloud Run and Firebase Hosting APIs,
#   2. creates the build service account `quark-deployer` with only the roles a deploy needs,
#   3. creates the Cloud Build trigger `quark-main` on the main branch of TallPeasley/birdbrains
#      (deploys Cloud Run `quark-api` and the boson-quark Hosting site, i.e. https://quark.study).
# One click it cannot do for you: connect the GitHub repository to Cloud Build (it tells you).
set -euo pipefail

PROJECT="${1:-boson-quark}"
REGION="northamerica-northeast1"
SERVICE="${SERVICE:-quark-api}"
RUNTIME_SA="birdbrains-api@${PROJECT}.iam.gserviceaccount.com"
DEPLOYER="quark-deployer@${PROJECT}.iam.gserviceaccount.com"
TRIGGER="quark-main"
OWNER="TallPeasley"; REPO="birdbrains"
cd "$(dirname "$0")/.."

gcloud config set project "$PROJECT" >/dev/null
echo "== Enabling APIs"
gcloud services enable cloudbuild.googleapis.com artifactregistry.googleapis.com run.googleapis.com \
  firebasehosting.googleapis.com firebase.googleapis.com serviceusage.googleapis.com >/dev/null

echo "== Build service account (least privilege)"
gcloud iam service-accounts describe "$DEPLOYER" >/dev/null 2>&1 || \
  gcloud iam service-accounts create quark-deployer --display-name="Quark auto-deploy (Cloud Build)"
# A new service account takes a few seconds to be visible to IAM; retry instead of failing.
retry() { for i in 1 2 3 4 5 6 7 8; do "$@" >/dev/null 2>&1 && return 0; echo "   (waiting for the new account to propagate, try $i)"; sleep 8; done; "$@" >/dev/null; }
for role in roles/run.admin roles/artifactregistry.writer roles/firebasehosting.admin \
            roles/logging.logWriter roles/serviceusage.serviceUsageConsumer; do
  retry gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$DEPLOYER" --role="$role" \
    --condition=None
done
# Only when building in another project: the site is also published to boson-quark (the main address).
[ "$PROJECT" = boson-quark ] || for role in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding boson-quark --member="serviceAccount:$DEPLOYER" \
    --role="$role" --condition=None >/dev/null 2>&1 || \
    echo "   Could not give the build $role in boson-quark. Sign in as an owner of boson-quark and rerun." >&2
done
# Needed to deploy a service that runs as the API's account. Only that one account, not the project.
retry gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" --member="serviceAccount:$DEPLOYER" \
  --role=roles/iam.serviceAccountUser

# Python 3 for small JSON reads. On Windows "python3" is often a Microsoft Store stub that does
# nothing, so try each name and keep the first that really runs (Git Bash usually has only "py").
PY=""
for c in python3 python "py -3"; do
  if $c -c 'import sys; sys.exit(0 if sys.version_info[0] == 3 else 1)' >/dev/null 2>&1; then PY="$c"; break; fi
done
[ -n "$PY" ] || { echo "Python 3 not found (tried python3, python, py -3). Install it or add it to PATH." >&2; exit 1; }

echo "== Reading the public values the site is built with"
API_URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
TOKEN="$(gcloud auth print-access-token)"
FB="https://firebase.googleapis.com/v1beta1/projects/$PROJECT/webApps"
APP="$(curl -fsS -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" "$FB" \
  | $PY -c 'import json,sys; a=json.load(sys.stdin).get("apps",[]); print(a[0]["name"] if a else "", end="")')"
[ -n "$APP" ] || { echo "No Firebase web app found. Add one in the Firebase console, then rerun." >&2; exit 1; }
CONFIG="$(curl -fsS -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" \
  "https://firebase.googleapis.com/v1beta1/$APP/config")"
cfg() { $PY -c "import json,sys; print(json.loads(sys.argv[1]).get(sys.argv[2],''), end='')" "$CONFIG" "$1"; }
AUTH_DOMAIN="${FIREBASE_AUTH_DOMAIN:-$([ "$PROJECT" = boson-quark ] && echo auth.quark.study || cfg authDomain)}"  # see deploy-web.sh
SUBS="_SERVICE=$SERVICE,_API_URL=$API_URL,_FIREBASE_API_KEY=$(cfg apiKey),_FIREBASE_AUTH_DOMAIN=$AUTH_DOMAIN,_HOSTING_PROJECTS="

echo "== Trigger on main"
# Only changes to the API or the site deploy; docs-only merges do not.
INCLUDED='backend/**,app/**,components/**,lib/**,types/**,mocks/**,package.json,package-lock.json,next.config.mjs,tailwind.config.ts,postcss.config.mjs,tsconfig.json,firebase.json,deploy/**'
if gcloud builds triggers describe "$TRIGGER" >/dev/null 2>&1; then
  echo "   trigger $TRIGGER already exists (delete it in the console to recreate)"
elif ! gcloud builds triggers create github --name="$TRIGGER" \
      --repo-owner="$OWNER" --repo-name="$REPO" --branch-pattern='^main$' \
      --build-config=deploy/cloudbuild.yaml --included-files="$INCLUDED" \
      --service-account="projects/$PROJECT/serviceAccounts/$DEPLOYER" --substitutions="$SUBS"; then
  cat >&2 <<MSG

The GitHub repository is not connected to Cloud Build yet. One time, in the browser:
  Cloud console > Cloud Build > Triggers > "Connect repository" > GitHub (Cloud Build GitHub App)
  > sign in to GitHub, choose $OWNER/$REPO, then "Connect". Skip the "create a trigger" step it offers.
Then rerun this script.
MSG
  exit 1
fi

cat <<MSG

Done. From now on, a merge to main that changes the API or the site is deployed automatically.
  Watch builds : https://console.cloud.google.com/cloud-build/builds?project=$PROJECT
  Turn it off  : Cloud Build > Triggers > $TRIGGER > Disable
  Roll back    : see docs/DEPLOY.md
To test it now without a merge: gcloud builds triggers run $TRIGGER --branch=main
MSG
