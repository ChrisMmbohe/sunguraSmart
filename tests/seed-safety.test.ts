import { describe, expect, it } from 'vitest';
import { validateSeedEnvironment } from '@/database/seed/seed-safety';
import {
  SEED_CONFIG,
  getSeedReferenceDate,
  createMulberry32,
} from '@/database/seed/seed-config';

describe('deterministic seed configuration', () => {
  it('creates a stable Mulberry32 sequence', () => {
    const first = createMulberry32(SEED_CONFIG.randomSeed);
    const second = createMulberry32(SEED_CONFIG.randomSeed);

    expect([first(), first(), first()]).toEqual([second(), second(), second()]);
  });

  it('creates different sequences for different seeds', () => {
    const first = createMulberry32(SEED_CONFIG.randomSeed);
    const second = createMulberry32(SEED_CONFIG.randomSeed + 1);

    expect(first()).not.toBe(second());
  });

  it('uses the fixed reference date by default', () => {
    expect(getSeedReferenceDate({}).toISOString()).toBe('2026-11-29T12:00:00.000Z');
  });

  it('rejects malformed reference dates', () => {
    expect(() =>
      getSeedReferenceDate({ SEED_REFERENCE_DATE: '29-11-2026' })
    ).toThrow(/YYYY-MM-DD/);
  });
});

describe('database seed environment safety', () => {
  it('allows an explicitly confirmed development seed', () => {
    expect(() =>
      validateSeedEnvironment(
        { NODE_ENV: 'development', SEED_ALLOW_RESET: 'true' },
        []
      )
    ).not.toThrow();
  });

  it('blocks unconfirmed resets', () => {
    expect(() =>
      validateSeedEnvironment({ NODE_ENV: 'development', SEED_ALLOW_RESET: 'false' }, [])
    ).toThrow(/explicit confirmation/i);
  });

  it('accepts the explicit command-line reset flag', () => {
    expect(() =>
      validateSeedEnvironment({ NODE_ENV: 'test' }, ['--allow-reset'])
    ).not.toThrow();
  });

  it('blocks NODE_ENV=production', () => {
    expect(() =>
      validateSeedEnvironment(
        { NODE_ENV: 'production', SEED_ALLOW_RESET: 'true' },
        ['--allow-reset']
      )
    ).toThrow(/blocked in production/i);
  });

  it('blocks SEED_ENV=production', () => {
    expect(() =>
      validateSeedEnvironment(
        { SEED_ENV: 'prod', SEED_ALLOW_RESET: 'true' },
        ['--allow-reset']
      )
    ).toThrow(/blocked in production/i);
  });
});
