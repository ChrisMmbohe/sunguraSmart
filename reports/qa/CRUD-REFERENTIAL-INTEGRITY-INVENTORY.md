# SunguraSmart CRUD and Referential Integrity Inventory

Status: baseline inventory complete from the current codebase. This document is a review gate for SS-3.5; it does not authorize blanket cascade or soft deletion.

## Tenant and identity model

| Entity | Owner | Primary CRUD location | Deletion behavior | Referential risk |
|---|---|---|---|---|
| User | Clerk `clerkId`; tenant itself | User model and onboarding/admin flows | No normal user-delete action documented | Deleting the tenant owner would make every `userId`-scoped record inaccessible |

The `User` document is the tenant boundary. Tenant removal requires an authorized end-to-end workflow and must not be implemented by deleting a `User` row without removing or archiving all tenant-owned records.

## Entity inventory

| Entity | Outbound references | Existing inbound references | Existing create/update/delete implementation | Required policy |
|---|---|---|---|---|
| Breed | None | Rabbit.breed | Breed CRUD in health/rabbit-related areas | Block deletion while any rabbit references the breed |
| Cage | currentRabbit -> Rabbit | Rabbit.cage; FeedLog.cage | Cage server actions | Block deletion while any rabbit or feed log references the cage; clear/reconcile only after explicit policy |
| Rabbit | breed; sire/dam; cage | Breeding doe/buck/litter; WeightLog; HealthRecord; Schedule; Sale items; Expense; FeedLog; Cage.currentRabbit | Rabbit server actions | Do not cascade. Block or archive only if historical operational records exist; otherwise reconcile cage and acquisition expense |
| Breeding | doe/buck -> Rabbit; litter -> Litter | Schedule.relatedBreeding | Breeding server actions | Block when litter exists; otherwise delete linked breeding schedules explicitly |
| Litter | breeding; doe/buck -> Rabbit | Breeding.litter | Litter server actions | Reverting parent breeding is required; litter deletion must not leave breeding `litter` stale |
| HealthRecord | rabbit -> Rabbit; disease -> Disease | Schedule.relatedHealthRecord | Health server actions | Cancel or reconcile linked open schedules; recompute rabbit health from remaining latest records |
| Disease | None | HealthRecord.disease | Health server actions | Block deletion while health records reference it |
| FeedType | None | FeedLog.feedType; Expense.relatedFeedType | Feed server actions | Block deletion while logs or historical expenses reference it |
| FeedLog | feedType -> FeedType; cage -> Cage | None | Feed server actions | Reverse stock effect before deletion; preserve tenant scoping |
| Schedule | rabbit -> Rabbit; relatedHealthRecord; relatedBreeding | RecurrenceOrigin -> Schedule | Schedule server actions | Delete standalone/explicit schedule; resolve linked schedule when parent is deleted or changed |
| Sale | item rabbit -> Rabbit | None documented | Finance server actions | Preserve financial history; deleting a live-rabbit sale must reconcile the rabbit/status/cage effects if that behavior is reversed |
| Expense | relatedRabbit -> Rabbit; relatedFeedType -> FeedType | None | Finance and rabbit purchase-sync actions | Acquisition expense is derived for purchased-rabbit state and must stay synchronized; ordinary expenses remain historical records |
| WeightLog | rabbit -> Rabbit | Rabbit.currentWeightKg denormalization | Weight-log hooks/actions | Rabbit deletion must be blocked if weight history exists or weight history must be intentionally archived |
| DemoRequest | None | None | Model only | Separate marketing workflow; do not include in farm tenant deletion unless explicitly required |
| AdminAuditLog | Optional actor/resource identifiers | None | Admin-only model | Retain; do not delete as ordinary cleanup |

## Denormalized state requiring reconciliation

| Denormalization | Owning record | Must reconcile when |
|---|---|---|
| Rabbit.currentWeightKg | Rabbit | WeightLog create/delete or rabbit deletion |
| Rabbit.cage | Rabbit | Cage and rabbit assignment changes or deletion |
| Cage.currentRabbit/status | Cage | Rabbit assignment, sale, status change, or deletion |
| Breeding.litter/status | Breeding | Litter create/delete |
| Rabbit.healthStatus | Rabbit | HealthRecord create/update/delete |
| FeedType.stockOnHand | FeedType | FeedLog create/update/delete, with restock and consumption direction |
| Sale.totalAmount | Sale | Any sale item quantity or unit price update |
| Rabbit status after live-rabbit sale | Rabbit | Sale create/delete, and sale item update |

