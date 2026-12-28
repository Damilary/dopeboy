# Security Policy

## Reporting a vulnerability

If you discover a security issue in Dopeboy, please report it privately using GitHub Security Advisories for this repository instead of opening a public issue.

Include:

- A clear summary of the issue and affected files or routes.
- Steps to reproduce locally.
- Any suggested fix or mitigation.

## Security expectations

- Never commit real API keys, webhook secrets, `.env*` files, or SQLite database files containing user data.
- `DOPEBOY_PAYMENT_MODE=mock` is strictly for local development and automated tests. Production builds fail closed when no approved live payment mode is configured.
