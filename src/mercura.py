import asyncio
import json
import os
import time
from collections.abc import Mapping
from typing import Any
from uuid import UUID

import httpx

from src.analysis import build_observation
from src.models import LifestyleObservation

API_BASE = "https://parser.mercura.ai"
MAX_POLL_SECONDS = 300

RECEIPT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "description": (
        "Extract only the merchant, transaction date, and one broad lifestyle "
        "category supported by the visible merchant or purchase description. "
        "Do not extract names, addresses, payment details, card or bank "
        "identifiers, exact amounts, or sensitive personal information. Do not "
        "infer personality or sensitive traits. Use other when the category "
        "cannot be determined from the document."
    ),
    "properties": {
        "merchant": {
            "type": ["string", "null"],
            "description": "The merchant or service provider name, if printed.",
        },
        "transaction_date": {
            "type": ["string", "null"],
            "format": "date",
            "description": "The transaction or booking date, if printed.",
        },
        "category": {
            "type": "string",
            "enum": ["food", "fitness", "travel", "shopping", "entertainment", "other"],
            "description": (
                "Choose one category only when supported by the visible merchant "
                "or purchase description; otherwise choose other."
            ),
        },
    },
}


class MercuraError(RuntimeError):
    """A safe, user-facing Mercura integration error."""


def _api_key() -> str:
    key = os.getenv("MERCURA", "").strip()
    if not key:
        raise MercuraError("MERCURA is not configured.")
    return key


async def _request(
    client: httpx.AsyncClient,
    method: str,
    url: str,
    **kwargs: Any,
) -> httpx.Response:
    try:
        return await client.request(method, url, **kwargs)
    except httpx.TimeoutException as exc:
        raise MercuraError("Mercura request timed out.") from exc
    except httpx.RequestError as exc:
        raise MercuraError("Could not reach Mercura.") from exc


def _response_json(response: httpx.Response) -> Mapping[str, object]:
    try:
        payload = response.json()
    except ValueError as exc:
        raise MercuraError("Mercura returned an unreadable response.") from exc

    if response.is_error:
        error = payload.get("error") if isinstance(payload, dict) else None
        code = error.get("code") if isinstance(error, dict) else None
        safe_code = code if isinstance(code, str) else "unknown_error"
        raise MercuraError(f"Mercura rejected the request ({safe_code}).")

    if not isinstance(payload, Mapping):
        raise MercuraError("Mercura returned an invalid response.")
    return payload


def _retry_delay(response: httpx.Response) -> float:
    value = response.headers.get("Retry-After")
    try:
        return max(1.0, float(value)) if value is not None else 5.0
    except ValueError:
        return 5.0


async def _poll_job(
    client: httpx.AsyncClient,
    headers: dict[str, str],
    job_id: str,
) -> Mapping[str, object]:
    deadline = time.monotonic() + MAX_POLL_SECONDS
    while True:
        response = await _request(
            client,
            "GET",
            f"{API_BASE}/v1/parse/{job_id}",
            headers=headers,
        )
        job = _response_json(response)
        status = job.get("status")

        if status == "succeeded":
            result = job.get("result")
            if not isinstance(result, Mapping):
                raise MercuraError("Mercura completed without a usable result.")
            return result
        if status in ("failed", "cancelled", "deleted"):
            error = job.get("error")
            code = error.get("code") if isinstance(error, Mapping) else "parse_failed"
            raise MercuraError(f"Mercura parsing did not complete ({code}).")
        if status not in ("queued", "running"):
            raise MercuraError("Mercura returned an unknown job status.")

        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise MercuraError("Mercura parsing timed out.")
        await asyncio.sleep(min(_retry_delay(response), remaining))


async def _delete_job(
    client: httpx.AsyncClient,
    headers: dict[str, str],
    job_id: str,
) -> None:
    response = await _request(
        client,
        "DELETE",
        f"{API_BASE}/v1/parse/{job_id}",
        headers=headers,
    )
    if response.status_code != 204:
        _response_json(response)
        raise MercuraError("Mercura did not confirm deletion of the parse result.")


async def parse_document(
    content: bytes,
    filename: str,
    media_type: str,
) -> LifestyleObservation:
    headers = {"Authorization": f"Bearer {_api_key()}"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await _request(
            client,
            "POST",
            f"{API_BASE}/v1/parse",
            headers=headers,
            files={"file": (filename, content, media_type)},
            data={"schema": json.dumps(RECEIPT_SCHEMA)},
        )
        submission = _response_json(response)
        job_id = submission.get("id")
        if not isinstance(job_id, str) or not job_id:
            raise MercuraError("Mercura did not return a parse job ID.")
        try:
            UUID(job_id)
        except ValueError as exc:
            raise MercuraError("Mercura returned an invalid parse job ID.") from exc

        try:
            result = await _poll_job(client, headers, job_id)
            return build_observation(result)
        finally:
            await _delete_job(client, headers, job_id)
