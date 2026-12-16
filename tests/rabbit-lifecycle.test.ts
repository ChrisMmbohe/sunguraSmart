import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { Breed } from '../database/models/Breed_model';
import { Cage } from '../database/models/Cage_model';
import { Rabbit } from '../database/models/Rabbit_model';
import { WeightLog } from '../database/models/WeightLog_model';
import {
  resetDatabase,
  startIsolatedDatabase,
  stopIsolatedDatabase,
} from './database-test-helpers';
import {
  AcquisitionType,
  CageStatus,
  CageType,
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
  const userId = 'rabbit-lifecycle-user';
  const breed = await Breed.create({ userId, name: 'Test Breed' });
  const cageA = await Cage.create({
    userId,
    label: 'Cage A',
    type: CageType.GROW_OUT,
    status: CageStatus.EMPTY,
    capacity: 1,
  });
  const cageB = await Cage.create({
    userId,
    label: 'Cage B',
    type: CageType.GROW_OUT,
    status: CageStatus.EMPTY,
    capacity: 2,
  });
  return { userId, breed, cageA, cageB };
}

async function createRabbit(
  userId: string,
  breedId: unknown,
  cageId: unknown,
  tagNumber: string,
) {
  return Rabbit.create({
    userId,
    tagNumber,
    breed: breedId,
    gender: Gender.FEMALE,
    dateOfBirth: new Date('2025-01-01T00:00:00.000Z'),
    status: RabbitStatus.ACTIVE,
    healthStatus: HealthStatus.HEALTHY,
    acquisitionType: AcquisitionType.BORN_ON_FARM,
    acquisitionDate: new Date('2025-02-01T00:00:00.000Z'),
    purpose: RabbitPurpose.BREEDING_STOCK,
    cage: cageId,
  });
}

test('duplicate and foreign cage assignments are rejected', async () => {
  const { userId, breed, cageA } = await createFixtures();
  await createRabbit(userId, breed._id, cageA._id, 'DUP-001');

  await assert.rejects(
    createRabbit(userId, breed._id, cageA._id, 'DUP-002'),
    /full capacity/,
  );

  await assert.rejects(
    createRabbit(userId, breed._id, null, 'DUP-001'),
    /duplicate|tag number/i,
  );

  const foreignCage = await Cage.create({
    userId: 'other-farm',
    label: 'Foreign Cage',
    type: CageType.GROW_OUT,
    capacity: 1,
  });
  await assert.rejects(
    createRabbit(userId, breed._id, foreignCage._id, 'FOREIGN-001'),
    /belong to this farm/,
  );
});

test('terminal status transitions cannot be reversed or assigned a cage', async () => {
  const { userId, breed, cageA } = await createFixtures();
  const rabbit = await createRabbit(userId, breed._id, cageA._id, 'STATUS-001');

  rabbit.status = RabbitStatus.DECEASED;
  await rabbit.save();
  assert.equal(rabbit.healthStatus, HealthStatus.DECEASED);
  assert.ok(rabbit.deceasedDate);

  rabbit.cage = cageA._id;
  await assert.rejects(rabbit.save(), /cannot occupy a cage/);

  rabbit.status = RabbitStatus.ACTIVE;
  await assert.rejects(rabbit.save(), /cannot change lifecycle status/);
});

test('moving and deleting rabbits keeps cage occupancy synchronized', async () => {
  const { userId, breed, cageA, cageB } = await createFixtures();
  const rabbit = await createRabbit(userId, breed._id, cageA._id, 'MOVE-001');

  let cage = await Cage.findById(cageA._id);
  assert.equal(String(cage?.currentRabbit), String(rabbit._id));

  rabbit.cage = cageB._id;
  await rabbit.save();

  cage = await Cage.findById(cageA._id);
  assert.equal(cage?.status, CageStatus.EMPTY);
  assert.equal(cage?.currentRabbit, null);

  cage = await Cage.findById(cageB._id);
  assert.equal(cage?.status, CageStatus.OCCUPIED);
  assert.equal(String(cage?.currentRabbit), String(rabbit._id));

  await rabbit.deleteOne();
  cage = await Cage.findById(cageB._id);
  assert.equal(cage?.status, CageStatus.EMPTY);
  assert.equal(cage?.currentRabbit, null);
});

test('weight logs update the latest rabbit weight only for active rabbits', async () => {
  const { userId, breed, cageA } = await createFixtures();
  const rabbit = await createRabbit(userId, breed._id, cageA._id, 'WEIGHT-001');

  await WeightLog.create({
    userId,
    rabbit: rabbit._id,
    weightKg: 2.345,
    recordedAt: new Date('2025-06-01T00:00:00.000Z'),
  });

  const updated = await Rabbit.findById(rabbit._id);
  assert.equal(updated?.currentWeightKg, 2.35);
  assert.ok(updated?.lastWeighedAt);
});
