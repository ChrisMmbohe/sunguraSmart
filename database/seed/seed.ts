/**
 * database/seed/seed.ts
 *
 * Seeds six tenant farms end-to-end across Kenya, with operating histories
 * ranging from 6 to 36 months. Exercises every model and the
 * business-rule hooks that live on them (breeding maturity/gender
 * checks, litter -> breeding back-propagation, weight/health/feed sync,
 * sale-triggered retirement) so the seeded data is exactly what the
 * app's own validation would have produced, not a shortcut around it.
 *
 * Run with:  npx tsx database/seed/seed.ts
 * (or add a package.json script: "seed": "tsx database/seed/seed.ts")
 *
 * Safety: this ONLY ever deletes documents scoped to FARM_CONFIGS and
 * ROLE_CONFIGS below. It never does a blanket collection wipe, so it is
 * safe to re-run against a shared dev database.
 */

import path from 'path';
import dotenv from 'dotenv';
import { requireDevelopmentSeed } from '../../scripts/script-safety';
// This file lives at database/seed/seed.ts, so .env.local (at the repo
// root) is two levels up. __dirname-relative so this resolves correctly
// regardless of the cwd the script is invoked from.
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

import mongoose from 'mongoose';
// Imported directly from each model file rather than the `database/index`
// barrel: that barrel also re-exports server-only utilities (e.g. a
// dbConnect helper guarded by the `server-only` package), which throws
// when loaded outside Next's server-component runtime - exactly the
// environment a plain tsx/node script runs in. Importing the models
// individually sidesteps that entirely.
import { User, IUser } from '../models/User.model';
import { Breed, IBreed } from '../models/Breed_model';
import { Cage, ICage } from '../models/Cage_model';
import { Disease } from '../models/Disease_model';
import { FeedType, IFeedType } from '../models/FeedType_model';
import { FeedLog } from '../models/FeedLog_model';
import { Rabbit, IRabbit } from '../models/Rabbit_model';
import { Breeding, IBreeding } from '../models/Breeding_model';
import { Litter } from '../models/Litter_model';
import { WeightLog } from '../models/WeightLog_model';
import { HealthRecord } from '../models/HealthRecord_model';
import { Schedule } from '../models/Schedule_model';
import { Sale } from '../models/Sale_model';
import { Expense } from '../models/Expense_model';
import {
  Gender,
  RabbitStatus,
  HealthStatus,
  AcquisitionType,
  RabbitPurpose,
  CageStatus,
  CageType,
  BreedingStatus,
  BreedingMethod,
  FeedCategory,
  FeedUnit,
  DiseaseSeverity,
  HealthRecordType,
  HealthRecordOutcome,
  ScheduleType,
  RecurrenceFrequency,
  ScheduleStatus,
  SaleItemType,
  PaymentMethod,
  ExpenseCategory,
} from '../../types/enums';
import { addDays, round2 } from '../utils/ownership.util';

// ---------------------------------------------------------------------------
// Deterministic PRNG so re-running the seed produces the same "random" data
// (easier to reason about while building UI against it). Swap for
// Math.random() if you want fresh data on every run.
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

const SEED_RABBIT_IMAGES = [
  '/1bgrmvd.png',
  '/2bgrmvd.png',
  '/Smart Rabbit Farm Management.png',
];

type Rng = () => number;
const randInt = (rng: Rng, min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pick = <T,>(rng: Rng, arr: T[]): T => arr[randInt(rng, 0, arr.length - 1)];
const chance = (rng: Rng, p: number) => rng() < p;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

// ---------------------------------------------------------------------------
// Farm configuration
// ---------------------------------------------------------------------------
interface FarmConfig {
  clerkId: string;
  email: string;
  farmName: string;
  location: string;
  phone: string;
  currency: string;
  tagPrefix: string;
  breedNames: string[];
  foundationDoes: number;
  foundationBucks: number;
  purchasedAdults: number;
  operatingMonths: number;
  scenario: string;
  productionMultiplier: number;
  inputCostMultiplier: number;
  conceptionRate: number;
  kitLossRate: number;
  paidLabour: boolean;
  cagePlan: Partial<Record<CageType, number>>;
  role: 'farmer';
}

const FARM_CONFIGS: FarmConfig[] = [
  {
    clerkId: 'user_3GMtArPHVxhTVrRZyDqvqHuqCYB',
    email: 'amina@sunriserabbitry.com',
    farmName: 'Sunrise Rabbitry',
    location: 'Thika, Kiambu',
    phone: '+254712345001',
    currency: 'KES',
    tagPrefix: 'SR',
    breedNames: ['New Zealand White', 'Californian', 'Chinchilla', 'Flemish Giant'],
    foundationDoes: 6,
    foundationBucks: 3,
    purchasedAdults: 2,
    operatingMonths: 12,
    scenario: 'Established family-run farm with reliable local hotel and butcher customers',
    productionMultiplier: 1.8,
    inputCostMultiplier: 1.05,
    conceptionRate: 0.84,
    kitLossRate: 0.15,
    paidLabour: false,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 8,
      [CageType.MATERNITY]: 3,
      [CageType.GROW_OUT]: 5,
      [CageType.QUARANTINE]: 1,
      [CageType.BUCK]: 5,
    },
  },
  {
    clerkId: 'user_3GJxEbzcqFCK7bRq70W9w6LEE3m',
    email: 'chrismmbohe@gmail.com',
    farmName: 'Janjez Rabbit Farm',
    location: 'Chavakali, Vihiga',
    phone: '+254712345002',
    currency: 'KES',
    tagPrefix: 'JRF',
    breedNames: ['New Zealand White', 'Californian', 'Local Mixed'],
    foundationDoes: 4,
    foundationBucks: 2,
    purchasedAdults: 1,
    operatingMonths: 18,
    scenario: 'Struggling smallholder managing feed-price pressure and inconsistent market access',
    productionMultiplier: 0.55,
    inputCostMultiplier: 1.2,
    conceptionRate: 0.55,
    kitLossRate: 0.35,
    paidLabour: false,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 5,
      [CageType.MATERNITY]: 2,
      [CageType.GROW_OUT]: 3,
      [CageType.QUARANTINE]: 1,
      [CageType.BUCK]: 3,
    },
  },
  {
    clerkId: 'user_seed_bahati_nakuru',
    email: 'mary.wanjiku@bahatirabbitry.co.ke',
    farmName: 'Bahati Rabbitry',
    location: 'Bahati, Nakuru',
    phone: '+254712345003',
    currency: 'KES',
    tagPrefix: 'BHR',
    breedNames: ['New Zealand White', 'Californian', 'Chinchilla'],
    foundationDoes: 12,
    foundationBucks: 5,
    purchasedAdults: 3,
    operatingMonths: 36,
    scenario: 'Growing commercial unit with repeat institutional and meat-shop orders',
    productionMultiplier: 2.4,
    inputCostMultiplier: 0.95,
    conceptionRate: 0.88,
    kitLossRate: 0.12,
    paidLabour: true,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 15,
      [CageType.MATERNITY]: 6,
      [CageType.GROW_OUT]: 10,
      [CageType.QUARANTINE]: 2,
      [CageType.BUCK]: 8,
    },
  },
  {
    clerkId: 'user_seed_tena_nyeri',
    email: 'john.kariuki@tenarabbitfarm.co.ke',
    farmName: 'Tena Rabbit Farm',
    location: 'Othaya, Nyeri',
    phone: '+254712345004',
    currency: 'KES',
    tagPrefix: 'TRF',
    breedNames: ['New Zealand White', 'Californian', 'Local Mixed'],
    foundationDoes: 7,
    foundationBucks: 3,
    purchasedAdults: 2,
    operatingMonths: 24,
    scenario: 'Recovering after a disease-control period and rebuilding breeding stock',
    productionMultiplier: 1.15,
    inputCostMultiplier: 1.1,
    conceptionRate: 0.68,
    kitLossRate: 0.25,
    paidLabour: false,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 9,
      [CageType.MATERNITY]: 4,
      [CageType.GROW_OUT]: 6,
      [CageType.QUARANTINE]: 2,
      [CageType.BUCK]: 5,
    },
  },
  {
    clerkId: 'user_seed_mulembe_kakamega',
    email: 'esther.naliaka@mulemberabbits.co.ke',
    farmName: 'Mulembe Rabbit Project',
    location: 'Mumias, Kakamega',
    phone: '+254712345005',
    currency: 'KES',
    tagPrefix: 'MRP',
    breedNames: ['New Zealand White', 'Californian', 'Local Mixed'],
    foundationDoes: 5,
    foundationBucks: 2,
    purchasedAdults: 1,
    operatingMonths: 9,
    scenario: 'New cooperative-backed enterprise improving records and customer reach',
    productionMultiplier: 1.25,
    inputCostMultiplier: 1.08,
    conceptionRate: 0.78,
    kitLossRate: 0.2,
    paidLabour: false,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 7,
      [CageType.MATERNITY]: 3,
      [CageType.GROW_OUT]: 4,
      [CageType.QUARANTINE]: 1,
      [CageType.BUCK]: 3,
    },
  },
  {
    clerkId: 'user_seed_umoja_makueni',
    email: 'peter.mutua@umojarabbits.co.ke',
    farmName: 'Umoja Rabbit Unit',
    location: 'Wote, Makueni',
    phone: '+254712345006',
    currency: 'KES',
    tagPrefix: 'URU',
    breedNames: ['New Zealand White', 'Local Mixed'],
    foundationDoes: 3,
    foundationBucks: 2,
    purchasedAdults: 1,
    operatingMonths: 6,
    scenario: 'Early-stage dryland unit adapting water and forage plans to a dry season',
    productionMultiplier: 0.7,
    inputCostMultiplier: 1.25,
    conceptionRate: 0.6,
    kitLossRate: 0.35,
    paidLabour: false,
    role: 'farmer',
    cagePlan: {
      [CageType.BREEDING]: 5,
      [CageType.MATERNITY]: 2,
      [CageType.GROW_OUT]: 3,
      [CageType.QUARANTINE]: 1,
      [CageType.BUCK]: 3,
    },
  },
];

