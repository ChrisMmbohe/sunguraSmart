import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  describeDatabaseTarget,
  getScriptEnvironment,
  requireDevelopmentSeed,
  requireWriteConfirmation,
} from '../scripts/script-safety';

test('script environment accepts only explicit environment modes', () => {
  assert.equal(getScriptEnvironment({ NODE_ENV: 'production' }), 'production');
  assert.equal(getScriptEnvironment({ SCRIPT_ENVIRONMENT: 'development' }), 'development');
  assert.equal(getScriptEnvironment({}), 'unknown');
});

test('development seed requires development mode and explicit opt-in', () => {
  assert.throws(
    () => requireDevelopmentSeed({ NODE_ENV: 'production', ALLOW_DEVELOPMENT_SEEDS: 'true' }),
    /Refusing development seed/
  );
  assert.throws(
    () => requireDevelopmentSeed({ NODE_ENV: 'development' }),
    /ALLOW_DEVELOPMENT_SEEDS=true/
  );
  assert.doesNotThrow(
    () => requireDevelopmentSeed({
      NODE_ENV: 'development',
      ALLOW_DEVELOPMENT_SEEDS: 'true',
    })
  );
});

test('write confirmation is mandatory outside development', () => {
  assert.throws(
    () => requireWriteConfirmation('backfill', 'all tenants', { NODE_ENV: 'production' }),
    /explicit confirmation/
  );
  assert.doesNotThrow(
    () => requireWriteConfirmation(
      'backfill',
      'all tenants',
      { NODE_ENV: 'production', SCRIPT_CONFIRM_WRITE: 'true', MONGODB_URI: 'mongodb://localhost/sungura' }
    )
  );
});

test('database target description does not expose credentials', () => {
  const target = describeDatabaseTarget(
    'mongodb://secret-user:secret-password@db.example.com:27017/sungurasmart'
  );
  assert.equal(target, 'mongodb://db.example.com:27017/sungurasmart');
  assert.doesNotMatch(target, /secret-/);
});
