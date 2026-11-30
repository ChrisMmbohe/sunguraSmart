export const SEED_CONFIG = {
  seedId: 'SUNGURASMART-DEMO-V2',
  referenceDate: '2026-11-29',
  randomSeed: 20261129,
  environment: 'development',
} as const;

export function getSeedReferenceDate(env: Readonly<Record<string, string | undefined>> = process.env): Date {
  const raw = env.SEED_REFERENCE_DATE || SEED_CONFIG.referenceDate;
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);

  if (!parsed) {
    throw new Error('SEED_REFERENCE_DATE must use YYYY-MM-DD format.');
  }

  const [, year, month, day] = parsed;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    throw new Error(`SEED_REFERENCE_DATE is invalid: ${raw}`);
  }

  return date;
}

export function createMulberry32(seed: number): () => number {
  let state = seed | 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value =
      (value +
        Math.imul(value ^ (value >>> 7), 61 | value)) ^
      0;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
