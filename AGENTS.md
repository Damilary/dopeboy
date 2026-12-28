# AGENTS.md - Dopeboy Storefront

Project instructions for AI coding agents working on `dopeboy`.

## Architecture

- Next.js 15 App Router storefront under `src/app/`.
- Reusable UI components under `src/components/`.
- Isolated experimental routes and dual-plane staging tools under `src/app/lab/` and `src/components/lab/`.
- Commerce services, payment guards, and validation under `src/lib/`.
- SQLite client, schema, seed data, and repositories under `src/lib/db/`.
- Operational skill: `.agents/skills/dopeboy-storefront-ops/SKILL.md`.

## Rules and invariants

1. **Payment safety:** Never bypass `DOPEBOY_PAYMENT_MODE` guards. Mock payments must remain restricted to development and test environments, and production builds must fail closed without a verified live provider.
2. **Lab isolation:** Build and evaluate experimental layouts or gesture mechanics under `/lab/*` routes first. Keep approved mechanics intact if promoted to main routes, and remove debug HUDs cleanly on promotion.
3. **Listener cleanup:** Every `window` or `document` event listener added in a hook or component must be removed in `useEffect` cleanup.
4. **No secret or database commits:** Never commit `.env*` files (other than `.env.example`), SQLite database files, API keys, or customer/order records.

## Verification

Before completing any change, run:

```sh
npm run typecheck
NODE_OPTIONS=--no-experimental-webstorage npm test
```
