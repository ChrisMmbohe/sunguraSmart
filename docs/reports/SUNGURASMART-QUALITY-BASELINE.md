# SunguraSmart SS-0.2 Quality Baseline

## Executive Summary

The repository is structurally complete enough to build and connect to MongoDB, but its quality gate is not currently repeatable or release-ready. Standalone TypeScript and the production build pass. Repository-wide lint fails with 61 errors and 19 warnings. No project-owned automated test suite or test configuration is present.

An isolated database probe found and fixed a P1 feed-inventory defect: newly created feed logs did not update `FeedType.stockOnHand` because the post-save hook incorrectly relied on `doc.isNew`, which is false after save. The fix captures new-document state in the pre-save hook and verifies it in the post-save hook.

## Repository and Configuration Findings

- Framework: Next.js 16.0.1
- UI: React 19.2.0
- Language: TypeScript 5.9.3
- Database: MongoDB with Mongoose 8.19.3
- Authentication: Clerk
- Styling: Tailwind CSS 4
- Forms: React Hook Form 7.81.0 with Zod 4.4.3
- Architecture: App Router, Server Actions, Mongoose server-side data access
- Quality scripts:
  - `npm run dev` - development server
  - `npm run build` - production build
  - `npm run start` - production server
  - `npm run lint` - ESLint
  - `npm run seed` - seed database
  - `npm run backfill:user-roles` - user-role backfill
- No type-check script is declared; standalone verification used `npx tsc --noEmit --pretty false`.
- No test script or project test configuration is declared.

## Quality-Check Results

| Check | Result | Evidence |
|---|---|---|
| Git/worktree | PASS, clean before changes | The inspected branch had no modified files before SS-0.2 |
| Standalone TypeScript | PASS | `npx tsc --noEmit --pretty false` returned no errors |
| Repository lint | FAIL | 61 errors and 19 warnings |
| Production build | PASS | 29 routes were generated; all 29 static/dynamic route targets completed |
| Automated tests | NOT IMPLEMENTED | No project-owned test files or test-runner configuration found |
| MongoDB connectivity | PASS | Mongoose successfully connected using `.env.local` |
| Application runtime | PARTIAL | Existing listener on port 3000 returned HTTP 200 for `/` and `/sign-in`; protected `/dashboard` and `/feeds` redirected signed-out users |
| Feed-log isolated persistence | PASS after fix | Restock from stock 10 to 13 was verified against MongoDB |

## SS-0.1 Feed-Log Verification

### Verified

- Numeric form inputs remain strings at the React Hook Form boundary and are transformed to numeric values through Zod.
- `quantity` is required and must be finite and greater than zero.
- `rabbitsFed` is optional and must be finite and non-negative.
- `feedTypeFormPayloadSchema` and `feedLogFormPayloadSchema` provide numeric server-action contracts.
- Create, update, and delete actions authenticate through Clerk before database operations.
- Feed types and cages are queried with both `_id` and `userId`, preventing cross-tenant cage/feed selection.
- The feed form converts the UI-only `__none__` cage sentinel to an empty cage value.
- Success closes the dialog and invokes `onSaved`; failures retain the dialog and display `formError`.

### Persistence Defect Found and Fixed

- `FeedLogSchema.post('save')` checked `doc.isNew`.
- Mongoose clears `isNew` after save, so this guard prevented stock synchronization for new logs.
- The isolated restock probe demonstrated `stockOnHand: 10 -> 10` instead of `10 -> 13`.
- The fixed implementation records `this.isNew` in `pre('save')` on `$locals`, then lets `post('save')` use that captured value.
- The isolated probe after the fix demonstrated `stockOnHand: 10 -> 13`, and temporary probe records were deleted.

### Remaining Feed-Log Risks

- No browser-authenticated session was available for end-to-end form submission.
- Create/update/delete operations are not wrapped in database transactions; a feed log can persist before or independently of an optional expense or later reconciliation failure.
- Update reconciliation is performed as separate model writes rather than atomically.
- Consumption allows inventory to remain zero through `nonNegative`, which silently clamps over-consumption instead of rejecting it.
- The post-save stock update and action-level reconciliation should be covered by tests before further modifications.

