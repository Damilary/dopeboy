# Dopeboy

Dopeboy is a streetwear e-commerce storefront and digital commerce platform built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, Framer Motion, and SQLite.

I built Dopeboy as my own streetwear brand concept and engineering playground. Most template storefronts treat the landing page, product grid, and checkout as disconnected mockups. I wanted a real full-stack application where editorial discovery, responsive product browsing, persistent cart state, SQLite-backed order handling, and strict payment safety guards all work together locally without needing live cloud credentials to run.

## Architecture

- **Editorial storefront and catalog:** Homepage sections, category and collection filtering, product detail pages, quick-view and quick-add drawers, and sticky shopping controls.
- **Commerce backend:** Next.js App Router API routes backed by service and repository layers over `better-sqlite3` (`src/lib/services/`, `src/lib/db/repositories/`).
- **Payment safety guards:** Local mock payment flow enabled only in development and test (`DOPEBOY_PAYMENT_MODE=mock`). Production builds fail closed when no verified live payment mode is configured.
- **Isolated `/lab` proving ground:** New interaction patterns, scroll mechanics, and layout variations are built and tested under `/lab/*` routes with a dual-plane mode switcher (Customer View and Lab Inspector) so experiments never disturb the main storefront until approved.

## Tech stack

- Next.js 15 (App Router) and React 19
- TypeScript (strict mode)
- Tailwind CSS v4
- Framer Motion
- SQLite via `better-sqlite3`
- Vitest and React Testing Library

## Quick start

Requires Node.js 22 or later and npm.

```sh
git clone https://github.com/Damilary/dopeboy.git
cd dopeboy
cp .env.example .env.local
npm ci
npm run dev
```

Open `http://127.0.0.1:4352` in your browser.

For production builds, set `NEXT_PUBLIC_SITE_URL` to your HTTPS origin before running `npm run build`.

## Verification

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

## Notes

- Seeded products and prices in `src/lib/db/seed.ts` are concept catalog data for local development and testing.
- Mock payment routes and webhooks simulate checkout locally and do not move real funds.
- Never commit `.env*` files, local SQLite databases (`*.db*`), `node_modules`, or `.next` output.

## License

Built by Abdulrahman Damilare Jimoh (Crestora Ventures). Licensed under Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
