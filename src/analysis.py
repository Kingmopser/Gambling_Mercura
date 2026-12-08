from collections.abc import Mapping

from src.models import Category, Citation, Evidence, LifestyleObservation

CATEGORIES: tuple[Category, ...] = (
    "food",
    "fitness",
    "travel",
    "shopping",
    "entertainment",
    "other",
)

CATEGORY_LABELS: dict[Category, str] = {
    "food": "Food & dining",
    "fitness": "Fitness",
    "travel": "Travel",
    "shopping": "Shopping",
    "entertainment": "Entertainment",
    "other": "Other",
}


class ParseResultError(ValueError):
    """Raised when Mercura returns a result that cannot be safely normalized."""


def _as_mapping(value: object, location: str) -> Mapping[str, object]:
    if not isinstance(value, Mapping):
        raise ParseResultError(f"Mercura returned an invalid {location}.")
    return value


def _optional_text(value: object) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _citations(value: object) -> list[Citation]:
    if not isinstance(value, list):
        return []

    citations: list[Citation] = []
    for item in value:
        if not isinstance(item, Mapping):
            continue
        page = item.get("page")
        bbox = item.get("bbox")
        if (
            isinstance(page, int)
            and isinstance(bbox, list)
            and len(bbox) == 4
            and all(isinstance(point, (int, float)) for point in bbox)
        ):
            coordinates = tuple(float(point) for point in bbox)
            citations.append(
                Citation(
                    page=page,
                    bbox=(
                        coordinates[0],
                        coordinates[1],
                        coordinates[2],
                        coordinates[3],
                    ),
                )
            )
    return citations


def _flags(value: object) -> list[str]:
    if not isinstance(value, list):
        return []
    return [flag for flag in value if isinstance(flag, str)]


def build_observation(result: Mapping[str, object]) -> LifestyleObservation:
    data = _as_mapping(result.get("data"), "data layer")
    value = _as_mapping(data.get("value"), "extracted values")
    citations = _as_mapping(result.get("citations", {}), "citations")
    flags = _as_mapping(result.get("flags", {}), "flags")

    raw_category = value.get("category")
    category: Category = next(
        (candidate for candidate in CATEGORIES if raw_category == candidate),
        "other",
    )

    evidence: list[Evidence] = []
    for field in ("merchant", "transaction_date", "category"):
        pointer = f"/data/value/{field}"
        evidence.append(
            Evidence(
                field=field,
                citations=_citations(citations.get(pointer)),
                flags=_flags(flags.get(pointer)),
            )
        )

    label = CATEGORY_LABELS[category]
    merchant = _optional_text(value.get("merchant"))
    transaction_date = _optional_text(value.get("transaction_date"))
    return LifestyleObservation(
        category=category,
        merchant=merchant,
        transaction_date=transaction_date,
        headline=f"A {label.lower()} clue",
        explanation=(
            f"This document appears related to {label.lower()}. "
            "It is a spending clue, not a personality assessment; please check "
            "the evidence and correct it if needed."
        ),
        evidence=evidence,
    )
