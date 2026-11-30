export function validateSeedEnvironment(
  env: Readonly<Record<string, string | undefined>>,
  args: readonly string[] = []
): void {
  const seedEnvironment = (env.SEED_ENV || env.NODE_ENV || 'development').toLowerCase();
  const explicitReset =
    args.includes('--allow-reset') ||
    env.SEED_ALLOW_RESET?.toLowerCase() === 'true';

  if (seedEnvironment === 'production' || seedEnvironment === 'prod') {
    throw new Error(
      'Database seeding is blocked in production environments. Use a development or test database.'
    );
  }

  if (!explicitReset) {
    throw new Error(
      'Seed reset requires explicit confirmation: use --allow-reset or SEED_ALLOW_RESET=true.'
    );
  }
}
