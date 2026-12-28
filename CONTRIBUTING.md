# Contributing to Dopeboy

Thanks for taking an interest in Dopeboy.

## Local setup

1. Clone the repository and copy `.env.example` to `.env.local`.
2. Install dependencies with `npm ci`.
3. Start the dev server with `npm run dev`.

## Before opening a pull request

Run the checks locally:

```sh
npm run typecheck
npm run lint
NODE_OPTIONS=--no-experimental-webstorage npm test
```

## Guidelines

- Keep UI experiments and new gesture mechanics inside `/lab/*` routes before proposing promotion to main storefront pages.
- Preserve strict TypeScript checks and avoid adding inline `<style>` hacks or uncleaned window event listeners.
- Keep mock payment guards intact so production builds always fail closed without verified payment configuration.
- Do not commit secrets, local databases, or generated build artifacts.
