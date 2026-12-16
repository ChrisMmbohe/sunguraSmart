import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { Schedule } from '../database/models/Schedule_model';
import { FeedLog } from '../database/models/FeedLog_model';
import { FeedType } from '../database/models/FeedType_model';
import { HealthRecord } from '../database/models/HealthRecord_model';
import { Rabbit } from '../database/models/Rabbit_model';
import { Breed } from '../database/models/Breed_model';
import {
  resetDatabase,
  startIsolatedDatabase,
  stopIsolatedDatabase,
} from './database-test-helpers';
import {
  AcquisitionType,
  FeedCategory,
  FeedUnit,
  Gender,
  HealthRecordOutcome,
  HealthRecordType,
  HealthStatus,
  RabbitPurpose,
  RabbitStatus,
  RecurrenceFrequency,
  ScheduleStatus,
  ScheduleType,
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

test('completing a recurring schedule repeatedly creates only one next occurrence', async () => {
  const userId = 'recurring-schedule-user';
  const schedule = await Schedule.create({
    userId,
    title: 'Routine deworming',
    type: ScheduleType.DEWORMING,
    dueDate: new Date('2026-01-01T00:00:00.000Z'),
    status: ScheduleStatus.PENDING,
    recurrence: {
      frequency: RecurrenceFrequency.CUSTOM_DAYS,
      customDays: 30,
    },
  });

  await Promise.all([
    Schedule.markCompleted(userId, schedule._id),
    Schedule.markCompleted(userId, schedule._id),
  ]);

  const completed = await Schedule.findById(schedule._id);
  assert.equal(completed?.status, ScheduleStatus.COMPLETED);

  const nextOccurrences = await Schedule.countDocuments({
    userId,
    recurrenceOrigin: schedule._id,
  });
  assert.equal(nextOccurrences, 1);
});

test('feed logs reject zero and non-finite quantities', async () => {
  const userId = 'feed-validation-user';
  const feedType = await FeedType.create({
    userId,
    name: 'Pellets',
    category: FeedCategory.PELLETS,
    unit: FeedUnit.KG,
    stockOnHand: 10,
    reorderThreshold: 2,
    consumptionRatePerRabbit: 1,
    consumptionPeriodDays: 7,
  });

  await assert.rejects(
    FeedLog.create({
      userId,
      feedType: feedType._id,
      direction: 'consumption',
      quantity: 0,
      date: new Date(),
    }),
  );

  await assert.rejects(
    FeedLog.create({
      userId,
      feedType: feedType._id,
      direction: 'consumption',
      quantity: Number.NaN,
      date: new Date(),
    }),
  );
});

test('the latest health record determines rabbit health status', async () => {
  const userId = 'health-status-user';
  const breed = await Breed.create({ userId, name: 'Test Breed' });
  const rabbit = await Rabbit.create({
    userId,
    tagNumber: 'HEALTH-001',
    breed: breed._id,
    gender: Gender.FEMALE,
    status: RabbitStatus.ACTIVE,
    healthStatus: HealthStatus.HEALTHY,
    acquisitionType: AcquisitionType.BORN_ON_FARM,
    acquisitionDate: new Date('2026-01-01T00:00:00.000Z'),
    purpose: RabbitPurpose.BREEDING_STOCK,
  });

  await HealthRecord.create({
    userId,
    rabbit: rabbit._id,
    type: HealthRecordType.ILLNESS,
    date: new Date('2026-01-10T00:00:00.000Z'),
    outcome: HealthRecordOutcome.ONGOING,
  });
  await HealthRecord.create({
    userId,
    rabbit: rabbit._id,
    type: HealthRecordType.ILLNESS,
    date: new Date('2026-01-11T00:00:00.000Z'),
    outcome: HealthRecordOutcome.RECOVERED,
  });

  const updated = await Rabbit.findById(rabbit._id);
  assert.equal(updated?.healthStatus, HealthStatus.HEALTHY);

  const recovered = await HealthRecord.findOne({
    userId,
    rabbit: rabbit._id,
    outcome: HealthRecordOutcome.RECOVERED,
  });
  if (!recovered) throw new Error('Recovered record fixture not found');
  recovered.date = new Date('2026-01-09T00:00:00.000Z');
  await recovered.save();

  const corrected = await Rabbit.findById(rabbit._id);
  assert.equal(corrected?.healthStatus, HealthStatus.SICK);
});
