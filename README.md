# DigitalPixo

Full-stack SaaS for **translating the text inside images and documents** while
preserving the original layout and fonts — OCR the source, translate, then
re-render the translated text back into the image/PDF so the result looks like
the original in another language.

> **Provenance:** written **2024**, entirely by hand, **before I adopted any
> AI coding assistants**. Published here as a portfolio archive of my own work.
> The product ran live at `digitalpixo.com`
> ([2024 snapshot via the Wayback Machine](https://web.archive.org/web/2024*/digitalpixo.com)).
> Commit history is the original 2024 timeline, migrated from SVN with dates
> preserved.

## What it does

- **OCR** of images and PDFs (Google Cloud Vision + a local OCR engine).
- **Translation** via Google Translate / DeepL, with OpenAI used for generated
  descriptions.
- **Font matching & re-rendering** — detects the source font and re-draws the
  translated text in place (see `server/ai/fonts/`, `server/lib/image/`).
- **Payments / accounts** — Stripe checkout, subscriptions, customer portal.
- **Web app** — Next.js marketing site + signed-in dashboard.

## Stack

- **Backend:** Python. A hand-rolled internal framework under `server/lib/`:
  a database abstraction (`Database` base class with SQLite + MySQL adapters),
  field encryption, email, Stripe integration, image/OCR, translation, logging.
  Business logic in `server/app/`, HTTP layer in `server/api/`.
- **Frontend:** Next.js (`website/`).
- **Infra:** Docker (`Dockerfile.server`, `Dockerfile.website`) + nginx,
  deployed on a single droplet with MySQL.

## Architecture highlights

- Clean separation: `lib/` (reusable, framework-like) → `app/` (logic + model
  store) → `api/` (routes). The DB layer is a typed ABC with per-engine
  adapters and a config-driven factory (`server/lib/database/`).
- Order/checkout flow is an override pattern (`server/app/readme.md`): the base
  `create_checkout` / `finalize_order` are extended per application.

## Not included (by design)

This is a sanitized public copy. The following are intentionally absent and must
be supplied to run it:

- `server/lib/database/config.json` — copy from `config.example.json`.
- `server/lib/secrets/google.json` — your Google Cloud service-account JSON.
- A `.env` — see `.env.example` for the expected variables.
- `server/resources/` — the OCR engine, model files, and sample assets (a
  vendored runtime dependency, not application code).

No credentials, customer data, or database backups are present in this
repository or its history.
