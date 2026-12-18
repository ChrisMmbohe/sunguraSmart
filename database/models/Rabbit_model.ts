import { Schema, model, models, Model, Document, Types } from 'mongoose';
import { tenantPlugin, ITenantFields, ITenantStatics } from '../plugins/_tenantPlugin';
import { Gender, RabbitStatus, HealthStatus, AcquisitionType, RabbitPurpose, CageStatus } from '../../types/enums';
import { daysBetween } from '../utils/ownership.util';
import { Cage } from './Cage_model';
import { Breed } from './Breed_model';
import type { ICage } from './Cage_model';

export interface IRabbit extends Document, ITenantFields {
  _id: Types.ObjectId;
  tagNumber: string; // farmer-facing ID, e.g. ear-tag number
  name?: string;
  breed: Types.ObjectId;
  gender: Gender;
  dateOfBirth?: Date; // undefined if unknown (some purchased adults)
  status: RabbitStatus;
  healthStatus: HealthStatus;

  // Lineage - null for externally acquired stock with unknown parentage
  sire?: Types.ObjectId | null;
  dam?: Types.ObjectId | null;

  // Acquisition
  acquisitionType: AcquisitionType;
  acquisitionDate: Date;
  sourceFarm?: string; // populated when acquisitionType is purchased/gift/transfer_in
  acquisitionCost?: number;

  purpose: RabbitPurpose;
  cage?: Types.ObjectId | null;

  // Denormalized for fast dashboard reads - kept in sync by WeightLog hook
  currentWeightKg?: number;
  lastWeighedAt?: Date;

  color?: string;
  markings?: string;
  imageUrl?: string;
  notes?: string;

  deceasedDate?: Date;
  deceasedCause?: string;

  createdAt: Date;
  updatedAt: Date;

  // Virtuals
  ageInDays?: number;
  isMature?: boolean;
}

export interface IPopulationStats {
  total: number;
  byGender: { gender: Gender; count: number }[];
  byStatus: { status: RabbitStatus; count: number }[];
  byHealthStatus: { healthStatus: HealthStatus; count: number }[];
  byBreed: { breedId: Types.ObjectId; count: number }[];
}

export interface IRabbitModel extends Model<IRabbit>, ITenantStatics<IRabbit> {
  getPopulationStats(userId: string): Promise<IPopulationStats>;
  countPregnant(userId: string): Promise<number>;
}

const RabbitSchema = new Schema<IRabbit, IRabbitModel>(
  {
    tagNumber: { type: String, required: true, trim: true },
    name: { type: String, trim: true },
    breed: { type: Schema.Types.ObjectId, ref: 'Breed', required: true },
    gender: { type: String, enum: Object.values(Gender), required: true },
    dateOfBirth: { type: Date },
    status: {
      type: String,
      enum: Object.values(RabbitStatus),
      default: RabbitStatus.ACTIVE,
      index: true,
    },
    healthStatus: {
      type: String,
      enum: Object.values(HealthStatus),
      default: HealthStatus.HEALTHY,
      index: true,
    },

    sire: { type: Schema.Types.ObjectId, ref: 'Rabbit', default: null },
    dam: { type: Schema.Types.ObjectId, ref: 'Rabbit', default: null },

    acquisitionType: {
      type: String,
      enum: Object.values(AcquisitionType),
      required: true,
    },
    acquisitionDate: { type: Date, required: true, default: Date.now },
    sourceFarm: { type: String, trim: true },
    acquisitionCost: { type: Number, min: 0 },

    purpose: {
      type: String,
      enum: Object.values(RabbitPurpose),
      default: RabbitPurpose.BREEDING_STOCK,
    },
    cage: { type: Schema.Types.ObjectId, ref: 'Cage', default: null },

    currentWeightKg: { type: Number, min: 0 },
    lastWeighedAt: { type: Date },

    color: { type: String, trim: true },
    markings: { type: String, trim: true },
    imageUrl: { type: String, trim: true, maxlength: 2048 },
    notes: { type: String, trim: true },

    deceasedDate: { type: Date },
    deceasedCause: { type: String, trim: true },
  },
  { timestamps: true }
);

RabbitSchema.plugin(tenantPlugin);

RabbitSchema.index({ userId: 1, tagNumber: 1 }, { unique: true });
RabbitSchema.index({ userId: 1, status: 1, gender: 1 });
RabbitSchema.index({ userId: 1, breed: 1 });
RabbitSchema.index({ userId: 1, cage: 1 });

RabbitSchema.virtual('ageInDays').get(function (this: IRabbit) {
  if (!this.dateOfBirth) return undefined;
  return daysBetween(this.dateOfBirth);
});

RabbitSchema.set('toJSON', { virtuals: true });
RabbitSchema.set('toObject', { virtuals: true });

// ---- Business-rule hooks ----

