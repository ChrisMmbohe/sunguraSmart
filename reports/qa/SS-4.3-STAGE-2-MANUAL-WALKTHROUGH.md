# SS-4.3 Stage 2 - Manual Walkthrough

**Date:** 2026-12-16
**Status:** BLOCKED FROM AUTOMATED EXECUTION; manual browser walkthrough requires authenticated access

## Prerequisites

1. Start from a Clerk account that has no completed SunguraSmart onboarding record.
2. Use an isolated test tenant and deterministic test data.
3. Ensure at least one breed exists and keep a known cage label available.

## A. Onboarding

1. Sign in and open `/onboarding`.
2. Enter a farm name of at least two characters.
3. Complete the location/currency, herd-stage, and first-step screens.
4. Choose **Start with my rabbits**.
5. Confirm the browser reaches `/rabbits`.
6. Refresh and confirm `/rabbits` remains accessible rather than returning to onboarding.

Expected result: the farm record persists and onboarding is not repeated.

## B. Rabbit registration

1. Open **Add Rabbit**.
2. Submit with required fields blank.
3. Confirm validation feedback appears and no record is added.
4. Enter tag `E2E-SS43-001`, name `Stage Two E2E Rabbit`, select a breed, and choose a valid acquisition mode.
5. Submit and confirm success closes the dialog.
6. Confirm the rabbit appears in the table.
7. Open the rabbit profile and confirm tag and name.
8. Refresh and confirm the record remains visible.

Expected result: failed submission creates no inconsistent record; retry creates exactly one persisted rabbit.

## C. Cage assignment

1. Open `/cagecards`.
2. Create cage `E2E-SS43-CAGE` with capacity `1`.
3. Open the cage's occupant dialog.
4. Select `Stage Two E2E Rabbit`.
5. Assign the rabbit.
6. Confirm the cage shows `1/1` and `occupied`.
7. Confirm the rabbit profile/table shows the cage assignment.
8. Refresh and navigate back to `/rabbits` and `/cagecards`.

Expected result: the relationship persists across route navigation and refresh.

## Negative checks

- Re-submit the same rabbit tag and confirm duplicate-tag rejection.
- Attempt to assign an occupied or foreign cage and confirm rejection.
- Attempt to exceed cage capacity and confirm occupancy remains unchanged.
- Confirm cross-tenant IDs cannot be selected or mutated.

## Current blocker

No authenticated Playwright storage state or E2E Clerk credentials were present, so this walkthrough could not be executed as an automated browser journey. Unit, database, tenant, lint, typecheck, build, and smoke validation were executed.
