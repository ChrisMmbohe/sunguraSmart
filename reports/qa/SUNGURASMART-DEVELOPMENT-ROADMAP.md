# SunguraSmart Development Roadmap

**Source:** [SunguraSmart Initial Baseline Application Audit](./SUNGURASMART-INITIAL-BASELINE-AUDIT.md)

**Prepared:** 2026-11-29

**Purpose:** Establish a logically sequenced path from the audited baseline to a secure, reliable, production-quality rabbit-farming management platform.

## 1. Roadmap Summary

The baseline is functionally advanced but not release-ready. The implementation has substantial domain coverage for rabbits, breeding, litters, health, feeds, finances, cages, scheduling, reports, onboarding, and administration. The immediate priority is therefore not to redesign or add unrelated features. It is to restore build quality, verify security and data integrity, establish regression protection, and then complete user-facing workflows and operational requirements.

### Release gates

No later phase should be considered complete until the following gates are satisfied:

1. `npm run build` succeeds in a clean environment.
2. `npm run lint` has no errors and no unresolved new warnings.
3. Authentication, onboarding, authorization, and tenant-isolation behavior pass live tests.
4. Core rabbit-farming workflows persist correctly and survive navigation and refresh.
5. Automated tests cover critical paths; browser end-to-end tests are added when stable, meaningful workflows are ready.
6. The application has loading, error, empty, success, and destructive-action states for audited workflows.
7. Deployment configuration, secrets, migrations, seed behavior, backups, monitoring, and rollback procedures are documented and verified.
8. The store page is either intentionally preview-only or is fully implemented as commerce.

## 2. Current-State Findings and Risk Analysis

| Finding | Severity | Direct risk | Dependency risk |
|---|---|---|---|
| Feed-log Zod/React Hook Form type mismatch prevents production build | Critical | Deployment and normal feed feature use are blocked | Delays every release and makes build-level validation impossible |
| 64 lint errors and 19 warnings, including `any`, JSX, and React Compiler issues | High | Type safety, maintainability, and CI reliability are degraded | Correctness fixes may be hidden among systemic quality defects |
| Existing-user onboarding update uses `$setOnInsert` and may leave onboarding incomplete | High | Users can be blocked or incorrectly admitted to the application | Authentication routing, farm isolation, and all tenant-scoped features depend on correct user setup |
| Existing `node:test` checks cover only a few areas; there is no aggregate test command, isolated database integration setup, browser suite, or CI workflow | High | Regressions and security defects can escape | Later implementation and release work lacks reliable, repeatable verification |
| Cross-tenant and live Clerk/MongoDB behavior is not verified | High | Unauthorized cross-farm access may be possible despite positive structural patterns | Blocks release assurance for every tenant-owned module |
| Storefront is preview-only and has no checkout, orders, payments, inventory reservations, or fulfillment | Medium | A commercial-looking interface cannot produce or fulfil orders | Commerce scope must be decided to avoid misleading users or scope creep |
| React Hook Form and compiler warnings affect many dialogs | Medium | Forms may have inconsistent state or future compatibility failures | Blocks stable form quality across core modules |
| Loading, error, and empty-state coverage is not standardized | Medium | Failures and recovery paths are inconsistent | Impairs reliability and QA coverage |
| Mobile, keyboard, and accessibility behavior is only partially verified | Medium | Some users may not be able to operate core workflows | Blocks production usability and may require rework in shared components |
| Seed scripts contain fixed test-user and administrator placeholders | High in non-development environments | Credentials or privileged identities could enter the wrong environment | Deployment and environment separation depend on safe seed controls |

## 3. Sequencing Principles

1. **Restore deployment first.** Build, lint, and form typing must work before additional feature work.
2. **Correct identity and tenancy second.** Onboarding, Clerk identity, immutable tenant ownership, and server-side authorization are foundational.
3. **Add verification before broad change.** Establish test infrastructure before large refactors or feature expansion.
4. **Verify data integrity before adding workflows.** Rabbit, breeding, litter, health, feed, finance, cage, and schedule transitions share domain and tenant invariants.
5. **Complete existing workflows before creating new product areas.** Finish and stabilize the modules that are already substantial before adding commerce or new reporting services.
6. **Make preview and production states explicit.** Preview-only functionality must not be presented as commercial or operational.
7. **Automate repeatable gates.** Core checks must run locally and in CI before a release candidate can proceed.

## 4. Development Phases

## Phase 0 — Baseline Stabilization

**Objective:** Restore a compilable, lintable, and maintainable codebase.

**Exit criterion:** A clean build and lint run are repeatable and no known release blocker remains.

