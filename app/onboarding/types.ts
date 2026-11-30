import { z } from "zod";
import { isSupportedCurrency } from "@/lib/currency";

export const farmProfileFormSchema = z.object({
  farmName: z.string().trim().min(2, "Enter a farm name.").max(100, "Farm name must be 100 characters or fewer."),
  location: z.string().trim().max(120, "Location must be 120 characters or fewer."),
  currency: z.string().refine(isSupportedCurrency, "Choose a supported currency."),
});

export type FarmProfileFormInput = z.input<typeof farmProfileFormSchema>;
export type FarmProfileFormValues = z.output<typeof farmProfileFormSchema>;
