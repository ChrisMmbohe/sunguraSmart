"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { dbConnect, Litter, Breeding, BreedingStatus, Schedule, ScheduleStatus } from "@/database";
import { assertOwnedByUser } from "@/database/utils/ownership.util";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated.");
  return userId;
}

function fail(err: unknown): { ok: false; error: string } {
  if (err instanceof z.ZodError) {
    return { ok: false, error: err.issues[0]?.message ?? "Invalid input." };
  }
  return { ok: false, error: err instanceof Error ? err.message : "Something went wrong." };
}

// ---------------------------------------------------------------------------
// Create litter (from a paired / confirmed-pregnant Breeding)
// ---------------------------------------------------------------------------

const createLitterSchema = z.object({
  breedingId: z.string().min(1, "Select a breeding pair."),
  kindleDate: z.coerce.date(),
  kitsBornAlive: z.coerce.number().int().min(0),
  kitsBornDead: z.coerce.number().int().min(0),
  notes: z.string().trim().optional(),
});

export type CreateLitterInput = z.infer<typeof createLitterSchema>;

export async function createLitterAction(input: CreateLitterInput): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await requireUserId();
    const parsed = createLitterSchema.parse(input);
    if (parsed.kindleDate.getTime() > Date.now()) {
      throw new Error("Kindling date cannot be in the future.");
    }
    await dbConnect();

    const breeding = await Breeding.findOne({ _id: parsed.breedingId, userId });
    assertOwnedByUser(breeding, userId, "Breeding pair");
    if (![BreedingStatus.PAIRED, BreedingStatus.CONFIRMED_PREGNANT].includes(breeding!.status)) {
      throw new Error("A litter can only be created for an active breeding pair.");
    }
    if (parsed.kindleDate.getTime() < breeding!.pairedDate.getTime()) {
      throw new Error("Kindling date cannot precede the paired date.");
    }
    if (breeding!.confirmedPregnantDate && parsed.kindleDate.getTime() < breeding!.confirmedPregnantDate.getTime()) {
      throw new Error("Kindling date cannot precede pregnancy confirmation.");
    }
    if (breeding!.litter) {
      throw new Error("This breeding pair already has a litter recorded.");
    }

    const litter = await Litter.create({
      userId,
      breeding: breeding!._id,
      doe: breeding!.doe,
      buck: breeding!.buck,
      kindleDate: parsed.kindleDate,
      kitsBornAlive: parsed.kitsBornAlive,
      kitsBornDead: parsed.kitsBornDead,
      notes: parsed.notes,
    });
    // Litter's post-save hook syncs Breeding.status -> KINDLED automatically.
    await Schedule.updateMany(
      {
        userId,
        relatedBreeding: breeding!._id,
        status: ScheduleStatus.PENDING,
        relatedBreedingMilestone: { $in: ["place_nest_box", "expected_kindle"] },
      },
      { status: ScheduleStatus.COMPLETED, completedDate: parsed.kindleDate }
    );

    revalidatePath("/litters");
    revalidatePath("/dashboard");
    return { ok: true, data: { id: String(litter._id) } };
  } catch (err) {
    return fail(err);
  }
}

// ---------------------------------------------------------------------------
// Edit litter basics (born counts / kindle date / notes)
// ---------------------------------------------------------------------------

const updateLitterSchema = z.object({
  litterId: z.string().min(1),
  kindleDate: z.coerce.date(),
  kitsBornAlive: z.coerce.number().int().min(0),
  kitsBornDead: z.coerce.number().int().min(0),
  notes: z.string().trim().optional(),
});

export type UpdateLitterInput = z.infer<typeof updateLitterSchema>;

export async function updateLitterAction(input: UpdateLitterInput): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = updateLitterSchema.parse(input);
    if (parsed.kindleDate.getTime() > Date.now()) {
      throw new Error("Kindling date cannot be in the future.");
    }
    await dbConnect();

    const litter = await Litter.findOne({ _id: parsed.litterId, userId });
    assertOwnedByUser(litter, userId, "Litter");
    const breeding = await Breeding.findOne({ _id: litter!.breeding, userId });
    assertOwnedByUser(breeding, userId, "Breeding pair");
    if (parsed.kindleDate.getTime() < breeding!.pairedDate.getTime()) {
      throw new Error("Kindling date cannot precede the paired date.");
    }
    if (breeding!.confirmedPregnantDate && parsed.kindleDate.getTime() < breeding!.confirmedPregnantDate.getTime()) {
      throw new Error("Kindling date cannot precede pregnancy confirmation.");
    }
    if (litter!.weaningDate && parsed.kindleDate.getTime() > litter!.weaningDate.getTime()) {
      throw new Error("Kindling date cannot follow the weaning date.");
    }
    if (litter!.mortalityEvents.some((event) => parsed.kindleDate.getTime() > event.date.getTime())) {
      throw new Error("Kindling date cannot follow a mortality date.");
    }

    litter!.kindleDate = parsed.kindleDate;
    litter!.kitsBornAlive = parsed.kitsBornAlive;
    litter!.kitsBornDead = parsed.kitsBornDead;
    litter!.notes = parsed.notes;
    await litter!.save(); // re-runs mortality/weaned-count consistency checks

    revalidatePath("/litters");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (err) {
    return fail(err);
  }
}

