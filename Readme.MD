# Receipts

Show me your receipts and I will tell you who fits you.

Receipts is a dating app built for the Mercura challenge: you upload till receipts and invoices, a parser reads them, and out comes a **Receipt Persona**, a playful profile made from your spending habits. The persona sits on your dating profile and drives the matching.

Live demo: see the Vercel URL in the repository description. Anyone can sign up there.

## Run locally

```bash
cp .env.example .env        # set AUTH_SECRET, MERCURA_API_KEY optional
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

Then open http://localhost:3000.

More commands:

```bash
npm run build   # production build (runs prisma generate first)
npm run lint    # ESLint
npm test        # Vitest: categorisation, persona, matching
```

## Test accounts

Every seeded account uses the password `receipts123`.

| Email | Name | Notes |
| --- | --- | --- |
| `mia@receipts.test` | Mia | Already matched with Jonas, chat with two messages. Three more profiles have liked Mia, so her next like is an instant match. |
| `jonas@receipts.test` | Jonas | Matched with Mia. Three profiles have already liked Jonas. |

Plus 18 more demo profiles (`lena@receipts.test`, `tom@receipts.test`, … see `prisma/seed.ts`), each with receipts, a persona and a portrait from `public/demo`.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind CSS 4
- Prisma 7 on SQLite locally (`better-sqlite3` adapter) or Turso/libSQL in production (`@prisma/adapter-libsql`)
- Auth.js v5 with email + password (bcrypt), JWT sessions
- Photos in `./uploads` locally or in Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set
- Vitest for the core logic

## Mercura

The parser lives in `src/lib/mercura/` behind the `ReceiptParser` interface. Two adapters:

- **`MockReceiptParser`**: deterministically (by file hash) returns one of 35 realistic sample receipts. Kicks in automatically when no key is set or the API does not answer.
- **`MercuraReceiptParser`**: talks to the public Mercura API as documented at [docs.mercura.ai](https://docs.mercura.ai):
  1. `POST /tenders` (multipart `files`) returns `202 JobAck { job_id }`
  2. `GET /jobs/{job_id}` is polled until `COMPLETED` or `FAILED`
  3. `GET /tenders/{result.request_id}` returns `chapters[].positions[]`, mapped onto our receipt format in `normalizeTender()`.

  Auth header per the docs: `Authorization: Bearer <key>`.

### Switching from mock to the real API

1. Put the key into `.env`: `MERCURA_API_KEY="…"`.
2. Optionally set `MERCURA_BASE_URL` (default `https://prod-euapi.mercura.ai/api/public/v1`, the US region is `https://prod-usapi.mercura.ai/api/public/v1`).
3. Restart the dev server. The receipts page shows which parser is active, and every receipt carries `source: mock | mercura`.

The key is used server-side only, never logged and never committed (`.env` is gitignored).

**Status at build time:** the key provided for the challenge (prefix `mrcp_live_`) was rejected by both documented hosts with `401 UNAUTHORIZED / Invalid API key`; the docs describe keys with prefix `mrc_live_`. Until that is resolved the mock takes over automatically. If Mercura uses a different host for the challenge, adjusting `MERCURA_BASE_URL` is enough.

## Features

1. Sign-up (18+), login, logout, protected routes (`src/proxy.ts`)
2. Six-step onboarding: name, age & city, bio, photos, who you are looking for, extras
3. Receipt upload (PDF, JPG, PNG, up to 10 MB) with drag & drop, a **camera scanner** (rear camera via `getUserMedia`, native camera picker as fallback) and status (uploaded, reading, done, error, discarded)
4. Persona: rule-based categorisation (`src/lib/categories.ts`), deterministic trait scores (`src/lib/persona.ts`): spontaneous vs. planner, homebody vs. out and about, indulgent vs. frugal, routine vs. variety. Visible from three receipts, accuracy grows with every receipt. Labels like Gourmet, Caffeine Fiend, Night Owl, Globetrotter.
5. Discover: card stack with like/pass by click, swipe and arrow keys, sorted by similarity (`src/lib/matching.ts`). Match on mutual like.
6. Chat between matches (polling every 3 s)
7. Settings: profile, photos, badges, manage receipts, delete all data
8. **Receipt-style avatar**: turn any photo into a dithered thermal-print portrait. The filter runs in the browser (`src/lib/avatar-filter.ts`); only the result is uploaded.

The extras:

- **Persona as a receipt** (traits as line items, total = label, barcode), shareable as PNG (canvas, Web Share API or download)
- **Match receipt** with match percentage, shared categories and "change" for the biggest difference
- **Date idea** derived from the shared categories
- **Three icebreakers** per match, one tap sends them into the chat
- **Guilty pleasure** as a self-chosen badge, nothing else
- **Persona history** as a timeline
- **"Who pays?"** on the profile

## Privacy

- Others only see the persona (label, tagline, four traits), the three strongest categories and self-chosen badges. Never line items, amounts, merchants, addresses or account data. The structure that is stored at all is in `src/lib/derive.ts`.
- The original receipt file is processed in memory and never written to disk or object storage.
- Receipts and items from pharmacies, medical practices, donations, political parties and religious institutions are detected (`detectSensitive`) and discarded; they feed into nothing.
- Consent before the first upload; the persona is labelled as a bit of fun everywhere.

## Deploying to Vercel

The app is serverless-ready. Vercel's filesystem is read-only, so:

- **Database**: create a Turso database and set `DATABASE_URL="libsql://<db>-<org>.turso.io"` plus `TURSO_AUTH_TOKEN`. Apply the schema and seed it once from your machine:

  ```bash
  DATABASE_URL="libsql://…" TURSO_AUTH_TOKEN="…" npm run migrate:remote
  DATABASE_URL="libsql://…" TURSO_AUTH_TOKEN="…" npm run seed
  ```

- **Photos**: create a Vercel Blob store and set `BLOB_READ_WRITE_TOKEN`. Blob URLs are unlisted but public; demo portraits ship in `public/demo`.
- **Auth**: set `AUTH_SECRET`. `MERCURA_API_KEY` and `MERCURA_BASE_URL` are optional (mock fallback otherwise).

`npm run build` runs `prisma generate` before `next build`, so no extra build step is needed.

## Project structure

```
prisma/            schema, migrations, seed
scripts/           migrate-remote.ts (applies migrations to Turso)
src/app/           routes (App Router), server actions, API routes
src/components/    UI (receipt, card stack, chat, uploader, scanner, …)
src/lib/           core logic: categories, derive, persona, matching, bon, mercura/, avatar-filter
src/lib/*.test.ts  Vitest
fixtures/          sample PDFs to upload
public/demo/       demo portraits
uploads/           local uploads (gitignored)
```

## What works, what is mock-only, what is open

- **Works**: everything in Features and Extras, locally and on Vercel.
- **Mock-only**: receipt parsing, because the provided Mercura key is rejected with 401. The real adapter is implemented per the docs and switches on automatically once a valid key is configured.
- **Open**: Mercura key validation with the challenge team; real-time chat (currently polling); image pre-processing (crop/deskew) for camera scans before they are sent to the parser.
