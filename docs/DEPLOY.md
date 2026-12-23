# Auto-deploy from `main`

Merging to `main` makes the change live. No one shares a key with Claude; the Cloud Build trigger `quark-main` in `boson-quark` does the work as its own service account (`quark-deployer`).

> **Since 2026-12-09** the API (Cloud Run `quark-api`, https://quark-api-egtdaut36a-nn.a.run.app), Firestore, Storage, sign-in, nightly jobs and the site all live in `boson-quark`. `birdbrain-514606` is a fallback copy and holds the Google OAuth client, so don't delete it.
>
> **Not set up yet:** the `quark-main` trigger. It needs the GitHub repo connected to Cloud Build in `boson-quark` (step 1 below). Until then a merge reaches only the fallback, through its old trigger `birdbrains-main`. To update the live site after a merge, deploy by hand:
> ```
> cd backend && gcloud run deploy quark-api --project boson-quark --region northamerica-northeast1 --source .
> cd .. && ./deploy-web.sh
> ```
> Run both from a clean checkout of `origin/main`. Sections below that name `birdbrain-514606` describe the setup before the move.

## What runs on every merge (`deploy/cloudbuild.yaml`)
1. `test-backend`: backend pytest. A failure stops the build; nothing ships.
2. `build-site`: `npm run build` (Next.js static export).
3. `build-api-image` / `push-api-image`: container image to Artifact Registry (`cloud-run-source-deploy`).
4. `deploy-api`: `gcloud run deploy --image` on `quark-api` (`_SERVICE`, northamerica-northeast1). Env vars and secrets on the service are kept.
5. `health-check`: calls the API health URL; fails the build if it is not OK.
6. `publish-site`: `deploy/hosting_deploy.py` uploads `out/` to Firebase Hosting (REST API, metadata-server token).

The trigger only fires when files that matter change (`--included-files` in `deploy/setup-auto-deploy.sh`), so docs-only merges don't deploy.

## One-time setup
1. Cloud Build console (project `boson-quark`) > Triggers > Connect repository > GitHub (Cloud Build GitHub App) > `TallPeasley/birdbrains` (browser click, GitHub approval).
2. On Maalik's PC, in `Boson Sites\bb-deploy-main` moved to `origin/main`, after he types "go": `./deploy/setup-auto-deploy.sh` (defaults to `boson-quark`)
   (deploys and deploy setup run only from the PC since 2026-11-19, never from Cloud Shell)
3. Test: `gcloud builds triggers run quark-main --branch=main --project=boson-quark`

## Rollback
- API: Cloud Run (boson-quark) > `quark-api` > Revisions > send 100% traffic to the previous revision.
- Site: Firebase console > Hosting > release history > Rollback.

## Turn it off
`gcloud builds triggers update github quark-main --disabled --project=boson-quark` (or delete the trigger). Manual deploys (`backend/deploy.sh`, `deploy-web.sh`) still work.

## Status
Written and syntax-checked, but NOT yet run against real GCP/Firebase. Expect to fix a permission or flag on the first run.

## Site address (quark.study, since 2026-11-27)

The main address is **https://quark.study**, a custom domain on Firebase Hosting project `boson-quark`.
https://www.quark.study and https://quark.boson.systems are Firebase Hosting redirects to
https://quark.study. https://boson-quark.web.app and https://birdbrain-514606.web.app keep serving the
same build. The API, Firestore, Storage and Firebase Auth stay in `birdbrain-514606`, so the site is
still built with that project's Firebase web config. `deploy-web.sh` (and Cloud Build) publish the
same build to both `boson-quark` and `birdbrain-514606`; canonical links, the sitemap and robots.txt
point search engines at https://quark.study. The API's `BIRDBRAINS_SITE_URL` (Stripe and Classroom
return pages) is https://quark.study, and CORS allows quark.study, www.quark.study and every
web.app / firebaseapp.com address.

**Order matters.** Connect quark.study in Firebase Hosting (and wait for the certificate) before
deploying this code. If you must deploy first, run `SITE_URL=https://boson-quark.web.app ./deploy-web.sh`
so Stripe and Classroom send people back to an address that works, and run it again without
`SITE_URL` once quark.study is live.

