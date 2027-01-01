"""HTTP API (FastAPI). Run locally with ``uvicorn birdbrains.api:app``."""

import hashlib
import hmac
import json
import io
import logging
import os
import secrets
import string
import urllib.parse
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Annotated, Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Path as Path_, Query, Request, Response, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from PIL import Image

from . import mastery_affect_ledger as ledger_engine
from .billing import Billing, BillingError, plan_change
from .offers import (FREE_MONTH_DAYS, FREE_MONTH_PLAN, clean_code, free_month_view, offer_status, running,
                     start_free_month)
from .mailer import DEFAULT_FEEDBACK_URL, Mailer, MailError, thank_you_email
from .plans import PAID_PLANS, best_plan, has_feature, normalize_plan, plan_rank, required_plan
from .classroom import PDF_TYPE, SCOPES, STUDENT_SCOPES, Classroom, ClassroomError, expectations_text
from .lms import (LMS_PROVIDERS, SCHOOL_PROVIDERS, LmsError, LmsFactory, LmsProvider, Sealer, expired,
                  normalize_instance_url, school_key, school_provider, sso_uid)
from .upload_errors import READING_REASON_CODES, UPLOAD_ERRORS, UploadFailure, classify_pipeline_error, failure_body, reading_failure_code
from .auth import Authenticator
from .diagnosis import DiagnosisReader
from .batch_engine import BatchEngine, FlaggedGrading, is_flagged
from .privacy import PhotoScrubber, make_detector
from .photo_prep import pdf_pages, straighten
from .pipeline import ImageRef, Meter, PipelineEngine, SubmissionContext, configure_tracing
from .known_worksheets import apply_known_worksheet
from .questions import segment_questions, split_by_question
from .projections import parent_summary, to_api_grading, to_api_worksheet
from .quirks import tally as quirk_tally, upload_summary
from .schemas import (
    LEGACY_CODES,
    STUDENT_ID_PATTERN,
    ApiGrading,
    ApiPillarTally,
    ApiClass,
    ApiClassroomClass,
    ApiClassroomImport,
    ApiClassroomStudentWork,
    ApiCohortReport,
    ApiLmsProviderStatus,
    ApiLmsSyncResult,
    ApiProgressReport,
    ApiRosterStudent,
    ClassroomBetaRequest,
    ClassroomClassImportRequest,
    ClassroomImportRequest,
    LmsConnectRequest,
    LmsProviderId,
    LmsSyncRequest,
    ApiUploadTicket,
    ApiUsage,
    ApiPhoneUpload,
    ApiPhoneUploadLink,
    CreatePhoneUploadRequest,
    PROBLEM_LABEL_MAX,
    CreateUploadRequest,
    ApiParentSummary,
    ApiWorksheet,
    WorksheetContent,
    CreateClassRequest,
    CreateSchoolRequest,
    JoinClassRequest,
    CheckoutRequest,
    CreateOffersRequest,
    FreeMonthRequest,
    SetPlanRequest,
    UpdateOfferRequest,
    SetClassroomBetaRequest,
    SetLmsSchoolRequest,
    MarkTestRequest,
    SetTesterRequest,
    UpdateProfileRequest,
    CourseEnum,
    LinkChildRequest,
    AddChildRequest,
    RegisterRequest,
    VisitRequest,
    ClickRequest,
    ApiBatch,
    ApiBatchFile,
    ApiSavedWork,
    ChangeSubjectRequest,
    UpdateSavedWorkRequest,
    HandScoresRequest,
    KeepRequest,
    ApiPracticeProblem,
    ApiSlidesPractice,
    ApiTextbookProblem,
    BatchMode,
    ScaffoldingModeEnum,
    Stage1TranscriptionOutput,
    Stage2GradingAndAffectOutput,
    StudentLedger,
    SubmissionIngestionPayload,
    UserProfile,
    TesterViewRequest,
    AddRosterStudentRequest,
)
from .storage import BlobStorage
from .store import Store
from . import attribution as attr
from .documents import DocPart, DocumentEngine, FakeDocumentEngine, pptx_parts, sniff, sniff_saved
from .taxonomy import CURRICULUM, strand_for
from . import curricula, diagnosis, subject_grading, subjects

log = logging.getLogger(__name__)

MIN_SHORT_EDGE = 1080  # matches lib/imageQuality.ts
MIN_SHARPNESS_SCORE = 59  # the client's "Too Blurry" cut-off (variance 60) on its 0-100 scale
MAX_FILES = 6
VISITS_PER_DAY_CAP = 50_000  # anonymous visit records per day (see record_visit)
CLICKS_PER_DAY_CAP = 50_000  # anonymous tagged-link clicks per day (see record_click)
# Slides and textbook pages (POST /submissions/batch). Cloud Run caps a request at 32 MiB,
# so a batch is limited to 30 MB in all, whatever the per-file limit.
BATCH_MAX_FILES: dict[str, int] = {"SLIDES_DECK": 25, "TEXTBOOK_ASSIST": 10}
BATCH_MAX_FILE_BYTES = 25 * 1024 * 1024
BATCH_MAX_TOTAL_BYTES = 30 * 1024 * 1024
BATCH_HISTORY_LIMIT = 200
GRADINGS_PAGE = 50
# Work saved in a binder without being checked: not counted, only limited per request like a batch.
SAVED_MAX_FILES = 25
KEEP_DAYS = (0, 30, 90, 365)  # 0: until the family deletes it
BATCH_RUN_STALE_SECONDS = 360  # longer than the 300 s Cloud Run timeout: a run this old died
# Extra photos a student adds to an earlier upload (a re-shoot, or close-ups of single
# questions) are read together with the first ones. Capped so one upload stays one page.
MAX_TOTAL_FILES = 10
MAX_ADD_ROUNDS = 3
MAX_SUBJECT_CHANGES = 3  # each one reads and grades the page again
AUTO_SUBJECT = "auto"  # an upload's subject when Quark should work it out from the page
MAX_FILE_BYTES = 12 * 1024 * 1024
ALLOWED_TYPES = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
MAX_WORKSHEET_ATTEMPTS = 2
# Bug reports (POST /bug-reports): a short note and a few screenshots, from signed-in people.
BUG_CATEGORIES = ("payment", "upload", "grading", "account", "site", "other")
BUG_MAX_SCREENSHOTS = 4
BUG_MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024
BUG_REPORTS_PER_DAY = 10
UPLOAD_LINK_SECONDS = 15 * 60
# Phone camera links (the QR code on the upload screens): open for 15 minutes.
PHONE_LINK_SECONDS = 15 * 60
_ALNUM = string.ascii_letters + string.digits
# Every self-sign-up family lives in one consumer tenant; schools get their own.
CONSUMER_TENANT = "ten_consumer00"
TERMS_VERSION = "2026-12-30"  # the date on /terms; change it with lib/terms.ts
CONSENT_VERSION = "2026-12-28.2"  # the parent wording in components/account/AddChildForm.tsx; change both together
MAX_MANAGED_CHILDREN = 10


def under_13(birth_month: str) -> bool:
    """From "YYYY-MM". The day is not asked, so someone counts as 13 once that whole month has passed."""
    year, month = map(int, birth_month.split("-"))
    today = datetime.now(timezone.utc)
    return (today.year - year) * 12 + today.month - month <= 13 * 12


_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no look-alikes


def new_id(prefix: str) -> str:
    return f"{prefix}_" + "".join(secrets.choice(_ALNUM) for _ in range(12))


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class Deps:
    store: Store
    storage: BlobStorage
    pipeline: PipelineEngine
    batch: BatchEngine
    auth: Authenticator
    batch_token: Optional[str] = None
    growth_key: Optional[str] = None  # QUARK_GROWTH_KEY: read key for /internal/attribution
    documents: Optional[DocumentEngine] = None  # slides and textbook pages; None = the fake engine
    diagnosis: Optional[DiagnosisReader] = None  # diagnosis mode; None = the fake reader
    cors_origins: tuple[str, ...] = (
        "https://quark.study",  # main address (custom domain on boson-quark)
        "https://www.quark.study",  # redirects to quark.study
        "https://boson-quark.web.app",  # Firebase address, still served
        "https://boson-quark.firebaseapp.com",
        "https://birdbrain-514606.web.app",  # first Firebase address, still served
        "https://birdbrain-514606.firebaseapp.com",
        "http://localhost:3000",
    )
    inline_images: bool = False  # local mode: send image bytes to the model, there is no gs:// URI
    scrubber: PhotoScrubber = field(default_factory=PhotoScrubber)
    free_monthly_limit: int = 10  # uploads per student per calendar month on the Free plan
    billing: Optional[Billing] = None  # Stripe; None = upgrades not configured
    classroom: Optional[Classroom] = None  # Google Classroom OAuth; None = not configured
    lms_providers: dict[str, LmsProvider] = field(default_factory=dict)  # app-wide ones (Microsoft Edu)
    # Canvas and Brightspace: each school registers its own OAuth app; its keys live
    # sealed in ``lmsschools``. Both must be set for those two to work.
    lms_sealer: Optional[Sealer] = None
    lms_factory: Optional[LmsFactory] = None
    site_url: str = "https://quark.study"
    mailer: Optional[Mailer] = None  # Resend; None = thank-you emails are skipped (and logged)
    feedback_url: str = DEFAULT_FEEDBACK_URL  # BIRDBRAINS_FEEDBACK_URL; linked in the thank-you email


def deps_from_env() -> Deps:
    backend = os.environ.get("BIRDBRAINS_BACKEND", "gcp")
    model = os.environ.get("BIRDBRAINS_MODEL", "gemini")
    auth_mode = os.environ.get("BIRDBRAINS_AUTH", "firebase")
    project = os.environ.get("GOOGLE_CLOUD_PROJECT")
    on_cloud_run = bool(os.environ.get("K_SERVICE"))
    if on_cloud_run and (auth_mode != "firebase" or backend != "gcp"):
        raise RuntimeError("Dev auth and local storage are not allowed on Cloud Run")

    if backend == "gcp":
        from .storage import GcsStorage
        from .store import FirestoreStore

        store = FirestoreStore(project)
        storage = GcsStorage(os.environ["BIRDBRAINS_BUCKET"], project)
    else:
        from .storage import LocalStorage
        from .store import MemoryStore

        store = MemoryStore()
        storage = LocalStorage(os.environ.get("BIRDBRAINS_LOCAL_DIR", ".birdbrains-data"))

    if model == "gemini":
        from .batch_engine import GeminiBatchEngine
        from .pipeline import GeminiPipeline

        from .documents import GeminiDocumentEngine

        pipeline, batch = GeminiPipeline(project), GeminiBatchEngine(storage, project)
        documents: Optional[DocumentEngine] = GeminiDocumentEngine(project)
        diagnosis_reader: DiagnosisReader = diagnosis.GeminiDiagnosisReader(project)
    else:
        from .fake import FakeBatchEngine, FakePipeline

        pipeline, batch = FakePipeline(), FakeBatchEngine()
        documents = FakeDocumentEngine()
        diagnosis_reader = diagnosis.FakeDiagnosisReader()

    if auth_mode == "firebase":
        from .auth import FirebaseAuthenticator

        auth = FirebaseAuthenticator(project)
    else:
        from .auth import DevAuthenticator

        auth = DevAuthenticator()

    header = float(os.environ.get("BIRDBRAINS_HEADER_MASK", "0"))
    scrubber = PhotoScrubber(make_detector(project) if backend == "gcp" else None, header_fraction=header)

    env = os.environ.get
    billing = classroom = None
    if env("STRIPE_SECRET_KEY") and env("STRIPE_WEBHOOK_SECRET") and env("STRIPE_PRICE_ID"):
        from .billing import StripeBilling

        # STRIPE_PRICE_ID is Premium (it was the Pro price); STRIPE_MAX_PRICE_ID is Max.
        # STRIPE_AUTOMATIC_TAX=1 adds tax at checkout (Stripe Tax must be set up first).
        billing = StripeBilling(env("STRIPE_SECRET_KEY"), env("STRIPE_WEBHOOK_SECRET"), env("STRIPE_PRICE_ID"),
                                env("STRIPE_PORTAL_CONFIGURATION") or None, env("STRIPE_MAX_PRICE_ID") or None,
                                automatic_tax=env("STRIPE_AUTOMATIC_TAX") == "1")
    mailer = None
    if env("RESEND_API_KEY"):
        from .mailer import DEFAULT_SENDER, ResendMailer

        # BIRDBRAINS_EMAIL_FROM must be on a domain verified in Resend.
        mailer = ResendMailer(env("RESEND_API_KEY"), env("BIRDBRAINS_EMAIL_FROM") or DEFAULT_SENDER)
    if env("BIRDBRAINS_CLASSROOM") == "demo":
        if on_cloud_run:
            raise RuntimeError("The demo Classroom is not allowed on Cloud Run")
        from .demo_classroom import DemoClassroom

        classroom = DemoClassroom(env("BIRDBRAINS_PUBLIC_URL") or "http://localhost:8080")
    elif env("GOOGLE_OAUTH_CLIENT_ID") and env("GOOGLE_OAUTH_CLIENT_SECRET") and env("BIRDBRAINS_PUBLIC_URL"):
        from .classroom import GoogleClassroom

        classroom = GoogleClassroom(env("GOOGLE_OAUTH_CLIENT_ID"), env("GOOGLE_OAUTH_CLIENT_SECRET"),
                                    # On the site, not the API: Google only verifies domains we own.
                                    # app/(app)/classroom/callback passes it on to the API.
                                    (env("BIRDBRAINS_SITE_URL") or Deps.site_url).rstrip("/") + "/classroom/callback")

    lms_providers: dict[str, LmsProvider] = {}
    pub = env("BIRDBRAINS_PUBLIC_URL")
    if pub:
        pub = pub.rstrip("/")
        if env("MICROSOFT_OAUTH_CLIENT_ID") and env("MICROSOFT_OAUTH_CLIENT_SECRET"):
            from .lms import MicrosoftEduProvider

            lms_providers["microsoft_edu"] = MicrosoftEduProvider(
                env("MICROSOFT_OAUTH_CLIENT_ID"),
                env("MICROSOFT_OAUTH_CLIENT_SECRET"),
                f"{pub}/lms/microsoft_edu/callback",
                f"{pub}/auth/lms/microsoft_edu/callback",
            )

    lms_sealer = lms_factory = None
    if pub and env("BIRDBRAINS_LMS_KEY"):
        lms_sealer = Sealer(env("BIRDBRAINS_LMS_KEY"))
        lms_factory = lambda pid, school, _pub=pub: school_provider(pid, school, _pub)  # noqa: E731

    origins = os.environ.get("BIRDBRAINS_CORS_ORIGINS")
    return Deps(
        store=store,
        storage=storage,
        pipeline=pipeline,
        batch=batch,
        auth=auth,
        batch_token=os.environ.get("BIRDBRAINS_BATCH_TOKEN") or None,
        growth_key=os.environ.get("QUARK_GROWTH_KEY") or None,
        documents=documents,
        diagnosis=diagnosis_reader,
        cors_origins=tuple(o.strip() for o in origins.split(",")) if origins else Deps.cors_origins,
        inline_images=backend != "gcp",
        scrubber=scrubber,
        free_monthly_limit=int(os.environ.get("BIRDBRAINS_FREE_MONTHLY_SUBMISSIONS", "10")),
        billing=billing,
        classroom=classroom,
        lms_providers=lms_providers,
        lms_sealer=lms_sealer,
        lms_factory=lms_factory,
        site_url=(env("BIRDBRAINS_SITE_URL") or Deps.site_url).rstrip("/"),
        mailer=mailer,
        feedback_url=env("BIRDBRAINS_FEEDBACK_URL") or DEFAULT_FEEDBACK_URL,
    )


