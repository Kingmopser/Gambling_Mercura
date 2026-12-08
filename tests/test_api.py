import asyncio

import httpx

import src.main as main
from src.models import Evidence, LifestyleObservation


def request(method: str, url: str, **kwargs):
    async def send():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=main.app),
            base_url="http://testserver",
        ) as client:
            return await client.request(method, url, **kwargs)

    return asyncio.run(send())


def test_home_page_serves_upload_interface() -> None:
    response = request("GET", "/")

    assert response.status_code == 200
    assert "Little clues" in response.text
    assert "I understand and consent" in response.text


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