/**
 * Statuses that mean the rabbit has left the physical, cage-occupying
 * population. A rabbit in any of these states cannot still be "in" a
 * cage — the cage must be released back to the available pool.
 */
const CAGE_RELEASING_STATUSES: RabbitStatus[] = [
  RabbitStatus.DECEASED,
  RabbitStatus.SOLD,
  RabbitStatus.TRANSFERRED,
];

const TERMINAL_STATUSES: RabbitStatus[] = [
  RabbitStatus.DECEASED,
  RabbitStatus.SOLD,
  RabbitStatus.TRANSFERRED,
];

RabbitSchema.pre('save', async function (next) {
  try {
    const duplicate = await Rabbit.findOne({
      userId: this.userId,
      tagNumber: this.tagNumber,
      _id: { $ne: this._id },
    }).select('_id').lean();
    if (duplicate) {
      return next(new Error('A rabbit with this tag number already exists on your farm.'));
    }

    // Lifecycle transitions are terminal unless the rabbit is being retired
    // or reactivated. This prevents status edits from producing records that
    // contradict one another (for example, sold + active cage assignment).
    if (!this.isNew && this.isModified('status')) {
      const previous = await Rabbit.findOne({ _id: this._id, userId: this.userId })
        .select('status')
        .lean<{ status: RabbitStatus } | null>();

      if (previous && previous.status !== this.status) {
        if (TERMINAL_STATUSES.includes(previous.status)) {
          return next(new Error(`A ${previous.status} rabbit cannot change lifecycle status.`));
        }
        if (this.status === RabbitStatus.ACTIVE && previous.status !== RabbitStatus.RETIRED) {
          return next(new Error('Only a retired rabbit can be returned to active status.'));
        }
      }
    }

    if (!this.isNew && this.isModified('healthStatus') && this.healthStatus === HealthStatus.DECEASED) {
      this.status = RabbitStatus.DECEASED;
    }
    if (this.status === RabbitStatus.DECEASED && this.healthStatus !== HealthStatus.DECEASED) {
      this.healthStatus = HealthStatus.DECEASED;
    }

    if (this.acquisitionDate && this.acquisitionDate.getTime() > Date.now()) {
      return next(new Error('Acquisition date cannot be in the future.'));
    }
    if (this.dateOfBirth && this.dateOfBirth.getTime() > Date.now()) {
      return next(new Error('Date of birth cannot be in the future.'));
    }
    if (this.dateOfBirth && this.acquisitionDate && this.dateOfBirth > this.acquisitionDate) {
      return next(new Error('Date of birth cannot be after the acquisition date.'));
    }

    const breed = await Breed.findOne({ _id: this.breed, userId: this.userId }).select('_id').lean();
    if (!breed) return next(new Error('Assigned breed must belong to this farm.'));

    // Gender sanity check against parents when lineage is known.
    if (this.isModified('sire') && this.sire) {
      const sire = await Rabbit.findOne({ _id: this.sire, userId: this.userId });
      if (sire && sire.gender !== Gender.MALE) {
        return next(new Error('Assigned sire must be a male rabbit.'));
      }
    }
    if (this.isModified('dam') && this.dam) {
      const dam = await Rabbit.findOne({ _id: this.dam, userId: this.userId });
      if (dam && dam.gender !== Gender.FEMALE) {
        return next(new Error('Assigned dam must be a female rabbit.'));
      }
    }

    // A rabbit can't be its own parent.
    if (this.sire && this.sire.equals(this._id)) {
      return next(new Error('A rabbit cannot be its own sire.'));
    }
    if (this.dam && this.dam.equals(this._id)) {
      return next(new Error('A rabbit cannot be its own dam.'));
    }

    if (this.sire) {
      const sire = await Rabbit.findOne({ _id: this.sire, userId: this.userId }).select('gender').lean();
      if (!sire) return next(new Error('Assigned sire must belong to this farm.'));
      if (sire.gender !== Gender.MALE) return next(new Error('Assigned sire must be a male rabbit.'));
    }
    if (this.dam) {
      const dam = await Rabbit.findOne({ _id: this.dam, userId: this.userId }).select('gender').lean();
      if (!dam) return next(new Error('Assigned dam must belong to this farm.'));
      if (dam.gender !== Gender.FEMALE) return next(new Error('Assigned dam must be a female rabbit.'));
    }

    // Capture whichever cage this rabbit currently occupies before a terminal
    // status transition clears it. The post-save hook uses this snapshot.
    if (!this.isNew && (this.isModified('cage') || this.isModified('status'))) {
      const previous = await Rabbit.findById(this._id)
        .select('cage')
        .lean<{ cage?: Types.ObjectId | null } | null>();
      this.$locals.priorCage = previous?.cage ?? null;
    }

    // Terminal lifecycle changes automatically release their current cage.
    if (!this.isNew && this.isModified('status') && CAGE_RELEASING_STATUSES.includes(this.status)) {
      this.cage = null;
    }

    if (this.cage) {
      const cage = await Cage.findOne({ _id: this.cage, userId: this.userId }).lean<ICage | null>();
      if (!cage) return next(new Error('Assigned cage must belong to this farm.'));
      if (TERMINAL_STATUSES.includes(this.status)) {
        return next(new Error('A sold, deceased, or transferred rabbit cannot occupy a cage.'));
      }

      const occupiedCount = await Rabbit.countDocuments({
        userId: this.userId,
        cage: this.cage,
        status: { $in: [RabbitStatus.ACTIVE, RabbitStatus.RETIRED] },
        _id: { $ne: this._id },
      });
      if (occupiedCount >= cage.capacity) {
        return next(new Error(`The assigned cage is already at full capacity (${cage.capacity}).`));
      }
    }

    // Death/status consistency.
    if (this.status === RabbitStatus.DECEASED) {
      this.healthStatus = HealthStatus.DECEASED;
      if (!this.deceasedDate) this.deceasedDate = new Date();
    }

    next();
  } catch (err) {
    next(err as Error);
  }
});