### SS-0.1 — Repair the feed-log form/build mismatch

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** Critical
- **Dependencies:** None
- **Work:** Correct Zod input/output types, React Hook Form generics, number coercion, and submitted data for the feed-log form.
- **Acceptance criteria:**
  - `npm run build` passes.
  - A valid feed quantity produces a persisted feed log.
  - Invalid, missing, negative, and non-numeric quantities are rejected.
  - The form does not use unsafe casts or `unknown` values at the form boundary.
- **Testing:** Component test for validation and submission; server-action integration test; production build check.

### SS-0.2 — Establish a baseline quality inventory

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** High
- **Dependencies:** None
- **Work:** Capture current build, lint, type, route, action, and test status in a repeatable local report. Separate blocking errors from warnings.
- **Acceptance criteria:**
  - All current lint diagnostics are classified.
  - Each diagnostic has an owner and target phase.
  - Baseline commands and environment requirements are documented.
- **Testing:** Run lint and build; record exact evidence and command output.

### SS-0.3 — Resolve blocking lint and type errors

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** High
- **Dependencies:** SS-0.1
- **Work:** Correct lint errors in server actions, fetchers, dialogs, and models. Replace unsafe core `any` types, empty interfaces, unescaped JSX, unused imports, and hook/compiler issues.
- **Acceptance criteria:**
  - Repository lint reports zero errors.
  - New core modules contain no explicit `any`.
  - Every remaining lint warning is intentional, documented, and tracked.
  - Production build passes after lint is restored.
- **Testing:** ESLint, TypeScript checking, targeted component tests, and production build.

### SS-0.4 — Standardize form data contracts

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** High
- **Dependencies:** SS-0.1
- **Work:** Review shared Zod schemas and React Hook Form usage across rabbit, breeding, litter, health, feed, finance, cage, schedule, and onboarding dialogs.
- **Acceptance criteria:**
  - Form input and output types are explicit and consistent.
  - Submission payloads match server-action schemas.
  - Numeric, date, enum, and optional fields have consistent validation behavior.
  - React Compiler and `watch` warnings are removed or resolved in audited forms.
- **Testing:** Cross-module form validation matrix and component tests.

## Phase 1 — Identity, Onboarding, and Tenant Foundations

**Objective:** Establish trustworthy identity-to-farm routing and tenant isolation before deeper feature verification.

**Exit criterion:** Authentication and onboarding behavior are correct for new, incomplete, and existing users; tenant ownership is enforced server-side.

### SS-1.1 — Correct existing-user onboarding persistence

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-0.1
- **Work:** Replace `$setOnInsert` behavior where update semantics are required. Set and validate `onboardingCompleted` after successful farm setup. Reconcile existing incomplete records safely.
- **Acceptance criteria:**
  - A new Clerk user creates one correctly initialized farm/user relationship.
  - An existing incomplete User record receives submitted farm data.
  - `onboardingCompleted` is set only after all required setup fields validate.
  - Failed persistence does not redirect a user to the application as fully onboarded.
- **Testing:** Server-action unit/integration tests for create, update, retry, invalid input, and duplicate submission.

### SS-1.2 — Centralize onboarding routing decisions

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** High
- **Dependencies:** SS-1.1
- **Work:** Make the root page redirect based on actual onboarding state rather than mere User-document existence. Define consistent behavior for missing user, incomplete user, and complete user states.
- **Acceptance criteria:**
  - Missing local user is routed safely to onboarding or provisioning.
  - Existing user with `onboardingCompleted: false` cannot bypass onboarding through the root or marketing routes.
  - Existing complete user reaches the dashboard.
  - Signed-out users remain under normal Clerk routing.
- **Testing:** Route/component tests and end-to-end Clerk-test authentication where credentials are available.

### SS-1.3 — Audit tenant ownership on every server action

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** Critical
- **Dependencies:** SS-1.1
- **Work:** Inventory all read, create, update, delete, and status-transition operations for rabbit, breeding, litter, health, feed, finance, cage, schedule, report, and admin modules. Require authenticated identity and user-scoped queries.
- **Acceptance criteria:**
  - Every tenant-owned mutation verifies ownership through server-side Clerk identity and the tenant plugin or an equivalent proven mechanism.
  - Cross-farm IDs are rejected or return a non-disclosing result.
  - User-supplied IDs cannot create cross-farm references.
  - `userId` is immutable for tenant-owned records.
- **Testing:** Negative integration tests for foreign IDs, modified IDs, missing auth, and direct action invocation.

