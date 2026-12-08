from dataclasses import dataclass, field
from uuid import uuid4

from src.models import (
    DiscoveryProfile,
    ReceiptRecord,
    SampleProfile,
    TasteCategory,
    UserProfile,
)

STARTER_CATEGORIES: tuple[TasteCategory, ...] = (
    "Coffee",
    "Music",
    "Books",
    "Dining",
)

CATEGORIES: tuple[TasteCategory, ...] = (
    "Coffee",
    "Dining",
    "Music",
    "Books",
    "Outdoors",
    "Art",
    "Travel",
)

SAMPLE_PROFILES: tuple[SampleProfile, ...] = (
    SampleProfile(
        id="mila",
        name="Mila",
        age=26,
        bio="Flat whites, late jazz sets and a book for every train ride.",
        tastes=["Coffee", "Music", "Books", "Art"],
        skin="#ba7355",
        hair="#39224c",
        outfit="#ec91c1",
        style="buns",
        tint="#734264",
    ),
    SampleProfile(
        id="jules",
        name="Jules",
        age=28,
        bio="Always hunting for a good dumpling and a better record.",
        tastes=["Dining", "Music", "Coffee", "Travel"],
        skin="#e0a17b",
        hair="#2b2034",
        outfit="#ae93ee",
        style="waves",
        tint="#4d4477",
    ),
    SampleProfile(
        id="sam",
        name="Sam",
        age=27,
        bio="Gallery afternoons, paperback stacks and long walks.",
        tastes=["Art", "Books", "Outdoors", "Coffee"],
        skin="#995940",
        hair="#38262c",
        outfit="#c3df87",
        style="crop",
        tint="#485748",
    ),
)


@dataclass
class DemoState:
    profile: UserProfile | None = None
    receipts: dict[str, ReceiptRecord] = field(default_factory=dict)
    likes: set[str] = field(default_factory=set)
    passes: set[str] = field(default_factory=set)

    def clear(self) -> None:
        self.profile = None
        self.receipts.clear()
        self.likes.clear()
        self.passes.clear()

    def taste_categories(self) -> list[TasteCategory]:
        if not self.receipts:
            return list(STARTER_CATEGORIES)
        return list(dict.fromkeys(receipt.category for receipt in self.receipts.values()))

    def discovery_profile(self, profile: SampleProfile) -> DiscoveryProfile:
        personal = self.taste_categories()
        shared = [category for category in profile.tastes if category in personal]
        denominator = min(len(profile.tastes), len(personal))
        score = round(100 * len(shared) / denominator) if denominator else 0
        explanation = (
            "You both enjoy " + ", ".join(category.lower() for category in shared) + "."
            if shared
            else f"Explore {profile.name}'s interests to find something in common."
        )
        return DiscoveryProfile(
            **profile.model_dump(),
            score=score,
            shared_categories=shared,
            explanation=explanation,
        )

    def available_profiles(self) -> list[DiscoveryProfile]:
        profiles = [
            self.discovery_profile(profile)
            for profile in SAMPLE_PROFILES
            if profile.id not in self.likes and profile.id not in self.passes
        ]
        return sorted(profiles, key=lambda profile: profile.score, reverse=True)

    def liked_profiles(self) -> list[DiscoveryProfile]:
        profiles = [
            self.discovery_profile(profile)
            for profile in SAMPLE_PROFILES
            if profile.id in self.likes
        ]
        return sorted(profiles, key=lambda profile: profile.score, reverse=True)

    def add_receipt(self, name: str, category: TasteCategory) -> ReceiptRecord:
        receipt = ReceiptRecord(
            id=str(uuid4()),
            name=name,
            category=category,
            source="uploaded",
        )
        self.receipts[receipt.id] = receipt
        return receipt

    def add_sample_receipts(self) -> list[ReceiptRecord]:
        self.receipts = {
            receipt_id: receipt
            for receipt_id, receipt in self.receipts.items()
            if receipt.source != "sample"
        }
        for name, category in (
            ("Corner café", "Coffee"),
            ("Sunday records", "Music"),
            ("The noodle bar", "Dining"),
        ):
            receipt = ReceiptRecord(
                id=str(uuid4()),
                name=name,
                category=category,
                source="sample",
            )
            self.receipts[receipt.id] = receipt
        return list(self.receipts.values())

    def profile_by_id(self, profile_id: str) -> SampleProfile | None:
        return next(
            (profile for profile in SAMPLE_PROFILES if profile.id == profile_id),
            None,
        )


demo_state = DemoState()
