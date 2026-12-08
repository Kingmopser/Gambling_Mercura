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
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from src.analysis import CATEGORY_LABELS, ParseResultError
from src.mercura import MercuraError, parse_document
from src.models import DocumentJob, ObservationCorrection

logger = logging.getLogger(__name__)
app = FastAPI(title="Mercura Lifestyle MVP", version="0.1.0")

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
static_dir = Path(__file__).parent / "static"
app.mount("/afterglow", StaticFiles(directory=static_dir / "afterglow", html=True), name="afterglow")


@app.get("/", include_in_schema=False)
async def index() -> FileResponse:
    return FileResponse(static_dir / "index.html")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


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