### SS-1.4 — Verify administrative authorization

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** Critical
- **Dependencies:** SS-1.3
- **Work:** Verify admin route, page, server-action, role-management, account-status, audit-log, and privileged report boundaries.
- **Acceptance criteria:**
  - Non-admin users cannot access or invoke admin routes/actions.
  - Role escalation is prevented through direct requests and hidden-UI-only assumptions.
  - Administrative mutations create appropriate audit records.
  - Authorization denial does not disclose unauthorized resource details.
- **Testing:** Role matrix, route tests, action tests, and audit-log assertions.

### SS-1.5 — Separate environment-safe seed and backfill behavior

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** None
- **Work:** Move fixed test identities and seed data behind explicit development-only controls. Add environment and confirmation safeguards to destructive or privileged scripts.
- **Acceptance criteria:**
  - Production configuration cannot execute development seed identities accidentally.
  - Seeded administrator accounts require explicit setup credentials or disablement outside development.
  - Scripts identify the target environment and refuse unsafe targets.
- **Testing:** Script unit tests and environment dry-run checks.

## Phase 2 — Test Infrastructure and CI Quality Gates

**Objective:** Add repeatable protection for critical code and workflows.

**Exit criterion:** One primary TypeScript unit/integration test suite and core quality checks run locally and in CI. Browser end-to-end tests are introduced when stable, meaningful application workflows are ready.

### SS-2.1 — Select and configure the project test stack

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-0.2
- **Work:** Choose one primary TypeScript unit/integration framework. Retain the existing Vitest setup if it is already functional; otherwise, verify and extend the repository's current `node:test` setup through `tsx` rather than adding a second framework by default. Introduce Playwright as a separate browser-testing layer only when the application supports meaningful end-to-end workflows.
- **Acceptance criteria:**
  - One primary unit/integration test command runs in a clean environment and is suitable for CI.
  - Test locations and responsibilities are documented; browser tests are deferred until end-to-end workflows are ready.
  - Test environment variables and database behavior are isolated from real user and production data.
  - The initial regression suite prioritizes onboarding, farm-data persistence, tenant isolation, and administrative authorization.
- **Testing:** Run the primary suite locally; verify it in CI when the CI quality-gate task is configured.

### SS-2.2 — Create isolated database test infrastructure

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-2.1
- **Work:** Provide isolated MongoDB test setup, factory helpers, teardown, and tenant fixtures. Mock Clerk or provide a controlled test authentication adapter.
- **Acceptance criteria:**
  - Tests start with known database state.
  - Tests never write to a production database.
  - Cross-tenant fixtures are repeatable.
  - Cleanup occurs after success and failure.
- **Testing:** Run suites repeatedly to prove no shared-state leakage.

### SS-2.3 — Establish a tenant-isolation security matrix

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** Critical
- **Dependencies:** SS-1.3, SS-2.2
- **Work:** Define and automate tests for two users, two farms, foreign identifiers, direct mutations, list data, reports, exports, and privileged routes.
- **Acceptance criteria:**
  - No cross-farm read or mutation succeeds.
  - Foreign list and detail requests produce no unauthorized data.
  - Every tenant-owned module is represented in the matrix.
  - Results cover pages, fetchers, server actions, and APIs.
- **Testing:** Automated integration and browser security tests.

 - **Evidence:** [Tenant-isolation security matrix](/reports/qa/TENANT-ISOLATION-MATRIX.md)

### SS-2.4 — Add CI build, lint, type, and test gates

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-0.3, SS-2.1
- **Work:** Add CI jobs for lint, TypeScript, unit/integration tests, component tests, build, and browser smoke tests. Configure required checks.
- **Acceptance criteria:**
  - Pull requests cannot merge while blocking checks fail.
  - CI secrets are absent from logs and source.
  - Build and test artifacts are reproducible.
  - Browser smoke tests use isolated test credentials.
- **Testing:** Deliberately verify a passing and failing pull-request gate.

## Phase 3 — Core Domain Data Integrity

**Objective:** Prove that existing rabbit-farming workflows maintain correct state across modules.

**Exit criterion:** Core create/update/delete/status transitions persist consistently and reject invalid operations.

### SS-3.1 — Rabbit lifecycle and cage invariants

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** QA & Testing Specialist
- **Severity:** High
- **Dependencies:** SS-1.3, SS-2.2
- **Work:** Verify rabbit CRUD, status changes, weight logs, acquisition/sale/death states, and cage occupancy reconciliation.
- **Acceptance criteria:**
  - Foreign or duplicate rabbit identifiers are rejected.
  - Valid status transitions update dependent state consistently.
  - Invalid status transitions cannot create contradictory records.
  - Cage occupancy remains synchronized after add, move, remove, and delete operations.
- **Testing:** Model, action, integration, and workflow tests.

