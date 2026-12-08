from src.analysis import build_observation


def test_build_observation_keeps_evidence_and_omits_spend() -> None:
    result = {
        "data": {
            "value": {
                "merchant": "Little Bistro",
                "transaction_date": "2026-12-01",
                "category": "food",
                "total_amount": "94.20",
            }
        },
        "citations": {
            "/data/value/merchant": [{"page": 1, "bbox": [0.1, 0.2, 0.4, 0.3]}]
        },
        "flags": {"/data/value/category": ["derived"]},
    }

    observation = build_observation(result)
    dumped = observation.model_dump_json()

    assert observation.category == "food"
    assert observation.merchant == "Little Bistro"
    assert observation.evidence[0].citations[0].page == 1
    assert observation.needs_review is True
    assert "94.20" not in dumped
    assert "personality assessment" in observation.explanation


def test_unknown_category_becomes_other_and_remains_reviewable() -> None:
    result = {
        "data": {"value": {"category": "medical"}},
        "citations": {},
        "flags": {},
    }

    observation = build_observation(result)

    assert observation.category == "other"
    assert observation.merchant is None
    assert observation.needs_review is True
