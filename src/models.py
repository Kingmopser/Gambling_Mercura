from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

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


TasteCategory = Literal[
    "Coffee",
    "Dining",
    "Music",
    "Books",
    "Outdoors",
    "Art",
    "Travel",
]

AvatarStyle = Literal["waves", "buns", "crop", "shaved"]


class UserProfile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=40)
    age: int = Field(ge=18, le=120)
    bio: str = Field(default="", max_length=240)
    skin: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    hair: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    outfit: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    style: AvatarStyle


class ReceiptCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    category: TasteCategory


class ReceiptRecord(ReceiptCreate):
    id: str
    source: Literal["uploaded", "sample"]


class SampleProfile(BaseModel):
    id: str
    name: str
    age: int
    bio: str
    tastes: list[TasteCategory]
    skin: str
    hair: str
    outfit: str
    style: AvatarStyle
    tint: str


class DiscoveryProfile(SampleProfile):
    score: int
    shared_categories: list[TasteCategory]
    explanation: str