### SS-3.2 — Breeding, pregnancy, kindling, and litter transitions

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** QA & Testing Specialist
- **Severity:** High
- **Dependencies:** SS-3.1
- **Work:** Validate mating, status milestones, pregnancy checks, kindling, litter creation, weaning, mortality, and schedule interactions.
- **Acceptance criteria:**
  - Only appropriate rabbits and valid relationships can enter breeding workflows.
  - Milestone dates and status changes follow domain constraints.
  - Kindling creates or updates litter records consistently.
  - Weaning and mortality do not leave contradictory rabbit or litter totals.
- **Testing:** Domain-unit tests plus end-to-end breeding workflow.

### SS-3.3 — Health, feed, schedule, and follow-up consistency

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-3.1
- **Work:** Verify health records, disease/outcome states, rabbit status synchronization, feed logs/types, schedules, recurrence, follow-ups, and overdue handling.
- **Acceptance criteria:**
  - Health outcomes update rabbit state only according to documented rules.
  - Follow-up schedules are created, resolved, and retrieved correctly.
  - Invalid feed quantities and unauthorized records are rejected.
  - Repeated submissions do not create duplicate operational records.
- **Testing:** Unit and integration tests for domain rules and schedule calculations.

### SS-3.4 — Finance, reporting, and dashboard calculations

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** QA & Testing Specialist
- **Severity:** High
- **Dependencies:** SS-3.1
- **Work:** Verify expense/sale records, rabbit status effects, report calculations, date ranges, tenant scoping, and dashboard metrics.
- **Acceptance criteria:**
  - Sales and expenses use valid tenants, entities, dates, and currency values.
  - Reports and dashboards match underlying records and exclude cross-farm data.
  - Decimal and rounding behavior is consistent.
  - Empty ranges return meaningful zero or empty states, not stale data.
- **Testing:** Calculation unit tests, report integration tests, and dashboard workflow tests.

#### SS-3.4 financial definitions

- **Revenue:** the sum of persisted `Sale.totalAmount` values for the authenticated tenant and reporting period.
- **Expenses:** the sum of persisted `Expense.amount` values for the authenticated tenant and reporting period.
- **Net profit:** revenue minus expenses, calculated from two-decimal monetary values.
- **Profit margin:** net profit divided by revenue, expressed as a percentage; it is `0` when revenue is zero.
- **Persisted precision:** sale totals and expense amounts are rounded to two decimal places before persistence. Aggregated totals and breakdowns use the same two-decimal result.
- **Tenant scope:** all finance summaries and reporting periods are scoped by `userId`; cross-tenant records are excluded.

### SS-3.5 — Validation and deletion behavior

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-3.1 through SS-3.4
- **Work:** Complete the [CRUD and Referential Integrity Inventory](./CRUD-REFERENTIAL-INTEGRITY-INVENTORY.md) before implementing deletion or validation changes. Define server-side schemas and referential checks for create/update/delete operations using entity-specific policies rather than a blanket soft-delete or cascade-delete strategy.
- **Mandatory first stage:** inventory every tenant-owned model, direct CRUD action, ObjectId relationship, denormalized relationship, derived field, delete hook, and existing referential guard. Record whether each relationship is required, optional, historical, denormalized, or reversible. Do not begin deletion-policy implementation until this inventory is reviewed against the existing code.
- **Implementation stages:**
  1. Inventory and baseline tests.
  2. Shared validation and tenant/reference assertion utilities.
  3. Entity-specific deletion guards and dependent-state reconciliation.
  4. Confirmation, authorization, audit, and UI feedback.
  5. Regression tests for parent and dependent records.
- **Policy constraint:** choose hard delete, explicit block, reversible reconciliation, or soft delete independently per entity. Rabbit, breeding, litter, health, finance, cage, feed, schedule, and breed history must not be treated as interchangeable.
- **Acceptance criteria:**
  - A complete CRUD and referential-integrity inventory exists and identifies each inbound and outbound relationship.
  - No deletion implementation is based only on a generic cascade or soft-delete helper.
  - Missing, malformed, duplicate, and out-of-range inputs are rejected.
  - Deleting a parent entity cannot orphan or corrupt dependent operational records.
  - Destructive actions require confirmation and current authorization.
  - Auditability is preserved where required.
- **Testing:** Boundary, invalid-input, deletion, and referential-integrity suites.

## Phase 4 — Workflow Completion and Platform UX

**Objective:** Make existing features complete, understandable, resilient, and usable across device sizes.

**Exit criterion:** Critical workflows work end-to-end with consistent feedback and no blocking accessibility or responsive defects.

