import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requireE2EEnvironment } from './e2e/support/e2e-config';

const variableNames = [
  'PLAYWRIGHT_CLERK_EMAIL',
  'PLAYWRIGHT_MONGODB_URI',
] as const;

type E2EVariable = (typeof variableNames)[number];

function withE2EEnvironment(
  values: Partial<Record<E2EVariable, string>>,
  run: () => void,
): void {
  const previous = new Map<E2EVariable, string | undefined>(
    variableNames.map((name) => [name, process.env[name]]),
  );

  for (const name of variableNames) {
    const value = values[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }

  try {
    run();
  } finally {
    for (const name of variableNames) {
      const value = previous.get(name);
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

test('authenticated E2E requires a dedicated Clerk user and MongoDB URI', () => {
  withE2EEnvironment({}, () => {
    assert.throws(
      () => requireE2EEnvironment(),
      /PLAYWRIGHT_CLERK_EMAIL, PLAYWRIGHT_MONGODB_URI/,
    );
  });
});

test('authenticated E2E accepts only the dedicated test database', () => {
  withE2EEnvironment(
    {
      PLAYWRIGHT_CLERK_EMAIL: 'e2e@example.test',
      PLAYWRIGHT_MONGODB_URI: 'mongodb://localhost/sungurasmart_e2e',
    },
    () => {
      assert.equal(requireE2EEnvironment().mongoUri, 'mongodb://localhost/sungurasmart_e2e');
      process.env.PLAYWRIGHT_MONGODB_URI = 'mongodb://localhost/sungurasmart';
      assert.throws(() => requireE2EEnvironment(), /must target the dedicated/);
    },
  );
});
