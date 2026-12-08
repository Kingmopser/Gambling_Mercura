import asyncio

import httpx

import src.mercura as mercura


def test_parse_document_submits_polls_and_deletes(monkeypatch) -> None:
    monkeypatch.setenv("MERCURA", "not-a-real-key")
    methods: list[str] = []
    result = {
        "data": {
            "value": {
                "merchant": "Cafe",
                "transaction_date": "2026-12-01",
                "category": "food",
            }
        },
        "citations": {},
        "flags": {},
    }

    def handle(request: httpx.Request) -> httpx.Response:
        methods.append(request.method)
        assert request.headers["authorization"] == "Bearer not-a-real-key"

        if request.method == "POST":
            assert request.url.path == "/v1/parse"
            assert b'"category"' in request.content
            return httpx.Response(
                202,
                json={
                    "id": "75c25e9a-3ca4-46c9-968a-4683c942df23",
                    "status": "queued",
                },
            )
        if request.method == "GET":
            assert request.url.path == "/v1/parse/75c25e9a-3ca4-46c9-968a-4683c942df23"
            return httpx.Response(
                200,
                json={"status": "succeeded", "result": result},
            )
        assert request.method == "DELETE"
        assert request.url.path == "/v1/parse/75c25e9a-3ca4-46c9-968a-4683c942df23"
        return httpx.Response(204)

    transport = httpx.MockTransport(handle)
    original_client = httpx.AsyncClient
    monkeypatch.setattr(
        mercura.httpx,
        "AsyncClient",
        lambda **kwargs: original_client(transport=transport, **kwargs),
    )

    observation = asyncio.run(
        mercura.parse_document(b"sample", "receipt.pdf", "application/pdf")
    )

    assert methods == ["POST", "GET", "DELETE"]
    assert observation.category == "food"
    assert observation.merchant == "Cafe"