### SS-4.1 — Standardize loading, error, and empty states

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Support:** Admin Architect & Developer
- **Severity:** Medium
- **Dependencies:** SS-2.1
- **Work:** Add route-level loading and error states and reusable feedback patterns for server pages and dialogs.
- **Acceptance criteria:**
  - Slow requests show appropriate loading feedback.
  - Server and validation errors are shown without exposing technical secrets.
  - Empty states explain the next action.
  - Submission state prevents unintended duplicate actions.
- **Testing:** Component tests, browser network-failure tests, and manual UX checks.

### SS-4.2 — Stabilize dialogs and destructive confirmations

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Severity:** Medium
- **Dependencies:** SS-0.4
- **Work:** Resolve watch usage, reset behavior, close behavior, form state, confirmation copy, and keyboard focus across dialogs.
- **Acceptance criteria:**
  - Forms reset and reopen predictably.
  - Successful submissions update the active page or table.
  - Failed submissions preserve usable entered values.
  - Destructive confirmations clearly name the action and require explicit confirmation.
- **Testing:** Component tests and keyboard/end-to-end dialog tests.

### SS-4.3 — Complete core workflow user journeys

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Support:** QA & Testing Specialist
- **Severity:** High
- **Dependencies:** SS-3.1 through SS-3.5
- **Work:** End-to-end pass of onboarding, rabbit registration/profile, breeding, kindling, litter/weaning, health, feed, cage, finance, scheduling, reports, and dashboard journeys.
- **Acceptance criteria:**
  - Each workflow can be completed without relying on browser refresh.
  - Navigation and updated data are consistent.
  - Success, retry, cancel, and empty states are clear.
  - A persisted change is visible after refresh and route navigation.
- **Testing:** Playwright workflow suite and manual release walkthrough.
- **SS-4.3 readiness status (2026-12-16):** READY for Stage 2. The Windows Playwright production server and browser base URL now consistently use `localhost`, resolving the IPv4/IPv6 self-proxy reset. Production build, unit/integration (29/29), database (5/5), tenant-isolation (5/5), admin-auth (2/2), lint, typecheck, and Playwright smoke tests (2/2) pass. Stage 2 may proceed; SS-4.3 remains in progress and is not complete. See the [Playwright readiness report](./SS-4.3-PLAYWRIGHT-READINESS-REPORT.md).
- **SS-4.3 Stage 2A status (2026-12-16):** Authentication setup now uses Clerk's supported Playwright testing helper, a dedicated password-enabled user, regenerated ignored storage state, an isolated `sungurasmart_e2e` database, and the existing two-tenant fixture. The workflow no longer skips when auth configuration is missing. Validation: unit/integration (31/31), database (5/5), tenant-isolation (5/5), admin-auth (2/2), lint, typecheck, and build pass; Playwright smoke tests pass 2/2. Auth setup reports missing `PLAYWRIGHT_CLERK_EMAIL`, `PLAYWRIGHT_CLERK_PASSWORD`, and `PLAYWRIGHT_MONGODB_URI`, so the core workflow did not run. Stage 2 remains IN PROGRESS; do not start Stage 3. See [Stage 2A authentication implementation](./SS-4.3-STAGE-2A-AUTHENTICATION-IMPLEMENTATION.md) and [Stage 2A validation](./SS-4.3-STAGE-2A-E2E-VALIDATION.md).
- **SS-4.3 Stage 2B status (2026-12-16):** Configuration presence check confirms `PLAYWRIGHT_CLERK_EMAIL`, `PLAYWRIGHT_CLERK_PASSWORD`, and `PLAYWRIGHT_MONGODB_URI` are unavailable; `.env.e2e.local` is absent. The reset guard passes its targeted tests (2/2), but the configured database target cannot be independently verified. Playwright/authentication/database reset were not run in this stage. Stage 2 remains IN PROGRESS, and Stage 3 is not eligible for authorization. See the [Stage 2B execution report](./SS-4.3-STAGE-2B-E2E-EXECUTION-REPORT.md) and [completion assessment](./SS-4.3-STAGE-2B-COMPLETION-ASSESSMENT.md).
- **SS-4.3 implementation status (2026-12-16):** Expanded Playwright journey coverage now includes the persisted onboarding/rabbit/cage workflow plus route reachability and cancel-state checks for breeding, litters, health, feeds, finances, schedule, reports, and dashboard. Unit/integration (31/31), lint, typecheck, and production build pass. Authenticated browser execution remains blocked because the configured Clerk E2E password is incorrect; 2 smoke tests pass and the authenticated setup/workflows are not yet executed.

