import { z } from "zod";
import type { BreedingMethod, BreedingStatus } from "@/types/enums";
import { BreedingMethod as BreedingMethodValue } from "@/types/enums";

export interface BreedingOption {
  id: string;
  name: string;
  tagNumber: string;
}

export interface BreedingTableData {
  id: string;
  doeId: string;
  doeName: string;
  doeTagNumber: string;
  buckId: string;
  buckName: string;
  buckTagNumber: string;
  method: BreedingMethod;
  pairedDate: string;
  expectedDueDate: string;
  status: BreedingStatus;
  confirmedPregnantDate: string | null;
  actualKindleDate: string | null;
  failureReason: string | null;
  notes: string | null;
  litterId: string | null;
  isOverdue: boolean;
}

export const breedingFormSchema = z.object({
  doeId: z.string().min(1, "Select a doe."),
  buckId: z.string().min(1, "Select a buck."),
  method: z.nativeEnum(BreedingMethodValue),
  pairedDate: z.coerce.date(),
  notes: z.string().trim().optional(),
});

export type BreedingFormInput = z.input<typeof breedingFormSchema>;
export type BreedingFormValues = z.output<typeof breedingFormSchema>;

export const editBreedingFormSchema = breedingFormSchema.extend({
  breedingId: z.string().min(1),
});

export type EditBreedingFormInput = z.input<typeof editBreedingFormSchema>;
export type EditBreedingFormValues = z.output<typeof editBreedingFormSchema>;