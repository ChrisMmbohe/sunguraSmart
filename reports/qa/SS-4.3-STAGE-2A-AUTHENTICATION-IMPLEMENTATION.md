# SS-4.3 Stage 2A - Authenticated Playwright Implementation

**Date:** 2026-12-16  
**Status:** Implemented; authenticated execution requires external test configuration  
**Stage 2 status:** IN PROGRESS

## Authentication approach

Playwright uses Clerk's supported `@clerk/testing/playwright` helpers:

- The `auth-setup` project calls `clerkSetup()` to obtain Clerk's testing token from the configured Clerk development instance.
- `clerk.signIn()` signs in a designated, password-enabled E2E account through Clerk's client SDK. The testing token bypasses bot protection only; it does not create an application session or bypass authentication.
- The setup verifies the signed-in user can reach the protected onboarding route, then saves browser state for the dependent workflow project.
- The reusable `authenticatedPage` fixture opens a protected route and verifies the session still resolves to an authenticated onboarding/dashboard state. A stale or invalid state fails the fixture instead of silently falling back to an anonymous session.
- The ordinary Clerk middleware, user lookup, onboarding routing and server-side tenant scoping remain active.

The test account must belong to the same Clerk **development** instance configured for the app, have password sign-in enabled, and not require multi-factor authentication. Do not use a normal farmer's account.

## Required configuration

Put E2E-only values in the ignored local file `.env.e2e.local` or inject them through a CI secret manager. Do not commit the file or its values.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Existing app configuration for the Clerk development instance and browser SDK. |
| `CLERK_SECRET_KEY` | Existing server-side Clerk development-instance key; `clerkSetup()` uses it to obtain a short-lived testing token and rejects production keys. |
| `PLAYWRIGHT_CLERK_EMAIL` | Email identifier for the dedicated E2E Clerk user. |
| `PLAYWRIGHT_CLERK_PASSWORD` | Password for the dedicated E2E Clerk user. |
| `PLAYWRIGHT_MONGODB_URI` | Connection string for the isolated Playwright database. Its database name must be exactly `sungurasmart_e2e`. |

`clerkSetup()` reads the standard Clerk keys from `.env.local`/`.env` or the process environment. The Playwright config reads `.env.e2e.local`; its `webServer` maps only the dedicated E2E database to the app's `MONGODB_URI` and masks the Playwright credentials from the server process.

The setup intentionally refuses a MongoDB URI whose database name is not exactly `sungurasmart_e2e`. It drops only that database at the start of an authenticated run, then seeds the existing two-tenant fixture via `tests/database-test-helpers.ts`. Use a database user restricted to this database; never point this variable at a development, staging, or production application database.

## Setup and execution

1. Create a dedicated test user in the app's Clerk development instance. Enable password sign-in and disable MFA for this test account.
2. Provide the five variables above through `.env.local` for the two standard Clerk keys, and `.env.e2e.local` or CI secrets for the three `PLAYWRIGHT_*` values.
3. Configure `PLAYWRIGHT_MONGODB_URI` with a test-only MongoDB connection whose database path is `sungurasmart_e2e`.
4. Build the app with its configured development Clerk publishable key, then run `npm run test:e2e`.

The setup project regenerates `playwright/.auth/clerk.json` on each run and deletes any previous state before attempting authentication. The path is ignored by Git. Playwright's `test-results/` and `playwright-report/` output paths are also ignored.

## Security considerations

- No test-only route, fake Clerk session, auth bypass, hardcoded secret, or manual browser session is used.
- Clerk's testing token is fetched at runtime and is not written to source or storage state.
- The saved browser state contains an authenticated session and must be treated as sensitive, even though its directory is Git-ignored.
- The E2E database is isolated by an exact database-name guard and reset only after the guard passes.
- The browser app server receives the dedicated E2E database URI, not the test account's email/password.
- The authenticated workflow uses the existing application tenant scoping and adds assertions that a foreign tenant rabbit is absent from both the rabbit register and cage assignment options.

## Current limitation

The reusable setup and workflow are implemented, but this environment does not provide `PLAYWRIGHT_CLERK_EMAIL`, `PLAYWRIGHT_CLERK_PASSWORD`, or `PLAYWRIGHT_MONGODB_URI`. The auth setup reports those exact missing variables, so the onboarding-to-cage workflow did not execute. Do not treat the smoke tests or the setup failure as a successful authenticated workflow. Stage 2 remains IN PROGRESS until the configured workflow passes.
