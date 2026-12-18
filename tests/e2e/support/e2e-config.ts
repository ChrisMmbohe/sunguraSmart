import { URL } from 'node:url';

export const E2E_DATABASE_NAME = 'sungurasmart_e2e';

export interface E2EEnvironment {
  email: string;
  mongoUri: string;
}

export function requireE2EEnvironment(): E2EEnvironment {
  const required = [
    'PLAYWRIGHT_CLERK_EMAIL',
    'PLAYWRIGHT_MONGODB_URI',
  ] as const;
  const missing = required.filter((name) => !process.env[name]);

  if (missing.length > 0) {
    throw new Error(
      `Authenticated E2E requires ${missing.join(', ')}. See reports/qa/SS-4.3-STAGE-2A-AUTHENTICATION-IMPLEMENTATION.md.`,
    );
  }

  const mongoUri = process.env.PLAYWRIGHT_MONGODB_URI!;
  let databaseName: string;
  try {
    databaseName = decodeURIComponent(new URL(mongoUri).pathname.slice(1).split('/')[0] ?? '');
  } catch {
    throw new Error('PLAYWRIGHT_MONGODB_URI must be a valid MongoDB connection URI.');
  }

  if (databaseName !== E2E_DATABASE_NAME) {
    throw new Error(
      `PLAYWRIGHT_MONGODB_URI must target the dedicated "${E2E_DATABASE_NAME}" database.`,
    );
  }

  return {
    email: process.env.PLAYWRIGHT_CLERK_EMAIL!,
    mongoUri,
  };
}
