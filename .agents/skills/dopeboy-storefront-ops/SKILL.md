---
name: dopeboy-storefront-ops
description: Run, test, extend, and safely review the Dopeboy Next.js streetwear storefront, SQLite commerce layer, and /lab proving ground.
---

# Dopeboy Storefront Ops

Use this skill when working on `dopeboy` (Next.js 15 streetwear storefront and SQLite-backed commerce platform).

## 1. Local development

Requires Node.js 22+ and npm.

```sh
cp .env.example .env.local
npm ci
npm run dev
```

The dev server starts on `http://127.0.0.1:4352`.

## 2. Verification

```sh
npm run typecheck
npm run lint
NODE_OPTIONS=--no-experimental-webstorage npm test
npm run build
```

On Windows PowerShell:

```powershell
$env:NODE_OPTIONS="--no-experimental-webstorage"
npm test
```

Vitest runs with `fileParallelism: false` so SQLite integration tests execute serially without lock contention.

## 3. Environment configuration

| Variable | Default / Example | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://127.0.0.1:4352` | Used for canonical metadata, `robots.txt`, and `sitemap.xml`. Set to an HTTPS origin for production builds. |
| `DOPEBOY_PAYMENT_MODE` | `mock` | Local simulation only (development/test). Production builds fail closed. |
| `DATABASE_PATH` | `./data/dopeboy.local.db` | Optional SQLite file path for local verification. Never commit `.db` files. |

## 4. Safety invariants

- Keep mock payment guards intact (`src/lib/payments/payment-mode.ts` and `src/lib/payments/mock-payment.ts`).
- Prototype new interactions under `src/app/lab/` before promoting them to production routes.
- Pair every `addEventListener` call with cleanup in `useEffect`.
- Keep all tests free of real credentials, tokens, or personal contact data.
