import { describe, expect, it } from "vitest"

import { breedingFormSchema, editBreedingFormSchema } from "@/app/breeding/types"
import { litterFormSchema, mortalityFormSchema, weaningFormSchema } from "@/app/litters/types"
import { farmProfileFormSchema } from "@/app/onboarding/types"

describe("cross-module form contracts", () => {
  it("normalizes breeding numeric dates and rejects invalid identifiers", () => {
    expect(breedingFormSchema.safeParse({
      doeId: "doe-1",
      buckId: "buck-1",
      method: "natural",
      pairedDate: "2026-11-30",
      notes: "",
    }).success).toBe(true)

    expect(editBreedingFormSchema.safeParse({
      doeId: "doe-1",
      buckId: "buck-1",
      method: "natural",
      pairedDate: "2026-11-30",
      breedingId: "",
    }).success).toBe(false)
  })

  it("validates litter counts and date contracts", () => {
    expect(litterFormSchema.safeParse({
      breedingId: "breeding-1",
      kindleDate: "2026-11-30",
      kitsBornAlive: "4",
      kitsBornDead: "1",
    }).success).toBe(true)

    expect(mortalityFormSchema.safeParse({
      litterId: "litter-1",
      date: "2026-11-30",
      count: "0",
    }).success).toBe(false)

    expect(weaningFormSchema.safeParse({
      litterId: "litter-1",
      weaningDate: "2026-12-01",
      kitsWeaned: "-1",
    }).success).toBe(false)
  })

  it("validates onboarding text and supported currency", () => {
    expect(farmProfileFormSchema.safeParse({
      farmName: "Green Valley",
      location: "",
      currency: "KES",
    }).success).toBe(true)

    expect(farmProfileFormSchema.safeParse({
      farmName: "A",
      location: "",
      currency: "not-a-currency",
    }).success).toBe(false)
  })
})
