"""The real Quark API with stand-ins for Google: memory storage, dev sign-in and a fake grader.

Used by the browser tests (npm run test:e2e). Never deployed. The colour of a photo's
top-left corner picks what the fake grader does (see e2e/quark.ts):
  red    a clear page with printed questions and no student work
  blue   grading fails the first time, then works
  green  Quark works out that it is English work
  pink   Quark can't tell the subject, and it is not math
  other  graded normally, and Quark is not sure of the subject
"""
import io
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

import uvicorn
from PIL import Image

from birdbrains.api import Deps, create_app
from birdbrains.auth import DevAuthenticator
from birdbrains.demo_classroom import DemoClassroom
from birdbrains.fake import FakeBatchEngine, FakePipeline
from birdbrains.schemas import Stage1TranscriptionOutput
from birdbrains.storage import LocalStorage
from birdbrains.store import MemoryStore

STEP_SECONDS = 0.8  # long enough for a test to change tabs while a page is being checked


class ScriptedPipeline(FakePipeline):
    def __init__(self):
        self.failed_once = set()

    def detect_subject(self, images, options, meter=None):
        time.sleep(STEP_SECONDS)
        r, g, b = Image.open(io.BytesIO(images[0].data)).convert("RGB").getpixel((20, 20))
        return "english" if g > 150 and r < 90 and b < 90 else None

    def run_stage1(self, ctx, images, meter=None):
        time.sleep(STEP_SECONDS)
        r, g, b = Image.open(io.BytesIO(images[0].data)).convert("RGB").getpixel((20, 20))
        if r > 180 and g < 90 and b < 90:
            return Stage1TranscriptionOutput.model_validate({
                "submission_id": ctx.submission_id, "overall_ocr_confidence": 0.98, "requires_hitl": True,
                "questions": [{"question_number": "11", "problem_statement": "Which line is parallel? (A) (B) (C) (D)"}]})
        if r > 180 and b > 180 and g < 90 and ctx.course.info.subject == "math":
            return Stage1TranscriptionOutput.model_validate({
                "submission_id": ctx.submission_id, "overall_ocr_confidence": 0.98, "requires_hitl": True,
                "unreadable_reason": "NOT_MATH", "questions": []})
        if b > 180 and r < 90 and g < 90 and ctx.submission_id not in self.failed_once:
            self.failed_once.add(ctx.submission_id)
            raise TimeoutError("scripted failure")
        return super().run_stage1(ctx, images, meter)

    def run_stage2(self, *args, **kwargs):
        time.sleep(STEP_SECONDS)
        return super().run_stage2(*args, **kwargs)


if __name__ == "__main__":
    port, site = int(sys.argv[1]), sys.argv[2]
    store = MemoryStore()
    for code, uses in (("IGFREE", 500), ("GONE", 0)):  # free-month codes: one that works, one used up
        store.put("offers", code, {"code": code, "source": "instagram", "maxUses": uses, "active": True, "createdAt": "2026-12-30"})
    app = create_app(Deps(
        store=store, storage=LocalStorage(tempfile.mkdtemp(prefix="quark-e2e-")), pipeline=ScriptedPipeline(),
        batch=FakeBatchEngine(), auth=DevAuthenticator(), batch_token="e2e", inline_images=True, cors_origins=[site],
        site_url=site, classroom=DemoClassroom(site)))
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")
