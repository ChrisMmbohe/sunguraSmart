import mongoose, { type Connection } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../database/models/User.model';
import { Breed } from '../database/models/Breed_model';
import { Rabbit } from '../database/models/Rabbit_model';
import {
  AcquisitionType,
  Gender,
  HealthStatus,
  RabbitPurpose,
  RabbitStatus,
} from '../types/enums';

let memoryServer: MongoMemoryServer | null = null;

export interface TestTenantFixture {
  userId: string;
  farmName: string;
  breedId: mongoose.Types.ObjectId;
  rabbitId: mongoose.Types.ObjectId;
}

export interface DatabaseTestEnvironment {
  mongoUri: string;
  connection: Connection;
}

export function assertTestEnvironment(): void {
  if (process.env.NODE_ENV && process.env.NODE_ENV !== 'test') {
    throw new Error('Database tests must run with NODE_ENV=test.');
  }
  Object.assign(process.env, { NODE_ENV: 'test' });
}

export async function startIsolatedDatabase(): Promise<DatabaseTestEnvironment> {
  assertTestEnvironment();

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'sungurasmart_test' },
  });

  const mongoUri = memoryServer.getUri();
  await mongoose.connect(mongoUri, { bufferCommands: false });

  return {
    mongoUri,
    connection: mongoose.connection,
  };
}

export async function resetDatabase(): Promise<void> {
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
}

export async function stopIsolatedDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export async function createTenantFixtures(): Promise<{
  tenantA: TestTenantFixture;
  tenantB: TestTenantFixture;
}> {
  const tenantA = await createTenantFixture('tenant-test-a', 'Test Farm A');
  const tenantB = await createTenantFixture('tenant-test-b', 'Test Farm B');
  return { tenantA, tenantB };
}

async function createTenantFixture(
  userId: string,
  farmName: string
): Promise<TestTenantFixture> {
  await User.create({
    clerkId: userId,
    email: `${userId}@example.test`,
    farmName,
    currency: 'KES',
    onboardingCompleted: true,
    accountStatus: 'active',
    role: 'farmer',
  });

  const breed = await Breed.create({
    userId,
    name: `${farmName} Breed`,
  });

  const rabbit = await Rabbit.create({
    userId,
    tagNumber: `${userId}-001`,
    name: `${farmName} Rabbit`,
    breed: breed._id,
    gender: Gender.FEMALE,
    status: RabbitStatus.ACTIVE,
    healthStatus: HealthStatus.HEALTHY,
    acquisitionType: AcquisitionType.BORN_ON_FARM,
    acquisitionDate: new Date('2026-01-01T00:00:00.000Z'),
    purpose: RabbitPurpose.BREEDING_STOCK,
  });

  return {
    userId,
    farmName,
    breedId: breed._id,
    rabbitId: rabbit._id,
  };
}
