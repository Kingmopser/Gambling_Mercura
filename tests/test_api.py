import asyncio

import httpx
import pytest

import src.main as main
from src.models import Evidence, LifestyleObservation


@pytest.fixture(autouse=True)
def clear_demo_state():
    main.demo_state.clear()
    yield
    main.demo_state.clear()


def request(method: str, url: str, **kwargs):
    async def send():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=main.app),
            base_url="http://testserver",
        ) as client:
            return await client.request(method, url, **kwargs)

    return asyncio.run(send())


def test_root_exposes_api_service_info() -> None:
    response = request("GET", "/")

    assert response.status_code == 200
    assert response.json() == {"service": "Afterglow backend", "docs": "/docs"}


def test_upload_requires_explicit_consent(monkeypatch) -> None:
    monkeypatch.setenv("MERCURA", "test-key")
    response = request(
        "POST",
        "/api/documents",
        files={"file": ("receipt.pdf", b"sample", "application/pdf")},
        data={"consent": "false"},
    )

    assert response.status_code == 400
    assert response.json()["detail"].startswith("Explicit consent")


def test_upload_returns_observation_without_persisting_file(monkeypatch) -> None:
    async def fake_parse_document(content: bytes, filename: str, media_type: str):
        assert content == b"sample pdf"
        assert filename == "receipt.pdf"
        assert media_type == "application/pdf"
        return LifestyleObservation(
            category="food",
            merchant="Cafe",
            transaction_date="2026-12-01",
            headline="A food & dining clue",
            explanation="A provisional, evidence-backed clue.",
            evidence=[
                Evidence(field="category", citations=[], flags=["derived"]),
            ],
        )

    monkeypatch.setenv("MERCURA", "test-key")
    monkeypatch.setattr(main, "parse_document", fake_parse_document)
    main.jobs.clear()

    response = request(
        "POST",
        "/api/documents",
        files={"file": ("receipt.pdf", b"sample pdf", "application/pdf")},
        data={"consent": "true"},
    )

    assert response.status_code == 202
    job_id = response.json()["id"]
    status = request("GET", f"/api/documents/{job_id}")
    assert status.status_code == 200
    assert status.json()["status"] == "succeeded"
    assert status.json()["observation"]["merchant"] == "Cafe"
    correction = request(
        "PATCH",
        f"/api/documents/{job_id}",
        json={"category": "fitness"},
    )
    assert correction.status_code == 200
    assert correction.json()["observation"]["category"] == "fitness"
    assert correction.json()["observation"]["needs_review"] is False
    category_evidence = next(
        item
        for item in correction.json()["observation"]["evidence"]
        if item["field"] == "category"
    )
    assert category_evidence["flags"] == ["user_confirmed"]
    assert request("DELETE", f"/api/documents/{job_id}").status_code == 204
    assert request("GET", f"/api/documents/{job_id}").status_code == 404


def test_upload_rejects_unsupported_file_type(monkeypatch) -> None:
    monkeypatch.setenv("MERCURA", "test-key")
    response = request(
        "POST",
        "/api/documents",
        files={"file": ("archive.zip", b"sample", "application/zip")},
        data={"consent": "true"},
    )

    assert response.status_code == 415


def test_discovery_uses_selected_receipt_categories() -> None:
    initial = request("GET", "/api/discover")
    assert [(item["id"], item["score"]) for item in initial.json()] == [
        ("mila", 75),
        ("jules", 75),
        ("sam", 50),
    ]

    receipt = request(
        "POST",
        "/api/receipts",
        json={"name": "Bookshop receipt", "category": "Books"},
    )
    assert receipt.status_code == 201
    assert "file" not in receipt.json()

    ranked = request("GET", "/api/discover").json()
    assert ranked[0]["id"] == "mila"
    assert ranked[0]["score"] == 100
    assert ranked[0]["shared_categories"] == ["Books"]


def test_receipt_vault_supports_samples_listing_and_deletion() -> None:
    uploaded = request(
        "POST",
        "/api/receipts",
        json={"name": "My receipt.png", "category": "Art"},
    ).json()

    samples = request("POST", "/api/receipts/sample")
    assert samples.status_code == 200
    assert len(samples.json()) == 4
    assert sum(item["source"] == "sample" for item in samples.json()) == 3

    replaced_samples = request("POST", "/api/receipts/sample")
    assert len(replaced_samples.json()) == 4
    assert request("GET", "/api/receipts").status_code == 200
    assert request("DELETE", f"/api/receipts/{uploaded['id']}").status_code == 204
    assert len(request("GET", "/api/receipts").json()) == 3


def test_profile_likes_passes_and_reset() -> None:
    profile = {
        "name": "Alex",
        "age": 25,
        "bio": "Coffee and books",
        "skin": "#cb8968",
        "hair": "#302138",
        "outfit": "#b391ef",
        "style": "waves",
    }
    saved = request("PUT", "/api/profile", json=profile)
    assert saved.status_code == 200
    assert request("GET", "/api/profile").json() == profile

    liked = request("POST", "/api/matches/mila")
    assert liked.status_code == 200
    assert [item["id"] for item in request("GET", "/api/matches").json()] == ["mila"]
    assert "mila" not in [item["id"] for item in request("GET", "/api/discover").json()]

    assert request("DELETE", "/api/matches/mila").status_code == 204
    assert request("POST", "/api/passes/jules").status_code == 204
    assert request("GET", "/api/passes").json() == ["jules"]
    assert "jules" not in [item["id"] for item in request("GET", "/api/discover").json()]
    assert request("DELETE", "/api/passes").status_code == 204
    assert "jules" in [item["id"] for item in request("GET", "/api/discover").json()]


def test_profile_requires_adult_and_does_not_accept_local_photos() -> None:
    profile = {
        "name": "Alex",
        "age": 17,
        "bio": "",
        "skin": "#cb8968",
        "hair": "#302138",
        "outfit": "#b391ef",
        "style": "waves",
    }
    assert request("PUT", "/api/profile", json=profile).status_code == 422

    profile["age"] = 25
    profile["photos"] = ["data:image/jpeg;base64,private"]
    assert request("PUT", "/api/profile", json=profile).status_code == 422


def test_cors_allows_configured_frontend_development_origin() -> None:
    response = request(
        "OPTIONS",
        "/api/discover",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