### SS-4.4 — Responsive and accessibility validation

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Severity:** Medium
- **Dependencies:** SS-4.1, SS-4.2
- **Work:** Test desktop, laptop, tablet, and mobile layouts; keyboard navigation; labels; focus; contrast; dialogs; tables; charts; and navigation.
- **Acceptance criteria:**
  - No blocking horizontal overflow or clipped primary controls.
  - Tables and dialogs are usable at representative mobile widths.
  - Controls have accessible names and visible focus.
  - Status feedback is available to assistive technology.
  - Reduced-motion and long-label behavior are not broken.
- **Testing:** Automated axe-style checks where practical plus Playwright viewport tests and keyboard review.

### SS-4.5 — Remove dead navigation and preview ambiguity

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Severity:** Medium
- **Dependencies:** None
- **Work:** Remove or correctly wire placeholder navigation, unused imports, and unclear preview labels. Ensure `/store` is explicitly preview-only until commerce is implemented.
- **Acceptance criteria:**
  - Every visible primary action performs a real action or is removed.
  - Placeholder pages are labeled consistently.
  - The storefront clearly communicates that checkout is unavailable.
  - No preview state implies a real order or payment can be completed.
- **Testing:** Navigation inventory, link crawl, and browser UI tests.

## Phase 5 — Commerce Decision and Feature Completion

**Objective:** Turn the storefront from UI-only preview into a clear product decision.

**Exit criterion:** Commerce is either permanently documented and labeled as preview, or fully implemented and verified. No ambiguous commercial UI remains.

### SS-5.1 — Approve storefront scope

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist and QA & Testing Specialist
- **Severity:** Medium
- **Dependencies:** SS-2.1
- **Work:** Decide whether the platform requires catalogue browsing, direct sales, customer accounts, checkout, payment, delivery, inventory, order management, or no commerce in the initial release.
- **Acceptance criteria:**
  - A documented product decision defines the release scope.
  - Non-selected capabilities remain clearly labeled as unavailable.
  - Legal, pricing, currency, delivery, refund, and tax requirements are identified if commerce proceeds.
- **Testing:** QA requirement review and UI review against the approved scope.

### SS-5.2 — Implement commerce only if selected

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** Medium
- **Dependencies:** SS-5.1
- **Work:** If commerce is in scope, implement products, inventory, pricing, basket, customer identity, checkout, payments, orders, fulfillment, notifications, cancellation, and refund rules.
- **Acceptance criteria:**
  - Orders persist atomically and are tenant/customer scoped.
  - Payments are verified server-side; client state is never trusted.
  - Inventory and pricing remain consistent after payment or failure.
  - Fulfillment and cancellation status transitions are authorized and auditable.
- **Testing:** Payment sandbox integration, order lifecycle integration, tenant isolation, and end-to-end checkout tests.

### SS-5.3 — Keep preview-only commerce isolated if deferred

- **Primary agent:** SunguraSmart UI/UX Designer & Frontend Specialist
- **Support:** QA & Testing Specialist
- **Severity:** Medium
- **Dependencies:** SS-5.1
- **Work:** If commerce is deferred, remove misleading purchase controls or retain them behind a clearly marked preview route and disabled checkout.
- **Acceptance criteria:**
  - No basket state implies an order can be placed.
  - Checkout is unavailable or clearly disabled.
  - Product cards are clearly demonstrative or tenant-owned commercial inventory is not misrepresented.
- **Testing:** UI and route testing; verify no commercial mutation endpoint exists or is reachable.

## Phase 6 — Production Hardening

**Objective:** Make deployments secure, observable, recoverable, and supportable.

**Exit criterion:** A release candidate can be deployed, monitored, diagnosed, backed up, restored, and rolled back.

### SS-6.1 — Environment and configuration audit

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-1.5
- **Work:** Audit Clerk, MongoDB, Cloudinary, email, analytics, and other environment variables. Document required variables and fail safely for missing production configuration.
- **Acceptance criteria:**
  - No secrets are committed or exposed to browser code.
  - Production startup validates required configuration.
  - Development-only services cannot be selected through production configuration accidentally.
- **Testing:** Configuration unit tests and clean production-build/deployment rehearsal.

### SS-6.2 — Database migration, backup, and rollback plan

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-3.5
- **Work:** Review indexes, schema changes, immutable fields, backfills, backup procedures, restore exercises, and rollback compatibility.
- **Acceptance criteria:**
  - Required indexes exist for tenant and query patterns.
  - Backfill scripts are repeatable and environment guarded.
  - Restore procedure is documented and exercised.
  - Rollback does not destroy records or invalidate current application behavior.
- **Testing:** Index verification, migration dry runs, backup/restore rehearsal, and rollback rehearsal.

