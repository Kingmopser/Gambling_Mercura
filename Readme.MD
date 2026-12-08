# Receipts

Zeig mir deine Belege und ich sag dir, wer zu dir passt.

Receipts ist eine lokal lauffähige Dating-App: Man lädt Kassenbons und Rechnungen hoch, ein Parser liest sie aus, daraus entsteht eine **Bon-Persona** (ein spielerisches Profil aus Kaufgewohnheiten), die im Dating-Profil steht und das Matching steuert.

## Start

```bash
cp .env.example .env        # AUTH_SECRET setzen, MERCURA_API_KEY optional
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

Dann http://localhost:3000 öffnen.

Weitere Befehle:

```bash
npm run build   # Production-Build (inkl. prisma generate)
npm run lint    # ESLint
npm test        # Vitest: Kategorisierung, Persona, Matching
```

## Test-Accounts

Alle Seed-Accounts haben das Passwort `receipts123`.

| E-Mail | Name | Besonderheit |
| --- | --- | --- |
| `mia@receipts.test` | Mia | Hat bereits ein Match mit Jonas, Chat mit zwei Nachrichten. Drei weitere Profile haben Mia schon geliked, ihr nächster Like wird also direkt ein Match. |
| `jonas@receipts.test` | Jonas | Gematcht mit Mia. Drei Profile haben Jonas bereits geliked. |

Dazu 18 weitere Demo-Profile (`lena@receipts.test`, `tom@receipts.test`, … siehe `prisma/seed.ts`), jeweils mit Belegen, Persona und Avatar.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind CSS 4
- SQLite über Prisma 7 (`better-sqlite3`-Adapter)
- Auth.js v5 mit E-Mail + Passwort (bcrypt), JWT-Sessions
- Uploads lokal in `./uploads` (Fotos bleiben, Belege werden nach dem Parsen gelöscht)
- Vitest für die Kernlogik

## Mercura

Der Parser ist in `src/lib/mercura/` hinter dem Interface `ReceiptParser` gekapselt. Es gibt zwei Adapter:

- **`MockReceiptParser`**: liefert deterministisch (per Hash der Datei) einen von 35 realistischen Beispielbelegen. Springt automatisch ein, wenn kein Key gesetzt ist oder die API nicht antwortet.
- **`MercuraReceiptParser`**: spricht die öffentliche Mercura-API nach [docs.mercura.ai](https://docs.mercura.ai):
  1. `POST /tenders` (multipart `files`) liefert `202 JobAck { job_id }`
  2. `GET /jobs/{job_id}` wird gepollt, bis `COMPLETED` oder `FAILED`
  3. `GET /tenders/{result.request_id}` liefert `chapters[].positions[]`, die in `normalizeTender()` auf unser Belegformat gemappt werden.

  Auth-Header laut Doku: `Authorization: Bearer <key>`.

### Von Mock auf die echte API umstellen

1. In `.env` den Key eintragen: `MERCURA_API_KEY="…"`.
2. Optional `MERCURA_BASE_URL` setzen (Default: `https://prod-euapi.mercura.ai/api/public/v1`, die US-Region ist `https://prod-usapi.mercura.ai/api/public/v1`).
3. Dev-Server neu starten. Auf der Belege-Seite steht unten, welcher Parser aktiv ist. Jeder Beleg trägt zusätzlich `source: mock | mercura`.

Der Key wird nur serverseitig verwendet, nie geloggt und nie committet (`.env` steht in `.gitignore`).

**Stand beim Bauen:** Der zur Verfügung gestellte Key (Prefix `mrcp_live_`) wurde von beiden dokumentierten Hosts mit `401 UNAUTHORIZED / Invalid API key` abgelehnt; die Doku beschreibt Keys mit Prefix `mrc_live_`. Solange das nicht geklärt ist, greift automatisch der Mock. Falls Mercura für die Challenge einen anderen Host nutzt, reicht `MERCURA_BASE_URL` anzupassen.

## Funktionen

1. Registrierung (ab 18), Login, Logout, geschützte Routen (`src/proxy.ts`)
2. Onboarding in sechs Schritten: Name, Alter & Stadt, Bio, Fotos, wen man sucht, Extras
3. Beleg-Upload (PDF, JPG, PNG, max. 10 MB) mit Drag & Drop und Status (hochgeladen, wird gelesen, fertig, Fehler, verworfen)
4. Persona: Kategorisierung regelbasiert (`src/lib/categories.ts`), Trait-Scores deterministisch (`src/lib/persona.ts`): spontan vs. planend, Homebody vs. unterwegs, Genuss vs. sparsam, Routine vs. Abwechslung. Ab drei Belegen sichtbar, Genauigkeit wächst mit jedem Beleg.
5. Entdecken: Kartenstapel mit Like/Pass per Klick, Wischen und Pfeiltasten, sortiert nach Ähnlichkeit (`src/lib/matching.ts`). Match bei gegenseitigem Like.
6. Chat zwischen Matches (Polling alle 3 s)
7. Einstellungen: Profil, Fotos, Abzeichen, Belege verwalten, alle Daten löschen

Die Extras:

- **Bon-Persona als Kassenbon** (Traits als Posten, Summe = Label, Barcode), als PNG teilbar (Canvas, Web Share API oder Download)
- **Match-Bon** mit Übereinstimmung in Prozent, gemeinsamen Kategorien und „Wechselgeld“ für den größten Unterschied
- **Date-Vorschlag** aus den gemeinsamen Kategorien
- **Drei Eisbrecher** pro Match, per Tipp direkt in den Chat
- **Guilty Pleasure** als selbst gewähltes Abzeichen, sonst nichts
- **Persona-Verlauf** als Zeitleiste
- **„Wer zahlt?“** im Profil

## Datenschutz

- Andere sehen nur Persona (Label, Kurztext, vier Traits), die drei stärksten Kategorien und selbst gewählte Abzeichen. Nie Posten, Beträge, Händler, Adressen oder Kontodaten. Die Datenstruktur, die überhaupt gespeichert wird, steht in `src/lib/derive.ts`.
- Originaldatei wird nur zum Parsen in `uploads/receipts` zwischengespeichert und direkt danach gelöscht.
- Belege/Posten aus Apotheke, Arztpraxis, Spenden, Parteien, religiösen Einrichtungen werden erkannt (`detectSensitive`) und verworfen, sie fließen nirgends ein.
- Einwilligung vor dem ersten Upload, Persona ist überall als Spielerei gekennzeichnet.

## Projektstruktur

```
prisma/            Schema, Migrationen, Seed
src/app/           Routen (App Router), Server Actions, API-Routen
src/components/    UI (Bon, Kartenstapel, Chat, Uploader, …)
src/lib/           Kernlogik: categories, derive, persona, matching, bon, mercura/
src/lib/*.test.ts  Vitest
fixtures/          Beispiel-PDFs zum Hochladen
uploads/           lokale Uploads (gitignored)
```