## Existing deletion behavior

| Entity | Existing behavior | Baseline assessment |
|---|---|---|
| Breed | No dedicated referential guard found | Needs a rabbit-reference check |
| Cage | Blocks active rabbits | Should also cover every Rabbit.cage reference and dependent feed logs |
| Rabbit | Releases cage and deletes rabbit acquisition expense | Does not currently guard breeding, litter, health, weight, schedule, sale, or other expense references |
| Breeding | Blocks deletion with litter; deletes related schedules | Reconciliation is intentional and entity-specific |
| Litter | Deletes litter and reverts parent breeding | Acceptable when performed together; tenant and duplicate checks should remain atomic |
| HealthRecord | Cancels open linked schedule and recalculates latest health status | Acceptable entity-specific reconciliation |
| Disease | Blocks referenced health records | Acceptable |
| FeedType | Blocks feed logs | Does not inspect historical expense references |
| FeedLog | Reverses stock then deletes | Acceptable, but must remain atomic and tenant-scoped |
| Schedule | Deletes directly | Parent/recurrence relationships require review |
| Sale | Deletes directly | Live-rabbit side effects are not currently reversed |
| Expense | Deletes directly | Acquisition expense synchronization must remain intentional |
| WeightLog | No tenant delete workflow documented | Rabbit deletion policy must address weight history |

## Entity-specific deletion policy for implementation

No blanket policy is approved.

1. **Block**
   - Breed with any rabbit reference.
   - Cage with any rabbit or feed-log reference.
   - Disease with any health-record reference.
   - FeedType with feed-log or expense reference.
   - Breeding with a litter.
   - Rabbit with required historical/domain references unless a separately approved archive workflow exists.

2. **Reconcile**
   - Litter deletion updates the breeding parent.
   - Health-record deletion cancels/reconciles linked schedules and recalculates rabbit health.
   - Feed-log deletion reverses inventory.
   - Rabbit/cage deletion clears or restores consistent denormalized state.
   - Sale deletion reverses or explicitly blocks live-rabbit sale effects.
   - Purchased-rabbit expense synchronization follows acquisition state.

3. **Hard delete with confirmation**
   - Standalone schedule records.
   - Standalone ordinary sales and expenses only when no required immutable financial/audit rule prohibits removal.
   - Standalone feed logs only after stock reconciliation.

4. **No normal delete or separately authorized workflow**
   - Tenant User records.
   - Admin audit records.
   - Historical weight, breeding, litter, health, or finance records should not be silently removed for cleanup.

## Staged implementation gate

### Stage 1: Inventory and baseline

- Treat this document as the baseline.
- Add deletion and relationship tests for the highest-risk rabbit, breeding, litter, health, finance, cage, and feed workflows.
- Document every orphaned-reference case before changing behavior.

### Stage 2: Shared validation

- Reuse tenant ownership assertions.
- Validate ObjectId existence and same-tenant ownership for all create and update references.
- Reject duplicate identifiers and invalid status transitions.
- Do not introduce shared generic hard/soft-delete helpers until relationship behavior is modeled.

### Stage 3: Entity-specific deletion guards

- Implement the block/reconcile policies above one entity at a time.
- Make mutations atomic or compensate with explicit reconciliation where MongoDB transactions are unavailable.
- Preserve financial, audit, and agricultural history unless a user explicitly requests an approved historical deletion.

### Stage 4: Authorization and UX

- Require current authentication and tenant authorization.
- Name affected records and dependent state in destructive confirmation copy.
- Disable or explain blocked actions instead of silently failing.
- Record privileged or audit-relevant mutations.

### Stage 5: Regression verification

- Test every block, reconciliation, and hard-delete path.
- Test cross-tenant references, dangling denormalized fields, duplicate submissions, and repeated deletion.
- Re-run dashboard, reports, cage occupancy, rabbit health, inventory, breeding, litter, and finance reconciliation suites.