### SS-6.3 — Security headers and abuse protection

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-1.3
- **Work:** Review middleware, route protection, server-action exposure, secure headers, CSRF behavior provided by the framework, rate limiting for sensitive actions, file uploads, and input limits.
- **Acceptance criteria:**
  - Sensitive routes and mutations are protected server-side.
  - Upload types and sizes are constrained.
  - Security headers follow project and deployment requirements.
  - Abuse-sensitive authentication/admin actions have appropriate limits or provider protections.
- **Testing:** Security scan, route/action authorization tests, and upload boundary tests.

### SS-6.4 — Logging, auditability, and monitoring

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Severity:** High
- **Dependencies:** SS-1.4
- **Work:** Standardize useful server logs, admin audit records, error reporting, health checks, and operational alerts without logging secrets or personal data.
- **Acceptance criteria:**
  - Critical failures are observable.
  - Sensitive data and tokens are excluded from logs.
  - Privileged and destructive mutations are auditable.
  - Alerts have identifiable owners and runbooks.
- **Testing:** Fault injection, log review, audit-log assertions, and alert verification.

### SS-6.5 — Performance and pagination verification

- **Primary agent:** SunguraSmart Admin Architect & Developer
- **Support:** UI/UX Designer & Frontend Specialist
- **Severity:** Medium
- **Dependencies:** SS-3.1 through SS-3.4
- **Work:** Verify indexes, pagination, query limits, image/media handling, bundle size, server/client boundaries, and large-list behavior.
- **Acceptance criteria:**
  - Large datasets do not require whole-collection client loading.
  - Tenant and date queries use appropriate indexes.
  - Core screens meet agreed load budgets under representative test data.
  - No known route performs avoidable full collection retrieval.
- **Testing:** Database query review, load tests, browser performance checks, and bundle analysis.

## Phase 7 — Release Readiness and Continuous QA

**Objective:** Demonstrate that the platform is ready for a controlled production release.

**Exit criterion:** Release assessment is at least PASS WITH OBSERVATIONS, with no critical or release-blocking high defects.

### SS-7.1 — Execute a live environment verification

- **Primary agent:** QA & Testing Specialist
- **Support:** Admin Architect & Developer
- **Severity:** Critical
- **Dependencies:** SS-1.1 through SS-6.5
- **Work:** Run live Clerk and MongoDB testing in a controlled release-like environment using isolated users and farms.
- **Acceptance criteria:**
  - New and existing-user onboarding is proven.
  - Two-farm tenant-isolation tests pass.
  - Administrator permissions pass and fail correctly.
  - Core workflows persist and remain correct after refresh.
- **Testing:** End-to-end browser suite, live integration suite, and manual sign-in/sign-out checks.

### SS-7.2 — Run regression and release-candidate testing

- **Primary agent:** QA & Testing Specialist
- **Severity:** Critical
- **Dependencies:** SS-7.1
- **Work:** Run complete automated suites, production build, lint, responsive checks, accessibility checks, security checks, and smoke tests against the release candidate.
- **Acceptance criteria:**
  - No critical or high unresolved defect.
  - Known medium defects have owners and documented release impact.
  - Test evidence is attached to the release record.
  - Rollback and restore procedures are available.
- **Testing:** Full test matrix and deployment smoke test.

### SS-7.3 — Establish ongoing quality and release cadence

- **Primary agent:** QA & Testing Specialist
- **Support:** All specialized agents
- **Severity:** Medium
- **Dependencies:** SS-7.2
- **Work:** Define recurring regression, dependency, security, accessibility, responsive, backup, and data-integrity checks.
- **Acceptance criteria:**
  - Every change runs required quality gates.
  - Critical workflows receive automated regression coverage.
  - Defects receive severity and ownership.
  - Release evidence and known issues are retained.
- **Testing:** Periodic release audits and CI trend review.

## 5. Dependency Map

The following dependencies are required for safe sequencing:

```text
SS-0.1 -> SS-0.3 -> SS-2.4 -> SS-7.2
SS-0.2 -> SS-2.1 -> SS-2.2 -> SS-2.3
SS-0.4 -> SS-4.2 -> SS-4.3

SS-1.1 -> SS-1.2
SS-1.1 -> SS-1.3 -> SS-1.4 -> SS-2.3
SS-1.5 -> SS-6.1

SS-2.2 -> SS-3.* -> SS-4.3
SS-3.1 -> SS-3.2
SS-3.1 -> SS-3.3
SS-3.1 -> SS-3.4
SS-3.4 -> SS-3.5 inventory -> SS-3.5 stages -> SS-6.2

SS-4.1 + SS-4.2 -> SS-4.3 -> SS-7.*
SS-5.1 -> SS-5.2 or SS-5.3

SS-6.* -> SS-7.1 -> SS-7.2 -> SS-7.3
```