// ---------------------------------------------------------------------------
// Log a mortality event
// ---------------------------------------------------------------------------

const logMortalitySchema = z.object({
  litterId: z.string().min(1),
  date: z.coerce.date(),
  count: z.coerce.number().int().min(1, "Count must be at least 1."),
  cause: z.string().trim().optional(),
});

export type LogMortalityInput = z.infer<typeof logMortalitySchema>;

export async function logMortalityAction(input: LogMortalityInput): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = logMortalitySchema.parse(input);
    if (parsed.date.getTime() > Date.now()) {
      throw new Error("Mortality date cannot be in the future.");
    }
    await dbConnect();

    const litter = await Litter.findOne({ _id: parsed.litterId, userId });
    assertOwnedByUser(litter, userId, "Litter");
    if (parsed.date.getTime() < litter!.kindleDate.getTime()) {
      throw new Error("Mortality date cannot precede the kindling date.");
    }

    litter!.mortalityEvents.push({
      date: parsed.date,
      count: parsed.count,
      cause: parsed.cause,
    });
    await litter!.save(); // pre-save hook rejects if losses exceed kits born alive

    revalidatePath("/litters");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (err) {
    return fail(err);
  }
}

// ---------------------------------------------------------------------------
// Record weaning
// ---------------------------------------------------------------------------

const recordWeaningSchema = z.object({
  litterId: z.string().min(1),
  weaningDate: z.coerce.date(),
  kitsWeaned: z.coerce.number().int().min(0),
});

export type RecordWeaningInput = z.infer<typeof recordWeaningSchema>;

export async function recordWeaningAction(input: RecordWeaningInput): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = recordWeaningSchema.parse(input);
    if (parsed.weaningDate.getTime() > Date.now()) {
      throw new Error("Weaning date cannot be in the future.");
    }
    await dbConnect();

    const litter = await Litter.findOne({ _id: parsed.litterId, userId });
    assertOwnedByUser(litter, userId, "Litter");
    if (parsed.weaningDate.getTime() < litter!.kindleDate.getTime()) {
      throw new Error("Weaning date cannot precede the kindling date.");
    }

    litter!.weaningDate = parsed.weaningDate;
    litter!.kitsWeaned = parsed.kitsWeaned;
    await litter!.save(); // post-save hook flips Breeding.status -> WEANED
    await Schedule.updateMany(
      {
        userId,
        relatedBreeding: litter!.breeding,
        status: ScheduleStatus.PENDING,
      },
      { status: ScheduleStatus.COMPLETED, completedDate: parsed.weaningDate }
    );

    revalidatePath("/litters");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (err) {
    return fail(err);
  }
}

// ---------------------------------------------------------------------------
// Delete litter
// ---------------------------------------------------------------------------

export async function deleteLitterAction(litterId: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    await dbConnect();

    const litter = await Litter.findOne({ _id: litterId, userId });
    assertOwnedByUser(litter, userId, "Litter");
    const breeding = await Breeding.findOne({ _id: litter!.breeding, userId });
    assertOwnedByUser(breeding, userId, "Breeding pair");

    await Litter.deleteOne({ _id: litterId, userId });

    // Best-effort revert of the parent Breeding so it re-enters the
    // "due soon" / "overdue" pipeline instead of being stuck as kindled.
    await Breeding.findOneAndUpdate(
      { _id: litter!.breeding, userId },
      {
        litter: null,
        status: breeding!.confirmedPregnantDate
          ? BreedingStatus.CONFIRMED_PREGNANT
          : BreedingStatus.PAIRED,
        actualKindleDate: undefined,
      }
    );

    revalidatePath("/litters");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (err) {
    return fail(err);
  }
}