## Lint Findings

Repository lint returned 61 errors and 19 warnings. The highest-concentration findings are explicit `any` usage in cage-card, dashboard, rabbit, data-fetcher, finance, health, litter, and schedule code, along with unescaped JSX entities and React Compiler/React Hook Form `watch()` warnings.

Focused lint of the directly affected feed implementation returned zero errors and one React Hook Form `watch()` compatibility warning in `feed-log-form-dialog.tsx`.

## Runtime and Database Verification

- The existing process on port 3000 returned HTTP 200 for the landing and sign-in routes.
- `/dashboard` and `/feeds` returned HTTP 307 to `/?loginRequired=1` for signed-out requests.
- A separate development-server attempt could not start because port 3000 was occupied and Next.js lock acquisition was blocked by the existing instance.
- MongoDB connectivity passed.
- Live signed-in CRUD was not executed because no authenticated browser session or test account workflow was available.

## Testing Strategy

Recommended implementation:

1. Add Vitest with Node environment support for Zod schemas and pure/feed reconciliation logic.
2. Add Mongoose test helpers and a disposable test database.
3. Add server-action tests with Clerk and Mongoose dependencies mocked at boundaries.
4. Add Playwright only after unit and integration coverage exists for dashboard/feed workflows.

Essential first test slice:

- Feed payload and numeric validation cases.
- Restock and consumption stock synchronization.
- Edit/reconciliation logic.
- Delete reversal logic.
- Tenant mismatch for feed types and cages.
- Invalid and cross-tenant identifiers.
- Authenticated versus unauthenticated action behavior.

See `SUNGURASMART-TESTING-STRATEGY.md`.

## Prioritized Findings

### P1-001 - Newly created feed logs did not update inventory

- Evidence: isolated MongoDB restock probe remained at 10 instead of 13.
- Impact: data integrity and stock/low-stock calculations could be incorrect.
- Action: fixed by preserving `isNew` in pre-save `$locals`.
- Fixed in this phase: Yes.

### P1-002 - Repository lint is failing

- Evidence: 61 errors and 19 warnings across the repository.
- Impact: CI quality gates cannot pass and unsafe typing may reach production.
- Action: establish a lint-clean baseline in focused slices; do not suppress findings.
- Fixed in this phase: No.

### P2-001 - Consumption can be clamped rather than rejected

- Evidence: stock updates use `Math.max(0, ...)` and `nonNegative(...)`.
- Impact: over-consumption may be silently recorded while inventory becomes zero.
- Action: add explicit insufficient-stock validation and cover it with persistence tests.
- Fixed in this phase: No.

### P2-002 - Feed mutations are not atomic

- Evidence: create/update/delete reconcile separate documents with multiple writes.
- Impact: partial failures can leave logs and inventory inconsistent.
- Action: use Mongoose transactions where deployment topology supports them.
- Fixed in this phase: No.

### P2-003 - Project has no automated test infrastructure

- Evidence: no test script, test runner configuration, or project-owned test files found.
- Impact: critical tenant, persistence, and calculation behavior lacks regression protection.
- Action: implement the proposed lightweight Vitest first slice.
- Fixed in this phase: No.

### P3-001 - React Compiler warning on feed-form `watch()` usage

- Evidence: focused lint warns that React Hook Form `watch()` cannot be safely memoized.
- Impact: possible reduced compiler optimization; not an immediate build blocker.
- Action: use `useWatch` or replace computed render values with supported form subscriptions in a UI-focused slice.
- Fixed in this phase: No.

## Recommended Quality Gates

Minimum future gate:

1. `npx tsc --noEmit --pretty false`
2. `npm run lint`
3. Project test command once test infrastructure is introduced
4. `npm run build`
5. Manual authenticated smoke test for UI and server-action changes
6. Database-backed transaction/persistence verification for mutations

No CI workflow was created because this phase did not explicitly justify or require CI configuration.
