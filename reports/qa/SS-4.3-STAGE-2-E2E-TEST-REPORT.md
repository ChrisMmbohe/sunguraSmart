# SS-4.3 Stage 2 - E2E Test Report

**Date:** 2026-12-16  
**Status:** IN PROGRESS

## Automated coverage

`tests/e2e/core-workflow.spec.ts` covers the onboarding -> rabbit registration -> cage assignment journey using the authenticated Playwright project. The run setup uses Clerk's supported password sign-in helper and a fresh browser storage state; the workflow no longer skips when configuration is absent.

Coverage includes onboarding persistence, rabbit validation and retry, rabbit profile and refresh persistence, cage assignment and occupancy, navigation continuity, and exclusion of a foreign-tenant rabbit from farm-scoped views.

## Executed validation

| Check | Result |
|---|---|
| `npm run test:e2e` | 2 smoke tests passed; auth setup failed due missing E2E account/database variables; workflow did not run |
| Marketing and sign-in smoke tests | Passed |
| Authenticated core workflow | Not executed |

Required setup variables are `PLAYWRIGHT_CLERK_EMAIL`, `PLAYWRIGHT_CLERK_PASSWORD`, and `PLAYWRIGHT_MONGODB_URI`. The latter must target the isolated `sungurasmart_e2e` database. See the [Stage 2A authentication implementation](./SS-4.3-STAGE-2A-AUTHENTICATION-IMPLEMENTATION.md) and [Stage 2A validation report](./SS-4.3-STAGE-2A-E2E-VALIDATION.md).

## Unit and database coverage

- `npm test`: 31/31 passed, including E2E configuration safety checks.
- `npm run test:database`: 5/5 passed.
- `npm run test:tenant-isolation`: 5/5 passed.
- Existing Rabbit/Cage lifecycle tests cover duplicate tags, foreign cages, cage capacity, terminal states, moving, deleting, and occupancy synchronization.
- Existing operational consistency test verifies cage mutations revalidate `/cagecards`.

Stage 2 remains IN PROGRESS until the authenticated workflow executes successfully.

## Stage 2B environment gate

The latest configuration-only check found no `PLAYWRIGHT_CLERK_EMAIL`, `PLAYWRIGHT_CLERK_PASSWORD`, or `PLAYWRIGHT_MONGODB_URI`, and no `.env.e2e.local` file. In accordance with the database safety gate, Playwright and database reset were not run again. The E2E database-name guard's targeted tests passed 2/2. The browser workflow remains unexecuted; see the [Stage 2B execution report](./SS-4.3-STAGE-2B-E2E-EXECUTION-REPORT.md).
