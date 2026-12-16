import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { Breed } from '../database/models/Breed_model';
import { Breeding } from '../database/models/Breeding_model';
import { Litter } from '../database/models/Litter_model';
import { Rabbit } from '../database/models/Rabbit_model';
import {
  resetDatabase,
  startIsolatedDatabase,
  stopIsolatedDatabase,
} from './database-test-helpers';
import {
  AcquisitionType,
  BreedingStatus,
  Gender,
  HealthStatus,
  RabbitPurpose,
  RabbitStatus,
} from '../types/enums';

before(async () => {
  await startIsolatedDatabase();
});

beforeEach(async () => {
  await resetDatabase();
});

after(async () => {
  await stopIsolatedDatabase();
});

async function createFixtures() {
  const userId = 'breeding-lifecycle-user';
  const breed = await Breed.create({
    userId,
    name: 'Test Breed',
    gestationDays: 31,
    maturityAgeDays: 150,
    weaningAgeDays: 42,
  });
  const doe = await Rabbit.create({
    userId,
    tagNumber: 'DOE-001',
    breed: breed._id,
    gender: Gender.FEMALE,
    dateOfBirth: new Date('2024-01-01T00:00:00.000Z'),
    status: RabbitStatus.ACTIVE,
    healthStatus: HealthStatus.HEALTHY,
    acquisitionType: AcquisitionType.BORN_ON_FARM,
    acquisitionDate: new Date('2024-01-01T00:00:00.000Z'),
    purpose: RabbitPurpose.BREEDING_STOCK,
  });
  const buck = await Rabbit.create({
    userId,
    tagNumber: 'BUCK-001',
    breed: breed._id,
    gender: Gender.MALE,
    dateOfBirth: new Date('2024-01-01T00:00:00.000Z'),
    status: RabbitStatus.ACTIVE,
    healthStatus: HealthStatus.HEALTHY,
    acquisitionType: AcquisitionType.BORN_ON_FARM,
    acquisitionDate: new Date('2024-01-01T00:00:00.000Z'),
    purpose: RabbitPurpose.BREEDING_STOCK,
  });
  return { userId, breed, doe, buck };
}

test('only active breeding pairings can create a litter', async () => {
  const { userId, doe, buck } = await createFixtures();
  const breeding = await Breeding.create({
    userId,
    doe: doe._id,
    buck: buck._id,
    pairedDate: new Date('2025-01-01T00:00:00.000Z'),
    status: BreedingStatus.FAILED,
  });

  await assert.rejects(
    Litter.create({
      userId,
      breeding: breeding._id,
      doe: doe._id,
      buck: buck._id,
      kindleDate: new Date('2025-02-01T00:00:00.000Z'),
      kitsBornAlive: 6,
      kitsBornDead: 1,
    }),
    /active breeding pair/,
  );
});

test('kindling and weaning require valid milestone dates', async () => {
  const { userId, doe, buck } = await createFixtures();
  const breeding = await Breeding.create({
    userId,
    doe: doe._id,
    buck: buck._id,
    pairedDate: new Date('2025-01-01T00:00:00.000Z'),
  });

  await assert.rejects(
    Litter.create({
      userId,
      breeding: breeding._id,
      doe: doe._id,
      buck: buck._id,
      kindleDate: new Date('2024-12-31T00:00:00.000Z'),
      kitsBornAlive: 6,
      kitsBornDead: 0,
    }),
    /Kindling date cannot precede/,
  );

  const litter = await Litter.create({
    userId,
    breeding: breeding._id,
    doe: doe._id,
    buck: buck._id,
    kindleDate: new Date('2025-02-01T00:00:00.000Z'),
    kitsBornAlive: 6,
    kitsBornDead: 0,
  });

  litter.weaningDate = new Date('2025-01-15T00:00:00.000Z');
  litter.kitsWeaned = 4;
  await assert.rejects(litter.save(), /Weaning date cannot precede/);
});

test('mortality and litter totals remain non-contradictory', async () => {
  const { userId, doe, buck } = await createFixtures();
  const breeding = await Breeding.create({
    userId,
    doe: doe._id,
    buck: buck._id,
    pairedDate: new Date('2025-01-01T00:00:00.000Z'),
  });
  const litter = await Litter.create({
    userId,
    breeding: breeding._id,
    doe: doe._id,
    buck: buck._id,
    kindleDate: new Date('2025-02-01T00:00:00.000Z'),
    kitsBornAlive: 5,
    kitsBornDead: 0,
  });

  litter.mortalityEvents.push({
    date: new Date('2025-01-15T00:00:00.000Z'),
    count: 1,
  });
  await assert.rejects(litter.save(), /Mortality date cannot precede/);

  litter.mortalityEvents = [{
    date: new Date('2025-02-02T00:00:00.000Z'),
    count: 6,
  }];
  await assert.rejects(litter.save(), /mortality count cannot exceed/);

  litter.mortalityEvents = [{
    date: new Date('2025-02-02T00:00:00.000Z'),
    count: 2,
  }];
  litter.kitsWeaned = 4;
  await assert.rejects(litter.save(), /Kits weaned cannot exceed/);
});

test('terminal breeding statuses cannot be reversed', async () => {
  const { userId, doe, buck } = await createFixtures();
  const breeding = await Breeding.create({
    userId,
    doe: doe._id,
    buck: buck._id,
    pairedDate: new Date('2025-01-01T00:00:00.000Z'),
    status: BreedingStatus.FAILED,
  });

  breeding.status = BreedingStatus.PAIRED;
  await assert.rejects(breeding.save(), /Invalid breeding status transition/);
});