type SeedAdminRole =
  | 'super_admin'
  | 'platform_admin'
  | 'support_admin'
  | 'finance_admin'
  | 'read_only_admin';

interface RoleConfig {
  clerkId: string;
  email: string;
  farmName: string;
  role: SeedAdminRole;
  location: string;
  phone: string;
}

const ROLE_CONFIGS: RoleConfig[] = [
  {
    clerkId: process.env.SEED_SUPER_ADMIN_CLERK_ID || '',
    email: 'super.admin@sungurasmart.local',
    farmName: 'SunguraSmart Super Administration',
    role: 'super_admin',
    location: 'Platform',
    phone: '',
  },
  {
    clerkId: process.env.SEED_PLATFORM_ADMIN_CLERK_ID || '',
    email: 'platform.admin@sungurasmart.local',
    farmName: 'SunguraSmart Platform Administration',
    role: 'platform_admin',
    location: 'Platform',
    phone: '',
  },
  {
    clerkId: process.env.SEED_SUPPORT_ADMIN_CLERK_ID || '',
    email: 'support.admin@sungurasmart.local',
    farmName: 'SunguraSmart Support',
    role: 'support_admin',
    location: 'Platform',
    phone: '',
  },
  {
    clerkId: process.env.SEED_FINANCE_ADMIN_CLERK_ID || '',
    email: 'finance.admin@sungurasmart.local',
    farmName: 'SunguraSmart Finance',
    role: 'finance_admin',
    location: 'Platform',
    phone: '',
  },
  {
    clerkId: process.env.SEED_READ_ONLY_ADMIN_CLERK_ID || '',
    email: 'readonly.admin@sungurasmart.local',
    farmName: 'SunguraSmart Read-only Administration',
    role: 'read_only_admin',
    location: 'Platform',
    phone: '',
  },
];

const DISEASE_CATALOG = [
  {
    name: 'Coccidiosis',
    symptoms: ['diarrhea', 'weight loss', 'poor appetite'],
    defaultSeverity: DiseaseSeverity.MODERATE,
    isContagious: true,
    recommendedTreatment: 'Sulfaquinoxaline-based coccidiostat in drinking water for 5-7 days',
    preventionNotes: 'Keep hutch floors dry, avoid feed contamination with droppings',
  },
  {
    name: 'Pasteurellosis (Snuffles)',
    symptoms: ['nasal discharge', 'sneezing', 'labored breathing'],
    defaultSeverity: DiseaseSeverity.SEVERE,
    isContagious: true,
    recommendedTreatment: 'Broad-spectrum antibiotic course (vet-prescribed), isolate affected rabbit',
    preventionNotes: 'Improve ventilation, cull chronically infected breeding stock',
  },
  {
    name: 'Ear Mites',
    symptoms: ['head shaking', 'crusty ear scabs', 'scratching'],
    defaultSeverity: DiseaseSeverity.MILD,
    isContagious: true,
    recommendedTreatment: 'Topical ivermectin or mineral oil application',
    preventionNotes: 'Disinfect cages between occupants, inspect ears at routine checkups',
  },
  {
    name: 'GI Stasis',
    symptoms: ['reduced fecal output', 'lethargy', 'bloating'],
    defaultSeverity: DiseaseSeverity.CRITICAL,
    isContagious: false,
    recommendedTreatment: 'Increase hay/fiber, hydration support, vet consult if not resolved in 12h',
    preventionNotes: 'Ensure constant hay access and low-stress handling',
  },
  {
    name: 'Sore Hocks',
    symptoms: ['foot lesions', 'limping', 'reluctance to move'],
    defaultSeverity: DiseaseSeverity.MODERATE,
    isContagious: false,
    recommendedTreatment: 'Padded resting mat, topical antiseptic, reduce wire-floor exposure',
    preventionNotes: 'Provide solid resting boards in wire-bottom cages',
  },
];

const FEED_CATALOG = [
  {
    name: 'Rabbit Pellets - Grower',
    category: FeedCategory.PELLETS,
    unit: FeedUnit.KG,
    reorderThreshold: 20,
    costPerUnit: 65,
    consumptionRatePerRabbit: 0.12,
    consumptionPeriodDays: 1,
  },
  {
    name: 'Rhodes Grass Hay',
    category: FeedCategory.HAY,
    unit: FeedUnit.BALE,
    reorderThreshold: 3,
    costPerUnit: 450,
    consumptionRatePerRabbit: 1,
    consumptionPeriodDays: 90,
  },
  {
    name: 'Dairy Meal Supplement',
    category: FeedCategory.CONCENTRATE,
    unit: FeedUnit.KG,
    reorderThreshold: 10,
    costPerUnit: 55,
    consumptionRatePerRabbit: 0.03,
    consumptionPeriodDays: 1,
  },
  {
    name: 'Napier & Kitchen Greens',
    category: FeedCategory.GREENS,
    unit: FeedUnit.KG,
    reorderThreshold: 5,
    costPerUnit: 10,
    consumptionRatePerRabbit: 0.15,
    consumptionPeriodDays: 1,
  },
];

