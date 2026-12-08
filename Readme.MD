# Mercura Lifestyle MVP

A local-first prototype that sends one consented document to Mercura, extracts a
merchant, date, and broad lifestyle category, and presents the result with
available citations. The prototype deliberately avoids personality claims and
does not extract or display transaction amounts.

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

Open <http://127.0.0.1:8000>. The API reference is available at
<http://127.0.0.1:8000/docs>. Run the tests with:

```bash
pytest
```

Open <http://127.0.0.1:8000/afterglow/> for the Afterglow dating demo.
It ranks sample profiles by receipt categories selected in the browser.

## Current prototype boundaries

- Each upload requires an explicit consent checkbox.
- Supported formats and the 50 MB app-side limit follow Mercura's documented
  parser limits; Mercura may apply additional constraints, including its
  custom-schema page limit.
- The backend sends only a custom schema for merchant, date, and category.
- The app does not intentionally persist the original upload; multipart
  handling may temporarily spool it while receiving. The normalized result is
  held in server memory, can be reviewed or corrected, and can be deleted from
  the UI; restarting the server clears it.
- The backend requests deletion of each Mercura job after parsing. If deletion
  is not confirmed, processing fails explicitly. Mercura documents that results
  otherwise expire after 30 days.
- There are no accounts or per-user authorization yet. Run this prototype only
  on localhost; do not expose it publicly or use it for real users until
  authentication, ownership, retention, and deletion controls are implemented.
- Matching, persistent profiles, and production storage are not implemented in
  this first vertical slice.
