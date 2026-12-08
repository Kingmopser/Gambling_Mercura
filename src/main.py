import logging
import mimetypes
import os
from pathlib import Path
from uuid import uuid4

from fastapi import (
    BackgroundTasks,
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware

from src.analysis import CATEGORY_LABELS, ParseResultError
from src.demo import CATEGORIES, demo_state
from src.mercura import MercuraError, parse_document
from src.models import (
    DiscoveryProfile,
    DocumentJob,
    ObservationCorrection,
    ReceiptCreate,
    ReceiptRecord,
    TasteCategory,
    UserProfile,
)

logger = logging.getLogger(__name__)
app = FastAPI(title="Mercura Lifestyle MVP", version="0.1.0")
frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)

MAX_FILE_BYTES = 50 * 1024 * 1024
MAX_ACTIVE_JOBS = 2
ALLOWED_EXTENSIONS = {
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".tif",
    ".tiff",
    ".bmp",
    ".webp",
    ".docx",
    ".doc",
    ".xlsx",
    ".xls",
    ".xlsm",
    ".csv",
    ".txt",
    ".md",
    ".html",
}

jobs: dict[str, DocumentJob] = {}


@app.get("/", include_in_schema=False)
async def root() -> dict[str, str]:
    return {"service": "Afterglow backend", "docs": "/docs"}


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/categories")
async def list_categories() -> dict[str, list[TasteCategory]]:
    return {"categories": list(CATEGORIES)}


@app.get("/api/profile", response_model=UserProfile | None)
async def get_profile() -> UserProfile | None:
    return demo_state.profile


@app.put("/api/profile", response_model=UserProfile)
async def save_profile(profile: UserProfile) -> UserProfile:
    demo_state.profile = profile
    return profile


@app.delete("/api/profile", status_code=204)
async def delete_profile() -> None:
    demo_state.profile = None


@app.get("/api/receipts", response_model=list[ReceiptRecord])
async def list_receipts() -> list[ReceiptRecord]:
    return list(demo_state.receipts.values())


@app.post("/api/receipts", response_model=ReceiptRecord, status_code=201)
async def add_receipt(receipt: ReceiptCreate) -> ReceiptRecord:
    return demo_state.add_receipt(receipt.name, receipt.category)


@app.post("/api/receipts/sample", response_model=list[ReceiptRecord])
async def add_sample_receipts() -> list[ReceiptRecord]:
    return demo_state.add_sample_receipts()


@app.delete("/api/receipts/{receipt_id}", status_code=204)
async def delete_receipt(receipt_id: str) -> None:
    if demo_state.receipts.pop(receipt_id, None) is None:
        raise HTTPException(status_code=404, detail="Receipt not found.")


@app.get("/api/discover", response_model=list[DiscoveryProfile])
async def discover_profiles() -> list[DiscoveryProfile]:
    return demo_state.available_profiles()


@app.get("/api/matches", response_model=list[DiscoveryProfile])
async def list_matches() -> list[DiscoveryProfile]:
    return demo_state.liked_profiles()


@app.post(
    "/api/matches/{profile_id}",
    response_model=DiscoveryProfile,
)
async def like_profile(profile_id: str) -> DiscoveryProfile:
    profile = demo_state.profile_by_id(profile_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found.")
    demo_state.likes.add(profile_id)
    demo_state.passes.discard(profile_id)
    return demo_state.discovery_profile(profile)


@app.delete("/api/matches/{profile_id}", status_code=204)
async def remove_match(profile_id: str) -> None:
    if profile_id not in demo_state.likes:
        raise HTTPException(status_code=404, detail="Saved match not found.")
    demo_state.likes.remove(profile_id)


@app.get("/api/passes", response_model=list[str])
async def list_passed_profiles() -> list[str]:
    return sorted(demo_state.passes)


@app.post("/api/passes/{profile_id}", status_code=204)
async def pass_profile(profile_id: str) -> None:
    if demo_state.profile_by_id(profile_id) is None:
        raise HTTPException(status_code=404, detail="Profile not found.")
    demo_state.passes.add(profile_id)
    demo_state.likes.discard(profile_id)


@app.delete("/api/passes", status_code=204)
async def reset_passed_profiles() -> None:
    demo_state.passes.clear()


async def _process_upload(
    job_id: str,
    content: bytes,
    filename: str,
    media_type: str,
) -> None:
    job = jobs[job_id]
    job.status = "processing"
    try:
        job.observation = await parse_document(content, filename, media_type)
    except (MercuraError, ParseResultError) as exc:
        logger.warning("Document job %s failed: %s", job_id, exc)
        job.status = "failed"
        job.error = str(exc)
    else:
        job.status = "succeeded"


@app.post("/api/documents", response_model=DocumentJob, status_code=202)
async def upload_document(
    background_tasks: BackgroundTasks,
    consent: bool = Form(...),
    file: UploadFile = File(...),
) -> DocumentJob:
    if not consent:
        raise HTTPException(
            status_code=400,
            detail="Explicit consent is required before document processing.",
        )
    if not os.getenv("MERCURA", "").strip():
        raise HTTPException(
            status_code=503,
            detail="Document processing is unavailable: MERCURA is not configured.",
        )

    filename = (file.filename or "upload").replace("\\", "/").rsplit("/", 1)[-1]
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="This file type is not supported.")

    content = await file.read(MAX_FILE_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="The file exceeds the 50 MB limit.")

    active_jobs = sum(
        job.status in ("queued", "processing") for job in jobs.values()
    )
    if active_jobs >= MAX_ACTIVE_JOBS:
        raise HTTPException(
            status_code=429,
            detail="The parser's two active-job limit has been reached.",
        )

    media_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"
    job_id = str(uuid4())
    job = DocumentJob(id=job_id, status="queued")
    jobs[job_id] = job
    background_tasks.add_task(
        _process_upload,
        job_id,
        content,
        filename,
        media_type,
    )
    return job


@app.get("/api/documents/{job_id}", response_model=DocumentJob)
async def get_document_job(job_id: str) -> DocumentJob:
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Document job not found.")
    return job


@app.patch("/api/documents/{job_id}", response_model=DocumentJob)
async def correct_document_observation(
    job_id: str,
    correction: ObservationCorrection,
) -> DocumentJob:
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Document job not found.")
    if job.status != "succeeded" or job.observation is None:
        raise HTTPException(
            status_code=409,
            detail="Only completed observations can be reviewed.",
        )

    label = CATEGORY_LABELS[correction.category]
    job.observation.category = correction.category
    job.observation.headline = f"A {label.lower()} clue"
    job.observation.explanation = (
        f"You confirmed this document appears related to {label.lower()}. "
        "It is a spending clue, not a personality assessment."
    )
    job.observation.needs_review = False
    for evidence in job.observation.evidence:
        if evidence.field == "category":
            evidence.citations = []
            evidence.flags = ["user_confirmed"]
    return job


@app.delete("/api/documents/{job_id}", status_code=204)
async def delete_document_job(job_id: str) -> None:
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Document job not found.")
    if job.status in ("queued", "processing"):
        raise HTTPException(
            status_code=409,
            detail="A document cannot be removed while it is being processed.",
        )
    del jobs[job_id]