One-time console steps (cannot be done from the repo; DNS and custom domains wait for Maalik's cutover "go"):

1. Firebase console, project **boson-quark** > Hosting > Add custom domain: `quark.study`. Add
   `www.quark.study` as a redirect to it, and `quark.boson.systems` as a redirect to
   `https://quark.study`. Paste the `TXT` and `A` records Firebase shows into Spaceship > Advanced DNS
   (`@` for quark.study, `www` for www.quark.study; `quark` in the boson.systems zone).
2. Firebase console, project **birdbrain-514606** > Authentication > Settings > Authorized domains >
   Add domain: `quark.study` (keep `boson-quark.web.app`). Without it Google and Microsoft sign-in
   fail on quark.study.
3. Google Cloud console, project **birdbrain-514606** > APIs & Services > Credentials > the
   "Browser key (auto created by Firebase)": if it has Website restrictions, add `https://quark.study/*`
   (keep `https://boson-quark.web.app/*`).
4. Google Auth Platform (birdbrain-514606) > Branding: set the home page to `https://quark.study`
   and add `quark.study` under Authorized domains. The Classroom redirect URI is the API's
   `/classroom/callback` and does not change. Canvas and Brightspace redirect URIs are on the API too
   (`/lms/canvas/callback`, `/lms/brightspace/callback`); see docs/LMS.md.
5. After the API and site are deployed with quark.study: Stripe > Settings > Billing > Customer portal:
   rerun `python backend/tools/stripe_setup.py --price 10` (its default site URL is now
   https://quark.study, so it sets the portal's return link there), or change "Default redirect link"
   by hand. Needs the Stripe key, so Maalik runs it on his PC.
6. Signed-in people are signed in per address: anyone who opens quark.study signs in once again.

## Sign-in domain (auth.quark.study)

Google's sign-in screen names the Firebase **auth domain**. All accounts live in Firebase project
`birdbrain-514606`, whose default auth domain is `birdbrain-514606.firebaseapp.com`, so that is what
students saw. quark.study can't be used directly: it is on Hosting project `boson-quark`, and its
`/__/auth/handler` would sign people into the wrong project. Instead, `auth.quark.study` is connected to
`birdbrain-514606`'s Hosting, which already serves the site (and with it the sign-in handler).

One time, in this order (switching the build first breaks sign-in):

1. Firebase console, project **birdbrain-514606** > Hosting > Add custom domain: `auth.quark.study`.
   Add the DNS records it shows at the quark.study registrar; wait for the certificate (status *Connected*).
2. Same project > Authentication > Settings > Authorized domains: add `auth.quark.study`
   (quark.study and www.quark.study should already be there).
3. Google Cloud console, project **birdbrain-514606** > APIs & Services > Credentials > the
   *Web client (auto created by Google Service)* OAuth client: add
   `https://auth.quark.study/__/auth/handler` to **Authorized redirect URIs** and
   `https://auth.quark.study` to **Authorized JavaScript origins**. If Microsoft sign-in is on, add the same
   redirect URI to the Azure app registration.
4. APIs & Services > OAuth consent screen (Branding): app name **Quark**, home page https://quark.study,
   Quark logo, authorized domain `quark.study`.
5. Build with the new domain: `FIREBASE_AUTH_DOMAIN=auth.quark.study ./deploy-web.sh`, and change the
   auto-deploy trigger's `_FIREBASE_AUTH_DOMAIN` substitution to `auth.quark.study`
   (`gcloud builds triggers update github birdbrains-main --update-substitutions=_FIREBASE_AUTH_DOMAIN=auth.quark.study`).

Google sign-in always shows the account chooser (`prompt: select_account` in `lib/session.tsx`),
so a second account can be picked on a phone already signed in to Google.

## Search engines (SEO)

- Public, indexable pages: `/`, `/how-it-works`, `/plans` (listed in `public/sitemap.xml`; bump `lastmod` when they change).
  Every signed-in screen uses `appPage()` from `lib/seo.ts`, which marks it `noindex, follow`.
- The home page carries schema.org JSON-LD (organization, site, app with plan prices, FAQ) built from `homeJsonLd()`.
- `app/opengraph-image.tsx` renders the link-preview card into `out/opengraph-image` at build; `firebase.json` serves it as `image/png`.
- **Google Search Console** (one-time, by hand): add a *Domain* property for `quark.study`, verify it with the TXT
  record Google gives you at the DNS provider, then submit `https://quark.study/sitemap.xml`. Do the same in
  Bing Webmaster Tools (it can import from Search Console). If you'd rather verify with a meta tag, build with
  `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<token>`.