def create_app(deps: Optional[Deps] = None) -> FastAPI:
    d = deps or deps_from_env()
    configure_tracing()
    app = FastAPI(title="Quark API", version="0.1.0")

    @app.exception_handler(UploadFailure)
    async def upload_failure_handler(request: Request, exc: UploadFailure):
        """Same status and ``detail`` as before, plus the upload failure code and a plain next step."""
        return JSONResponse(failure_body(exc), status_code=exc.status_code, headers=exc.headers)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(d.cors_origins),
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Upload-Token", "X-Growth-Key"],
    )

    # ------------------------------------------------------------- auth helpers
    def current_uid(authorization: Annotated[Optional[str], Header()] = None) -> str:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(401, "Sign in required")
        return d.auth.verify(authorization[7:])

    def current_user(uid: Annotated[str, Depends(current_uid)]) -> dict:
        profile = d.store.get("users", uid)
        if not profile:
            raise HTTPException(403, "PROFILE_REQUIRED")
        return profile

    User = Annotated[dict, Depends(current_user)]

    def require_student_access(user: dict, student_id: str) -> None:
        """Students see themselves; parents see linked children. 404, not 403, so
        that ids cannot be probed."""
        if user["role"] == "teacher":  # teachers see the students they imported from Classroom
            roster = d.store.get("rosters", student_id)
            if not roster or roster["teacherUid"] != user["uid"]:
                raise HTTPException(404, "Not found")
            return
        allowed = [user.get("studentId")] if user["role"] == "student" else user.get("childStudentIds", [])
        if student_id not in allowed:
            raise HTTPException(404, "Not found")

    def tenant_of(doc: dict) -> str:
        return doc.get("tenantId") or CONSUMER_TENANT

    def owned(collection: str, doc_id: str, user: dict) -> dict:
        doc = d.store.get(collection, doc_id)
        if not doc or tenant_of(doc) != tenant_of(user):  # tenant check on every record read
            raise HTTPException(404, "Not found")
        require_student_access(user, doc["studentId"])
        return doc

    # ------------------------------------------------------------------ account
    @app.get("/health")
    @app.get("/healthz")
    def healthz():
        return {"ok": True}

    def profile_view(user: dict) -> dict:
        """The profile as the site sees it: the plan the account acts on, and a
        parent's linked students by name. The stored record is not changed."""
        out = dict(user)
        out["plan"] = account_plan(user)
        out["hasBilling"] = bool(user.get("stripeCustomerId"))  # the id itself stays server-side
        out["freeMonth"] = free_month_view(user)
        if user["role"] == "parent" or user.get("tester"):
            children = []
            for sid in user.get("childStudentIds", []):
                found = d.store.query("users", "studentId", sid)
                if found:
                    children.append({"studentId": sid, "name": found[0]["name"], "course": found[0].get("course"),
                                     "managed": found[0].get("managedBy") == user["uid"]})
            out["children"] = children
        return out

    def ensure_referral_code(user: dict) -> None:
        """Every account gets an invite code (quark.study/?ref=CODE). Accounts made before
        invite codes get one the next time they load their profile."""
        if user.get("referralCode"):
            return
        for _ in range(5):
            code = "".join(secrets.choice(_CODE_CHARS) for _ in range(7))
            if not d.store.get("referralcodes", code):
                break
        d.store.put("referralcodes", code, {"uid": user["uid"], "createdAt": now_iso()})
        user["referralCode"] = code
        d.store.put("users", user["uid"], user)

    @app.get("/me", response_model=UserProfile)
    def me(user: User):
        ensure_referral_code(user)
        return profile_view(user)

    def ensure_own_student(user: dict, course: Optional[CourseEnum] = None) -> str:
        """Give an account its own student record (id, course, link code) if it has none."""
        if not user.get("studentId"):
            code = "".join(secrets.choice(_CODE_CHARS) for _ in range(8))
            user |= {"studentId": new_id("stu"), "course": (course or CourseEnum("MPM2D")).value, "linkCode": code}
            d.store.put("linkcodes", code, {"studentId": user["studentId"]})
        elif course:
            user["course"] = course.value
        return user["studentId"]

    @app.post("/me/tester-view", response_model=UserProfile)
    def tester_view(body: TesterViewRequest, user: User):
        """Testing accounts switch between the student, parent and teacher views and
        between Free, Premium and Max. All three views show the tester's own uploads: as a
        parent they are linked to themselves, as a teacher they are on their own list."""
        if user.get("tester") is not True:
            raise HTTPException(403, "Only testing accounts can switch views")
        if body.plan:
            user["testerPlan"] = body.plan
        if body.role or body.course:
            sid = ensure_own_student(user, body.course)
            role = body.role or user["role"]
            user["role"] = role
            if role == "parent" and sid not in user.setdefault("childStudentIds", []):
                user["childStudentIds"].append(sid)
            if role == "teacher":
                roster = d.store.get("rosters", sid)
                if not roster or roster.get("teacherUid") != user["uid"]:
                    d.store.put("rosters", sid, {"studentId": sid, "teacherUid": user["uid"], "name": user["name"],
                                                 "course": user.get("course") or "MPM2D", "linkedAccount": True,
                                                 "tenantId": tenant_of(user)})
        d.store.put("users", user["uid"], user)
        return profile_view(user)

    @app.post("/me", response_model=UserProfile)
    def register(body: RegisterRequest, uid: Annotated[str, Depends(current_uid)]):
        existing = d.store.get("users", uid)
        if existing:
            return existing  # role is fixed once chosen
        if body.role == "student":
            if not body.birthMonth:
                raise HTTPException(422, "Please refresh the page, then enter the month and year you were born.")
            if under_13(body.birthMonth):
                d.auth.delete_user(uid)  # keep nothing about a child who came without a parent
                raise HTTPException(403, "PARENT_REQUIRED")
        if not body.agreed:
            raise HTTPException(422, "Please agree to the Terms of Use to sign up. If you can’t see that box, refresh the page.")
        profile = {"uid": uid, "role": body.role, "name": body.name.strip(), "childStudentIds": [],
                   "tenantId": CONSUMER_TENANT, "classIds": [], "plan": "free", "createdAt": now_iso(),
                   "termsAgreed": {"version": TERMS_VERSION, "at": now_iso()}}
        if body.role == "student":
            code = "".join(secrets.choice(_CODE_CHARS) for _ in range(8))
            profile |= {"studentId": new_id("stu"), "linkCode": code,
                        # Not asked at sign-up: the site asks for grade and area before the first upload.
                        "course": body.course.value if body.course else None}
            d.store.put("linkcodes", code, {"studentId": profile["studentId"]})
        if body.attribution and (body.attribution.first or body.attribution.last):
            touches = body.attribution.model_dump(mode="json", exclude_none=True)
            first = touches.get("first") or touches.get("last")
            profile["attribution"] = touches | {"channel": attr.channel(first)}
            ref = (first or {}).get("ref") or (touches.get("last") or {}).get("ref")
            referrer = d.store.get("referralcodes", ref.upper()) if ref else None
            if referrer and referrer["uid"] != uid:
                profile["referredBy"] = referrer["uid"]
        d.store.put("users", uid, profile)
        ensure_referral_code(profile)
        return profile

    @app.post("/attribution/visit", status_code=204)
    def record_visit(body: VisitRequest):
        """One anonymous visit a day per visitor who allowed cookies. No sign-in, no IP,
        no user agent. A daily cap keeps a flood from filling the store."""
        day = now_iso()[:10]
        doc_id = f"{body.visitorId}:{day}"
        if d.store.get("visits", doc_id):
            return Response(status_code=204)
        if not d.store.add_to_counter("visitcounts", day, 1, limit=VISITS_PER_DAY_CAP):
            return Response(status_code=204)
        touch = body.touch.model_dump(mode="json", exclude_none=True)
        touch.pop("at", None)
        d.store.put("visits", doc_id, touch | {"visitorId": body.visitorId, "at": now_iso(),
                                               "channel": attr.channel(touch)})
        return Response(status_code=204)

    @app.post("/attribution/click", status_code=204)
    def record_click(body: ClickRequest):
        """One arrival on a tagged link (utm_source, utm_campaign or ?ref=), counted
        whether or not the visitor allowed cookies, so a partner's link shows every view.
        Nothing on the device is read or written for it, and it holds no visitor id, IP
        or user agent. Untagged arrivals are ignored; a daily cap limits flooding."""
        touch = body.touch.model_dump(mode="json", exclude_none=True)
        touch.pop("at", None)
        if not (touch.get("source") or touch.get("campaign") or touch.get("ref")):
            return Response(status_code=204)
        if not d.store.add_to_counter("clickcounts", now_iso()[:10], 1, limit=CLICKS_PER_DAY_CAP):
            return Response(status_code=204)
        d.store.put("clicks", f"c_{uuid.uuid4().hex}", touch | {
            "at": now_iso(), "consented": body.consented, "channel": attr.channel(touch)})
        return Response(status_code=204)

    def require_growth_key(x_growth_key: Annotated[Optional[str], Header()] = None) -> None:
        """The growth dashboard's read key (QUARK_GROWTH_KEY). Read-only, aggregate data."""
        if not d.growth_key:
            raise HTTPException(503, "Growth dashboard is not configured")
        if not x_growth_key or not hmac.compare_digest(x_growth_key, d.growth_key):
            raise HTTPException(401, "Bad growth key")

    @app.get("/internal/attribution", dependencies=[Depends(require_growth_key)])
    def attribution_summary(days: Annotated[int, Query(ge=1, le=365)] = 30):
        """Where visitors and sign-ups came from. Read by the Planck growth dashboard."""
        since = attr.since_iso(days)
        users = [u for u in d.store.query_since("users", "createdAt", since) if not u.get("managedBy")]
        visits = d.store.query_since("visits", "at", since)
        clicks = d.store.query_since("clicks", "at", since)
        recent = sorted(users, key=lambda u: u.get("createdAt", ""), reverse=True)[:80]
        emails = d.auth.emails_for_uids([u["uid"] for u in recent if u.get("uid")])
        return attr.summary(users, visits, days, clicks=clicks, emails=emails)

    @app.post("/internal/accounts/{uid}/test", dependencies=[Depends(require_growth_key)])
    def mark_test_account(uid: str, body: MarkTestRequest):
        """Mark (or unmark) an account as a test account: it leaves the growth counts.
        It changes nothing the account itself can see."""
        profile = d.store.get("users", uid)
        if not profile:
            raise HTTPException(404, "Unknown user")
        if body.test:
            profile["internal"] = True
        else:
            profile.pop("internal", None)
        d.store.put("users", uid, profile)
        return {"uid": uid, "test": attr.is_test_account(profile)}

    @app.delete("/internal/accounts/{uid}", status_code=204, dependencies=[Depends(require_growth_key)])
    def delete_test_account(uid: str):
        """Delete a test account and all its data, the same way the account could delete
        itself. Only accounts already marked as test accounts can be deleted here."""
        profile = d.store.get("users", uid)
        if not profile:
            raise HTTPException(404, "Unknown user")
        if not attr.is_test_account(profile):
            raise HTTPException(409, "Mark it as a test account first")
        delete_account(profile)
        return Response(status_code=204)

    @app.post("/me/children", response_model=UserProfile)
    def link_child(body: LinkChildRequest, user: User):
        if user["role"] != "parent":
            raise HTTPException(403, "Only parent accounts can link a student")
        link = d.store.get("linkcodes", body.linkCode.strip().upper())
        if not link:
            raise HTTPException(404, "That link code was not recognised")
        if link["studentId"] not in user["childStudentIds"]:
            user["childStudentIds"].append(link["studentId"])
            d.store.put("users", user["uid"], user)
        return profile_view(user)

    def managed_child(user: dict, student_id: str) -> dict:
        found = d.store.query("users", "studentId", student_id)
        if user["role"] != "parent" or not found or found[0].get("managedBy") != user["uid"]:
            raise HTTPException(404, "Not found")
        return found[0]

    @app.post("/me/children/new", response_model=UserProfile)
    def add_child(body: AddChildRequest, user: User):
        """A parent sets up a child under their own account and gives consent for them.
        The child gets a student record but no email, password or sign-in."""
        if user["role"] != "parent":
            raise HTTPException(403, "Only parent accounts can add a child")
        if len(d.store.query("users", "managedBy", user["uid"])) >= MAX_MANAGED_CHILDREN:
            raise HTTPException(409, f"You can add up to {MAX_MANAGED_CHILDREN} children")
        sid = new_id("stu")
        uid = f"managed_{sid}"
        d.store.put("users", uid, {
            "uid": uid, "role": "student", "name": body.name.strip(), "studentId": sid, "course": body.course.value,
            "childStudentIds": [], "tenantId": tenant_of(user), "classIds": [], "plan": "free", "createdAt": now_iso(),
            "managedBy": user["uid"], "consent": {"by": user["uid"], "at": now_iso(), "version": CONSENT_VERSION}})
        user["childStudentIds"].append(sid)
        d.store.put("users", user["uid"], user)
        return profile_view(user)

    @app.patch("/me/children/{student_id}", response_model=UserProfile)
    def update_child(student_id: str, body: UpdateProfileRequest, user: User):
        """Name and grade of a child this parent added."""
        child = managed_child(user, student_id)
        child["name"] = body.name.strip()
        if body.course:
            child["course"] = body.course.value
        d.store.put("users", child["uid"], child)
        return profile_view(user)

    def student_profile(student_id: str) -> dict:
        found = d.store.query("users", "studentId", student_id)
        if found:
            return found[0]
        roster = d.store.get("rosters", student_id)  # imported from Classroom: no account of their own
        if not roster:
            raise HTTPException(404, "Not found")
        return roster

    @app.patch("/me", response_model=UserProfile)
    def update_profile(body: UpdateProfileRequest, user: User):
        user["name"] = body.name.strip()
        if body.course and user.get("role") == "student" and user.get("studentId"):
            user["course"] = body.course.value
        d.store.put("users", user["uid"], user)
        return profile_view(user)

    # ------------------------------------------------------------ plans + usage
    def linked_accounts(student_id: str) -> list[dict]:
        """The student's own account, parents linked to them, and the teacher who
        imported them from Classroom."""
        accounts = d.store.query("users", "studentId", student_id) + \
            d.store.query_contains("users", "childStudentIds", student_id)
        roster = d.store.get("rosters", student_id)
        if roster and (teacher := d.store.get("users", roster["teacherUid"])):
            accounts.append(teacher)
        return accounts

    def is_tester(student_id: str) -> bool:
        """Testing accounts: no monthly cap, the same photo can be sent again, and
        every paid feature is on. Only POST /internal/testers (batch token) sets the
        flag; no route a signed-in user can call writes it."""
        return any(a.get("tester") is True for a in linked_accounts(student_id))

    def account_plan(account: dict) -> str:
        """The plan an account acts on (free, premium or max). Testing accounts pick
        their plan themselves (POST /me/tester-view) to see each one; they are Max
        until they pick."""
        if account.get("tester") is True:
            return normalize_plan(account.get("testerPlan") or "max")
        month = running(account)
        return best_plan([account.get("plan"), month["plan"] if month else None])

    def effective_plan(student_id: str) -> str:
        """The best plan among the student, a parent linked to them, and the teacher
        who imported them from Classroom. A testing account linked to the student
        decides alone (its plan switch), so a tester can see the Free view."""
        accounts = linked_accounts(student_id)
        testers = [a for a in accounts if a.get("tester") is True]
        return best_plan(account_plan(a) for a in (testers or accounts))

    def plan_gate(plan: str, feature: str) -> None:
        """402 PREMIUM_ONLY or MAX_ONLY when the plan does not include the feature."""
        if not has_feature(plan, feature):
            raise HTTPException(402, f"{required_plan(feature).upper()}_ONLY")

    def never_worked(upload: dict) -> bool:
        """An upload (submission or batch) that gave the student nothing: unreadable, or
        it failed on our side. These do not use the monthly allowance. An upload that has
        a diagnostic keeps its slot even when a later re-read of it fails."""
        return upload["status"] in ("NEEDS_RETAKE", "FAILED") and not upload.get("gradingId")

    def give_slot_back(upload: dict) -> None:
        """Take a failed upload off the month's counter, once. The caller stores the record."""
        if upload.get("slotReturned") or not never_worked(upload):
            return
        counter_id = f"{upload['studentId']}_{upload['uploadedAt'][:7]}"
        if d.store.get("usagecounters", counter_id):  # no counter yet: usage() seeds it without failures
            d.store.add_to_counter("usagecounters", counter_id, -1)
        upload["slotReturned"] = True

    def take_slot_again(upload: dict) -> None:
        """Running a failed upload again uses a slot again, so retries can't pass the
        Free cap. 402 when the allowance has been used since. The caller stores the record."""
        if not upload.get("slotReturned"):
            return
        current = usage(upload["studentId"])
        month = upload["uploadedAt"][:7]
        if not d.store.add_to_counter("usagecounters", f"{upload['studentId']}_{month}", 1,
                                      limit=current.monthlyLimit, seed=current.usedThisMonth,
                                      fields={"studentId": upload["studentId"], "month": month}):
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
        upload.pop("slotReturned")

    def return_old_failures(student_id: str) -> None:
        """Failures from before failed uploads were free still sit in this month's counter."""
        month = f"{datetime.now(timezone.utc):%Y-%m}"
        for collection, key in (("submissions", "submissionId"), ("batches", "batchId")):
            for upload in d.store.query(collection, "studentId", student_id):
                if (upload["uploadedAt"].startswith(month) and never_worked(upload)
                        and not upload.get("slotReturned")):
                    give_slot_back(upload)
                    d.store.put(collection, upload[key], upload)

    def usage(student_id: str) -> ApiUsage:
        now = datetime.now(timezone.utc)
        month = now.strftime("%Y-%m")
        used = sum(1 for s in d.store.query("submissions", "studentId", student_id)
                   if s["uploadedAt"].startswith(month) and not never_worked(s))
        used += sum(1 for b in d.store.query("batches", "studentId", student_id)
                    if b["uploadedAt"].startswith(month) and not never_worked(b))  # a slides or textbook batch is one upload
        plan = effective_plan(student_id)
        # Testers on the Free view see the meter but never hit the cap (see ingest).
        limit = (d.free_monthly_limit if not has_feature(plan, "unlimited_uploads") and not is_tester(student_id)
                 else None)
        nxt = datetime(now.year + (now.month == 12), now.month % 12 + 1, 1, tzinfo=timezone.utc)
        return ApiUsage(studentId=student_id, plan=plan, monthlyLimit=limit, usedThisMonth=used,
                        remaining=None if limit is None else max(limit - used, 0), resetsAt=nxt.isoformat())

    @app.get("/students/{student_id}/usage", response_model=ApiUsage)
    def get_usage(student_id: str, user: User):
        require_student_access(user, student_id)
        return usage(student_id)

    # ------------------------------------------------------- classes (students)
    def class_view(cls: dict) -> ApiClass:
        school = d.store.get("schools", cls["schoolId"]) or {}
        return ApiClass(classId=cls["classId"], className=cls["className"], gradeLevel=cls["gradeLevel"],
                        schoolId=cls["schoolId"], schoolName=school.get("schoolName", ""))

    @app.get("/me/classes", response_model=list[ApiClass])
    def my_classes(user: User):
        return [class_view(c) for cid in user.get("classIds", []) if (c := d.store.get("classes", cid))]

    @app.post("/me/classes", response_model=list[ApiClass])
    def join_class(body: JoinClassRequest, user: User):
        if user["role"] != "student":
            raise HTTPException(403, "Only student accounts can join a class")
        link = d.store.get("joincodes", body.joinCode.strip().upper())
        cls = link and d.store.get("classes", link["classId"])
        if not cls:
            raise HTTPException(404, "That class code was not recognised")
        if cls["classId"] not in user.setdefault("classIds", []):
            user["classIds"].append(cls["classId"])
            d.store.put("users", user["uid"], user)
        return my_classes(user)

    @app.delete("/me/classes/{class_id}", response_model=list[ApiClass])
    def leave_class(class_id: str, user: User):
        if class_id in user.get("classIds", []):
            user["classIds"].remove(class_id)
            d.store.put("users", user["uid"], user)
        return my_classes(user)

    # ------------------------------------------------------------- bug reports
    @app.post("/bug-reports", status_code=201)
    def create_bug_report(
        user: User,
        category: Annotated[str, Form(max_length=16)],
        message: Annotated[str, Form(min_length=1, max_length=4000)],
        page: Annotated[str, Form(max_length=300)] = "",
        files: Annotated[list[UploadFile], File()] = [],  # noqa: B006 (FastAPI reads the default)
    ):
        """Someone tells us something is broken, with up to 4 screenshots. Screenshots are
        decoded and saved again, which drops hidden photo data (location, camera); the
        bucket deletes them after 90 days (deploy.sh), and delete-my-data removes them."""
        if category not in BUG_CATEGORIES:
            raise HTTPException(422, "Pick one of the listed problem types")
        if not message.strip():
            raise HTTPException(422, "Please describe what went wrong")
        if len(files) > BUG_MAX_SCREENSHOTS:
            raise HTTPException(422, f"Attach up to {BUG_MAX_SCREENSHOTS} screenshots")
        shots = []
        for upload in files:
            data = upload.file.read(BUG_MAX_SCREENSHOT_BYTES + 1)
            if len(data) > BUG_MAX_SCREENSHOT_BYTES:
                raise HTTPException(413, "Each screenshot must be 8 MB or smaller")
            try:
                with Image.open(io.BytesIO(data)) as img:
                    fmt = img.format
                    if fmt not in ALLOWED_TYPES:
                        raise ValueError(fmt)
                    img.load()
                    clean = img.convert("RGB") if fmt == "JPEG" else img.copy()
                out = io.BytesIO()
                clean.save(out, fmt)  # re-encoded: no EXIF or other metadata
            except Exception:
                raise HTTPException(422, "Screenshots must be JPEG, PNG or WebP images")
            shots.append((out.getvalue(), fmt))
        day = now_iso()[:10]
        if not d.store.add_to_counter("bugreportcounters", f"{user['uid']}_{day}", 1, limit=BUG_REPORTS_PER_DAY,
                                      fields={"uid": user["uid"], "day": day}):
            raise HTTPException(429, "That's a lot of reports today. Please try again tomorrow.")
        report_id = new_id("bug")
        paths = []
        for n, (data, fmt) in enumerate(shots, start=1):
            ext = fmt.lower().replace("jpeg", "jpg")
            path = f"bugreports/{user['uid']}/{report_id}/{n}.{ext}"
            d.storage.write_bytes(path, data, ALLOWED_TYPES[fmt])
            paths.append(path)
        d.store.put("bugreports", report_id, {
            "reportId": report_id, "uid": user["uid"], "role": user.get("role"), "plan": user.get("plan", "free"),
            "category": category, "message": message.strip(), "page": page.strip(), "screenshots": paths,
            "status": "open", "createdAt": now_iso()})
        log.info("Bug report %s (%s) with %d screenshot(s)", report_id, category, len(paths))
        return {"reportId": report_id, "screenshots": len(paths)}

    @app.get("/internal/bug-reports", dependencies=[Depends(require_growth_key)])
    def list_bug_reports(days: Annotated[int, Query(ge=1, le=365)] = 30):
        """Recent bug reports, newest first, for Maalik to read (QUARK_GROWTH_KEY)."""
        reports = d.store.query_since("bugreports", "createdAt", attr.since_iso(days))
        emails = d.auth.emails_for_uids(list({r["uid"] for r in reports}))
        return [r | {"email": emails.get(r["uid"]), "screenshots": len(r.get("screenshots", []))}
                for r in sorted(reports, key=lambda r: r["createdAt"], reverse=True)]

    @app.get("/internal/bug-reports/{report_id}/screenshots/{n}", dependencies=[Depends(require_growth_key)])
    def bug_report_screenshot(report_id: str, n: Annotated[int, Path_(ge=1, le=BUG_MAX_SCREENSHOTS)]):
        report = d.store.get("bugreports", report_id)
        if not report or n > len(report.get("screenshots", [])):
            raise HTTPException(404, "Not found")
        path = report["screenshots"][n - 1]
        try:
            data = d.storage.read_bytes(path)
        except Exception:
            raise HTTPException(410, "This screenshot was deleted after 90 days")
        ext = path.rsplit(".", 1)[-1]
        return Response(data, media_type={"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}[ext],
                        headers={"Cache-Control": "no-store"})

    def purge_bug_reports(uid: str) -> None:
        for r in d.store.query("bugreports", "uid", uid):
            d.store.delete("bugreports", r["reportId"])
        d.storage.delete_prefix(f"bugreports/{uid}/")

    # ------------------------------------------------------- delete my data
    def cancel_billing(profile: dict) -> None:
        """An account being deleted stops paying: cancel its Stripe subscriptions now.
        A Stripe outage must not block deletion, so a failure is logged, not raised."""
        if d.billing and profile.get("stripeCustomerId"):
            try:
                n = d.billing.cancel_subscriptions(profile["stripeCustomerId"])
                log.info("Cancelled %d Stripe subscription(s) for deleted account %s", n, profile["uid"])
            except BillingError:
                log.exception("Could not cancel Stripe subscriptions for deleted account %s", profile["uid"])

    def purge_saved(record: dict) -> None:
        d.storage.delete_prefix(f"binders/{record['studentId']}/saved/{record['savedId']}/")
        d.store.delete("savedwork", record["savedId"])

    def keep_for(record: dict, days: int) -> None:
        """Set how long a record's files are kept, from today. 0 keeps them until they are deleted."""
        record["expires"] = days > 0  # what the nightly job looks up
        record["deleteOn"] = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat() if days else None

    def past_date(record: dict) -> bool:
        return bool(record.get("deleteOn")) and record["deleteOn"] <= now_iso()

    def purge_photos(record: dict) -> None:
        """Delete the photos of a checked page. Its result stays."""
        for f in record["files"]:
            d.storage.delete_prefix(f["path"].rsplit("/", 1)[0] + "/")
            if f.get("sha256"):
                d.store.delete("imagehashes", f"{record['studentId']}_{f['sha256']}")
        record.update(files=[], expires=False, deleteOn=None)
        d.store.put("submissions", record["submissionId"], record)

    def purge_past_date() -> int:
        """Delete files whose chosen date has passed. Until then they are only hidden."""
        gone = 0
        for collection, purge in (("savedwork", purge_saved), ("submissions", purge_photos)):
            for record in d.store.query(collection, "expires", True):
                if not past_date(record):
                    continue
                try:
                    purge(record)
                    gone += 1
                except Exception:  # one bad record must not stop the rest; it is tried again tomorrow
                    log.exception("Deleting expired files failed")
        return gone

    def purge_student(student_id: str) -> None:
        """Remove every record and photo for one student, their account and links."""
        for sub in d.store.query("submissions", "studentId", student_id):
            for f in sub.get("files", []):
                if f.get("sha256"):
                    d.store.delete("imagehashes", f"{student_id}_{f['sha256']}")
            d.store.delete("transcriptions", sub["submissionId"])
            d.store.delete("submissions", sub["submissionId"])
        for b in d.store.query("batches", "studentId", student_id):
            d.store.delete("batches", b["batchId"])
        for w in d.store.query("savedwork", "studentId", student_id):
            d.store.delete("savedwork", w["savedId"])
        for c in d.store.query("diagnosischecks", "studentId", student_id):
            d.store.delete("diagnosischecks", c["checkId"])
        d.storage.delete_prefix(f"submissions/{student_id}/")  # photos and batch files
        d.storage.delete_prefix(f"binders/{student_id}/")  # work kept in the binders
        for g in d.store.query("gradings", "studentId", student_id):
            d.store.delete("worksheets", g["gradingId"])
            d.store.delete("gradings", g["gradingId"])
        d.store.delete("ledgers", student_id)
        for c in d.store.query("usagecounters", "studentId", student_id):
            d.store.delete("usagecounters", f"{student_id}_{c['month']}")
        d.store.delete("rosters", student_id)
        for g in d.store.query("classroomgrades", "studentId", student_id):
            d.store.delete("classroomgrades", g["id"])
        for parent in d.store.query_contains("users", "childStudentIds", student_id):
            parent["childStudentIds"].remove(student_id)
            d.store.put("users", parent["uid"], parent)
        for profile in d.store.query("users", "studentId", student_id):
            if profile.get("linkCode"):
                d.store.delete("linkcodes", profile["linkCode"])
            cancel_billing(profile)
            purge_bug_reports(profile["uid"])
            d.store.delete("users", profile["uid"])
            d.auth.delete_user(profile["uid"])

    @app.delete("/students/{student_id}", status_code=204)
    def delete_student_data(student_id: str, user: User):
        """A student deletes themselves, or a linked parent deletes their child."""
        require_student_access(user, student_id)
        purge_student(student_id)
        return Response(status_code=204)

    @app.delete("/me", status_code=204)
    def delete_me(user: User):
        delete_account(user)
        return Response(status_code=204)

    def delete_account(user: dict) -> None:
        """Remove an account and everything it owns (delete-my-data, and test accounts)."""
        if user["role"] == "student" and user.get("studentId"):
            purge_student(user["studentId"])
        else:
            if user["role"] == "teacher":
                for r in d.store.query("rosters", "teacherUid", user["uid"]):
                    if d.store.query("users", "studentId", r["studentId"]):
                        d.store.delete("rosters", r["studentId"])  # has their own account: keep it
                    else:
                        purge_student(r["studentId"])
                disconnect_classroom(user)
                d.store.delete("classroombeta", user["uid"])  # holds their Google email
                for pid in LMS_PROVIDERS:
                    disconnect_lms(user, pid)
            for child in d.store.query("users", "managedBy", user["uid"]):
                purge_student(child["studentId"])  # nobody else can open or delete it
            cancel_billing(user)
            purge_bug_reports(user["uid"])
            d.store.delete("users", user["uid"])
            d.auth.delete_user(user["uid"])

    # -------------------------------------------------------------- submissions
    @app.post("/submissions", response_model=SubmissionIngestionPayload, status_code=201)
    def create_submission(
        user: User,
        studentId: Annotated[str, Form(pattern=STUDENT_ID_PATTERN)],
        sharpnessScore: Annotated[float, Form(ge=0, le=100)],
        files: Annotated[list[UploadFile], File()],
        # Optional: students just upload. The reading step works out the course, unit
        # and topic from the page (see process_submission).
        course: Annotated[Optional[CourseEnum], Form()] = None,
        # What this page is about (a subject id), when it is not the student's usual course.
        # "auto": Quark works it out from the page (see detect_course).
        subject: Annotated[str, Form(max_length=32)] = "",
        unitTopic: Annotated[str, Form(max_length=200)] = "",
        # Set when the photo is work for one problem of a practice worksheet.
        worksheetGradingId: Annotated[str, Form(max_length=64)] = "",
        worksheetProblem: Annotated[str, Form(max_length=PROBLEM_LABEL_MAX)] = "",
        # Set when a student uploads a test for one of their Google Classroom assignments.
        classroomCourseId: Annotated[str, Form(max_length=64)] = "",
        classroomWorkId: Annotated[str, Form(max_length=64)] = "",
    ):
        require_student_access(user, studentId)
        if not 1 <= len(files) <= MAX_FILES:
            raise UploadFailure(422, 107, f"Attach between 1 and {MAX_FILES} photos")
        blobs = [upload.file.read(MAX_FILE_BYTES + 1) for upload in files]
        worksheet = worksheet_context(worksheetGradingId, worksheetProblem, studentId)
        detect = subject == AUTO_SUBJECT and not worksheet
        course = upload_course(user, studentId, course, "" if detect else subject, worksheet)
        return ingest(user["uid"], tenant_of(user), studentId, course, unitTopic, sharpnessScore, blobs,
                      worksheet=worksheet, detect=detect,
                      classroom=classroom_context(user, classroomCourseId, classroomWorkId, studentId))

    def worksheet_context(grading_id: str, problem: str, student_id: str) -> Optional[dict]:
        """The worksheet problem an upload answers, kept on the submission. Only a
        grading of the same student is accepted."""
        if not grading_id:
            return None
        grading = d.store.get("gradings", grading_id)
        if not grading or grading.get("studentId") != student_id:
            raise HTTPException(404, "Not found")
        return {"gradingId": grading_id, "problem": problem.strip()[:PROBLEM_LABEL_MAX]}

    def upload_course(user: dict, student_id: str, course: Optional[CourseEnum] = None,
                      subject: Optional[str] = None, worksheet: Optional[dict] = None) -> CourseEnum:
        """The course an upload is graded for: the one sent, else the STUDENT's own (not the
        parent or teacher sending it), moved to the subject picked for this page."""
        if course is None:
            owner = user if user.get("studentId") == student_id else next(
                iter(d.store.query("users", "studentId", student_id)), {})
            course = CourseEnum(owner.get("course") or user.get("course") or CourseEnum.MPM2D.value)
        if worksheet:
            subject = "math"  # practice worksheets are maths
        if not subject:
            return course
        try:
            return CourseEnum(curricula.course_for_subject(course.value, subject))
        except ValueError:
            raise UploadFailure(422, 109)

    def check_photos(blobs: list[bytes], first_index: int = 0):
        """Size, format and resolution checks. Returns (index, bytes, mime, ext, sha256)
        per photo and the smallest photo's size."""
        stored, smallest = [], None
        for i, data in enumerate(blobs, start=first_index):
            if len(data) > MAX_FILE_BYTES:
                raise UploadFailure(413, 106, "Each photo must be 12 MB or smaller")
            try:
                with Image.open(io.BytesIO(data)) as img:
                    fmt, (w, h) = img.format, img.size
                    img.verify()
            except Exception:
                raise UploadFailure(422, 104, "One of the files is not a readable image")
            if fmt not in ALLOWED_TYPES:
                raise UploadFailure(422, 105, "Photos must be JPEG, PNG or WebP")
            if min(w, h) < MIN_SHORT_EDGE:
                raise UploadFailure(422, 102, f"Photo {i + 1} is below 1080p ({w}x{h}). Please retake it.")
            if smallest is None or min(w, h) < min(smallest):
                smallest = (w, h)
            stored.append((i, data, ALLOWED_TYPES[fmt], fmt.lower(), hashlib.sha256(data).hexdigest()))
        return stored, smallest

    def photo_folder(student_id: str, submission_id: str, source: str) -> str:
        """Where an upload's photos go. The bucket deletes ``submissions/`` after 90 days
        (deploy.sh). Work a family sends itself is kept in ``binders/`` until they delete it;
        hand-ins a teacher imports are not the family's upload, so they still expire."""
        root = "binders" if source in ("web", "phone") else "submissions"
        return f"{root}/{student_id}/{submission_id}/"

    def store_photos(folder: str, stored: list) -> list[dict]:
        """Straighten, scrub names, then store. Raises UploadFailure on a scrub error."""
        records = []
        for i, data, mime, ext, sha in stored:
            # Angled shots are flattened to a straight top-down page first; the stored
            # photo is the straightened one, so the reading step and the viewer agree.
            data = straighten(data, ext)
            try:
                data = d.scrubber.scrub(data, ext.upper())  # names and EXIF removed before storage
            except Exception:
                log.exception("Photo scrubbing failed")
                raise UploadFailure(503, 302, "We could not check the photo for names. Please try again.")
            path = f"{folder}{i}.{ext}"
            uri = d.storage.write_bytes(path, data, mime)
            records.append({"path": path, "uri": uri, "mimeType": mime, "sha256": sha})
        return records

    def ingest(uid: str, tenant_id: str, studentId: str, course: CourseEnum, unitTopic: str,
               sharpnessScore: Optional[float], blobs: list[bytes],
               source: str = "web", worksheet: Optional[dict] = None,
               classroom: Optional[dict] = None, detect: bool = False) -> SubmissionIngestionPayload:
        """Shared by the web upload and the extension's one-time upload link: plan
        limit, image checks, duplicate check, privacy scrub, then storage."""
        if not course.info.gradable:
            raise UploadFailure(422, 109, "Grading is not available for this subject yet")
        if usage(studentId).remaining == 0:
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
        submission_id = new_id("sub")
        stored, smallest = check_photos(blobs)
        # Classroom imports come with no browser sharpness score; unreadable pages are
        # caught by Stage 1 (NEEDS_RETAKE) instead.
        if sharpnessScore is not None and sharpnessScore < MIN_SHARPNESS_SCORE:
            raise UploadFailure(422, 101, "The photo is too blurry. Please retake it.")
        # UT-06: the exact same photo uploaded again for this student is a 409, and
        # the pipeline is not run a second time. Location points at the original.
        # Testing accounts may resend a photo to grade it again.
        for i, *_, sha in ([] if is_tester(studentId) else stored):
            seen = d.store.get("imagehashes", f"{studentId}_{sha}")
            earlier = (d.store.get("submissions", seen["submissionId"]) or {}) if seen else {}
            # A photo that never became a diagnostic (unreadable, wrong subject, or grading
            # failed on our side) has no earlier result to open: it may be sent again.
            if seen and earlier.get("status") not in ("NEEDS_RETAKE", "FAILED"):
                raise UploadFailure(
                    409, 108, f"Photo {i + 1} was already uploaded. Open your earlier diagnostic instead.",
                    headers={"Location": f"/submissions/{seen['submissionId']}"},
                    submission_id=seen["submissionId"])

        # Take this month's slot in one atomic step, so uploads sent at the same
        # instant cannot both squeeze under the Free cap. The slot is given back if
        # the upload fails after this point.
        return_old_failures(studentId)
        current = usage(studentId)
        counter_id = f"{studentId}_{datetime.now(timezone.utc):%Y-%m}"
        if not d.store.add_to_counter("usagecounters", counter_id, 1, limit=current.monthlyLimit,
                                      seed=current.usedThisMonth,
                                      fields={"studentId": studentId, "month": counter_id[-7:]}):
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
        try:
            file_records = store_photos(photo_folder(studentId, submission_id, source), stored)
        except Exception:
            d.store.add_to_counter("usagecounters", counter_id, -1)
            raise
        record = {
            "submissionId": submission_id,
            "studentId": studentId,
            "course": course.value,
            "unitTopic": unitTopic.strip(),
            "imageResolution": {"width": smallest[0], "height": smallest[1]},
            "sharpnessScore": sharpnessScore,
            "isQualityPassed": True,
            "uploadedAt": now_iso(),
            "files": file_records,
            "status": "UPLOADED",
            "gradingId": None,
            "uploadedBy": uid,
            "tenantId": tenant_id,
            "source": source,
        }
        if detect:
            record["detectSubject"] = True
        if worksheet:
            record["forWorksheet"] = worksheet
        if classroom:
            record["forClassroom"] = classroom
        d.store.put("submissions", submission_id, record)
        for *_, sha in stored:
            d.store.put("imagehashes", f"{studentId}_{sha}", {"studentId": studentId, "submissionId": submission_id})
        return submission_payload(record)

    # ------------------------------------- one-time upload links (Chrome extension)
    @app.post("/uploads", response_model=ApiUploadTicket, status_code=201)
    def create_upload_ticket(body: CreateUploadRequest, user: User):
        """Step 1 for the extension: get a link that accepts one photo for 15 minutes
        without the sign-in token (so a content script never has to hold it)."""
        require_student_access(user, body.studentId)
        plan_gate(effective_plan(body.studentId), "chrome_extension")
        if usage(body.studentId).remaining == 0:
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
        upload_id, token = new_id("upl"), secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(seconds=UPLOAD_LINK_SECONDS)
        d.store.put("uploadtickets", upload_id, {
            "uploadId": upload_id, "tokenHash": hashlib.sha256(token.encode()).hexdigest(),
            "expiresAt": expires.isoformat(), "uid": user["uid"], "tenantId": tenant_of(user),
            "studentId": body.studentId, "course": body.course.value, "unitTopic": body.unitTopic.strip(),
            "sharpnessScore": body.sharpnessScore, "submissionId": None,
        })
        return ApiUploadTicket(uploadId=upload_id, uploadUrl=f"/uploads/{upload_id}/file?token={token}",
                               method="PUT", expiresAt=expires.isoformat(), maxBytes=MAX_FILE_BYTES)

    @app.put("/uploads/{upload_id}/file", response_model=SubmissionIngestionPayload, status_code=201)
    async def put_upload(upload_id: str, token: str, request: Request):
        """Step 2: PUT the raw image bytes. The link works once."""
        ticket = d.store.get("uploadtickets", upload_id)
        if (not ticket or ticket["submissionId"]
                or not hmac.compare_digest(ticket["tokenHash"], hashlib.sha256(token.encode()).hexdigest())):
            raise HTTPException(404, "Not found")
        if datetime.fromisoformat(ticket["expiresAt"]) < datetime.now(timezone.utc):
            raise UploadFailure(410, 304, "UPLOAD_LINK_EXPIRED")
        if int(request.headers.get("content-length") or 0) > MAX_FILE_BYTES:
            raise UploadFailure(413, 106, "Each photo must be 12 MB or smaller")
        data = await request.body()
        payload = await run_in_threadpool(
            ingest, ticket["uid"], ticket["tenantId"], ticket["studentId"], CourseEnum(ticket["course"]),
            ticket["unitTopic"], ticket["sharpnessScore"], [data], "extension")
        ticket["submissionId"] = payload.submissionId
        d.store.put("uploadtickets", upload_id, ticket)
        return payload

    # ------------------------------------------- phone camera links (QR codes)
    # A signed-in computer asks for a link, shows it as a QR code, and a phone that
    # scans it can send photos for 15 minutes without signing in. The link carries a
    # random secret (only its hash is stored), works for one student and one upload,
    # and lets the phone see nothing but the problem it is for. The computer watches
    # the link and shows the result when the phone's photos are read.
    def phone_session(session_id: str, token: Optional[str]) -> dict:
        sess = d.store.get("phoneuploads", session_id)
        if (not sess or not token
                or not hmac.compare_digest(sess["tokenHash"], hashlib.sha256(token.encode()).hexdigest())):
            raise HTTPException(404, "Not found")
        if sess["state"] == "CANCELLED":
            raise UploadFailure(410, 304, "UPLOAD_LINK_EXPIRED")
        return sess

    def phone_open(sess: dict) -> bool:
        return datetime.fromisoformat(sess["expiresAt"]) > datetime.now(timezone.utc)

    def phone_view(sess: dict, for_phone: bool) -> ApiPhoneUpload:
        state = sess["state"]
        if state in ("WAITING", "NEEDS_RETAKE") and not phone_open(sess):
            state = "EXPIRED"
        return ApiPhoneUpload(
            sessionId=sess["sessionId"], kind=sess["kind"], problem=sess.get("problem", ""),
            state=state, expiresAt=sess["expiresAt"], maxFiles=sess["maxFiles"],
            submissionId=None if for_phone else sess.get("submissionId"),
            failureCode=sess.get("failureCode"))

    @app.post("/phone-uploads", response_model=ApiPhoneUploadLink, status_code=201)
    def create_phone_upload(body: CreatePhoneUploadRequest, user: User):
        if body.kind == "addPhotos":
            if not body.submissionId:
                raise HTTPException(422, "submissionId is required")
            record = owned("submissions", body.submissionId, user)
            student_id = record["studentId"]
            max_files = max(0, MAX_TOTAL_FILES - len(record["files"]))
            if max_files == 0 or record.get("addedPhotoRounds", 0) >= MAX_ADD_ROUNDS:
                raise UploadFailure(422, 107, "This upload cannot take more photos. Start a new upload instead.")
        else:
            if not body.studentId:
                raise HTTPException(422, "studentId is required")
            student_id = body.studentId
            require_student_access(user, student_id)
            if usage(student_id).remaining == 0:
                raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
            max_files = MAX_FILES
        worksheet = worksheet_context(body.worksheetGradingId or "", body.problem, student_id)
        classroom = (classroom_context(user, body.classroomCourseId or "", body.classroomWorkId or "", student_id)
                     if body.kind == "new" else None)
        detect = body.subject == AUTO_SUBJECT and body.kind == "new" and not worksheet
        session_id, token = new_id("phn"), secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(seconds=PHONE_LINK_SECONDS)
        d.store.put("phoneuploads", session_id, {
            "sessionId": session_id, "tokenHash": hashlib.sha256(token.encode()).hexdigest(),
            "expiresAt": expires.isoformat(), "createdAt": now_iso(), "uid": user["uid"],
            "tenantId": tenant_of(user), "studentId": student_id, "kind": body.kind,
            "submissionId": body.submissionId if body.kind == "addPhotos" else None,
            "course": upload_course(user, student_id, subject=None if body.subject == AUTO_SUBJECT else body.subject,
                                    worksheet=worksheet).value,
            "detect": detect,
            "problem": body.problem.strip(), "worksheet": worksheet, "classroom": classroom,
            "maxFiles": max_files, "state": "WAITING", "failureCode": None,
        })
        return ApiPhoneUploadLink(sessionId=session_id, token=token, expiresAt=expires.isoformat(), maxFiles=max_files)

    @app.get("/phone-uploads/{session_id}", response_model=ApiPhoneUpload)
    def watch_phone_upload(session_id: str, user: User):
        """The computer that made the link checks on it."""
        sess = d.store.get("phoneuploads", session_id)
        if not sess or sess["uid"] != user["uid"]:
            raise HTTPException(404, "Not found")
        return phone_view(sess, for_phone=False)

    @app.delete("/phone-uploads/{session_id}", status_code=204)
    def cancel_phone_upload(session_id: str, user: User):
        """Closing the upload window turns the link off unless photos are on their way."""
        sess = d.store.get("phoneuploads", session_id)
        if not sess or sess["uid"] != user["uid"]:
            raise HTTPException(404, "Not found")
        if sess["state"] in ("WAITING", "NEEDS_RETAKE"):
            sess["state"] = "CANCELLED"
            d.store.put("phoneuploads", session_id, sess)
        return Response(status_code=204)

    @app.get("/phone/{session_id}", response_model=ApiPhoneUpload)
    def phone_get(session_id: str, x_upload_token: Annotated[Optional[str], Header()] = None):
        """The phone reads what the link is for. No sign-in, just the link's secret."""
        return phone_view(phone_session(session_id, x_upload_token), for_phone=True)

    @app.post("/phone/{session_id}/photos", response_model=ApiPhoneUpload)
    def phone_photos(
        session_id: str,
        files: Annotated[list[UploadFile], File()],
        sharpnessScore: Annotated[Optional[float], Form(ge=0, le=100)] = None,
        x_upload_token: Annotated[Optional[str], Header()] = None,
    ):
        """The phone sends its photos; they are read and graded in the same request,
        while the computer shows the progress. A photo that fails the size or blur
        check leaves the link open for another try."""
        sess = phone_session(session_id, x_upload_token)
        if sess["state"] not in ("WAITING", "NEEDS_RETAKE"):
            raise UploadFailure(409, 305, "PHONE_LINK_USED")
        if not phone_open(sess):
            raise UploadFailure(410, 304, "UPLOAD_LINK_EXPIRED")
        if not 1 <= len(files) <= sess["maxFiles"]:
            raise UploadFailure(422, 107, f"Attach between 1 and {sess['maxFiles']} photos")
        blobs = [upload.file.read(MAX_FILE_BYTES + 1) for upload in files]

        def mark(state: str, **extra):
            sess.update(state=state, **extra)
            d.store.put("phoneuploads", session_id, sess)

        if sess["kind"] == "addPhotos":
            record = d.store.get("submissions", sess["submissionId"])
            if not record:
                raise HTTPException(404, "Not found")
            check_can_add(record, len(blobs))
            append_photos(record, blobs, sharpnessScore)
            regrade = record.get("gradingId") is not None
        else:
            payload = ingest(sess["uid"], sess["tenantId"], sess["studentId"], CourseEnum(sess["course"]),
                             "", sharpnessScore, blobs, source="phone", worksheet=sess.get("worksheet"),
                             classroom=sess.get("classroom"), detect=sess.get("detect", False))
            record = d.store.get("submissions", payload.submissionId)
            regrade = False
        mark("PROCESSING", submissionId=record["submissionId"], failureCode=None)
        try:
            out = run_pipeline(record, regrade=regrade)
        except Exception:
            mark("FAILED", failureCode=900)
            raise
        status = out["submission"].status
        if status == "GRADED":
            mark("DONE")
        elif status == "NEEDS_RETAKE" and sess["kind"] == "new":
            # Unreadable page: the link stays open for a clearer photo (a new upload).
            mark("NEEDS_RETAKE", failureCode=out["submission"].failureCode)
        else:
            mark("FAILED", failureCode=out["submission"].failureCode or 900)
        return phone_view(sess, for_phone=True)

    def keepable(record: dict) -> bool:
        return bool(record["files"]) and all(f["path"].startswith("binders/") for f in record["files"])

    def submission_payload(record: dict) -> SubmissionIngestionPayload:
        urls = [] if past_date(record) else [f"/submissions/{record['submissionId']}/files/{i}" for i in range(len(record["files"]))]
        return SubmissionIngestionPayload(**{k: v for k, v in record.items() if k not in ("files", "uploadedBy", "tenantId", "source", "forWorksheet", "slotReturned", "expires",
                                                                                      "detectSubject", "subjectChanges")},
                                          fileUrls=urls, canKeep=keepable(record))

    # ------------------------------------------------- batches (slides, textbook pages)
    documents: DocumentEngine = d.documents or FakeDocumentEngine()

    def batch_view(record: dict) -> ApiBatch:
        out = ApiBatch(**{k: v for k, v in record.items()
                          if k in ApiBatch.model_fields and k not in ("files", "practice", "textbookHints")},
                       files=[ApiBatchFile(name=f["name"], mimeType=f["mimeType"], bytes=f["bytes"])
                              for f in record["files"]])
        if record.get("practice"):
            p = record["practice"]
            out.practice = ApiSlidesPractice(title=p["title"], summary=p["summary"],
                                             problems=[ApiPracticeProblem(**x) for x in p["problems"]])
        out.textbookHints = [ApiTextbookProblem(**x) for x in record.get("textbookHints", [])]
        return out

    @app.post("/submissions/batch", response_model=ApiBatch, status_code=201)
    def create_batch(
        user: User,
        studentId: Annotated[str, Form(pattern=STUDENT_ID_PATTERN)],
        uploadMode: Annotated[BatchMode, Form()],
        unitTopic: Annotated[str, Form(min_length=1, max_length=200)],
        files: Annotated[list[UploadFile], File()],
        course: Annotated[Optional[CourseEnum], Form()] = None,
        subject: Annotated[str, Form(max_length=32)] = "",
    ):
        """Store slides or textbook pages for one student. Run them with
        POST /submissions/batch/{batchId}/process. Counts as one upload this month."""
        require_student_access(user, studentId)
        if not unitTopic.strip():
            raise UploadFailure(422, 107, "Add the unit or topic")
        plan_gate(effective_plan(studentId), "textbook_assist" if uploadMode == "TEXTBOOK_ASSIST" else "slides_upload")
        limit = BATCH_MAX_FILES[uploadMode]
        if not 1 <= len(files) <= limit:
            raise UploadFailure(422, 107, f"Attach between 1 and {limit} files")
        course = upload_course(user, studentId, course, subject)
        if not course.info.gradable:
            raise UploadFailure(422, 109, "This subject is not available yet")
        blobs: list[tuple[str, bytes]] = []
        total = 0
        for upload in files:
            data = upload.file.read(BATCH_MAX_FILE_BYTES + 1)
            if len(data) > BATCH_MAX_FILE_BYTES:
                raise UploadFailure(413, 106, "Each file must be 25 MB or smaller")
            total += len(data)
            if total > BATCH_MAX_TOTAL_BYTES:
                raise UploadFailure(413, 106, "One upload can be 30 MB in all. Split the files into two uploads.")
            blobs.append(((upload.filename or "file")[:120], data))
        kinds = []
        for i, (name, data) in enumerate(blobs):
            kind = sniff(data)
            allowed = ("pdf", "pptx", "image") if uploadMode == "SLIDES_DECK" else ("pdf", "image")
            if kind is None or kind.kind not in allowed:
                what = "PowerPoint (.pptx), PDF, JPEG, PNG or WebP" if uploadMode == "SLIDES_DECK" else "PDF, JPEG, PNG or WebP"
                raise UploadFailure(422, 105, f"File {i + 1} ({name}) can't be used. Use {what}.")
            kinds.append(kind)

        return_old_failures(studentId)
        current = usage(studentId)
        counter_id = f"{studentId}_{datetime.now(timezone.utc):%Y-%m}"
        if not d.store.add_to_counter("usagecounters", counter_id, 1, limit=current.monthlyLimit,
                                      seed=current.usedThisMonth,
                                      fields={"studentId": studentId, "month": counter_id[-7:]}):
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")
        batch_id = new_id("bat")
        records = []
        try:
            for i, ((name, data), kind) in enumerate(zip(blobs, kinds)):
                if kind.kind == "image":
                    try:  # screenshots and page photos get the same name blur as worksheet photos
                        data = d.scrubber.scrub(data, kind.ext.upper().replace("JPG", "JPEG"))
                    except Exception:
                        log.exception("Batch image scrubbing failed")
                        raise UploadFailure(503, 302, "We could not check the pages for names. Please try again.")
                path = f"binders/{studentId}/batches/{batch_id}/{i}.{kind.ext}"
                uri = d.storage.write_bytes(path, data, kind.mime)
                records.append({"name": name, "mimeType": kind.mime, "kind": kind.kind, "bytes": len(data),
                                "path": path, "uri": uri})
        except Exception:
            d.store.add_to_counter("usagecounters", counter_id, -1)
            d.storage.delete_prefix(f"binders/{studentId}/batches/{batch_id}/")
            raise
        record = {
            "batchId": batch_id, "studentId": studentId, "uploadMode": uploadMode, "course": course.value,
            "unitTopic": unitTopic.strip(), "status": "UPLOADED", "files": records, "uploadedAt": now_iso(),
            "uploadedBy": user["uid"], "tenantId": tenant_of(user),
        }
        d.store.put("batches", batch_id, record)
        return batch_view(record)

    def batch_run_stale(record: dict) -> bool:
        """A run still marked READING or GENERATING after the Cloud Run timeout died."""
        started = record.get("startedAt")
        if not started:
            return True
        return datetime.now(timezone.utc) - datetime.fromisoformat(started) > timedelta(seconds=BATCH_RUN_STALE_SECONDS)

    def batch_parts(record: dict) -> list[DocPart]:
        parts: list[DocPart] = []
        for f in record["files"]:
            if f["kind"] == "pptx":
                parts += pptx_parts(d.storage.read_bytes(f["path"]))
            elif d.inline_images:
                parts.append(DocPart(mime=f["mimeType"], data=d.storage.read_bytes(f["path"])))
            else:
                parts.append(DocPart(mime=f["mimeType"], uri=f["uri"]))
        return parts

    @app.post("/submissions/batch/{batch_id}/process", response_model=ApiBatch)
    def process_batch(batch_id: str, user: User):
        """Read the files and write the practice set or hints. Synchronous and
        idempotent: a finished batch is returned as it is."""
        record = owned("batches", batch_id, user)
        if record["status"] == "READY":
            return batch_view(record)
        if record["status"] == "FAILED" and record.get("failureCode") == 207:
            return batch_view(record)  # nothing readable: running it again won't help
        if record["status"] in ("READING", "GENERATING") and not batch_run_stale(record):
            return batch_view(record)  # another request is working on it
        # FAILED on our side (5xx), or a run that died part-way: try again. It
        # uses one upload only if it works this time.
        take_slot_again(record)

        def mark(status: str, **extra):
            record.update(status=status, **extra)
            give_slot_back(record)
            d.store.put("batches", batch_id, record)

        record.pop("failureCode", None)
        record.pop("finishedAt", None)
        try:
            mark("READING", startedAt=now_iso())
            parts = batch_parts(record)
            mark("GENERATING")
            if record["uploadMode"] == "SLIDES_DECK":
                out = documents.slides_practice(record["course"], record["unitTopic"], parts)
                if out.unreadable or not out.problems:
                    mark("FAILED", failureCode=207, finishedAt=now_iso())
                    return batch_view(record)
                mark("READY", finishedAt=now_iso(), practice={
                    "title": out.title, "summary": out.summary,
                    "problems": [p.model_dump(mode="json") for p in out.problems]})
            else:
                out = documents.textbook_hints(record["course"], record["unitTopic"], parts)
                if out.unreadable or not out.problems:
                    mark("FAILED", failureCode=207, finishedAt=now_iso())
                    return batch_view(record)
                mark("READY", finishedAt=now_iso(),
                     textbookHints=[p.model_dump(mode="json") for p in out.problems])
        except Exception as e:
            log.exception("Batch %s failed", batch_id)
            print(json.dumps({"severity": "ERROR", "event": "batch_failed", "batchId": batch_id,
                              "error": type(e).__name__, "message": str(e)[:400]}), flush=True)
            mark("FAILED", failureCode=classify_pipeline_error(e), finishedAt=now_iso())
        return batch_view(record)

    @app.get("/submissions/batch/{batch_id}", response_model=ApiBatch)
    def get_batch(batch_id: str, user: User):
        return batch_view(owned("batches", batch_id, user))

    @app.get("/students/{student_id}/batches", response_model=list[ApiBatch])
    def student_batches(student_id: str, user: User):
        require_student_access(user, student_id)
        rows = sorted(d.store.query("batches", "studentId", student_id), key=lambda b: b["uploadedAt"], reverse=True)
        return [batch_view(b) for b in rows[:BATCH_HISTORY_LIMIT]]

    @app.get("/submissions/{submission_id}", response_model=SubmissionIngestionPayload)
    def get_submission(submission_id: str, user: User):
        return submission_payload(owned("submissions", submission_id, user))

    @app.get("/submissions/{submission_id}/files/{index}")
    def get_submission_file(submission_id: str, index: int, user: User):
        record = owned("submissions", submission_id, user)
        if not 0 <= index < len(record["files"]):
            raise HTTPException(404, "Not found")
        f = record["files"][index]
        try:
            if past_date(record):
                raise LookupError("past its date")
            data = d.storage.read_bytes(f["path"])
        except Exception:
            raise UploadFailure(410, 303, "PHOTO_EXPIRED")  # older photos and class imports are deleted after 90 days
        # Photos are only served through this signed-in route; browsers keep them 15 minutes at most.
        return Response(data, media_type=f["mimeType"], headers={"Cache-Control": "private, max-age=900"})

    @app.delete("/submissions/{submission_id}/files", status_code=204)
    def delete_submission_files(submission_id: str, user: User):
        """Delete the photos of a checked page. Its result stays."""
        record = owned("submissions", submission_id, user)
        if record["status"] != "GRADED":
            raise HTTPException(409, "NOT_CHECKED_YET")
        purge_photos(record)
        return Response(status_code=204)

    @app.patch("/submissions/{submission_id}/files", response_model=SubmissionIngestionPayload)
    def keep_submission_files(submission_id: str, body: KeepRequest, user: User):
        """Choose how long the photos of a checked page are kept."""
        record = owned("submissions", submission_id, user)
        if record["status"] != "GRADED":
            raise HTTPException(409, "NOT_CHECKED_YET")
        if past_date(record) or not keepable(record):
            raise UploadFailure(410, 303, "PHOTO_EXPIRED")
        keep_for(record, body.keepDays)
        d.store.put("submissions", submission_id, record)
        return submission_payload(record)

    # ------------------------------------------------ work saved without a check
    def saved_view(record: dict) -> ApiSavedWork:
        return ApiSavedWork(**{k: record[k] for k in ("savedId", "studentId", "course", "title", "savedAt")}, deleteOn=record.get("deleteOn"),
                            files=[ApiBatchFile(name=f["name"], mimeType=f["mimeType"], bytes=f["bytes"])
                                   for f in record["files"]])

    def current_saved(saved_id: str, user: dict) -> dict:
        record = owned("savedwork", saved_id, user)
        if past_date(record):
            raise HTTPException(404, "Not found")
        return record

    @app.post("/students/{student_id}/saved", response_model=ApiSavedWork, status_code=201)
    def save_work(
        student_id: str,
        user: User,
        files: Annotated[list[UploadFile], File()],
        subject: Annotated[str, Form(max_length=32)] = "",
        title: Annotated[str, Form(max_length=120)] = "",
        keepDays: Annotated[int, Form()] = 0,
        blurNames: Annotated[bool, Form()] = True,
    ):
        """Keep notes, worksheets or old work in a subject's binder. Nothing is read or graded,
        and it never counts toward the monthly limit, which is for AI checks only. The family
        chooses how long it is kept and whether names in photos are blurred. Photos sent to be
        checked are always blurred, because those go to the AI."""
        require_student_access(user, student_id)
        if not 1 <= len(files) <= SAVED_MAX_FILES:
            raise UploadFailure(422, 107, f"Attach between 1 and {SAVED_MAX_FILES} files")
        if keepDays not in KEEP_DAYS:
            raise HTTPException(422, "keepDays must be 0, 30, 90 or 365")
        course = upload_course(user, student_id, None, subject)
        blobs, total = [], 0
        for i, upload in enumerate(files):
            data = upload.file.read(BATCH_MAX_FILE_BYTES + 1)
            total += len(data)
            if len(data) > BATCH_MAX_FILE_BYTES:
                raise UploadFailure(413, 106, "Each file must be 25 MB or smaller")
            if total > BATCH_MAX_TOTAL_BYTES:
                raise UploadFailure(413, 106, "You can save 30 MB at a time. Save the rest separately.")
            name = (upload.filename or "file")[:120]
            kind = sniff_saved(data)
            if kind is None:
                raise UploadFailure(422, 105, f"File {i + 1} ({name}) can't be saved. Use a photo, PDF, Word or PowerPoint file.")
            blobs.append((name, data, kind))
        saved_id = new_id("sav")
        folder = f"binders/{student_id}/saved/{saved_id}/"
        records = []
        try:
            for i, (name, data, kind) in enumerate(blobs):
                if kind.kind == "image":
                    try:  # location and camera details always go; names are blurred unless the family said no
                        data = (d.scrubber if blurNames else PhotoScrubber()).scrub(data, kind.ext.upper().replace("JPG", "JPEG"))
                    except Exception:
                        log.exception("Saved image scrubbing failed")
                        raise UploadFailure(503, 302, "We could not check the photo for names. Please try again.")
                path = f"{folder}{i}.{kind.ext}"
                d.storage.write_bytes(path, data, kind.mime)
                records.append({"name": name, "mimeType": kind.mime, "bytes": len(data), "path": path})
        except Exception:
            d.storage.delete_prefix(folder)
            raise
        record = {
            "savedId": saved_id, "studentId": student_id, "course": course.value,
            "title": title.strip() or os.path.splitext(blobs[0][0])[0] or "Saved work",
            "files": records, "savedAt": now_iso(), "uploadedBy": user["uid"], "tenantId": tenant_of(user),
        }
        keep_for(record, keepDays)
        d.store.put("savedwork", saved_id, record)
        return saved_view(record)

    @app.get("/students/{student_id}/saved", response_model=list[ApiSavedWork])
    def list_saved(student_id: str, user: User):
        require_student_access(user, student_id)
        rows = sorted(d.store.query("savedwork", "studentId", student_id), key=lambda w: w["savedAt"], reverse=True)
        return [saved_view(w) for w in rows if not past_date(w)]

    @app.get("/saved/{saved_id}/files/{index}")
    def get_saved_file(saved_id: str, index: int, user: User):
        record = current_saved(saved_id, user)
        if not 0 <= index < len(record["files"]):
            raise HTTPException(404, "Not found")
        f = record["files"][index]
        return Response(d.storage.read_bytes(f["path"]), media_type=f["mimeType"], headers={
            "Cache-Control": "private, max-age=900", "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "attachment"})

    @app.patch("/saved/{saved_id}", response_model=ApiSavedWork)
    def update_saved(saved_id: str, body: UpdateSavedWorkRequest, user: User):
        """Rename saved work, move it to another subject's binder, or change how long it is kept."""
        record = current_saved(saved_id, user)
        if body.keepDays is not None:
            keep_for(record, body.keepDays)
        if body.title and body.title.strip():
            record["title"] = body.title.strip()
        if body.subject:
            record["course"] = upload_course(user, record["studentId"], CourseEnum(record["course"]), body.subject).value
        d.store.put("savedwork", saved_id, record)
        return saved_view(record)

    @app.delete("/saved/{saved_id}", status_code=204)
    def delete_saved(saved_id: str, user: User):
        purge_saved(owned("savedwork", saved_id, user))
        return Response(status_code=204)

    @app.post("/submissions/{submission_id}/process")
    def process_submission(submission_id: str, user: User):
        """Run Stage 1 then Stage 2 and update the ledger. Synchronous and
        idempotent: calling it again returns the existing grading."""
        record = owned("submissions", submission_id, user)
        if record["status"] == "GRADED":
            return {"submission": submission_payload(record),
                    "grading": to_api_grading(d.store.get("gradings", record["gradingId"]))}
        return run_pipeline(record)

    @app.post("/submissions/{submission_id}/regrade")
    def regrade_submission(submission_id: str, user: User):
        """Testing accounts: read and grade an earlier upload again with the current
        pipeline. The new grading replaces the old one (and its worksheet). The ledger
        is left alone, so the same work never counts twice."""
        record = owned("submissions", submission_id, user)
        if not is_tester(record["studentId"]):
            raise HTTPException(403, "TESTERS_ONLY")
        if record["status"] in ("TRANSCRIBING", "GRADING"):
            raise HTTPException(409, "ALREADY_RUNNING")
        d.store.delete("transcriptions", submission_id)
        return run_pipeline(record, regrade=True)

    @app.post("/submissions/{submission_id}/photos")
    def add_photos(
        submission_id: str,
        user: User,
        files: Annotated[list[UploadFile], File()],
        sharpnessScore: Annotated[Optional[float], Form(ge=0, le=100)] = None,
    ):
        """Add photos of the same worksheet to an earlier upload: a clearer re-shoot,
        or close-ups of single questions. The page is read again from all of its photos
        together and the grading is replaced. The same photo may be sent again. It
        does not use another monthly upload, and the ledger is not counted twice."""
        record = owned("submissions", submission_id, user)
        check_can_add(record, len(files))
        blobs = [upload.file.read(MAX_FILE_BYTES + 1) for upload in files]
        append_photos(record, blobs, sharpnessScore)
        return run_pipeline(record, regrade=record.get("gradingId") is not None)

    @app.post("/submissions/{submission_id}/subject")
    def change_subject(submission_id: str, body: ChangeSubjectRequest, user: User):
        """Move a checked page to another subject. Each subject has its own mistakes and
        checks, so the page is read and graded again. It uses no monthly upload, and the
        old subject's progress is corrected. If the page can't be read as the new subject,
        everything stays as it was and ``grading`` is null."""
        record = owned("submissions", submission_id, user)
        if record["status"] != "GRADED":
            raise HTTPException(409, "NOT_CHECKED_YET")
        if record.get("forWorksheet"):
            raise UploadFailure(422, 109, "This page answers a math worksheet, so it stays in Math.")
        course = upload_course(user, record["studentId"], CourseEnum(record["course"]), body.subject)
        if not course.info.gradable:
            raise UploadFailure(422, 109)
        if course.value == record["course"]:
            return {"submission": submission_payload(record),
                    "grading": to_api_grading(d.store.get("gradings", record["gradingId"]))}
        if past_date(record) or not record["files"]:
            raise UploadFailure(410, 303, "PHOTO_EXPIRED")
        if record.get("subjectChanges", 0) >= MAX_SUBJECT_CHANGES:
            raise UploadFailure(422, 107, f"This page has already changed subject {MAX_SUBJECT_CHANGES} times.")
        record["subjectChanges"] = record.get("subjectChanges", 0) + 1
        before, reading = dict(record), d.store.get("transcriptions", submission_id)
        record.update(course=course.value, unitTopic="", subjectDetected=False)  # the topic is read again too
        d.store.delete("transcriptions", submission_id)

        def undo():
            d.store.put("submissions", submission_id, before)
            if reading:
                d.store.put("transcriptions", submission_id, reading)
            else:
                d.store.delete("transcriptions", submission_id)
        try:
            out = run_pipeline(record, regrade=True, moved=True)
        except Exception:
            undo()
            raise
        if out["grading"] is None:
            undo()
            return {"submission": submission_payload(before), "grading": None}
        return out

    def check_can_add(record: dict, count: int) -> None:
        if record["status"] in ("TRANSCRIBING", "GRADING"):
            raise HTTPException(409, "ALREADY_RUNNING")
        if record.get("slotReturned") and usage(record["studentId"]).remaining == 0:
            raise UploadFailure(402, 402, "FREE_LIMIT_REACHED")  # before the photos are stored
        if record.get("addedPhotoRounds", 0) >= MAX_ADD_ROUNDS:
            raise UploadFailure(422, 107, f"This upload already has photos added {MAX_ADD_ROUNDS} times. Start a new upload instead.")
        if not 1 <= count <= MAX_TOTAL_FILES - len(record["files"]):
            raise UploadFailure(422, 107, f"An upload can hold at most {MAX_TOTAL_FILES} photos.")

    def append_photos(record: dict, blobs: list[bytes], sharpnessScore: Optional[float]) -> None:
        """Check and store extra photos on an earlier upload; the caller re-reads it."""
        submission_id = record["submissionId"]
        stored, _ = check_photos(blobs, first_index=len(record["files"]))
        if sharpnessScore is not None and sharpnessScore < MIN_SHARPNESS_SCORE:
            raise UploadFailure(422, 101, "The photo is too blurry. Please retake it.")
        # Beside the first photos, so one page's photos are all kept or all expire together.
        folder = (record["files"][0]["path"].rsplit("/", 1)[0] + "/" if record["files"]
                  else photo_folder(record["studentId"], submission_id, record.get("source", "web")))
        record["files"] = record["files"] + store_photos(folder, stored)
        record["addedPhotoRounds"] = record.get("addedPhotoRounds", 0) + 1
        d.store.put("submissions", submission_id, record)
        d.store.delete("transcriptions", submission_id)

    def detect_course(record: dict, images: list[ImageRef], meter: Meter) -> None:
        """Sort a page sent as "auto" into its subject, once. When Quark is not sure, or
        the call fails, the page stays in the student's own subject: the reading step still
        turns away a page that clearly belongs elsewhere (code 203), and the student picks."""
        if not record.pop("detectSubject", False):
            return
        own = CourseEnum(record["course"])
        options = curricula.detectable_subjects(own.value)
        try:
            found = d.pipeline.detect_subject(images, options, meter=meter) if len(options) > 1 else None
            if found:
                record["course"] = CourseEnum(curricula.course_for_subject(own.value, found)).value
                record["subjectDetected"] = True
        except Exception as e:
            log.warning("Subject detection failed for %s: %s", record["submissionId"], type(e).__name__)
        d.store.put("submissions", record["submissionId"], record)

    def run_pipeline(record: dict, regrade: bool = False, moved: bool = False) -> dict:
        submission_id = record["submissionId"]
        old_grading_id = record.get("gradingId") if regrade else None
        take_slot_again(record)

        def set_status(status: str, **extra):
            record.update(status=status, **extra)
            give_slot_back(record)
            d.store.put("submissions", submission_id, record)

        student_id = record["studentId"]
        plan = effective_plan(student_id)
        meter = Meter()
        try:
            cached = d.store.get("transcriptions", submission_id)
            if cached:
                stage1 = Stage1TranscriptionOutput.model_validate(cached)
            else:
                set_status("TRANSCRIBING")
                images = [
                    ImageRef(f["uri"], f["mimeType"], d.storage.read_bytes(f["path"]) if d.inline_images else None)
                    for f in record["files"]
                ]
                detect_course(record, images, meter)
                ctx = SubmissionContext(submission_id, CourseEnum(record["course"]), record["unitTopic"])
                stage1 = d.pipeline.run_stage1(ctx, images, meter=meter)
                d.store.put("transcriptions", submission_id, stage1.model_dump(mode="json"))
            if stage1.requires_hitl:
                set_status("NEEDS_RETAKE", failureCode=reading_failure_code(stage1))
                return {"submission": submission_payload(record), "grading": None}
            # Fill the course and topic from what the page showed, unless the upload
            # already carried them (extension, Classroom, older clients).
            read_topic = " · ".join(t for t in (stage1.detected_unit, stage1.detected_topic) if t)
            if not record["unitTopic"].strip() and read_topic:
                record["unitTopic"] = read_topic[:200]
            ctx = SubmissionContext(submission_id, CourseEnum(record["course"]), record["unitTopic"] or "Not stated",
                                    (record.get("forClassroom") or {}).get("expectations", ""))

            set_status("GRADING")
            subject = subject_grading.grading_subject(ctx.course.value, ctx.unit_topic)
            if subjects.family(subject) != "writing":  # "1. " can start a sentence in an essay plan
                stage1 = segment_questions(stage1)  # two numbered questions read as one are split
            stage1 = apply_known_worksheet(stage1)  # printed questions of a known BB-W sheet
            stage2 = d.pipeline.run_stage2(ctx, stage1, plan=plan, meter=meter)
            stage2 = split_by_question(stage1, stage2)
        except HTTPException:
            raise
        except Exception as e:
            log.exception("Pipeline failed for %s", submission_id)
            # One JSON line the logs can be searched for. The text is Google's error
            # (model, region, status), never the student's work.
            print(json.dumps({"severity": "ERROR", "event": "pipeline_failed", "submissionId": submission_id,
                              "error": type(e).__name__, "message": str(e)[:400]}), flush=True)
            code = classify_pipeline_error(e)
            set_status("FAILED", failureCode=code)
            raise UploadFailure(502, code, "The diagnostic could not be completed. Please try again.")

        strand = strand_for(ctx.course, ctx.unit_topic)
        stored_ledger = d.store.get("ledgers", student_id)
        before = StudentLedger.model_validate(stored_ledger) if stored_ledger else StudentLedger(student_id=student_id)
        if not has_feature(plan, "affect_telemetry"):
            # Free plan: no affect telemetry is kept, and mood never changes the scaffolding mode.
            clean_questions = [
                q.model_copy(update={
                    "sentiment_entities": [],
                    "aggregate_valence": 0.0,
                    "aggregate_friction": 0.0,
                    "recommended_scaffolding_mode": ScaffoldingModeEnum.STANDARD_PROGRESSIVE_FADE,
                })
                for q in stage2.question_analyses
            ]
            stage2 = stage2.model_copy(update={"question_analyses": clean_questions,
                                               "sentiment_entities": [], "aggregate_valence": 0.0,
                                               "aggregate_friction": 0.0})
        slips = ledger_engine.SLIP_PILLARS if subject == "math" else subjects.slip_pillars(subject)
        ledger = (ledger_engine.replace_observation if moved else ledger_engine.apply_observation)(
            before, stage2, strand, slip_pillars=slips)
        if not has_feature(plan, "adaptive_scaffolding"):
            ledger = ledger.model_copy(update={"valence_ewma": before.valence_ewma,
                                               "scaffolding_mode": before.scaffolding_mode})
        if not regrade or moved:
            d.store.put("ledgers", student_id, ledger.model_dump(mode="json"))

        grading_id = new_id("grd")
        grading = {
            "gradingId": grading_id,
            "submissionId": submission_id,
            "studentId": student_id,
            "course": record["course"],
            "subject": subject,  # the error list it was graded with
            "unitTopic": record["unitTopic"],
            "strand": strand,
            "gradedAt": now_iso(),
            # The ledger's mode (history-aware) wins over the model's single-submission suggestion.
            "scaffoldingMode": (ledger.scaffolding_mode.value if has_feature(plan, "adaptive_scaffolding")
                                else "STANDARD_PROGRESSIVE_FADE"),
            "plan": plan,
            "stage2": stage2.model_dump(mode="json"),
            # Every plan. Practice worksheets are maths only so far.
            "worksheetStatus": ("NOT_NEEDED" if not is_flagged(stage2) else
                                "QUEUED" if subject == "math" else "NOT_OFFERED"),
            "worksheetAttempts": 0,
            "tenantId": tenant_of(record),
            "cost": meter.summary(),  # internal: never returned by the API
        }
        d.store.put("gradings", grading_id, grading)
        set_status("GRADED", gradingId=grading_id, failureCode=None)
        if old_grading_id and old_grading_id != grading_id:
            d.store.delete("gradings", old_grading_id)
            d.store.delete("worksheets", old_grading_id)
        # One JSON line per graded upload on stdout, which Cloud Run stores as a
        # structured log entry. The cost and speed charts and alerts are built from
        # it (backend/monitoring.sh). Ids only, never names.
        print(json.dumps({"severity": "INFO", "event": "pipeline_done", "plan": plan, "submissionId": submission_id,
                          "usd": grading["cost"]["usd"], "seconds": grading["cost"]["seconds"]}), flush=True)
        return {"submission": submission_payload(record), "grading": to_api_grading(grading)}

    # ------------------------------------------------------- student dashboard
    def student_gradings(student_id: str) -> list[dict]:
        return sorted(d.store.query("gradings", "studentId", student_id), key=lambda g: g["gradedAt"], reverse=True)

    @app.get("/students/{student_id}/gradings", response_model=list[ApiGrading])
    def list_gradings(student_id: str, user: User, skip: Annotated[int, Query(ge=0)] = 0):
        """Checked work, newest first, 50 at a time. ``skip`` reads further back."""
        require_student_access(user, student_id)
        return [to_api_grading(g) for g in student_gradings(student_id)[skip:skip + GRADINGS_PAGE]]

    @app.get("/students/{student_id}/quirks", response_model=list[ApiPillarTally])
    def quirk_tallies(student_id: str, user: User):
        """Quirks and antiquirks per pillar over every upload (all six pillars), with how
        often each of the pillar's 4 checks was met or missed."""
        require_student_access(user, student_id)
        uploads = []
        for g in student_gradings(student_id):
            stage2 = Stage2GradingAndAffectOutput.model_validate(g["stage2"])
            uploads.append((g["gradedAt"], *upload_summary(stage2.question_analyses)))
        return quirk_tally(uploads)

    @app.get("/students/{student_id}/gradings/latest", response_model=ApiGrading)
    def latest_grading(student_id: str, user: User):
        require_student_access(user, student_id)
        gradings = student_gradings(student_id)
        if not gradings:
            raise HTTPException(404, "NO_GRADED_WORK")
        return to_api_grading(gradings[0])

    @app.get("/gradings/{grading_id}", response_model=ApiGrading)
    def get_grading(grading_id: str, user: User):
        return to_api_grading(owned("gradings", grading_id, user))

    @app.get("/gradings/{grading_id}/worksheet", response_model=ApiWorksheet)
    def get_worksheet(grading_id: str, user: User):
        grading = owned("gradings", grading_id, user)
        if grading["worksheetStatus"] != "READY":
            # QUEUED / PENDING: generated overnight. NOT_NEEDED: no errors. FAILED.
            raise HTTPException(404, f"WORKSHEET_{grading['worksheetStatus']}")
        return to_api_worksheet(d.store.get("worksheets", grading_id))

    @app.post("/gradings/{grading_id}/worksheet/generate", response_model=ApiWorksheet)
    def generate_worksheet(grading_id: str, user: User, remake: bool = False):
        """Make the practice worksheet now instead of waiting for the nightly job (every
        plan). A ready worksheet is returned as it is, so pressing
        twice costs nothing. If this fails the worksheet stays queued for the night."""
        grading = owned("gradings", grading_id, user)
        status = grading["worksheetStatus"]
        if status == "READY" and not (remake and is_tester(grading["studentId"])):
            return to_api_worksheet(d.store.get("worksheets", grading_id))  # testers may remake it
        if status in ("NOT_NEEDED", "NOT_OFFERED"):
            raise HTTPException(409, f"WORKSHEET_{status}")
        item = FlaggedGrading(
            grading_id=grading_id,
            course=CourseEnum(grading["course"]),
            unit_topic=grading["unitTopic"],
            scaffolding_mode=ScaffoldingModeEnum(grading["scaffoldingMode"]),
            stage2=Stage2GradingAndAffectOutput.model_validate(grading["stage2"]),
        )
        try:
            # Sections A to C now; the site then asks .../worksheet/practice for section D.
            content = d.batch.generate_now(item, core_only=True)
        except Exception as exc:
            log.warning("On-demand worksheet failed for %s: %s", grading_id, str(exc)[:300])
            if status == "FAILED":  # the night already gave up; give it another go
                grading.update(worksheetStatus="QUEUED", worksheetAttempts=0)
                d.store.put("gradings", grading_id, grading)
            raise HTTPException(502, "WORKSHEET_NOT_MADE")
        record = {
            "worksheetId": new_id("wks"), "gradingId": grading_id, "studentId": grading["studentId"],
            "createdAt": now_iso(), "content": content.model_dump(mode="json"), "tenantId": tenant_of(grading),
        }
        d.store.put("worksheets", grading_id, record)
        grading["worksheetStatus"] = "READY"
        d.store.put("gradings", grading_id, grading)
        return to_api_worksheet(record)

    @app.post("/gradings/{grading_id}/worksheet/practice", response_model=ApiWorksheet)
    def generate_practice_set(grading_id: str, user: User):
        """Add the 8-problem practice set (section D) to a ready worksheet that has none:
        one made by "Make it now" (which answers with sections A to C first) or an older
        one. A worksheet that already has its set is returned as it is."""
        grading = owned("gradings", grading_id, user)
        record = d.store.get("worksheets", grading_id) if grading["worksheetStatus"] == "READY" else None
        if not record:
            raise HTTPException(404, "WORKSHEET_NOT_READY")
        core = WorksheetContent.model_validate(record["content"])
        if core.practice_set:
            return to_api_worksheet(record)
        item = FlaggedGrading(
            grading_id=grading_id,
            course=CourseEnum(grading["course"]),
            unit_topic=grading["unitTopic"],
            scaffolding_mode=ScaffoldingModeEnum(grading["scaffoldingMode"]),
            stage2=Stage2GradingAndAffectOutput.model_validate(grading["stage2"]),
        )
        try:
            practice = d.batch.generate_practice(item, core)
        except Exception as exc:
            log.warning("Practice set failed for %s: %s", grading_id, str(exc)[:300])
            raise HTTPException(502, "PRACTICE_NOT_MADE")
        latest = d.store.get("worksheets", grading_id) or record  # a second tab may have added it
        if not WorksheetContent.model_validate(latest["content"]).practice_set:
            latest["content"]["practice_set"] = [p.model_dump(mode="json") for p in practice]
            d.store.put("worksheets", grading_id, latest)
        return to_api_worksheet(latest)

    @app.get("/gradings/{grading_id}/worksheet.pdf")
    def get_worksheet_pdf(grading_id: str, user: User):
        """The 3-stage worksheet as a printable PDF (rendered on request)."""
        from .worksheet_pdf import render_pdf

        ws = get_worksheet(grading_id, user)
        return Response(render_pdf(ws), media_type="application/pdf", headers={
            "Content-Disposition": f'attachment; filename="birdbrains-worksheet-{grading_id}.pdf"',
            "Cache-Control": "private, max-age=900"})

    # -------------------------------------------------------- parent dashboard
    @app.get("/students/{student_id}/parent-summary", response_model=ApiParentSummary)
    def get_parent_summary(student_id: str, user: User):
        require_student_access(user, student_id)
        stored = d.store.get("ledgers", student_id)
        ledger = StudentLedger.model_validate(stored) if stored else StudentLedger(student_id=student_id)
        summary = parent_summary(student_profile(student_id), ledger, student_gradings(student_id),
                                 include_affect=has_feature(effective_plan(student_id), "parent_friction_alerts"))
        if summary is None:
            raise HTTPException(404, "NO_GRADED_WORK")
        return summary

    # -------------------------------------------------- free months (offers.py)
    def offer_uses(code: str) -> int:
        return (d.store.get("offeruses", code) or {}).get("count", 0)

    @app.get("/offers/{code}")
    def check_offer(code: str):
        """Can this code still be used? Public, for the page at /free-month. Says nothing else about the code."""
        code = clean_code(code)
        return {"status": offer_status(d.store.get("offers", code) if code else None, offer_uses(code) if code else 0),
                "plan": FREE_MONTH_PLAN, "days": FREE_MONTH_DAYS}

    @app.post("/me/free-month", response_model=UserProfile)
    def start_month(body: FreeMonthRequest, user: User):
        """Turn on the free month. One per account, and only where it adds something."""
        if user.get("freeMonth"):
            raise HTTPException(409, "FREE_MONTH_USED")
        covered = effective_plan(user["studentId"]) if user.get("studentId") else account_plan(user)
        if plan_rank(covered) >= plan_rank(FREE_MONTH_PLAN):
            raise HTTPException(409, "ALREADY_COVERED")
        code = clean_code(body.code)
        offer = d.store.get("offers", code) if code else None
        status = offer_status(offer, offer_uses(code) if code else 0)
        if status == "unknown":
            raise HTTPException(404, "CODE_UNKNOWN")
        if status == "ended" or not d.store.add_to_counter("offeruses", code, 1, limit=offer["maxUses"]):
            raise HTTPException(410, "CODE_ENDED")
        user["freeMonth"] = start_free_month(code)
        user["freeMonthCode"] = code  # top level, so the offer list can look accounts up by it
        d.store.put("users", user["uid"], user)
        return profile_view(user)

    # ------------------------------------------------------- billing (Stripe)
    @app.post("/billing/checkout")
    def billing_checkout(user: User, body: Optional[CheckoutRequest] = None):
        """Subscribe to Premium or Max. Returns ``{"url"}`` (Stripe Checkout) for a new
        subscription. An account that already pays is moved to the new plan on its
        current subscription instead (Stripe prorates it) and gets ``{"switched": true}``;
        the webhook then sets the plan."""
        if not d.billing:
            raise HTTPException(503, "BILLING_NOT_CONFIGURED")
        target = body.plan if body else "premium"
        own = normalize_plan(user.get("plan"))
        if own == target:
            raise HTTPException(409, "ALREADY_ON_PLAN")
        # A free month is not a reason to refuse a subscription: only plans that go on count.
        if user.get("studentId") and not user.get("tester") and \
                plan_rank(best_plan(a.get("plan") for a in linked_accounts(user["studentId"]))) >= plan_rank(target):
            raise HTTPException(409, "COVERED_BY_PARENT")  # a linked parent's plan already covers them
        try:
            if own in PAID_PLANS and user.get("stripeCustomerId"):
                if d.billing.switch_plan(user["stripeCustomerId"], target):
                    return {"switched": True}
            url = d.billing.checkout_url(user["uid"], user.get("stripeCustomerId"),
                                         f"{d.site_url}/account?upgrade=success&plan={target}",
                                         f"{d.site_url}/account?upgrade=cancelled", plan=target)
        except BillingError:
            log.exception("Stripe checkout failed")
            raise HTTPException(502, "Checkout could not be started. Please try again.")
        return {"url": url}

    @app.get("/billing/price")
    def billing_price():
        """Prices for the Plans page (public): ``premium`` and ``max``, each
        ``{amount, currency, interval}`` (amount in cents; null when Stripe has no price
        for that plan). ``configured`` false = upgrades off."""
        if not d.billing:
            return {"configured": False}
        try:
            return {"configured": True, **d.billing.price_info()}
        except BillingError:
            log.exception("Stripe price lookup failed")
            blank = {"amount": None, "currency": None, "interval": None}
            return {"configured": True, "premium": blank, "max": blank}

    @app.post("/billing/portal")
    def billing_portal(user: User):
        """Manage or cancel: returns the Stripe customer portal URL."""
        if not d.billing:
            raise HTTPException(503, "BILLING_NOT_CONFIGURED")
        if not user.get("stripeCustomerId"):
            raise HTTPException(404, "NO_SUBSCRIPTION")
        try:
            return {"url": d.billing.portal_url(user["stripeCustomerId"], f"{d.site_url}/account")}
        except BillingError:
            log.exception("Stripe portal failed")
            raise HTTPException(502, "The billing page could not be opened. Please try again.")

    @app.post("/billing/webhook")
    async def billing_webhook(request: Request, stripe_signature: Annotated[Optional[str], Header()] = None):
        """Called by Stripe. The signed event is the only thing that changes a plan."""
        if not d.billing:
            raise HTTPException(503, "BILLING_NOT_CONFIGURED")
        try:
            event = d.billing.parse_webhook(await request.body(), stripe_signature or "")
        except BillingError:
            raise HTTPException(400, "Invalid signature")
        change = plan_change(event, d.billing.price_plans())
        created = event.get("created") if isinstance(event.get("created"), int) else 0
        if change:
            uid, customer, plan = change
            profile = d.store.get("users", uid) if uid else None
            if not profile and customer:
                profile = next(iter(d.store.query("users", "stripeCustomerId", customer)), None)
            # Ignore events about a different customer than the one on file (e.g. an old subscription).
            # Stripe does not promise delivery order: an older event never undoes a newer one.
            stale = created and created < (profile or {}).get("stripeEventAt", 0)
            if profile and stale:
                log.info("Ignored older Stripe event %s for %s", event.get("type"), profile["uid"])
            elif profile and (not profile.get("stripeCustomerId") or profile["stripeCustomerId"] == customer
                              or plan != "free"):
                profile.update(plan=plan, stripeCustomerId=customer or profile.get("stripeCustomerId"),
                               stripeEventAt=max(created, profile.get("stripeEventAt", 0)))
                d.store.put("users", profile["uid"], profile)
                log.info("Plan for %s set to %s by Stripe event %s", profile["uid"], plan, event.get("type"))
                if plan != "free" and str(event.get("type", "")).startswith("checkout.session."):
                    await run_in_threadpool(send_thank_you, event["data"]["object"], profile, plan)
        return {"received": True}

    def send_thank_you(session: dict, profile: dict, plan: str) -> None:
        """One thank-you email per paid checkout. Keyed on the Checkout Session id, so
        Stripe's retries (and the completed + async_payment_succeeded pair) send it once."""
        session_id = session.get("id")
        to = (session.get("customer_details") or {}).get("email") or session.get("customer_email")
        if not session_id or not to:
            log.warning("No thank-you email for %s: checkout session has no id or email", profile["uid"])
            return
        if not d.mailer:
            log.info("Thank-you email for %s skipped: RESEND_API_KEY is not set", profile["uid"])
            return
        # Claim the session first (atomic in Firestore): only one delivery wins.
        if not d.store.add_to_counter("thankyouemails", session_id, 1, limit=1,
                                      fields={"uid": profile["uid"], "plan": plan, "at": now_iso()}):
            log.info("Thank-you email for checkout %s already sent", session_id)
            return
        subject, text, html_body = thank_you_email(plan, profile.get("name", ""), d.feedback_url, d.site_url)
        try:
            d.mailer.send(to, subject, text, html_body, idempotency_key=f"thanks-{session_id}")
            log.info("Thank-you email sent to %s for checkout %s", profile["uid"], session_id)
        except MailError:
            log.exception("Thank-you email for checkout %s failed", session_id)

    # --------------------------------------------- Google Classroom (Max teachers)
    # Google Classroom is a "sign up to test" beta: until Google verifies the app,
    # only accounts listed as Test users on the OAuth consent screen (at most 100)
    # can connect. A Max teacher signs up with the Google email they use for
    # Classroom, Maalik adds that email in the Cloud console and approves the
    # request (POST /internal/classroom-beta), and only then does Connect work.
    def classroom_beta(user: dict) -> str:
        if user.get("tester") is True:
            return "approved"
        rec = d.store.get("classroombeta", user["uid"])
        return rec["status"] if rec else "none"

    def classroom_pro_member(user: dict) -> dict:
        """Teachers on Max, and students whose plan is Max (their own or a parent's)."""
        if user["role"] == "teacher":
            plan = account_plan(user)
        elif user["role"] == "student" and user.get("studentId"):
            plan = effective_plan(user["studentId"])
        else:
            raise HTTPException(403, "Only teacher and student accounts can use Google Classroom")
        plan_gate(plan, "google_classroom")
        return user

    def classroom_ready(user: dict) -> dict:
        classroom_pro_member(user)
        if classroom_beta(user) != "approved":
            raise HTTPException(403, "CLASSROOM_BETA_NOT_APPROVED")
        if not d.classroom:
            raise HTTPException(503, "CLASSROOM_NOT_CONFIGURED")
        return user

    def classroom_teacher(user: dict) -> dict:
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts can do this")
        return classroom_ready(user)

    def classroom_student(user: dict) -> dict:
        if user["role"] != "student":
            raise HTTPException(403, "Only student accounts can do this")
        return classroom_ready(user)

    def classroom_session(user: dict, student: bool = False):
        tokens = d.store.get("googletokens", (classroom_student if student else classroom_teacher)(user)["uid"])
        if not tokens:
            raise HTTPException(409, "CLASSROOM_NOT_CONNECTED")
        try:
            return d.classroom.open(tokens["refreshToken"])
        except ClassroomError:
            d.store.delete("googletokens", user["uid"])  # access was revoked on Google's side
            raise HTTPException(409, "CLASSROOM_NOT_CONNECTED")

    def disconnect_classroom(user: dict) -> None:
        tokens = d.store.get("googletokens", user["uid"])
        if tokens:
            if d.classroom:
                d.classroom.revoke(tokens["refreshToken"])
            d.store.delete("googletokens", user["uid"])
        # The copied assignments and grades go too. Students and their uploads stay.
        for collection in ("classroomclasses", "classroomgrades"):
            for rec in d.store.query(collection, "teacherUid", user["uid"]):
                d.store.delete(collection, rec["id"])

    def google(call):
        try:
            return call()
        except ClassroomError as e:
            log.warning("Google Classroom call failed: %s", e)
            raise HTTPException(502, "Google Classroom could not be reached. Please try again.")

    @app.get("/classroom/status")
    def classroom_status(user: User):
        plan = effective_plan(user["studentId"]) if user["role"] == "student" and user.get("studentId") \
            else account_plan(user)
        return {"configured": d.classroom is not None, "plan": plan,
                "connected": d.store.get("googletokens", user["uid"]) is not None,
                "beta": classroom_beta(user)}

    @app.post("/classroom/beta")
    def classroom_beta_join(body: ClassroomBetaRequest, user: User):
        """Sign up to test Google Classroom (Max teachers and students). Pending until
        an admin approves it."""
        classroom_pro_member(user)
        email = body.googleEmail.strip().lower()
        rec = d.store.get("classroombeta", user["uid"])
        if rec and rec["status"] == "approved" and rec["googleEmail"] == email:
            return {"beta": "approved", "googleEmail": email}
        rec = {"uid": user["uid"], "name": user.get("name", ""), "googleEmail": email,
               "status": "pending", "requestedAt": now_iso()}
        d.store.put("classroombeta", user["uid"], rec)
        log.info("Classroom beta request from %s", user["uid"])
        return {"beta": "pending", "googleEmail": email}

    @app.post("/classroom/connect")
    def classroom_connect(user: User):
        """Returns the Google consent URL. Google sends the person back to /classroom/callback.
        Teachers grant read access to their classes and handed-in work; students only
        to their own classes, assignments and grades."""
        classroom_ready(user)
        state = secrets.token_urlsafe(32)
        d.store.put("oauthstates", state, {"uid": user["uid"], "role": user["role"], "expiresAt":
                    (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()})
        return {"url": d.classroom.auth_url(state, STUDENT_SCOPES if user["role"] == "student" else SCOPES)}

    @app.get("/classroom/callback")
    def classroom_callback(state: str = "", code: str = "", error: str = ""):
        pending = d.store.get("oauthstates", state) if state else None
        back = f"{d.site_url}/{'student' if (pending or {}).get('role') == 'student' else 'teacher'}?classroom="
        if state:
            d.store.delete("oauthstates", state)
        if (not pending or not d.classroom or not code or error
                or datetime.fromisoformat(pending["expiresAt"]) < datetime.now(timezone.utc)):
            return RedirectResponse(back + "failed", status_code=303)
        try:
            refresh = d.classroom.exchange(code)
        except ClassroomError:
            return RedirectResponse(back + "failed", status_code=303)
        d.store.put("googletokens", pending["uid"], {"uid": pending["uid"], "refreshToken": refresh,
                                                     "connectedAt": now_iso()})
        return RedirectResponse(back + "connected", status_code=303)

    @app.delete("/classroom", status_code=204)
    def classroom_disconnect(user: User):
        disconnect_classroom(user)
        return Response(status_code=204)

    # Students: their own classes, what each assignment asked for, their grade, and
    # an upload for each assignment (see classroom_context and create_submission).
    @app.get("/classroom/my/courses")
    def classroom_my_courses(user: User):
        sess = classroom_session(user, student=True)
        return google(sess.my_courses)

    @app.get("/classroom/my/courses/{course_id}/work", response_model=list[ApiClassroomStudentWork])
    def classroom_my_work(course_id: str, user: User):
        sess = classroom_session(user, student=True)
        work = google(lambda: sess.my_work(course_id))
        uploads: dict[str, dict] = {}
        for sub in d.store.query("submissions", "studentId", user["studentId"]):
            link = sub.get("forClassroom") or {}
            if link.get("courseId") == course_id and sub["uploadedAt"] > uploads.get(link["workId"], {}).get("uploadedAt", ""):
                uploads[link["workId"]] = sub
        return [ApiClassroomStudentWork(**w, submissionId=uploads.get(w["id"], {}).get("submissionId"),
                                        gradingId=uploads.get(w["id"], {}).get("gradingId"))
                for w in work]

    def classroom_context(user: dict, course_id: str, work_id: str, student_id: str) -> Optional[dict]:
        """The Classroom assignment a student's upload is for. Read from Google again
        (not from the browser), so the instructions sent to grading are the teacher's."""
        if not (course_id or work_id):
            return None
        if user["role"] != "student" or user.get("studentId") != student_id or not (course_id and work_id):
            raise HTTPException(422, "A Classroom assignment upload must come from the student's own account")
        sess = classroom_session(user, student=True)
        work = next((w for w in google(lambda: sess.my_work(course_id)) if w["id"] == work_id), None)
        if not work:
            raise HTTPException(404, "That Classroom assignment was not found")
        return {"courseId": course_id, "workId": work_id, "title": work["title"][:200],
                "expectations": expectations_text(work)}

    @app.get("/classroom/courses")
    def classroom_courses(user: User):
        sess = classroom_session(user)
        return google(sess.courses)

    @app.get("/classroom/courses/{course_id}/coursework")
    def classroom_coursework(course_id: str, user: User):
        sess = classroom_session(user)
        return google(lambda: sess.coursework(course_id))

    def classroom_roster(user: dict, known: dict, google_id: str, name: str, course_id: str, course: str) -> dict:
        """The teacher's record for one Classroom student, made the first time they are seen.
        ``known`` maps googleKey to the teacher's existing records."""
        key = f"{user['uid']}:{google_id}"
        roster = known.get(key) or {
            "studentId": new_id("stu"), "teacherUid": user["uid"], "googleKey": key,
            "googleCourseId": course_id, "tenantId": tenant_of(user), "createdAt": now_iso()}
        if roster.get("name") != name or roster.get("course") != course:
            roster.update(name=name, course=course)
            d.store.put("rosters", roster["studentId"], roster)
        known[key] = roster
        return roster

    def known_rosters(user: dict) -> dict:
        return {r["googleKey"]: r for r in d.store.query("rosters", "teacherUid", user["uid"]) if r.get("googleKey")}

    def imported_classes(user: dict) -> list[ApiClassroomClass]:
        names = {r["studentId"]: r["name"] for r in d.store.query("rosters", "teacherUid", user["uid"])}
        students: dict[str, list] = {}
        for g in d.store.query("classroomgrades", "teacherUid", user["uid"]):
            if g["studentId"] in names:
                students.setdefault(g["courseId"], []).append(
                    {"studentId": g["studentId"], "name": names[g["studentId"]], "grades": g["grades"]})
        return [ApiClassroomClass(**{k: c.get(k) for k in ("courseId", "name", "section", "course", "importedAt", "work")},
                                  students=sorted(students.get(c["courseId"], []), key=lambda s: s["name"]))
                for c in sorted(d.store.query("classroomclasses", "teacherUid", user["uid"]), key=lambda c: c["name"])]

    @app.get("/classroom/classes", response_model=list[ApiClassroomClass])
    def classroom_classes(user: User):
        """Classes copied from Google Classroom, as they were at ``importedAt``. Read from
        Quark, so it works while the Google connection has lapsed."""
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts can do this")
        plan_gate(account_plan(user), "google_classroom")
        return imported_classes(user)

    @app.post("/classroom/courses/{course_id}/import", response_model=ApiClassroomClass)
    def classroom_import_class(course_id: str, body: ClassroomClassImportRequest, user: User):
        """Copy a whole class: every student, every assignment, and each student's status
        and returned grade. Running it again brings the copy up to date. No files are
        read here; photos and PDFs come in per assignment with the import below."""
        sess = classroom_session(user)
        info = next((c for c in google(sess.courses) if c["id"] == course_id), None)
        if not info:
            raise HTTPException(404, "That class was not found")
        names = google(lambda: sess.student_names(course_id))
        work = google(lambda: sess.coursework(course_id))
        by_student: dict[str, list] = {}
        for g in google(lambda: sess.class_grades(course_id)):
            by_student.setdefault(g["userId"], []).append(
                {k: g.get(k) for k in ("workId", "state", "assignedGrade", "late")})

        known, current = known_rosters(user), set()
        for google_id, name in names.items():
            sid = classroom_roster(user, known, google_id, name, course_id, body.course.value)["studentId"]
            current.add(sid)
            rec_id = f"{user['uid']}_{course_id}_{sid}"
            d.store.put("classroomgrades", rec_id, {
                "id": rec_id, "teacherUid": user["uid"], "courseId": course_id, "studentId": sid,
                "grades": by_student.get(google_id, [])})
        class_id = f"{user['uid']}_{course_id}"
        d.store.put("classroomclasses", class_id, {
            "id": class_id, "teacherUid": user["uid"], "courseId": course_id, "name": info["name"],
            "section": info.get("section"), "course": body.course.value, "importedAt": now_iso(), "work": work})

        # Students who left the class: their grades go, and so does their place on the
        # list unless they have work in Quark or are in another imported class.
        for g in d.store.query("classroomgrades", "teacherUid", user["uid"]):
            if g["courseId"] != course_id or g["studentId"] in current:
                continue
            d.store.delete("classroomgrades", g["id"])
            if not (d.store.query("submissions", "studentId", g["studentId"])
                    or d.store.query("classroomgrades", "studentId", g["studentId"])):
                d.store.delete("rosters", g["studentId"])
        return next(c for c in imported_classes(user) if c.courseId == course_id)

    @app.post("/classroom/courses/{course_id}/coursework/{work_id}/import", response_model=ApiClassroomImport)
    def classroom_import(course_id: str, work_id: str, body: ClassroomImportRequest, user: User):
        """Pull the photos and PDF scans students handed in for one assignment into Quark.
        Each becomes a submission (not yet graded): call /submissions/{id}/process for each."""
        sess = classroom_session(user)
        names = google(lambda: sess.student_names(course_id))
        handed_in = google(lambda: sess.submissions(course_id, work_id))
        known = known_rosters(user)
        imported, skipped, partial = [], [], []
        for sub in handed_in:
            name = names.get(sub["userId"], "Student")
            if sub.get("state") not in ("TURNED_IN", "RETURNED"):
                skipped.append({"studentName": name, "reason": "Not handed in yet"})
                continue
            blobs, unread, too_many = [], 0, False
            for f in sub["files"]:
                if len(blobs) >= MAX_FILES:
                    too_many = True
                    break
                try:
                    data, mime = sess.download(f["id"])
                    if mime == PDF_TYPE:
                        pages, total = pdf_pages(data, MAX_FILES - len(blobs))
                        blobs += pages
                        too_many = too_many or total > len(pages)
                    else:
                        blobs.append(data)
                except (ClassroomError, ValueError):
                    unread += 1  # not a photo or PDF, too large, damaged, or not shared with the teacher
            if not blobs:
                skipped.append({"studentName": name, "reason": "No photo or PDF attached"})
                continue
            roster = classroom_roster(user, known, sub["userId"], name, course_id, body.course.value)
            try:
                payload = ingest(user["uid"], tenant_of(user), roster["studentId"], body.course,
                                 body.unitTopic, None, blobs, "classroom")
            except HTTPException as e:
                reason = "Already imported" if e.status_code == 409 else str(e.detail)
                skipped.append({"studentName": name, "reason": reason})
                continue
            imported.append({"studentId": roster["studentId"], "studentName": name,
                             "submissionId": payload.submissionId})
            left_out = ([f"only the first {MAX_FILES} pages were read"] if too_many else []) + (
                [f"{unread} file{'s' if unread > 1 else ''} could not be read"] if unread else [])
            if left_out:
                partial.append({"studentName": name, "reason": " and ".join(left_out)})
            d.store.put("lmsimports", payload.submissionId, {
                "submissionId": payload.submissionId,
                "teacherUid": user["uid"],
                "studentId": roster["studentId"],
                "studentName": name,
                "provider": "google_classroom",
                "courseId": course_id,
                "assignmentId": work_id,
                "lmsUserId": sub["userId"],
                "lmsSubmissionId": sub.get("id"),
            })
        return {"imported": imported, "skipped": skipped, "partial": partial}

    @app.post("/classroom/courses/{course_id}/coursework/{work_id}/sync")
    def classroom_sync(course_id: str, work_id: str, user: User):
        """Not offered for Google Classroom. Google lets an app set grades only on
        assignments that the same app created (studentSubmissions.patch returns
        403 ProjectPermissionDenied otherwise), and teachers make assignments in
        Classroom itself. Teachers copy the scores from BirdBrains instead."""
        classroom_teacher(user)
        raise HTTPException(501, "CLASSROOM_GRADE_SYNC_UNSUPPORTED")

    # ---------------------------------------- School LMS (Canvas, Brightspace, Microsoft Edu)
    # Canvas and Brightspace are set up per school: the school's LMS admin registers
    # Quark (docs/LMS.md) and Maalik records the keys with tools/lms_schools.py. Until
    # then a Premium teacher's Connect just asks for their school to be set up. Tokens and
    # school secrets are sealed (lms.Sealer) before they are stored.
    def lms_school(provider_id: str, instance_url: Optional[str]) -> Optional[dict]:
        if not instance_url:
            return None
        return d.store.get("lmsschools", school_key(provider_id, instance_url))

    def school_providers_ready() -> bool:
        return d.lms_sealer is not None and d.lms_factory is not None

    def provider_for(provider_id: str, instance_url: Optional[str] = None) -> LmsProvider:
        if provider_id not in LMS_PROVIDERS:
            raise HTTPException(404, "Unknown school system")
        if provider_id not in SCHOOL_PROVIDERS:
            prov = d.lms_providers.get(provider_id)
            if not prov:
                raise HTTPException(503, "LMS_NOT_CONFIGURED")
            return prov
        if not school_providers_ready():
            raise HTTPException(503, "LMS_NOT_CONFIGURED")
        school = lms_school(provider_id, instance_url)
        if not school or school.get("status") != "active" or not school.get("clientSecret"):
            raise HTTPException(409, "LMS_SCHOOL_NOT_SET_UP")
        try:
            secret = d.lms_sealer.unseal(school["clientSecret"])["secret"]
        except (LmsError, KeyError):
            log.error("Stored keys for %s could not be read", school["id"])
            raise HTTPException(503, "LMS_NOT_CONFIGURED")
        return d.lms_factory(provider_id, {**school, "clientSecret": secret})

    def lms_teacher(user: dict, provider_id: str) -> None:
        if provider_id not in LMS_PROVIDERS:
            raise HTTPException(404, "Unknown school system")
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts can connect an LMS")
        plan_gate(account_plan(user), "lms_integration")

    def lms_token_key(uid: str, provider_id: str) -> str:
        return f"{uid}:{provider_id}"

    def seal(data: dict) -> str:
        if d.lms_sealer:
            return d.lms_sealer.seal(data)
        return json.dumps(data)  # only app-wide providers without a key (local runs)

    def unseal(doc: dict) -> dict:
        if d.lms_sealer:
            return d.lms_sealer.unseal(doc["sealed"])
        return json.loads(doc["sealed"])

    def lms_session(user: dict, provider_id: str):
        lms_teacher(user, provider_id)
        key = lms_token_key(user["uid"], provider_id)
        doc = d.store.get("lmstokens", key)
        if not doc or not doc.get("sealed"):
            raise HTTPException(409, "LMS_NOT_CONNECTED")
        prov = provider_for(provider_id, doc.get("instanceUrl"))
        try:
            tok = unseal(doc)
        except (LmsError, ValueError):
            d.store.delete("lmstokens", key)
            raise HTTPException(409, "LMS_NOT_CONNECTED")
        if expired(tok):
            try:
                tok = prov.refresh(tok)
            except LmsError:
                # Brightspace refresh tokens work once. If another request just used
                # it, that request stored the new one: use that instead.
                again = d.store.get("lmstokens", key)
                fresh = None
                if again and again.get("sealed") and again["sealed"] != doc["sealed"]:
                    try:
                        fresh = unseal(again)
                    except (LmsError, ValueError):
                        fresh = None
                if fresh:
                    tok = fresh
                else:
                    d.store.delete("lmstokens", key)  # access was taken away in the LMS
                    raise HTTPException(409, "LMS_NOT_CONNECTED")
            else:
                d.store.put("lmstokens", key, {**doc, "sealed": seal(tok), "refreshedAt": now_iso()})
        return prov.session(tok)

    def disconnect_lms(user: dict, provider_id: str) -> None:
        key = lms_token_key(user["uid"], provider_id)
        doc = d.store.get("lmstokens", key)
        if not doc:
            return
        try:
            provider_for(provider_id, doc.get("instanceUrl")).revoke(unseal(doc))
        except Exception:  # noqa: BLE001 - nothing left to undo, or the school is gone
            pass
        d.store.delete("lmstokens", key)

    def lms_call(call):
        try:
            return call()
        except LmsError as e:
            log.warning("LMS call failed: %s", e)
            raise HTTPException(502, "Your school's system could not be reached. Please try again.")

    def _sync_lms_grades(user: dict, provider_id: str, course_id: str, work_id: str,
                         body: Optional[LmsSyncRequest], push_fn) -> dict:
        records = [
            r for r in d.store.query("lmsimports", "teacherUid", user["uid"])
            if r.get("provider") == provider_id and r.get("courseId") == course_id and r.get("assignmentId") == work_id
        ]
        if body and body.submissionIds:
            wanted = set(body.submissionIds)
            records = [r for r in records if r["submissionId"] in wanted]
        synced, skipped = [], []
        for rec in records:
            sub = d.store.get("submissions", rec["submissionId"])
            if not sub or sub.get("status") != "GRADED" or not sub.get("gradingId"):
                skipped.append({"studentName": rec["studentName"], "reason": "Not graded in Quark yet"})
                continue
            grading = d.store.get("gradings", sub["gradingId"])
            if not grading:
                skipped.append({"studentName": rec["studentName"], "reason": "Grading record missing"})
                continue
            score = float(grading.get("totalScoreEarned", 0.0))
            max_score = float(grading.get("totalScorePossible", 0.0))
            feedback = grading.get("studentFacingSummary") or "Graded by Quark"
            try:
                push_fn(rec, score, max_score, feedback)
                synced.append({
                    "submissionId": rec["submissionId"],
                    "studentName": rec["studentName"],
                    "score": score,
                    "maxScore": max_score,
                })
            except (ClassroomError, LmsError) as e:
                skipped.append({"studentName": rec["studentName"], "reason": str(e)})
        return {"synced": synced, "skipped": skipped}


    @app.get("/lms/providers", response_model=list[ApiLmsProviderStatus])
    def lms_providers_status(user: User):
        plan = account_plan(user)
        out = [
            ApiLmsProviderStatus(
                id="google_classroom",
                name="Google Classroom",
                configured=d.classroom is not None,
                connected=d.store.get("googletokens", user["uid"]) is not None,
                requiresInstanceUrl=False,
                plan=plan,
                beta=classroom_beta(user),
            )
        ]
        for pid, meta in LMS_PROVIDERS.items():
            tok = d.store.get("lmstokens", lms_token_key(user["uid"], pid))
            school = None
            instance_url = (tok or {}).get("instanceUrl")
            if pid in SCHOOL_PROVIDERS:
                instance_url = instance_url or (d.store.get("lmsrequests", lms_token_key(user["uid"], pid))
                                                or {}).get("instanceUrl")
                school = (lms_school(pid, instance_url) or {}).get("status")
            out.append(
                ApiLmsProviderStatus(
                    id=pid,
                    name=meta["name"],
                    configured=school_providers_ready() if pid in SCHOOL_PROVIDERS else pid in d.lms_providers,
                    connected=bool(tok and tok.get("sealed")),
                    requiresInstanceUrl=meta["requiresInstanceUrl"],
                    defaultPlaceholder=meta["defaultPlaceholder"],
                    instanceUrl=instance_url,
                    plan=plan,
                    school=school,
                )
            )
        return out

    def school_address(provider_id: str, raw: Optional[str]) -> Optional[str]:
        if provider_id not in SCHOOL_PROVIDERS:
            return None
        try:
            return normalize_instance_url(raw)
        except LmsError:
            raise HTTPException(422, f"Enter your school's {LMS_PROVIDERS[provider_id]['name'].split(' ')[0]} "
                                     "address, for example " + LMS_PROVIDERS[provider_id]["defaultPlaceholder"])

    def ask_for_school(provider_id: str, instance_url: str, user: dict) -> str:
        """A teacher wants their school's Canvas or Brightspace. Records the request
        for Maalik (tools/lms_schools.py) and returns the school's status."""
        sid = school_key(provider_id, instance_url)
        school = d.store.get("lmsschools", sid) or {
            "id": sid, "provider": provider_id, "instanceUrl": instance_url, "status": "requested",
            "requestedAt": now_iso(), "requests": []}
        if not any(r["uid"] == user["uid"] for r in school["requests"]):
            school["requests"].append({"uid": user["uid"], "name": user.get("name", ""), "at": now_iso()})
            school["requests"] = school["requests"][-50:]
            d.store.put("lmsschools", sid, school)
            log.info("LMS set-up request for %s from %s", sid, user["uid"])
        return school["status"]

    @app.post("/lms/{provider_id}/connect")
    def lms_connect(provider_id: str, user: User, body: Optional[LmsConnectRequest] = None):
        """Returns {url} to send the teacher to their LMS to approve Quark. For Canvas
        and Brightspace, if their school has not set Quark up yet, returns
        {url: null, school: "requested"} and records the request instead."""
        lms_teacher(user, provider_id)
        instance_url = school_address(provider_id, body.instanceUrl if body else None)
        if instance_url:
            if not school_providers_ready():
                raise HTTPException(503, "LMS_NOT_CONFIGURED")
            d.store.put("lmsrequests", lms_token_key(user["uid"], provider_id),
                        {"uid": user["uid"], "provider": provider_id, "instanceUrl": instance_url, "at": now_iso()})
            status = (lms_school(provider_id, instance_url) or {}).get("status")
            if status != "active":
                return {"url": None, "school": ask_for_school(provider_id, instance_url, user)}
        prov = provider_for(provider_id, instance_url)
        state = secrets.token_urlsafe(32)
        d.store.put("oauthstates", state, {
            "uid": user["uid"], "provider": provider_id, "instanceUrl": instance_url, "kind": "lms",
            "expiresAt": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(),
        })
        return {"url": prov.auth_url(state), "school": "active" if instance_url else None}

    def take_state(state: str, provider_id: str, kind: str) -> Optional[dict]:
        pending = d.store.get("oauthstates", state) if state else None
        if state:
            d.store.delete("oauthstates", state)
        if (not pending or pending.get("provider") != provider_id or pending.get("kind") != kind
                or datetime.fromisoformat(pending["expiresAt"]) < datetime.now(timezone.utc)):
            return None
        return pending

    @app.get("/lms/{provider_id}/callback")
    def lms_callback(provider_id: str, state: str = "", code: str = "", error: str = ""):
        # One return address for connecting and for signing in, because a school's
        # Brightspace app registration takes a single redirect URI.
        peek = d.store.get("oauthstates", state) if state else None
        if peek and peek.get("kind") == "sso":
            return lms_sso_callback(provider_id, state, code, error)
        back = f"{d.site_url}/teacher?lms={urllib.parse.quote(provider_id)}&status="
        pending = take_state(state, provider_id, "lms")
        if not pending or not code or error:
            return RedirectResponse(back + "failed", status_code=303)
        try:
            prov = provider_for(provider_id, pending.get("instanceUrl"))
            tok = prov.exchange(code)
        except (HTTPException, LmsError) as e:
            log.warning("LMS connect for %s failed: %s", provider_id, e)
            return RedirectResponse(back + "failed", status_code=303)
        d.store.put("lmstokens", lms_token_key(pending["uid"], provider_id), {
            "uid": pending["uid"], "provider": provider_id, "instanceUrl": pending.get("instanceUrl"),
            "sealed": seal(tok), "connectedAt": now_iso(),
        })
        return RedirectResponse(back + "connected", status_code=303)

    @app.delete("/lms/{provider_id}", status_code=204)
    def lms_disconnect(provider_id: str, user: User):
        if provider_id not in LMS_PROVIDERS:
            raise HTTPException(404, "Unknown school system")
        disconnect_lms(user, provider_id)
        return Response(status_code=204)

    @app.get("/lms/{provider_id}/courses")
    def lms_courses(provider_id: str, user: User):
        sess = lms_session(user, provider_id)
        return lms_call(sess.courses)

    @app.get("/lms/{provider_id}/courses/{course_id}/assignments")
    def lms_assignments(provider_id: str, course_id: str, user: User):
        sess = lms_session(user, provider_id)
        return lms_call(lambda: sess.assignments(course_id))

    @app.post("/lms/{provider_id}/courses/{course_id}/assignments/{work_id}/import", response_model=ApiClassroomImport)
    def lms_import(provider_id: str, course_id: str, work_id: str, body: ClassroomImportRequest, user: User):
        sess = lms_session(user, provider_id)
        names = lms_call(lambda: sess.student_names(course_id))
        handed_in = lms_call(lambda: sess.submissions(course_id, work_id))
        imported, skipped = [], []
        for sub in handed_in:
            name = names.get(sub["userId"], "Student")
            if sub.get("state") not in ("TURNED_IN", "RETURNED"):
                skipped.append({"studentName": name, "reason": "Not handed in yet"})
                continue
            blobs = []
            for f in sub["files"][:MAX_FILES]:
                try:
                    blobs.append(sess.download(f["id"], f.get("url"))[0])
                except LmsError:
                    pass
            if not blobs:
                skipped.append({"studentName": name, "reason": "No photo attached (JPEG, PNG or WebP)"})
                continue
            key = f"{user['uid']}:{provider_id}:{sub['userId']}"
            roster = next(iter(d.store.query("rosters", "lmsKey", key)), None)
            if not roster:
                roster = {
                    "studentId": new_id("stu"),
                    "teacherUid": user["uid"],
                    "lmsKey": key,
                    "lmsProvider": provider_id,
                    "lmsCourseId": course_id,
                    "tenantId": tenant_of(user),
                    "createdAt": now_iso(),
                }
            roster.update(name=name, course=body.course.value)
            d.store.put("rosters", roster["studentId"], roster)
            try:
                payload = ingest(
                    user["uid"], tenant_of(user), roster["studentId"], body.course,
                    body.unitTopic, None, blobs, provider_id,
                )
            except HTTPException as e:
                reason = "Already imported" if e.status_code == 409 else str(e.detail)
                skipped.append({"studentName": name, "reason": reason})
                continue
            imported.append({"studentId": roster["studentId"], "studentName": name, "submissionId": payload.submissionId})
            d.store.put("lmsimports", payload.submissionId, {
                "submissionId": payload.submissionId,
                "teacherUid": user["uid"],
                "studentId": roster["studentId"],
                "studentName": name,
                "provider": provider_id,
                "courseId": course_id,
                "assignmentId": work_id,
                "lmsUserId": sub["userId"],
                "lmsSubmissionId": sub.get("id"),
            })
        return {"imported": imported, "skipped": skipped}


    @app.post("/lms/{provider_id}/courses/{course_id}/assignments/{work_id}/sync", response_model=ApiLmsSyncResult)
    def lms_sync(provider_id: str, course_id: str, work_id: str, user: User, body: Optional[LmsSyncRequest] = None):
        sess = lms_session(user, provider_id)
        return _sync_lms_grades(
            user, provider_id, course_id, work_id, body,
            lambda rec, score, max_score, fb: sess.sync_grade(
                course_id, work_id, rec["lmsUserId"], rec.get("lmsSubmissionId"), score, max_score, fb
            ),
        )

    # ---------------------------------------- Sign in with a school LMS
    # Anyone at a school that has set Quark up can sign in with their Canvas or
    # Brightspace account. Quark only reads who they are, then lets the token go.
    @app.post("/auth/lms/{provider_id}/connect")
    def lms_sso_connect(provider_id: str, body: Optional[LmsConnectRequest] = None):
        if provider_id not in LMS_PROVIDERS:
            raise HTTPException(404, "Unknown school system")
        instance_url = school_address(provider_id, body.instanceUrl if body else None)
        if instance_url and (lms_school(provider_id, instance_url) or {}).get("status") != "active":
            raise HTTPException(409, "LMS_SCHOOL_NOT_SET_UP")
        prov = provider_for(provider_id, instance_url)
        state = secrets.token_urlsafe(32)
        d.store.put("oauthstates", state, {
            "provider": provider_id, "instanceUrl": instance_url, "kind": "sso",
            "expiresAt": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(),
        })
        return {"url": prov.auth_url(state, sso=True)}

    @app.get("/auth/lms/{provider_id}/callback")
    def lms_sso_callback(provider_id: str, state: str = "", code: str = "", error: str = ""):
        back_err = f"{d.site_url}/?ssoError={urllib.parse.quote(provider_id)}"
        pending = take_state(state, provider_id, "sso")
        if not pending or not code or error:
            return RedirectResponse(back_err, status_code=303)
        instance_url = pending.get("instanceUrl")
        try:
            prov = provider_for(provider_id, instance_url)
            tok = prov.exchange(code, sso=True)
            info = prov.user_info(tok)
        except (HTTPException, LmsError) as e:
            log.warning("LMS sign-in with %s failed: %s", provider_id, e)
            return RedirectResponse(back_err, status_code=303)
        try:
            prov.revoke(tok)  # sign-in only needs to know who they are
        except LmsError:
            pass
        if not info.get("sub"):
            return RedirectResponse(back_err, status_code=303)
        custom_token = d.auth.create_custom_token(sso_uid(provider_id, instance_url, info["sub"]),
                                                  {"lmsProvider": provider_id})
        # In the fragment, so the token never reaches a server log or a Referer header.
        q = urllib.parse.urlencode({"ssoToken": custom_token, "ssoName": info.get("name", "")})
        return RedirectResponse(f"{d.site_url}/#{q}", status_code=303)

    @app.get("/teacher/students", response_model=list[ApiRosterStudent])
    def teacher_students(user: User):
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts have a class list")
        return sorted(d.store.query("rosters", "teacherUid", user["uid"]), key=lambda r: r["name"])

    @app.post("/teacher/students", response_model=list[ApiRosterStudent])
    def add_roster_student(body: AddRosterStudentRequest, user: User):
        """A teacher adds a student who has their own account, with the link code
        the student sees on their home page. No LMS needed."""
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts have a class list")
        link = d.store.get("linkcodes", body.linkCode.strip().upper())
        found = link and d.store.query("users", "studentId", link["studentId"])
        if not found:
            raise HTTPException(404, "That link code was not recognised")
        sid = link["studentId"]
        roster = d.store.get("rosters", sid)
        if roster and roster.get("teacherUid") != user["uid"]:
            raise HTTPException(409, "That student is already on another teacher's class list")
        student = found[0]
        d.store.put("rosters", sid, {"studentId": sid, "teacherUid": user["uid"], "name": student["name"],
                                     "course": student.get("course") or "MPM2D", "linkedAccount": True,
                                     "tenantId": tenant_of(user)})
        return teacher_students(user)

    @app.delete("/teacher/students/{student_id}", response_model=list[ApiRosterStudent])
    def remove_roster_student(student_id: str, user: User):
        """Take a student added by link code off the list. Their account and work stay."""
        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts have a class list")
        roster = d.store.get("rosters", student_id)
        if not roster or roster.get("teacherUid") != user["uid"]:
            raise HTTPException(404, "Not found")
        if not roster.get("linkedAccount"):
            raise HTTPException(409, "Students imported from a class list are removed in that LMS")
        d.store.delete("rosters", student_id)
        return teacher_students(user)

    # ------------------------------------------------------------------ reports
    # ----------------------------------------------------------- diagnosis mode
    # Testing accounts only, until a form has been checked against a person's own scoring.
    def diagnosis_user(user: User) -> dict:
        if user.get("tester") is not True:
            raise HTTPException(404, "Not found")
        return user

    DiagnosisUser = Annotated[dict, Depends(diagnosis_user)]

    def check_view(check: dict) -> dict:
        return {k: check[k] for k in ("checkId", "studentId", "formId", "formVersion", "formName", "label", "checkedAt",
                                      "text", "items", "areas", "start", "patterns", "handScores")}

    def owned_check(check_id: str, user: dict) -> tuple[dict, diagnosis.DiagnosisForm]:
        check = owned("diagnosischecks", check_id, user)
        form = diagnosis.forms_for(user["uid"], d.storage).get(check["formId"])
        if not form:  # a private form this account can no longer see
            raise HTTPException(404, "Not found")
        return check, form

    @app.get("/diagnosis/forms")
    def diagnosis_forms(user: DiagnosisUser):
        return [{"id": f.id, "version": f.version, "name": f.name, "about": f.about}
                for f in diagnosis.forms_for(user["uid"], d.storage).values()]

    @app.post("/diagnosis", status_code=201)
    def create_diagnosis(
        user: DiagnosisUser,
        studentId: Annotated[str, Form(pattern=STUDENT_ID_PATTERN)],
        formId: Annotated[str, Form(max_length=64)],
        files: Annotated[list[UploadFile], File()],
        label: Annotated[str, Form(max_length=80)] = "",
    ):
        """Read a page and score it on one form. Nothing is kept if the reading fails."""
        require_student_access(user, studentId)
        form = diagnosis.forms_for(user["uid"], d.storage).get(formId)
        if not form:
            raise HTTPException(404, "Not found")
        if not 1 <= len(files) <= MAX_FILES:
            raise UploadFailure(422, 107, f"Attach between 1 and {MAX_FILES} photos")
        stored, _ = check_photos([f.file.read(MAX_FILE_BYTES + 1) for f in files])
        check_id = new_id("dgn")
        folder = f"submissions/{studentId}/{check_id}/"  # the bucket deletes submissions/ after 90 days
        meter = Meter()
        try:
            images = [ImageRef(f["uri"], f["mimeType"], d.storage.read_bytes(f["path"]) if d.inline_images else None)
                      for f in store_photos(folder, stored)]
            reading = (d.diagnosis or diagnosis.FakeDiagnosisReader()).read(form, images, meter=meter)
            if not reading.readable or not reading.text.strip():
                raise UploadFailure(422, READING_REASON_CODES.get(reading.unreadable_reason or "", 201))
            check = {
                "checkId": check_id, "studentId": studentId, "tenantId": tenant_of(user), "formId": form.id,
                "formVersion": form.version, "formName": form.name, "label": label.strip(), "checkedAt": now_iso(),
                "text": reading.text, **diagnosis.score_reading(form, reading), "handScores": {},
                "cost": meter.summary(),  # internal: never returned by the API
            }
            d.store.put("diagnosischecks", check_id, check)
        except Exception as e:
            d.storage.delete_prefix(folder)
            if isinstance(e, HTTPException):
                raise
            # The error's text can quote the page or a private form, so only its type is logged.
            print(json.dumps({"severity": "ERROR", "event": "diagnosis_failed", "checkId": check_id,
                              "error": type(e).__name__}), flush=True)
            raise UploadFailure(502, classify_pipeline_error(e))
        print(json.dumps({"severity": "INFO", "event": "diagnosis_done", "checkId": check_id,
                          "usd": check["cost"]["usd"], "seconds": check["cost"]["seconds"]}), flush=True)
        return check_view(check)

    @app.get("/students/{student_id}/diagnosis")
    def list_diagnosis(student_id: str, user: DiagnosisUser):
        """Every check, newest first, and how close Quark is to the hand scores on each form."""
        require_student_access(user, student_id)
        forms = diagnosis.forms_for(user["uid"], d.storage)
        checks = sorted((c for c in d.store.query("diagnosischecks", "studentId", student_id) if c["formId"] in forms),
                        key=lambda c: c["checkedAt"], reverse=True)
        groups: dict[tuple, list[dict]] = {}
        for c in checks:
            groups.setdefault((c["formId"], c["formVersion"], c["formName"]), []).append(c)
        return {"checks": [check_view(c) for c in checks],
                "agreement": [{"formId": fid, "formVersion": version, "formName": name, **result}
                              for (fid, version, name), group in groups.items()
                              if (result := diagnosis.agreement(group))]}

    @app.put("/diagnosis/{check_id}/hand-scores")
    def set_hand_scores(check_id: str, body: HandScoresRequest, user: DiagnosisUser):
        """A person's own scores for the same page, to compare with Quark's. They never change Quark's."""
        check, _ = owned_check(check_id, user)
        tops = {i["id"]: i["maxScore"] for i in check["items"]}
        scores = {k: v for k, v in body.scores.items() if v is not None}
        if any(k not in tops or not 0 <= v <= tops[k] for k, v in scores.items()):
            raise HTTPException(422, "One of the scores is not on this form's scale.")
        check["handScores"] = scores
        d.store.put("diagnosischecks", check_id, check)
        return check_view(check)

    @app.delete("/diagnosis/{check_id}", status_code=204)
    def delete_diagnosis(check_id: str, user: DiagnosisUser):
        check, _ = owned_check(check_id, user)
        d.storage.delete_prefix(f"submissions/{check['studentId']}/{check_id}/")
        d.store.delete("diagnosischecks", check_id)
        return Response(status_code=204)

    def build_progress(student_id: str):
        from .reports import progress_report

        stored = d.store.get("ledgers", student_id)
        return progress_report(student_profile(student_id), effective_plan(student_id),
                               StudentLedger.model_validate(stored) if stored else None,
                               d.store.query("gradings", "studentId", student_id))

    @app.get("/students/{student_id}/progress", response_model=ApiProgressReport)
    def student_progress(student_id: str, user: User):
        """Results over time: mastery per strand, every graded upload, and which
        error codes keep coming back."""
        require_student_access(user, student_id)
        return build_progress(student_id)

    @app.get("/teacher/report", response_model=ApiCohortReport)
    def teacher_report(user: User, googleCourseId: Optional[str] = None):
        """The teacher's class at a glance (Max). Optionally one Classroom course."""
        from .reports import cohort_report

        if user["role"] != "teacher":
            raise HTTPException(403, "Only teacher accounts have a class report")
        plan_gate(account_plan(user), "teacher_reports")
        roster = [r for r in d.store.query("rosters", "teacherUid", user["uid"])
                  if googleCourseId is None or r.get("googleCourseId") == googleCourseId]
        return cohort_report([build_progress(r["studentId"]) for r in roster], googleCourseId)

    # ------------------------------------------------- nightly batch (internal)
    def require_batch_token(x_batch_token: Annotated[Optional[str], Header()] = None) -> None:
        if not d.batch_token:
            raise HTTPException(503, "Batch routes are disabled: BIRDBRAINS_BATCH_TOKEN is not set")
        if not x_batch_token or not hmac.compare_digest(x_batch_token, d.batch_token):
            raise HTTPException(401, "Invalid batch token")

    @app.post("/internal/batch/worksheets/submit", dependencies=[Depends(require_batch_token)])
    def batch_submit():
        try:  # every night, with or without worksheets to make
            purge_past_date()
        except Exception:
            log.exception("Looking for expired files failed")
        queued = d.store.query("gradings", "worksheetStatus", "QUEUED")
        items = [
            FlaggedGrading(
                grading_id=g["gradingId"],
                course=CourseEnum(g["course"]),
                unit_topic=g["unitTopic"],
                scaffolding_mode=ScaffoldingModeEnum(g["scaffoldingMode"]),
                stage2=Stage2GradingAndAffectOutput.model_validate(g["stage2"]),
            )
            for g in queued
        ]
        job = d.batch.submit(items)
        if not job:
            return {"submitted": 0}
        d.store.put("batchjobs", job["name"].replace("/", "_"), job)
        for g in queued:
            g.update(worksheetStatus="PENDING", worksheetAttempts=g.get("worksheetAttempts", 0) + 1)
            d.store.put("gradings", g["gradingId"], g)
        return {"submitted": len(items), "job": job["name"]}

    @app.post("/internal/batch/worksheets/collect", dependencies=[Depends(require_batch_token)])
    def batch_collect():
        ready = failed = running = 0
        errors = 0
        for job in d.store.query("batchjobs", "state", "SUBMITTED"):
            try:
                result = d.batch.collect(job)
            except Exception:
                # One job Vertex can't report on must not hold up the others; it is
                # asked again at the next collect.
                log.exception("Collecting batch job %s failed", job.get("name"))
                errors += 1
                continue
            if result is None:
                running += 1
                continue
            done, bad = result
            for grading_id, content in done.items():
                g = d.store.get("gradings", grading_id)
                if not g or grading_id not in job["gradingIds"] or g.get("worksheetStatus") == "READY":
                    continue  # gone, not ours, or already made on demand
                d.store.put("worksheets", grading_id, {
                    "worksheetId": new_id("wks"), "gradingId": grading_id, "studentId": g["studentId"],
                    "createdAt": now_iso(), "content": content.model_dump(mode="json"),
                    "tenantId": tenant_of(g),
                })
                g["worksheetStatus"] = "READY"
                d.store.put("gradings", grading_id, g)
                ready += 1
            for grading_id in bad:
                g = d.store.get("gradings", grading_id)
                if not g or g.get("worksheetStatus") == "READY":
                    continue
                retry = g.get("worksheetAttempts", 0) < MAX_WORKSHEET_ATTEMPTS
                g["worksheetStatus"] = "QUEUED" if retry else "FAILED"
                d.store.put("gradings", grading_id, g)
                failed += 1
            job["state"] = "COLLECTED"
            d.store.put("batchjobs", job["name"].replace("/", "_"), job)
        return {"ready": ready, "failed": failed, "jobsStillRunning": running, "jobsWithErrors": errors}

    # --------------------------- schools and classes (internal; no teacher accounts at launch)
    @app.post("/internal/schools", status_code=201, dependencies=[Depends(require_batch_token)])
    def create_school(body: CreateSchoolRequest):
        tenant_id = body.tenantId
        if tenant_id is None:
            tenant_id = "ten_" + "".join(secrets.choice(_ALNUM) for _ in range(10))
            d.store.put("tenants", tenant_id, {"tenantId": tenant_id, "createdAt": now_iso(),
                                               "organizationName": body.organizationName or body.schoolName})
        elif not d.store.get("tenants", tenant_id):
            raise HTTPException(404, "Unknown tenant")
        school = {"schoolId": new_id("sch"), "tenantId": tenant_id, "schoolName": body.schoolName.strip(),
                  "districtCode": body.districtCode, "createdAt": now_iso()}
        d.store.put("schools", school["schoolId"], school)
        return school

    @app.post("/internal/schools/{school_id}/classes", status_code=201, dependencies=[Depends(require_batch_token)])
    def create_class(school_id: str, body: CreateClassRequest):
        school = d.store.get("schools", school_id)
        if not school:
            raise HTTPException(404, "Unknown school")
        code = "".join(secrets.choice(_CODE_CHARS) for _ in range(6))
        cls = {"classId": new_id("cls"), "schoolId": school_id, "tenantId": school["tenantId"],
               "className": body.className.strip(), "gradeLevel": body.gradeLevel, "joinCode": code,
               "createdAt": now_iso()}
        d.store.put("classes", cls["classId"], cls)
        d.store.put("joincodes", code, {"classId": cls["classId"]})
        return cls

    @app.post("/internal/users/{uid}/plan", response_model=UserProfile, dependencies=[Depends(require_batch_token)])
    def set_plan(uid: str, body: SetPlanRequest):
        """Admin override. A parent's plan covers every linked child."""
        profile = d.store.get("users", uid)
        if not profile:
            raise HTTPException(404, "Unknown user")
        profile["plan"] = body.plan
        d.store.put("users", uid, profile)
        return profile

    @app.post("/internal/testers", response_model=UserProfile, dependencies=[Depends(require_batch_token)])
    def set_tester(body: SetTesterRequest):
        """Turn a testing account on or off, by sign-in email or uid. Admin only:
        the batch token is a server secret, so no one can grant this to themselves."""
        uid = body.uid or d.auth.uid_for_email(body.email)
        profile = d.store.get("users", uid) if uid else None
        if not profile:
            raise HTTPException(404, "No Quark account for that email or uid. Sign up on the site first.")
        if body.tester:
            profile["tester"] = True
        else:
            profile.pop("tester", None)
        d.store.put("users", uid, profile)
        return profile

    def offer_view(offer: dict) -> dict:
        """One code and what came of it. Counts only: no names or ids."""
        people = [u for u in d.store.query("users", "freeMonthCode", offer["code"]) if not attr.is_test_account(u)]
        uses = offer_uses(offer["code"])
        return offer | {"uses": uses, "status": offer_status(offer, uses),
                        "running": sum(1 for u in people if running(u)), "paid": sum(attr.is_paid(u) for u in people)}

    @app.post("/internal/offers", status_code=201, dependencies=[Depends(require_batch_token)])
    def create_offers(body: CreateOffersRequest):
        """Make one named code, or ``count`` random personal ones."""
        made = []
        if body.code:
            if d.store.get("offers", body.code):
                raise HTTPException(409, "That code already exists")
            names = [body.code]
        else:
            names = ["".join(secrets.choice(_CODE_CHARS) for _ in range(10)) for _ in range(body.count)]
        for name in names:
            offer = {"code": name, "source": body.source, "maxUses": body.maxUses, "active": True, "createdAt": now_iso()}
            d.store.put("offers", name, offer)
            made.append(offer_view(offer))
        return made

    @app.get("/internal/offers", dependencies=[Depends(require_batch_token)])
    def list_offers():
        return [offer_view(o) for o in d.store.query_since("offers", "createdAt", "")]

    @app.patch("/internal/offers/{code}", dependencies=[Depends(require_batch_token)])
    def update_offer(code: str, body: UpdateOfferRequest):
        """Stop a code, start it again, or change its limit. Months already started run to their end."""
        offer = d.store.get("offers", clean_code(code))
        if not offer:
            raise HTTPException(404, "Unknown code")
        offer |= body.model_dump(exclude_none=True)
        d.store.put("offers", offer["code"], offer)
        return offer_view(offer)

    CLASSROOM_BETA_LIMIT = int(os.environ.get("BIRDBRAINS_CLASSROOM_BETA_LIMIT", "100"))

    def public_school(school: dict) -> dict:
        out = {k: v for k, v in school.items() if k != "clientSecret"}
        out["hasKeys"] = bool(school.get("clientId") and school.get("clientSecret"))
        return out

    @app.get("/internal/lms-schools", dependencies=[Depends(require_batch_token)])
    def lms_schools_list(status: Optional[str] = None):
        """Admin: schools whose Canvas or Brightspace was asked for or set up. No secrets."""
        rows = [r for st in ([status] if status else ["requested", "active", "declined"])
                for r in d.store.query("lmsschools", "status", st)]
        return [public_school(r) for r in sorted(rows, key=lambda r: r.get("requestedAt", ""))]

    @app.post("/internal/lms-schools", dependencies=[Depends(require_batch_token)])
    def lms_schools_set(body: SetLmsSchoolRequest):
        """Admin: store a school's OAuth app keys (from its LMS admin) and turn it on,
        or decline it. Turning a school off also disconnects its teachers."""
        if not school_providers_ready():
            raise HTTPException(503, "Set BIRDBRAINS_LMS_KEY first (deploy.sh creates it)")
        try:
            instance_url = normalize_instance_url(body.instanceUrl)
        except LmsError as e:
            raise HTTPException(422, str(e))
        sid = school_key(body.provider, instance_url)
        school = d.store.get("lmsschools", sid) or {
            "id": sid, "provider": body.provider, "instanceUrl": instance_url, "requestedAt": now_iso(),
            "requests": []}
        if body.name is not None:
            school["name"] = body.name.strip()
        if body.clientId:
            school["clientId"] = body.clientId.strip()
        if body.clientSecret:
            school["clientSecret"] = d.lms_sealer.seal({"secret": body.clientSecret.strip()})
        school["scoped"] = body.scoped
        if body.status == "active" and not (school.get("clientId") and school.get("clientSecret")):
            raise HTTPException(422, "A school needs its client ID and secret before it can be turned on")
        if body.status == "active" and school.get("status") != "active":
            school["activatedAt"] = now_iso()
        if body.status != "active" and school.get("status") == "active":
            for tok in d.store.query("lmstokens", "instanceUrl", instance_url):
                if tok.get("provider") == body.provider:
                    d.store.delete("lmstokens", lms_token_key(tok["uid"], body.provider))
        school["status"] = body.status
        d.store.put("lmsschools", sid, school)
        log.info("LMS school %s is now %s", sid, body.status)
        return public_school(school)

    @app.get("/internal/classroom-beta", dependencies=[Depends(require_batch_token)])
    def classroom_beta_list(status: Optional[str] = None):
        """Admin: Classroom beta requests (name, Google email, status), oldest first."""
        rows = d.store.query("classroombeta", "status", status) if status else [
            r for st in ("pending", "approved", "declined") for r in d.store.query("classroombeta", "status", st)]
        return sorted(rows, key=lambda r: r.get("requestedAt", ""))

    @app.post("/internal/classroom-beta", dependencies=[Depends(require_batch_token)])
    def classroom_beta_set(body: SetClassroomBetaRequest):
        """Admin: approve or decline a request. Approve only after adding the Google
        email under Test users on the OAuth consent screen (Google allows 100)."""
        if body.uid:
            rec = d.store.get("classroombeta", body.uid)
        else:
            email = body.googleEmail.strip().lower()
            rec = next(iter(r for st in ("pending", "approved", "declined")
                            for r in d.store.query("classroombeta", "status", st)
                            if r["googleEmail"] == email), None)
        if not rec:
            raise HTTPException(404, "No Classroom beta request for that uid or email")
        if body.status == "approved" and rec["status"] != "approved":
            if len(d.store.query("classroombeta", "status", "approved")) >= CLASSROOM_BETA_LIMIT:
                raise HTTPException(409, f"The test group is full ({CLASSROOM_BETA_LIMIT}). Decline or remove someone first.")
        if body.status != "approved" and rec["status"] == "approved":
            profile = d.store.get("users", rec["uid"])
            if profile:
                disconnect_classroom(profile)
        rec.update(status=body.status, decidedAt=now_iso())
        d.store.put("classroombeta", rec["uid"], rec)
        return rec

    @app.get("/internal/stats", dependencies=[Depends(require_batch_token)])
    def stats(days: int = 1):
        """Numbers for the daily pilot summary. Counts and codes only: no names, no ids."""
        from collections import Counter

        days = max(1, min(days, 31))
        since = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        subs = d.store.query_since("submissions", "uploadedAt", since)
        grads = d.store.query_since("gradings", "gradedAt", since)
        # Uploads from testing accounts are counted apart so they do not skew the pilot numbers.
        testers = {sid for sid in {s["studentId"] for s in subs} | {g["studentId"] for g in grads} if is_tester(sid)}
        tester_uploads = sum(1 for s in subs if s["studentId"] in testers)
        subs = [s for s in subs if s["studentId"] not in testers]
        grads = [g for g in grads if g["studentId"] not in testers]
        codes: Counter = Counter()
        cost: Counter = Counter()
        seconds: list[float] = []
        clean = 0
        for g in grads:
            roots = [LEGACY_CODES.get(e["error_code"], e["error_code"])
                     for e in g["stage2"]["identified_errors"] if not e["is_cascading_consequence"]]
            codes.update(roots)
            clean += not roots
            cost[normalize_plan(g.get("plan", "free"))] += (g.get("cost") or {}).get("usd", 0.0)
            if g.get("cost"):
                seconds.append(g["cost"]["seconds"])
        students = {s["studentId"] for s in subs}
        plans = {sid: effective_plan(sid) for sid in students}
        seconds.sort()
        return {
            "days": days, "since": since,
            "newAccounts": dict(Counter(u["role"] for u in d.store.query_since("users", "createdAt", since)
                                        if not u.get("managedBy"))),
            "uploads": len(subs),
            "testerUploads": tester_uploads,
            "uploadsByStatus": dict(Counter(s["status"] for s in subs)),
            "uploadsBySource": dict(Counter(s.get("source", "web") for s in subs)),
            "activeStudents": len(students),
            "activeStudentsByPlan": dict(Counter(plans.values())),
            "freeStudentsAtCap": sum(1 for sid, p in plans.items() if p == "free" and usage(sid).remaining == 0),
            "graded": len(grads),
            "gradedByPlan": dict(Counter(normalize_plan(g.get("plan", "free")) for g in grads)),
            "gradedWithNoErrors": clean,
            "topErrorCodes": [{"code": c, "count": n} for c, n in codes.most_common(8)],
            "modelCostUsdByPlan": {k: round(v, 4) for k, v in cost.items()},
            "modelSecondsMedian": seconds[len(seconds) // 2] if seconds else None,
            "modelSecondsP95": seconds[max(-(-95 * len(seconds) // 100) - 1, 0)] if seconds else None,
            "worksheets": dict(Counter(g["worksheetStatus"] for g in grads)),
            "classroomBetaPending": len(d.store.query("classroombeta", "status", "pending")),
        }

    return app


def __getattr__(name: str):
    # ``uvicorn birdbrains.api:app`` builds the app lazily so that importing this
    # module (e.g. in tests) does not need cloud credentials.
    if name == "app":
        return create_app()
    raise AttributeError(name)