// ---------------------------------------------------------------------------
// Main per-farm seeding routine
// ---------------------------------------------------------------------------
async function seedRoleAccounts() {
  for (const cfg of ROLE_CONFIGS) {
    await User.deleteOne({ clerkId: cfg.clerkId });
    await User.create({
      clerkId: cfg.clerkId,
      email: cfg.email,
      farmName: cfg.farmName,
      location: cfg.location,
      phone: cfg.phone || undefined,
      currency: 'KES',
      onboardingCompleted: true,
      accountStatus: 'active',
      role: cfg.role,
    });
  }
  console.log(`Seeded ${ROLE_CONFIGS.length} role accounts: ${ROLE_CONFIGS.map((cfg) => cfg.role).join(', ')}`);
}

async function seedFarm(cfg: FarmConfig) {
  const rng = mulberry32(hashSeed(cfg.clerkId));
  const periodDays = cfg.operatingMonths * 30;
  const summary: Record<string, number> = {};
  let tagSeq = 1;
  const nextTag = () => `${cfg.tagPrefix}-${String(tagSeq++).padStart(3, '0')}`;

  console.log(`\n=== Seeding ${cfg.farmName} (${cfg.clerkId}) ===`);

  // --- Wipe this tenant's existing data only (safe for shared dev DBs) ---
  await Promise.all([
    WeightLog.deleteMany({ userId: cfg.clerkId }),
    HealthRecord.deleteMany({ userId: cfg.clerkId }),
    FeedLog.deleteMany({ userId: cfg.clerkId }),
    Schedule.deleteMany({ userId: cfg.clerkId }),
    Sale.deleteMany({ userId: cfg.clerkId }),
    Expense.deleteMany({ userId: cfg.clerkId }),
    Litter.deleteMany({ userId: cfg.clerkId }),
    Breeding.deleteMany({ userId: cfg.clerkId }),
    Rabbit.deleteMany({ userId: cfg.clerkId }),
    Cage.deleteMany({ userId: cfg.clerkId }),
    Disease.deleteMany({ userId: cfg.clerkId }),
    FeedType.deleteMany({ userId: cfg.clerkId }),
    Breed.deleteMany({ userId: cfg.clerkId }),
  ]);
  await User.deleteOne({ clerkId: cfg.clerkId });

  // --- User (the tenant itself) ---
  const user: IUser = await User.create({
    clerkId: cfg.clerkId,
    email: cfg.email,
    farmName: cfg.farmName,
    location: cfg.location,
    phone: cfg.phone,
    currency: cfg.currency,
    onboardingCompleted: true,
    accountStatus: 'active',
    role: cfg.role,
    adminNotes: `Development seed scenario (${cfg.operatingMonths} months): ${cfg.scenario}.`,
    createdAt: daysAgo(periodDays),
    updatedAt: new Date(),
  });
  summary.users = 1;
  console.log(`   Tenant user ready: ${user.email} (${user.farmName}, ${user.currency})`);

  // --- Breeds ---
  const breeds: IBreed[] = [];
  for (const name of cfg.breedNames) {
    breeds.push(
      await Breed.create({
        userId: cfg.clerkId,
        name,
        description: `${name} rabbits kept for meat and breeding stock.`,
        averageAdultWeightKg: round2(3.5 + rng() * 2),
        averageLitterSize: randInt(rng, 5, 8),
        gestationDays: 31,
        maturityAgeDays: randInt(rng, 135, 165),
        weaningAgeDays: 42,
      })
    );
  }
  summary.breeds = breeds.length;

  // --- Cages ---
  const cageTypeMeta: Record<CageType, { code: string; capacity: number }> = {
    [CageType.BREEDING]: { code: 'BRD', capacity: 1 },
    [CageType.MATERNITY]: { code: 'MAT', capacity: 1 },
    [CageType.GROW_OUT]: { code: 'GRW', capacity: 6 },
    [CageType.QUARANTINE]: { code: 'QTN', capacity: 1 },
    [CageType.BUCK]: { code: 'BCK', capacity: 1 },
  };
  const cagesByType: Record<string, ICage[]> = {};
  for (const [type, count] of Object.entries(cfg.cagePlan) as [CageType, number][]) {
    const meta = cageTypeMeta[type];
    cagesByType[type] = [];
    for (let i = 1; i <= count; i++) {
      const cage = await Cage.create({
        userId: cfg.clerkId,
        label: `${meta.code}-${i}`,
        type,
        status: CageStatus.EMPTY,
        capacity: meta.capacity,
        location: type === CageType.QUARANTINE ? 'Isolation shed' : `Shed ${meta.code[0]}, Row ${i}`,
      });
      cagesByType[type].push(cage);
    }
  }
  summary.cages = Object.values(cagesByType).reduce((s, arr) => s + arr.length, 0);

  // --- Diseases (shared catalog, tenant-scoped copies) ---
  const diseases = [];
  for (const d of DISEASE_CATALOG) {
    diseases.push(await Disease.create({ userId: cfg.clerkId, ...d }));
  }
  summary.diseases = diseases.length;

  // --- Feed types ---
  const feedTypes: IFeedType[] = [];
  for (const f of FEED_CATALOG) {
    feedTypes.push(
      await FeedType.create({
        userId: cfg.clerkId,
        stockOnHand: 0,
        ...f,
        costPerUnit: round2(f.costPerUnit * cfg.inputCostMultiplier),
      })
    );
  }
  summary.feedTypes = feedTypes.length;

  // -------------------------------------------------------------------
  // Foundation rabbits (mature breeding stock)
  // -------------------------------------------------------------------
  const takeCage = (pool: ICage[], idxRef: { i: number }) =>
    idxRef.i < pool.length ? pool[idxRef.i++]._id : null; // no wraparound: capacity-1 cages must not double up
  const breedingCageRef = { i: 0 };
  const buckCageRef = { i: 0 };
  const growOutCageRef = { i: 0 };
  const takeGrowOutCage = () => {
    const pool = cagesByType[CageType.GROW_OUT] ?? [];
    const slot = growOutCageRef.i++;
    return slot < pool.length * 6 ? pool[Math.floor(slot / 6)]._id : null;
  };

  const does: IRabbit[] = [];
  for (let i = 0; i < cfg.foundationDoes; i++) {
    const breed = pick(rng, breeds);
    const dateOfBirth = daysAgo(periodDays + randInt(rng, 180, 360));
    const acquisitionDate = daysAgo(periodDays - randInt(rng, 0, 14));
    const isQuarantined = i === 0 && cfg.foundationDoes > 3; // one demo case per larger farm
    const cage = isQuarantined
      ? cagesByType[CageType.QUARANTINE]?.[0]?._id ?? null
      : takeCage(cagesByType[CageType.BREEDING] ?? [], breedingCageRef);
    const acquisitionCost = randInt(rng, 1800, 3500);

    const doe = await Rabbit.create({
      userId: cfg.clerkId,
      tagNumber: nextTag(),
      name: undefined,
      breed: breed._id,
      gender: Gender.FEMALE,
      dateOfBirth,
      status: RabbitStatus.ACTIVE,
      healthStatus: isQuarantined ? HealthStatus.QUARANTINED : HealthStatus.HEALTHY,
      acquisitionType: AcquisitionType.PURCHASED,
      acquisitionDate,
      sourceFarm: pick(rng, ['Limuru Rabbit Group', 'Nakuru Breeders Association', 'Kakamega Small Livestock Co-op']),
      acquisitionCost,
      purpose: RabbitPurpose.BREEDING_STOCK,
      cage,
      color: pick(rng, ['White', 'Grey', 'Brown', 'Black', 'Broken']),
      imageUrl: pick(rng, SEED_RABBIT_IMAGES),
    });
    does.push(doe);
    await Expense.create({
      userId: cfg.clerkId,
      category: ExpenseCategory.BREEDING_STOCK,
      description: `Farm-start breeding doe ${doe.tagNumber} from ${doe.sourceFarm}`,
      amount: acquisitionCost,
      paymentMethod: chance(rng, 0.75) ? PaymentMethod.MPESA : PaymentMethod.CASH,
      date: acquisitionDate,
      relatedRabbit: doe._id,
      rabbitAcquisition: true,
      vendor: doe.sourceFarm,
      notes: 'Breeding stock intake cost recorded with the source farm and ear-tag number.',
    });
  }

  const bucks: IRabbit[] = [];
  for (let i = 0; i < cfg.foundationBucks; i++) {
    const breed = pick(rng, breeds);
    const dateOfBirth = daysAgo(periodDays + randInt(rng, 180, 360));
    const acquisitionDate = daysAgo(periodDays - randInt(rng, 0, 14));
    const isRetired = i === cfg.foundationBucks - 1 && cfg.foundationBucks > 2;
    const cage = takeCage(cagesByType[CageType.BUCK] ?? [], buckCageRef);
    const acquisitionCost = randInt(rng, 2000, 3800);

    const buck = await Rabbit.create({
      userId: cfg.clerkId,
      tagNumber: nextTag(),
      breed: breed._id,
      gender: Gender.MALE,
      dateOfBirth,
      status: isRetired ? RabbitStatus.RETIRED : RabbitStatus.ACTIVE,
      healthStatus: HealthStatus.HEALTHY,
      acquisitionType: AcquisitionType.PURCHASED,
      acquisitionDate,
      sourceFarm: pick(rng, ['Limuru Rabbit Group', 'Nakuru Breeders Association', 'Kakamega Small Livestock Co-op']),
      acquisitionCost,
      purpose: RabbitPurpose.BREEDING_STOCK,
      cage: isRetired ? null : cage,
      color: pick(rng, ['White', 'Grey', 'Brown', 'Black', 'Broken']),
      imageUrl: pick(rng, SEED_RABBIT_IMAGES),
    });
    bucks.push(buck);
    await Expense.create({
      userId: cfg.clerkId,
      category: ExpenseCategory.BREEDING_STOCK,
      description: `Farm-start breeding buck ${buck.tagNumber} from ${buck.sourceFarm}`,
      amount: acquisitionCost,
      paymentMethod: chance(rng, 0.75) ? PaymentMethod.MPESA : PaymentMethod.CASH,
      date: acquisitionDate,
      relatedRabbit: buck._id,
      rabbitAcquisition: true,
      vendor: buck.sourceFarm,
      notes: 'Breeding stock intake cost recorded with the source farm and ear-tag number.',
    });
  }

  // --- Purchased adult stock (fresh genetics) ---
  const purchased: IRabbit[] = [];
  for (let i = 0; i < cfg.purchasedAdults; i++) {
    const breed = pick(rng, breeds);
    const gender = chance(rng, 0.5) ? Gender.FEMALE : Gender.MALE;
    const cost = randInt(rng, 1800, 3500);
    const pool = gender === Gender.FEMALE ? cagesByType[CageType.BREEDING] : cagesByType[CageType.BUCK];
    const ref = gender === Gender.FEMALE ? breedingCageRef : buckCageRef;
    const rabbit = await Rabbit.create({
      userId: cfg.clerkId,
      tagNumber: nextTag(),
      breed: breed._id,
      gender,
      dateOfBirth: daysAgo(randInt(rng, 250, 400)),
      status: RabbitStatus.ACTIVE,
      healthStatus: HealthStatus.HEALTHY,
      acquisitionType: AcquisitionType.PURCHASED,
      acquisitionDate: daysAgo(randInt(rng, 30, 90)),
      sourceFarm: pick(rng, ['Kakamega Rabbit Breeders Co-op', 'Naivasha Cuniculture Ltd', 'Nyeri Highland Rabbitry']),
      acquisitionCost: cost,
      purpose: RabbitPurpose.BREEDING_STOCK,
      cage: takeCage(pool ?? [], ref),
      color: pick(rng, ['White', 'Grey', 'Brown']),
      imageUrl: pick(rng, SEED_RABBIT_IMAGES),
    });
    purchased.push(rabbit);
    if (gender === Gender.FEMALE) does.push(rabbit);
    else bucks.push(rabbit);

    await Expense.create({
      userId: cfg.clerkId,
      category: ExpenseCategory.BREEDING_STOCK,
      description: `Purchase of ${gender === Gender.FEMALE ? 'doe' : 'buck'} ${rabbit.tagNumber} from ${rabbit.sourceFarm}`,
      amount: cost,
      paymentMethod: PaymentMethod.MPESA,
      date: rabbit.acquisitionDate,
      relatedRabbit: rabbit._id,
      rabbitAcquisition: true,
      vendor: rabbit.sourceFarm,
      notes: 'Purchased breeding stock recorded from the supplier receipt.',
    });
  }

  const breedingEligibleDoes = does.filter((d) => d.healthStatus !== HealthStatus.QUARANTINED);
  const activeBucks = bucks.filter((b) => b.status === RabbitStatus.ACTIVE);
  summary.rabbits_foundation = does.length + bucks.length;

  // -------------------------------------------------------------------
  // Weight logs (regular weigh-ins since the rabbit joined the farm)
  // -------------------------------------------------------------------
  const allFoundation = [...does, ...bucks];
  for (const rabbit of allFoundation) {
    if (rabbit.status !== RabbitStatus.ACTIVE) continue;
    const daysOnFarm = Math.max(
      1,
      Math.floor((Date.now() - rabbit.acquisitionDate.getTime()) / 86_400_000)
    );
    const entries = Math.max(2, Math.min(6, Math.floor(daysOnFarm / 60)));
    const startingWeight = rabbit.gender === Gender.MALE
      ? round2(2.7 + rng() * 0.8)
      : round2(2.4 + rng() * 0.8);
    for (let e = 0; e < entries; e++) {
      const ageFromNow = Math.max(
        1,
        daysOnFarm - Math.round(((daysOnFarm - 5) * e) / (entries - 1))
      );
      const weightKg = round2(startingWeight + e * (0.01 + rng() * 0.02));
      await WeightLog.create({
        userId: cfg.clerkId,
        rabbit: rabbit._id,
        weightKg,
        recordedAt: daysAgo(ageFromNow),
        notes: e === 0 ? 'Baseline weight at intake' : 'Routine weight check recorded in farm register',
      });
    }
  }

  // -------------------------------------------------------------------
  // Breedings + Litters
  // -------------------------------------------------------------------
  const retainedKits: IRabbit[] = [];
  let breedingCount = 0;
  let litterCount = 0;

  async function pairFor(doe: IRabbit, buck: IRabbit, pairedDate: Date): Promise<IBreeding> {
    const breeding = await Breeding.create({
      userId: cfg.clerkId,
      doe: doe._id,
      buck: buck._id,
      method: chance(rng, 0.9) ? BreedingMethod.NATURAL : BreedingMethod.ARTIFICIAL_INSEMINATION,
      pairedDate,
    });
    breedingCount++;
    return breeding;
  }
  const bucksAvailableAt = (pairedDate: Date) =>
    activeBucks.filter((buck) => buck.acquisitionDate.getTime() <= pairedDate.getTime());

  if (breedingEligibleDoes.length && activeBucks.length) {
    // 1) Two completed pairings -> litters (one weaned, one still nursing)
    for (let i = 0; i < Math.min(2, breedingEligibleDoes.length); i++) {
      const doe = breedingEligibleDoes[i];
      const isWeaned = i === 0;
      const gestation = breeds.find((b) => b._id.equals(doe.breed))?.gestationDays ?? 31;
      const litterAgeDays = isWeaned ? randInt(rng, 42, 100) : randInt(rng, 20, 41);
      const pairedDate = daysAgo(gestation + litterAgeDays);
      const buck = pick(rng, bucksAvailableAt(pairedDate));
      const breeding = await pairFor(doe, buck, pairedDate);

      breeding.status = BreedingStatus.CONFIRMED_PREGNANT;
      breeding.confirmedPregnantDate = addDays(pairedDate, 12);
      await breeding.save();

      const kindleDate = breeding.expectedDueDate;
      const bornAlive = randInt(rng, 5, 9);
      const bornDead = chance(rng, 0.3) ? 1 : 0;
      const mortalityEvents = chance(rng, 0.4)
        ? [{ date: addDays(kindleDate, 4), count: 1, cause: 'crushed by doe' }]
        : [];
      const kitsAliveAtWeaning =
        bornAlive - mortalityEvents.reduce((total, event) => total + event.count, 0);

      const litter = await Litter.create({
        userId: cfg.clerkId,
        breeding: breeding._id,
        doe: doe._id,
        buck: buck._id,
        kindleDate,
        kitsBornAlive: bornAlive,
        kitsBornDead: bornDead,
        mortalityEvents,
        kitsWeaned: isWeaned
          ? kitsAliveAtWeaning - randInt(rng, 0, Math.min(2, kitsAliveAtWeaning - 1))
          : undefined,
        weaningDate: isWeaned ? addDays(kindleDate, 42) : undefined,
      });
      litterCount++;
      console.log(`   Litter ${litter._id} (${bornAlive} born alive) linked to breeding ${breeding._id}`);

      // Tag/retain a representative sample of the litter's kits as tracked
      // individual Rabbit records (realistic: farmers select+tag the best
      // kits, not every single one, before/around weaning).
      const retainCount = Math.min(bornAlive, isWeaned ? 3 : 2);
      for (let k = 0; k < retainCount; k++) {
        const kit = await Rabbit.create({
          userId: cfg.clerkId,
          tagNumber: nextTag(),
          breed: doe.breed,
          gender: chance(rng, 0.5) ? Gender.FEMALE : Gender.MALE,
          dateOfBirth: kindleDate,
          status: RabbitStatus.ACTIVE,
          healthStatus: HealthStatus.HEALTHY,
          sire: buck._id,
          dam: doe._id,
          acquisitionType: AcquisitionType.BORN_ON_FARM,
          acquisitionDate: kindleDate,
          purpose: chance(rng, 0.6) ? RabbitPurpose.MEAT : RabbitPurpose.BREEDING_STOCK,
          cage: isWeaned ? takeGrowOutCage() : null,
          imageUrl: pick(rng, SEED_RABBIT_IMAGES),
          color: pick(rng, ['White', 'Grey', 'Brown', 'Black', 'Broken']),
        });
        retainedKits.push(kit);

        if (isWeaned) {
          const weaningWeight = round2(0.9 + rng() * 0.6);
          await WeightLog.create({
            userId: cfg.clerkId,
            rabbit: kit._id,
            weightKg: weaningWeight,
            recordedAt: addDays(kindleDate, 42),
            notes: 'Weaning weight',
          });
          const postWeaningDate = addDays(kindleDate, 70);
          if (postWeaningDate <= new Date()) {
            await WeightLog.create({
              userId: cfg.clerkId,
              rabbit: kit._id,
              weightKg: round2(weaningWeight + 0.25 + rng() * 0.35),
              recordedAt: postWeaningDate,
              notes: 'Post-weaning growth check',
            });
          }
        }
      }
    }

    // 2) Upcoming pairing (due soon) - CONFIRMED_PREGNANT, due within days
    if (breedingEligibleDoes.length > 2) {
      const doe = breedingEligibleDoes[2];
      const gestation = breeds.find((b) => b._id.equals(doe.breed))?.gestationDays ?? 31;
      const pairedDate = daysAgo(gestation - 2);
      const buck = pick(rng, bucksAvailableAt(pairedDate));
      const breeding = await pairFor(doe, buck, pairedDate);
      breeding.status = BreedingStatus.CONFIRMED_PREGNANT;
      breeding.confirmedPregnantDate = addDays(pairedDate, 12);
      await breeding.save();
    }

    // 3) Overdue pairing - still PAIRED past its expected due date
    if (breedingEligibleDoes.length > 3) {
      const doe = breedingEligibleDoes[3];
      const gestation = breeds.find((b) => b._id.equals(doe.breed))?.gestationDays ?? 31;
      const pairedDate = daysAgo(gestation + randInt(rng, 3, 8));
      const buck = pick(rng, bucksAvailableAt(pairedDate));
      await pairFor(doe, buck, pairedDate);
    }

    // 4) Failed pairing
    if (breedingEligibleDoes.length > 4) {
      const doe = breedingEligibleDoes[4];
      const pairedDate = daysAgo(randInt(rng, 40, 70));
      const buck = pick(rng, bucksAvailableAt(pairedDate));
      const breeding = await pairFor(doe, buck, pairedDate);
      breeding.status = BreedingStatus.FAILED;
      breeding.failureReason = 'No conception detected on palpation check';
      await breeding.save();
    }

    // 5) Aborted pairing
    if (breedingEligibleDoes.length > 5) {
      const doe = breedingEligibleDoes[5];
      const pairedDate = daysAgo(randInt(rng, 25, 40));
      const buck = pick(rng, bucksAvailableAt(pairedDate));
      const breeding = await pairFor(doe, buck, pairedDate);
      breeding.status = BreedingStatus.ABORTED;
      breeding.confirmedPregnantDate = addDays(pairedDate, 12);
      breeding.failureReason = 'Litter absorbed / lost mid-pregnancy';
      await breeding.save();
    }
  }

  // Historical cycles are spaced to leave time for kindling, nursing, and
  // doe recovery. Only a representative kit from each litter is individually
  // tagged; the complete litter count remains on the litter record.
  let historicalSaleCount = 0;
  if (breedingEligibleDoes.length && activeBucks.length) {
    for (const doe of breedingEligibleDoes) {
      const maturityAgeDays = breeds.find((breed) => breed._id.equals(doe.breed))?.maturityAgeDays ?? 150;
      const ageDays = doe.dateOfBirth
        ? Math.floor((Date.now() - doe.dateOfBirth.getTime()) / 86_400_000)
        : periodDays;
      const latestPairAge = Math.min(
        periodDays - 1,
        ageDays - maturityAgeDays - 1,
        Math.floor((Date.now() - doe.acquisitionDate.getTime()) / 86_400_000) - 1
      );

      for (let pairAgeDays = 160; pairAgeDays <= latestPairAge; pairAgeDays += 150) {
        const pairedDate = daysAgo(pairAgeDays);
        const availableBucks = bucksAvailableAt(pairedDate);
        if (availableBucks.length === 0) continue;
        const buck = pick(rng, availableBucks);
        const breeding = await pairFor(doe, buck, pairedDate);
        if (!chance(rng, cfg.conceptionRate)) {
          breeding.status = BreedingStatus.FAILED;
          breeding.failureReason = pick(rng, [
            'No conception detected at the follow-up check.',
            'Doe was rebred after the first service did not take.',
            'Pregnancy was not confirmed during the scheduled palpation check.',
          ]);
          breeding.notes = 'Service and follow-up outcome entered in the breeding register.';
          await breeding.save();
          continue;
        }
        breeding.status = BreedingStatus.CONFIRMED_PREGNANT;
        breeding.confirmedPregnantDate = addDays(pairedDate, 12);
        breeding.notes = 'Pregnancy check recorded in the doe card; follow-up entered in the breeding register.';
        await breeding.save();

        const kindleDate = breeding.expectedDueDate;
        const bornAlive = randInt(rng, 5, 9);
        const mortalityEvents = chance(rng, cfg.kitLossRate)
          ? [{ date: addDays(kindleDate, randInt(rng, 3, 10)), count: 1, cause: pick(rng, ['chilling', 'weak kit', 'crushed in nest']) }]
          : [];
        const aliveAtWeaning =
          bornAlive - mortalityEvents.reduce((total, event) => total + event.count, 0);
        const kitsWeaned = aliveAtWeaning - randInt(rng, 0, Math.min(2, aliveAtWeaning - 1));
        const weaningDate = addDays(kindleDate, randInt(rng, 40, 45));
        const litter = await Litter.create({
          userId: cfg.clerkId,
          breeding: breeding._id,
          doe: doe._id,
          buck: buck._id,
          kindleDate,
          kitsBornAlive: bornAlive,
          kitsBornDead: chance(rng, cfg.kitLossRate * 0.6) ? 1 : 0,
          mortalityEvents,
          kitsWeaned,
          weaningDate,
          notes: 'Kindling and weaning counts reconciled against the nest-box and litter register.',
        });
        litterCount++;

        const kitPurpose = chance(rng, 0.75) ? RabbitPurpose.MEAT : RabbitPurpose.BREEDING_STOCK;
        const kitAgeDays = Math.floor((Date.now() - kindleDate.getTime()) / 86_400_000);
        const willSell = kitPurpose === RabbitPurpose.MEAT && kitAgeDays >= 90 && chance(rng, 0.7);
        const kit = await Rabbit.create({
          userId: cfg.clerkId,
          tagNumber: nextTag(),
          breed: doe.breed,
          gender: chance(rng, 0.5) ? Gender.FEMALE : Gender.MALE,
          dateOfBirth: kindleDate,
          status: RabbitStatus.ACTIVE,
          healthStatus: HealthStatus.HEALTHY,
          sire: buck._id,
          dam: doe._id,
          acquisitionType: AcquisitionType.BORN_ON_FARM,
          acquisitionDate: kindleDate,
          purpose: kitPurpose,
          cage: willSell ? null : takeGrowOutCage(),
          imageUrl: pick(rng, SEED_RABBIT_IMAGES),
          color: pick(rng, ['White', 'Grey', 'Brown', 'Black', 'Broken']),
          notes: `Representative tagged kit from litter ${litter._id}.`,
        });
        retainedKits.push(kit);

        const weaningWeight = round2(0.9 + rng() * 0.6);
        await WeightLog.create({
          userId: cfg.clerkId,
          rabbit: kit._id,
          weightKg: weaningWeight,
          recordedAt: weaningDate,
          notes: 'Weaning weight entered from the litter register.',
        });

        if (willSell) {
          const saleDate = addDays(kindleDate, randInt(rng, 90, Math.min(140, kitAgeDays)));
          await Sale.create({
            userId: cfg.clerkId,
            buyerName: pick(rng, ['Nakuru Town Butchery', 'local hotel kitchen', 'farm-gate customer', 'regional meat trader']),
            buyerContact: `+2547${randInt(rng, 10000000, 99999999)}`,
            items: [{
              itemType: SaleItemType.LIVE_RABBIT,
              rabbit: kit._id,
              description: 'Farm-raised meat rabbit',
              quantity: 1,
              unitPrice: randInt(rng, 1000, 1700),
            }],
            totalAmount: 0,
            paymentMethod: chance(rng, 0.75) ? PaymentMethod.MPESA : PaymentMethod.CASH,
            date: saleDate,
            notes: 'Sale recorded against the rabbit tag and buyer receipt book.',
          });
          historicalSaleCount++;
        }
      }
    }
  }

  summary.breedings = breedingCount;
  summary.litters = litterCount;
  summary.rabbits_retained_kits = retainedKits.length;

  // -------------------------------------------------------------------
  // Health records (+ matching follow-up Schedule entries, mirroring
  // what the app's syncFollowUpSchedule server action does)
  // -------------------------------------------------------------------
  const allRabbits = [...does, ...bucks, ...retainedKits];
  const healthCandidates = allRabbits.filter(
    (rabbit) => rabbit.status === RabbitStatus.ACTIVE && rabbit.healthStatus !== HealthStatus.QUARANTINED
  );
  const healthEvents: { rabbit: IRabbit; type: HealthRecordType; outcome: HealthRecordOutcome; diseaseIdx?: number; cost: number; followUp: boolean }[] =
    [];
  let historicalHealthCount = 0;
  for (const rabbit of allRabbits) {
    if (rabbit.status !== RabbitStatus.ACTIVE || rabbit.healthStatus === HealthStatus.QUARANTINED) continue;
    const daysOnFarm = Math.floor((Date.now() - rabbit.acquisitionDate.getTime()) / 86_400_000);
    const oldestCheckup = Math.floor(Math.min(daysOnFarm, periodDays - 10) / 180) * 180;
    for (let ageFromNow = oldestCheckup; ageFromNow >= 45; ageFromNow -= 180) {
      const date = daysAgo(ageFromNow);
      const cost = randInt(rng, 120, 350);
      const record = await HealthRecord.create({
        userId: cfg.clerkId,
        rabbit: rabbit._id,
        type: HealthRecordType.ROUTINE_CHECKUP,
        date,
        cost,
        outcome: HealthRecordOutcome.RECOVERED,
        notes: 'Body condition, eyes, nose, feet, and teeth checked; findings entered in the health register.',
      });
      await Expense.create({
        userId: cfg.clerkId,
        category: ExpenseCategory.VETERINARY,
        description: `Routine health check - ${rabbit.tagNumber}`,
        amount: cost,
        paymentMethod: chance(rng, 0.6) ? PaymentMethod.CASH : PaymentMethod.MPESA,
        date: record.date,
        relatedRabbit: rabbit._id,
      });
      historicalHealthCount++;
    }
  }

  if (healthCandidates.length) {
    healthEvents.push(
      { rabbit: healthCandidates[0], type: HealthRecordType.VACCINATION, outcome: HealthRecordOutcome.RECOVERED, cost: 150, followUp: true }
    );
  }
  if (healthCandidates.length > 1) {
    healthEvents.push({
      rabbit: healthCandidates[1],
      type: HealthRecordType.ILLNESS,
      outcome: HealthRecordOutcome.RECOVERED,
      diseaseIdx: 0, // coccidiosis
      cost: 400,
      followUp: true,
    });
  }
  if (healthCandidates.length > 2) {
    healthEvents.push({
      rabbit: healthCandidates[2],
      type: HealthRecordType.ILLNESS,
      outcome: HealthRecordOutcome.CHRONIC,
      diseaseIdx: 1, // pasteurellosis
      cost: 650,
      followUp: true,
    });
  }
  if (healthCandidates.length > 3) {
    healthEvents.push({
      rabbit: healthCandidates[3],
      type: HealthRecordType.DEWORMING,
      outcome: HealthRecordOutcome.ONGOING,
      cost: 100,
      followUp: false,
    });
  }
  if (healthCandidates.length > 4) {
    healthEvents.push({
      rabbit: healthCandidates[4],
      type: HealthRecordType.INJURY,
      outcome: HealthRecordOutcome.ONGOING,
      cost: 300,
      followUp: true,
    });
  }
  // One mortality event, for realism in the health/status distribution.
  const deceasedCandidate = allFoundation[allFoundation.length - 1];
  if (deceasedCandidate) {
    healthEvents.push({
      rabbit: deceasedCandidate,
      type: HealthRecordType.ILLNESS,
      outcome: HealthRecordOutcome.DECEASED,
      diseaseIdx: 3, // GI stasis
      cost: 200,
      followUp: false,
    });
  }

  let healthRecordCount = 0;
  let scheduleCount = 0;
  for (const ev of healthEvents) {
    const followUpDate = ev.followUp ? addDays(new Date(), randInt(rng, 5, 21)) : undefined;
    const record = await HealthRecord.create({
      userId: cfg.clerkId,
      rabbit: ev.rabbit._id,
      type: ev.type,
      disease: ev.diseaseIdx !== undefined ? diseases[ev.diseaseIdx]._id : null,
      date: daysAgo(randInt(rng, 3, 30)),
      treatment: ev.diseaseIdx !== undefined ? diseases[ev.diseaseIdx].recommendedTreatment : undefined,
      cost: ev.cost,
      outcome: ev.outcome,
      followUpDate,
      notes: ev.type === HealthRecordType.INJURY ? 'Minor foot laceration, cleaned and bandaged' : undefined,
    });
    healthRecordCount++;

    await Expense.create({
      userId: cfg.clerkId,
      category: ExpenseCategory.VETERINARY,
      description: `${ev.type.replace('_', ' ')} - ${ev.rabbit.tagNumber}`,
      amount: ev.cost,
      paymentMethod: PaymentMethod.CASH,
      date: record.date,
      relatedRabbit: ev.rabbit._id,
    });

    if (followUpDate) {
      await Schedule.create({
        userId: cfg.clerkId,
        title: `Follow-up: ${ev.type.replace('_', ' ')} check for ${ev.rabbit.tagNumber}`,
        type: ScheduleType.HEALTH_CHECK,
        rabbit: ev.rabbit._id,
        dueDate: followUpDate,
        recurrence: { frequency: RecurrenceFrequency.NONE },
        relatedHealthRecord: record._id,
      });
      scheduleCount++;
    }
  }
  summary.healthRecords = healthRecordCount + historicalHealthCount;

  // -------------------------------------------------------------------
  // Monthly feed stock cards (supplier restock + four weekly issues)
  // -------------------------------------------------------------------
  let feedLogCount = 0;
  const feedingHeadcount = Math.max(
    cfg.foundationDoes + cfg.foundationBucks,
    allRabbits.filter((rabbit) => rabbit.status === RabbitStatus.ACTIVE).length
  );
  for (const feedType of feedTypes) {
    for (let monthIndex = cfg.operatingMonths - 1; monthIndex >= 0; monthIndex--) {
      const progress = (cfg.operatingMonths - monthIndex) / cfg.operatingMonths;
      const monthHeadcount = Math.max(
        cfg.foundationDoes + cfg.foundationBucks,
        Math.round(
          cfg.foundationDoes + cfg.foundationBucks +
            (feedingHeadcount - cfg.foundationDoes - cfg.foundationBucks) * progress
        )
      );
      const monthlyQuantity = round2(
        feedType.consumptionRatePerRabbit *
          monthHeadcount *
          30 /
          feedType.consumptionPeriodDays
      );
      const restockDate = daysAgo(monthIndex * 30 + 28);
      await FeedLog.create({
        userId: cfg.clerkId,
        feedType: feedType._id,
        direction: 'restock',
        quantity: monthlyQuantity,
        date: restockDate,
        notes: 'Monthly stock count checked against the supplier invoice and feed stock card.',
      });
      feedLogCount++;
      await Expense.create({
        userId: cfg.clerkId,
        category: ExpenseCategory.FEED,
        description: `Restock: ${feedType.name} (${monthlyQuantity} ${feedType.unit})`,
        amount: round2(monthlyQuantity * (feedType.costPerUnit ?? 0)),
        paymentMethod: chance(rng, 0.65) ? PaymentMethod.MPESA : PaymentMethod.CASH,
        date: restockDate,
        relatedFeedType: feedType._id,
        vendor: pick(rng, ['local agrovet', 'county feed mill', 'farmers cooperative', 'nearby hay grower']),
        notes: 'Quantity and unit price recorded from the delivery note.',
      });
      for (const daysAfterRestock of [7, 14, 21, 27]) {
        await FeedLog.create({
          userId: cfg.clerkId,
          feedType: feedType._id,
          direction: 'consumption',
          quantity: round2(monthlyQuantity / 4),
          rabbitsFed: monthHeadcount,
          date: daysAgo(monthIndex * 30 + 28 - daysAfterRestock),
          notes: 'Weekly feed issue weighed at the store and recorded by shed row.',
        });
        feedLogCount++;
      }
    }
  }
  summary.feedLogs = feedLogCount;

  // -------------------------------------------------------------------
  // Standalone / recurring Schedule tasks
  // -------------------------------------------------------------------
  const standaloneSchedules = [
    {
      title: 'Farm-wide deworming round',
      type: ScheduleType.DEWORMING,
      dueDate: addDays(new Date(), 10),
      recurrence: { frequency: RecurrenceFrequency.CUSTOM_DAYS, customDays: 90 },
      status: ScheduleStatus.PENDING,
    },
    {
      title: 'Pellet stock restock reminder',
      type: ScheduleType.FEEDING_RESTOCK,
      dueDate: addDays(new Date(), 4),
      recurrence: { frequency: RecurrenceFrequency.MONTHLY },
      status: ScheduleStatus.PENDING,
    },
    {
      title: 'Overdue: quarterly vaccination catch-up',
      type: ScheduleType.VACCINATION,
      dueDate: daysAgo(5),
      recurrence: { frequency: RecurrenceFrequency.NONE },
      status: ScheduleStatus.PENDING, // intentionally overdue for alert-panel testing
    },
    {
      title: 'Cage sanitation - breeding row',
      type: ScheduleType.OTHER,
      dueDate: daysAgo(14),
      recurrence: { frequency: RecurrenceFrequency.NONE },
      status: ScheduleStatus.COMPLETED,
      completedDate: daysAgo(13),
    },
  ];
  let scheduleStandaloneCount = 0;
  for (const s of standaloneSchedules) {
    await Schedule.create({
      userId: cfg.clerkId,
      title: s.title,
      type: s.type,
      dueDate: s.dueDate,
      status: s.status,
      recurrence: s.recurrence,
      completedDate: (s as { completedDate?: Date }).completedDate,
    });
    scheduleStandaloneCount++;
  }
  let scheduleHistoryCount = 0;
  for (let monthIndex = 2; monthIndex < cfg.operatingMonths; monthIndex += 3) {
    const dueDate = daysAgo(monthIndex * 30 + 18);
    await Schedule.create({
      userId: cfg.clerkId,
      title: 'Quarterly shed sanitation and parasite-control round',
      type: ScheduleType.DEWORMING,
      dueDate,
      status: ScheduleStatus.COMPLETED,
      completedDate: addDays(dueDate, randInt(rng, 1, 3)),
      recurrence: { frequency: RecurrenceFrequency.CUSTOM_DAYS, customDays: 90 },
      notes: 'Completed round recorded in the farm calendar and treatment register.',
    });
    scheduleHistoryCount++;
  }
  summary.schedules = scheduleCount + scheduleStandaloneCount + scheduleHistoryCount;

  // -------------------------------------------------------------------
  // Sales (live rabbits + meat) and remaining operating expenses
  // -------------------------------------------------------------------
  const sellableRabbits = retainedKits.filter((rabbit) => {
    if (rabbit.status !== RabbitStatus.ACTIVE || !rabbit.dateOfBirth) return false;
    const ageDays = Math.floor((Date.now() - rabbit.dateOfBirth.getTime()) / 86_400_000);
    return ageDays >= 90 && (rabbit.purpose === RabbitPurpose.MEAT || chance(rng, 0.3));
  });
  let saleCount = 0;
  for (let i = 0; i < Math.min(2, sellableRabbits.length); i++) {
    const rabbit = sellableRabbits[i];
    const birthDate = rabbit.dateOfBirth;
    if (!birthDate) {
      throw new Error(`Cannot seed a sale for rabbit ${rabbit.tagNumber} without a date of birth.`);
    }
    const ageInDays = Math.floor((Date.now() - birthDate.getTime()) / 86_400_000);
    await Sale.create({
      userId: cfg.clerkId,
      buyerName: pick(rng, ['James Otieno', 'Grace Wanjiru', 'Peter Kiplagat', 'Mary Achieng']),
      buyerContact: `+2547${randInt(rng, 10000000, 99999999)}`,
      items: [
        {
          itemType: SaleItemType.LIVE_RABBIT,
          rabbit: rabbit._id,
          description: `${rabbit.purpose === RabbitPurpose.MEAT ? 'Meat' : 'Breeding'} stock rabbit`,
          quantity: 1,
          unitPrice: rabbit.purpose === RabbitPurpose.MEAT ? randInt(rng, 900, 1400) : randInt(rng, 2000, 3500),
        },
      ],
      totalAmount: 0, // recomputed by pre-validate hook
      paymentMethod: chance(rng, 0.7) ? PaymentMethod.MPESA : PaymentMethod.CASH,
      date: addDays(birthDate, randInt(rng, 90, ageInDays)),
      notes: 'Rabbit tag, buyer contact, payment method, and receipt-book entry reconciled.',
    });
    saleCount++;
  }
  // A couple of processed-meat / by-product sales not tied to a specific rabbit record.
  await Sale.create({
    userId: cfg.clerkId,
    buyerName: 'Vihiga Butchery',
    items: [
      { itemType: SaleItemType.MEAT, description: 'Dressed rabbit meat (bulk)', quantity: 12, unitPrice: 550 },
    ],
    totalAmount: 0,
    paymentMethod: PaymentMethod.MPESA,
    date: daysAgo(randInt(rng, 10, 45)),
  });
  saleCount++;
  await Sale.create({
    userId: cfg.clerkId,
    buyerName: 'Local kitchen garden customer',
    items: [{ itemType: SaleItemType.MANURE, description: 'Rabbit manure, 50kg sacks', quantity: 3, unitPrice: 300 }],
    totalAmount: 0,
    paymentMethod: PaymentMethod.CASH,
    date: daysAgo(randInt(rng, 5, 50)),
  });
  saleCount++;

  // Monthly customer orders and farm overhead cover the full operating
  // history. Output trends differ by farm scenario rather than using a
  // single recent-month template.
  let opexCount = 0;
  for (let monthIndex = cfg.operatingMonths - 1; monthIndex >= 0; monthIndex--) {
    const monthDate = daysAgo(monthIndex * 30 + randInt(rng, 1, 5));
    const progress = (cfg.operatingMonths - monthIndex) / cfg.operatingMonths;
    const scenarioText = cfg.scenario.toLowerCase();
    const trendMultiplier = /improv|grow|recover/.test(scenarioText)
      ? 0.75 + progress * 0.5
      : /struggl|dryland/.test(scenarioText)
        ? 1.15 - progress * 0.4
        : 1;
    const outputFactor = trendMultiplier * (0.8 + rng() * 0.4);
    const meatQuantity = Math.max(
      1,
      Math.round(cfg.foundationDoes * 2.5 * cfg.productionMultiplier * outputFactor)
    );
    const orderDate = daysAgo(monthIndex * 30 + randInt(rng, 8, 20));
    await Sale.create({
      userId: cfg.clerkId,
      buyerName: pick(rng, [
        'Nakuru Town Butchery',
        'local hotel kitchen',
        'farm-gate customer',
        'county market trader',
        'community school kitchen',
      ]),
      buyerContact: `+2547${randInt(rng, 10000000, 99999999)}`,
      items: [{
        itemType: SaleItemType.MEAT,
        description: 'Dressed rabbit meat (kg)',
        quantity: meatQuantity,
        unitPrice: randInt(rng, 500, 800),
      }],
      totalAmount: 0,
      paymentMethod: pick(rng, [PaymentMethod.MPESA, PaymentMethod.CASH, PaymentMethod.BANK_TRANSFER]),
      date: orderDate,
      notes: 'Customer order and payment cross-checked against the sales and dispatch book.',
    });
    saleCount++;

    if (monthIndex % 3 === 0) {
      await Sale.create({
        userId: cfg.clerkId,
        buyerName: 'Nearby crop farmer',
        items: [{
          itemType: SaleItemType.MANURE,
          description: 'Bagged rabbit manure (50 kg sack)',
          quantity: randInt(rng, 2, 8),
          unitPrice: randInt(rng, 250, 400),
        }],
        totalAmount: 0,
        paymentMethod: chance(rng, 0.6) ? PaymentMethod.MPESA : PaymentMethod.CASH,
        date: orderDate,
        notes: 'Manure sacks counted at collection and entered in the sales book.',
      });
      saleCount++;
    }

    if (cfg.paidLabour) {
      await Expense.create({
        userId: cfg.clerkId,
        category: ExpenseCategory.LABOR,
        description: 'Part-time farm attendant wage',
        amount: round2(randInt(rng, 6000, 9000) * cfg.inputCostMultiplier),
        paymentMethod: PaymentMethod.MPESA,
        date: monthDate,
        notes: 'Monthly attendance and wage payment recorded.',
      });
      opexCount++;
    }
    await Expense.create({
      userId: cfg.clerkId,
      category: ExpenseCategory.UTILITIES,
      description: cfg.location.includes('Makueni') ? 'Water delivery and pumping costs' : 'Water, lighting, and phone/data',
      amount: round2(randInt(rng, 800, 2000) * cfg.inputCostMultiplier),
      paymentMethod: chance(rng, 0.7) ? PaymentMethod.MPESA : PaymentMethod.CASH,
      date: monthDate,
      notes: 'Monthly utility and water expenses reconciled from receipts.',
    });
    opexCount++;
    if (chance(rng, 0.4)) {
      await Expense.create({
        userId: cfg.clerkId,
        category: ExpenseCategory.EQUIPMENT,
        description: pick(rng, ['Automatic water nipples (pack)', 'Replacement feeders', 'Wire mesh for cage repair']),
        amount: round2(randInt(rng, 1200, 4500) * cfg.inputCostMultiplier),
        paymentMethod: PaymentMethod.CASH,
        date: monthDate,
        notes: 'Equipment purchase entered against the maintenance book and receipt.',
      });
      opexCount++;
    }
    if (chance(rng, 0.3)) {
      await Expense.create({
        userId: cfg.clerkId,
        category: ExpenseCategory.UPKEEP,
        description: cfg.scenario.toLowerCase().includes('dryland')
          ? 'Shade, water-line, and shed maintenance'
          : 'Cage and shed maintenance',
        amount: round2(randInt(rng, 500, 2000) * cfg.inputCostMultiplier),
        paymentMethod: PaymentMethod.CASH,
        date: monthDate,
        notes: 'Repair materials and labour recorded from the maintenance log.',
      });
      opexCount++;
    }
  }
  summary.sales = saleCount + historicalSaleCount;
  summary.expenses_opex = opexCount;

  console.log(`   ${cfg.farmName}:`, summary);
  return summary;
}

// ---------------------------------------------------------------------------
// Entrypoint
// ---------------------------------------------------------------------------
async function main() {
  requireDevelopmentSeed();

  const missingAdminIds = [
    'SEED_SUPER_ADMIN_CLERK_ID',
    'SEED_PLATFORM_ADMIN_CLERK_ID',
    'SEED_SUPPORT_ADMIN_CLERK_ID',
    'SEED_FINANCE_ADMIN_CLERK_ID',
    'SEED_READ_ONLY_ADMIN_CLERK_ID',
  ].filter((key) => !process.env[key]);
  if (missingAdminIds.length > 0) {
    throw new Error(
      `Development seed requires explicit administrator Clerk IDs: ${missingAdminIds.join(', ')}`
    );
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set (checked process.env after loading ../.env.local)');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  try {
    await seedRoleAccounts();
    for (const cfg of FARM_CONFIGS) {
      await seedFarm(cfg);
    }
    console.log('\nSeed complete.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