// Keep Cage.currentRabbit / status in sync whenever a rabbit's cage
// assignment changes — this covers three cases in one hook:
//   1. Rabbit assigned to a new cage -> new cage marked occupied.
//   2. Rabbit's cage cleared/reassigned -> previous cage released.
//   3. Rabbit's status moved to deceased/sold/transferred -> the pre-save
//      hook above already nulled `cage`, so this hook releases the cage
//      it used to occupy.
RabbitSchema.post('save', async function (doc) {
  const priorCage = doc.$locals?.priorCage as Types.ObjectId | null | undefined;

  if (priorCage && String(priorCage) !== String(doc.cage ?? '')) {
    await Cage.findOneAndUpdate(
      { _id: priorCage, userId: doc.userId, currentRabbit: doc._id },
      { currentRabbit: null, status: CageStatus.EMPTY }
    );
  }

  if (doc.cage && !TERMINAL_STATUSES.includes(doc.status)) {
    await Cage.findOneAndUpdate(
      { _id: doc.cage, userId: doc.userId },
      { currentRabbit: doc._id, status: CageStatus.OCCUPIED }
    );
  }
});

RabbitSchema.post('findOneAndDelete', async function (doc) {
  if (!doc?.cage) return;
  await Cage.findOneAndUpdate(
    { _id: doc.cage, userId: doc.userId, currentRabbit: doc._id },
    { currentRabbit: null, status: CageStatus.EMPTY }
  );
});

RabbitSchema.post('deleteOne', { document: true, query: false }, async function (doc) {
  if (!doc?.cage) return;
  await Cage.findOneAndUpdate(
    { _id: doc.cage, userId: doc.userId, currentRabbit: doc._id },
    { currentRabbit: null, status: CageStatus.EMPTY }
  );
});

// ---- Aggregation statics (Dashboard) ----

RabbitSchema.statics.getPopulationStats = async function (userId: string) {
  const [genderAgg, statusAgg, healthAgg, breedAgg, totalAgg] = await Promise.all([
    this.aggregate([
      { $match: { userId, status: { $ne: RabbitStatus.DECEASED } } },
      { $group: { _id: '$gender', count: { $sum: 1 } } },
    ]),
    this.aggregate([{ $match: { userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    this.aggregate([
      { $match: { userId, status: { $ne: RabbitStatus.DECEASED } } },
      { $group: { _id: '$healthStatus', count: { $sum: 1 } } },
    ]),
    this.aggregate([
      { $match: { userId, status: { $ne: RabbitStatus.DECEASED } } },
      { $group: { _id: '$breed', count: { $sum: 1 } } },
    ]),
    this.countDocuments({ userId, status: { $ne: RabbitStatus.DECEASED } }),
  ]);

  return {
    total: totalAgg,
    byGender: genderAgg.map((g) => ({ gender: g._id, count: g.count })),
    byStatus: statusAgg.map((s) => ({ status: s._id, count: s.count })),
    byHealthStatus: healthAgg.map((h) => ({ healthStatus: h._id, count: h.count })),
    byBreed: breedAgg.map((b) => ({ breedId: b._id, count: b.count })),
  };
};

// Pregnant = female currently linked to a Breeding doc in CONFIRMED_PREGNANT status.
// Implemented as a lookup rather than a denormalized flag to avoid drift.
RabbitSchema.statics.countPregnant = async function (userId: string) {
  const Breeding = model('Breeding');
  return Breeding.countDocuments({ userId, status: 'confirmed_pregnant' });
};

export const Rabbit =
  (models.Rabbit as IRabbitModel) || model<IRabbit, IRabbitModel>('Rabbit', RabbitSchema);
