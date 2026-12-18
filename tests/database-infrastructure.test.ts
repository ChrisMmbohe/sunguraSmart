import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { User } from '../database/models/User.model';
import { Breed } from '../database/models/Breed_model';
import { Rabbit } from '../database/models/Rabbit_model';
import type { IRabbit } from '../database/models/Rabbit_model';
import type { IBreed } from '../database/models/Breed_model';
import type { IUser } from '../database/models/User.model';
import {
  createTenantFixtures,
  resetDatabase,
  startIsolatedDatabase,
  stopIsolatedDatabase,
  type TestTenantFixture,
} from './database-test-helpers';

before(async () => {
  await startIsolatedDatabase();
});

beforeEach(async () => {
  await resetDatabase();
});

after(async () => {
  await stopIsolatedDatabase();
});

test('isolated database starts with a known empty state', async () => {
  assert.equal(await User.countDocuments(), 0);
  assert.equal(await Breed.countDocuments(), 0);
  assert.equal(await Rabbit.countDocuments(), 0);
});

test('repeatable tenant fixtures remain isolated', async () => {
  const { tenantA, tenantB } = await createTenantFixtures();

  await assertTenantFixture(tenantA);
  await assertTenantFixture(tenantB);

  const tenantARabbits = await Rabbit.findAllByUser(tenantA.userId).lean<IRabbit[]>();
  assert.deepEqual(
    tenantARabbits.map((rabbit) => String(rabbit._id)),
    [String(tenantA.rabbitId)]
  );

  const tenantBRabbits = await Rabbit.findAllByUser(tenantB.userId).lean<IRabbit[]>();
  assert.deepEqual(
    tenantBRabbits.map((rabbit) => String(rabbit._id)),
    [String(tenantB.rabbitId)]
  );
});

test('foreign tenant rabbit is not returned by tenant-scoped lookup', async () => {
  const { tenantA, tenantB } = await createTenantFixtures();

  const foreignRabbit = await Rabbit.findOneByUser(tenantA.userId, {
    _id: tenantB.rabbitId,
  });

  assert.equal(foreignRabbit, null);
});

test('foreign tenant rabbit cannot be updated or deleted', async () => {
  const { tenantA, tenantB } = await createTenantFixtures();

  const updateResult = await Rabbit.updateOne(
    { _id: tenantB.rabbitId, userId: tenantA.userId },
    { $set: { name: 'Unauthorized mutation' } }
  );
  assert.equal(updateResult.matchedCount, 0);

  const deleteResult = await Rabbit.deleteOne({
    _id: tenantB.rabbitId,
    userId: tenantA.userId,
  });
  assert.equal(deleteResult.deletedCount, 0);

  const tenantBRabbit = await Rabbit.findOneByUser(tenantB.userId, {
    _id: tenantB.rabbitId,
  }).lean<IRabbit | null>();
  assert.ok(tenantBRabbit);
  assert.notEqual(tenantBRabbit.name, 'Unauthorized mutation');
});

test('reset can return to no records after tenant fixtures', async () => {
  await createTenantFixtures();
  await resetDatabase();

  assert.equal(await User.countDocuments(), 0);
});

async function assertTenantFixture(fixture: TestTenantFixture): Promise<void> {
  const user = await User.findOne({ clerkId: fixture.userId }).lean<IUser | null>();
  assert.ok(user);
  assert.equal(user.farmName, fixture.farmName);

  const breed = await Breed.findOneByUser(fixture.userId, { _id: fixture.breedId }).lean<IBreed | null>();
  assert.ok(breed);

  const rabbit = await Rabbit.findOneByUser(fixture.userId, { _id: fixture.rabbitId }).lean<IRabbit | null>();
  assert.ok(rabbit);
  assert.equal(rabbit.tagNumber, `${fixture.userId}-001`);
}
