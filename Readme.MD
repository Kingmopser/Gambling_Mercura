# Afterglow backend

FastAPI endpoints for the Afterglow frontend's profile studio, receipt vault,
discover deck, likes, and passes. The API also retains the separate consented
Mercura document-parsing prototype.

## Run locally

Use Python 3.11 or newer. Install the project and test dependencies:

```bash
python -m pip install -e ".[test]"
```

Set `MERCURA` in your shell or in the ignored local `.env` file. For
the `.env` option, start the app with:

```bash
uvicorn src.main:app --reload --env-file .env
```

Alternatively, export the variable and run `uvicorn src.main:app --reload`.

The backend does not serve the product frontend. The interactive API reference
is at <http://127.0.0.1:8000/docs>. Run tests with:

```bash
pytest
```

If the frontend is served from a different origin, set its comma-separated
origins in `FRONTEND_ORIGINS`; the development defaults allow ports 5173 on
localhost and 127.0.0.1.

## Frontend API

- `GET /api/categories`: frontend taste categories.
- `GET`, `PUT`, `DELETE /api/profile`: one demo profile. Profile payloads use
  `name`, `age`, `bio`, `skin`, `hair`, `outfit`, and `style`. Selfies, photo
  data, and generated face geometry stay in the browser and are not accepted.
- `GET`, `POST /api/receipts`: list/add a receipt's display name and manually
  selected category. Receipt bytes remain in the browser and are not sent to
  these vault endpoints.
- `POST /api/receipts/sample`: replace sample entries with the frontend's
  three sample categories while preserving user-added receipts.
- `DELETE /api/receipts/{receipt_id}`: remove a vault entry.
- `GET /api/discover`: sample profiles ranked with the same category-overlap
  calculation used by the current frontend demo.
- `GET /api/matches`, `POST /api/matches/{profile_id}`, and
  `DELETE /api/matches/{profile_id}`: list, like, or remove a saved profile.
- `GET /api/passes`, `POST /api/passes/{profile_id}`, and `DELETE /api/passes`:
  list, pass, or reset passed profiles.

The current frontend JavaScript does not call an API: it stores profile, likes,
and passes in `localStorage`, and keeps receipt files in page memory. These
endpoints establish a backend contract; the frontend still needs a separate
integration change to use it.

## Prototype and privacy boundaries

- Profile, receipt metadata, likes, passes, and parser jobs are held in process
  memory. They are lost on restart and shared by every visitor to that process.
- There is no authentication or per-user isolation. This is a local,
  single-user integration prototype only; do not deploy it publicly or upload
  real sensitive documents until authentication, ownership, and durable
  storage controls are in place.
- The frontend's receipt vault currently uses manually selected categories and
  does not send its receipt file to the backend or Mercura.
- The separate `POST /api/documents` flow requires explicit consent, submits a
  file to Mercura, extracts merchant/date/broad category, and requests result
  deletion. Its current broad categories do not yet map to the frontend's
  Coffee/Dining/Music/Books/Outdoors/Art/Travel categories.
- The backend does not store raw receipt files in its vault API. The parser
  upload is processed in memory; multipart handling may temporarily spool it
  while receiving.