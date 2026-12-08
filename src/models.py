from typing import Literal

from pydantic import BaseModel

Category = Literal[
    "food",
    "fitness",
    "travel",
    "shopping",
    "entertainment",
    "other",
]


class Citation(BaseModel):
    page: int
    bbox: tuple[float, float, float, float]


class Evidence(BaseModel):
    field: Literal["merchant", "transaction_date", "category"]
    citations: list[Citation]
    flags: list[str]


class LifestyleObservation(BaseModel):
    category: Category
    merchant: str | None
    transaction_date: str | None
    headline: str
    explanation: str
    evidence: list[Evidence]
    needs_review: bool = True


class DocumentJob(BaseModel):
    id: str
    status: Literal["queued", "processing", "succeeded", "failed"]
    observation: LifestyleObservation | None = None
    error: str | None = None


class ObservationCorrection(BaseModel):
    category: Category