SS-0.1 and SS-1.1 are the first implementation priorities. SS-2.1 and SS-2.2 can proceed in parallel with the remainder of stabilization after their prerequisites are clear.

## 6. Recommended Agent Assignment

| Specialized agent | Primary ownership |
|---|---|
| SunguraSmart Admin Architect & Developer | Build/type repair, onboarding, server actions, Mongoose models, authorization, tenant isolation, database integrity, CI backend gates, deployment, logging, and commerce backend |
| SunguraSmart UI/UX Designer & Frontend Specialist | Form contracts, dialog state, responsive behavior, accessibility, loading/error/empty states, navigation, preview labeling, and frontend workflow consistency |
| SunguraSmart QA & Testing Specialist | Defect matrix, test infrastructure, security testing, workflow tests, release gates, live verification, regression automation, and QA reporting |

Where an implementation task requires UI and backend work, the architect owns server correctness and persistence; the UI specialist owns user-facing behavior and accessibility; QA owns independent verification and release evidence.

## 7. Testing Strategy

### Unit tests

Focus on Zod schemas, form data conversion, status-transition rules, breeding/litter calculations, health follow-ups, finance/report calculations, and authorization helpers.

### Integration and action tests

Test server actions and database operations using isolated MongoDB state. Verify:

- Authentication requirements.
- Tenant ownership.
- Foreign IDs.
- Validation.
- Persistence.
- Status updates.
- Referential integrity.
- Duplicate and retry behavior.
- Administrative permissions.

### Component tests

Test form validation, submission state, confirmation dialogs, reset behavior, success/error feedback, and shared table/filter/pagination components.

### End-to-end tests

Automate at least:

1. Sign-in and onboarding for new and incomplete users.
2. Rabbit registration, profile update, weight logging, status change, and cage reconciliation.
3. Breeding record, pregnancy milestone, kindling, and litter creation.
4. Litter weaning and mortality.
5. Health record and follow-up.
6. Feed log and finance entry.
7. Schedule completion.
8. Dashboard/report retrieval after persistence.
9. Cross-farm read/mutation denial.
10. Admin role/account/audit behavior.

### Live environment testing

Live testing must use isolated Clerk identities and MongoDB records. It must cover refresh persistence, direct URL access, browser back/forward behavior, session expiry, and at least two independent farms.

### Responsive and accessibility testing

Test representative mobile, tablet, laptop, and desktop sizes, including:

- Sidebar and navigation.
- Dialogs.
- Tables and filters.
- Charts and cards.
- Forms.
- Destructive confirmations.
- Keyboard focus and labels.
- Status announcements and contrast.

### CI and release checks

Required CI checks should include build, lint, TypeScript, the primary unit/integration suite, and the security test matrix. Add component and Playwright browser checks when the corresponding test setup and meaningful workflows exist. Production-release checks should additionally include live environment verification and deployment smoke tests.

## 8. Delivery Slices

The work should be delivered in small verifiable increments:

- **Slice 1:** Build restored and core lint diagnostics controlled.
- **Slice 2:** Onboarding and tenant isolation verified.
- **Slice 3:** Test infrastructure and CI gates active.
- **Slice 4:** Rabbit, breeding/litter, health/feed, and finance domain invariants tested.
- **Slice 5:** Responsive, accessibility, loading, and error states stabilized.
- **Slice 6:** Commerce scope decided and preview ambiguity removed.
- **Slice 7:** Production environment, monitoring, backup, rollback, and live verification completed.
- **Slice 8:** Controlled release candidate and ongoing release cadence.

## 9. Initial Backlog Order

The next backlog is intentionally ordered:

1. SS-0.1 — Repair the feed-log build mismatch.
2. SS-0.2 — Capture the baseline quality inventory.
3. SS-1.1 — Fix existing-user onboarding persistence.
4. SS-1.3 — Audit tenant-scoped mutations.
5. SS-1.4 — Verify administrative authorization.
6. SS-0.3 — Resolve lint and type blockers.
7. SS-0.4 — Standardize form contracts.
8. SS-2.1 — Configure test infrastructure.
9. SS-2.2 — Configure isolated database tests.
10. SS-2.3 — Add the tenant-isolation matrix.
11. SS-2.4 — Add CI quality gates.
12. SS-3.x — Verify domain integrity and workflows.
13. SS-4.x — Complete UX and accessibility stabilization.
14. SS-5.x — Decide and complete deferred commerce scope.
15. SS-6.x — Harden production operations.
16. SS-7.x — Verify, assess, and release.

This order resolves release blockers and foundational security risks before expanding functionality. The audit's existing feature depth should be preserved and hardened rather than recreated.
