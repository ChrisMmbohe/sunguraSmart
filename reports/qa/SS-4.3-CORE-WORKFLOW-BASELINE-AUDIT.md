# SS-4.3 Core Workflow Baseline Audit

Status: Stage 1 audit complete. This report is a review gate and does not authorize the broader SS-4.3 implementation.

Audit date: 2026-12-16

## Executive result

The application is not build-ready at the start of SS-4.3.

- `npm run typecheck`: failed with 21 reported TypeScript errors.
- `npm run build`: failed during Next.js TypeScript checking with the same baseline error set.
- `npm run lint`: failed with 53 errors and 21 warnings.
- `npm test`: passed 28/28 tests.
- `npm run test:e2e`: could not start because no production build exists in `.next`.

The passing unit/integration suite is evidence for the implemented lifecycle invariants, but it is not evidence that the application is build-ready or that end-to-end workflows work. SS-4.2 type-check failures remain baseline blockers and must remain visible in SS-4.3 final reporting.

## Baseline quality gate

| Check | Result | Assessment |
|---|---|---|
| TypeScript typecheck | Failed | Blocking; no SS-4.3 implementation should inherit a build-ready assumption |
| Production build | Failed | Blocking; application compilation succeeded, then repository-wide TypeScript checking failed |
| ESLint | Failed | Blocking quality gate; 53 errors plus 21 warnings |
| Unit/integration tests | Passed 28/28 | Existing domain invariants pass |
| Playwright smoke/e2e | Not runnable | Production server cannot start without a successful build |

## Existing SS-4.2 type-check baseline

The baseline type-check failures reported for SS-4.2 remain present and include:

- Missing `@/components/team-switcher` module
- Data-table generic/type errors
- Feed and finance data-fetcher type errors
- Rabbit/Breed model helper declarations missing from test/model usage
- Invalid test environment typing
- Implicit tenant-isolation test argument mismatch

These are repository-level blockers, not evidence that the dialog-focused lint pass was sufficient.

## Workflow inventory

### 1. Onboarding to rabbit registration to cage assignment

Existing implementation:

- Farm onboarding persists the tenant/farm and routes to rabbits or dashboard.
- Rabbit creation has server-side validation and tenant-scoped persistence.
- Cage assignment is implemented by server actions for assigning and vacating rabbits.
- Rabbit and cage clients use `router.refresh()` after successful mutations.

Baseline findings:

- **Likely cache invalidation defect:** cage actions revalidate `/cage-cards`, while the application route and navigation use `/cagecards`. This can leave the cage page stale in a way that relies on a browser refresh.
- No Playwright workflow test covers onboarding, rabbit registration, and cage assignment in sequence.
- The workflow must be staged after a route/cache refresh audit and a build baseline decision, rather than bundled with all other journeys.

### 2. Breeding to kindling to litter to weaning

Existing implementation:

- Breeding, litter, mortality, and weaning server actions exist.
- Breeding actions revalidate breeding, dashboard, litter, and schedule paths.
- Litter and breeding clients use `router.refresh()` after successful mutations.
- Tests cover lifecycle invariants, milestone dates, mortality totals, and terminal breeding statuses.

Baseline findings:

- Unit tests validate domain rules but do not exercise navigation or route refresh behavior.
- The sequence is not represented in Playwright.
- Completion requires validating that status changes, kindling, litter updates, mortality, and weaning remain visible across route navigation and refresh.

### 3. Health to follow-up scheduling

Existing implementation:

- Health records can include follow-up dates.
- Health actions synchronize open follow-up schedules and cancel linked schedules when outcomes are resolved or records are deleted.
- Schedule and health clients use `router.refresh()` after mutations.
- Tests cover latest-health-status behavior and schedule lifecycle invariants separately, but not the cross-module integration.

Baseline findings:

- No end-to-end test verifies that a health-record follow-up creates, updates, completes/cancels, and appears on the Schedule page.
- Outcome and deletion synchronization is high-risk and should be tested as one focused workflow stage.

### 4. Sales and expenses to summaries, reports, and dashboard

Existing implementation:

- Sales and expenses mutate tenant-scoped records.
- Server actions revalidate finances and dashboard; sale mutations also revalidate rabbits.
- Finance, reports, and dashboard pages have server-side fetchers.
- Tests cover finance rounding and tenant/period reconciliation.

Baseline findings:

- No Playwright workflow verifies create/edit/delete persistence across finances, reports, and dashboard.
- Lint/type baseline issues in finance and feed data fetchers block reliable validation.
- Report and dashboard aggregation should be verified against the persisted finance result before this stage is considered complete.

## Additional baseline risks

- ESLint reports explicit-`any` usage in cage, dashboard, feed, finance, health, litter, and schedule modules.
- ESLint also reports React Hook Form `watch()` compiler warnings across several workflow dialogs.
- The existing E2E suite contains only marketing/sign-in smoke coverage; it has no authenticated operational workflow coverage.
- The production build cannot currently produce an artifact suitable for Playwright startup.

## Recommended staged implementation sequence

### Stage 1: Baseline audit

Complete.

Produces this report and captures the repository quality baseline. No workflow implementation is authorized by this report alone.

### Stage 2: Highest-risk integration sequence 1

Onboarding -> rabbit registration -> cage assignment.

Start only after review approval. Validate route/cache behavior, persisted navigation, and add focused Playwright coverage.

### Stage 3: Breeding and litter lifecycle

Breeding -> kindling -> litter -> weaning.

Validate milestone dates, record state transitions, and cross-route persistence.

### Stage 4: Health follow-up integration

Health -> follow-up scheduling.

Validate schedule creation/update/cancellation and route visibility.

### Stage 5: Financial reporting flow

Sales and expenses -> summaries -> reports -> dashboard.

Validate persisted totals and cross-page reconciliation.

### Stage 6: Cross-workflow regression and release gate

Run relevant unit/integration tests, targeted lint, typecheck/build, and available Playwright coverage.

No stage should be considered complete merely because a targeted dialog lint passes.

## Release gate status

SS-4.3 implementation remains blocked on a baseline review decision.

The broader implementation must not proceed until the baseline report is reviewed and the next stage is explicitly authorized.
