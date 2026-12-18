export type ScriptEnvironment = 'development' | 'test' | 'production' | 'unknown';
export type ScriptEnvironmentMap = Readonly<Record<string, string | undefined>>;

export function getScriptEnvironment(env: ScriptEnvironmentMap = process.env): ScriptEnvironment {
  const value = (env.SCRIPT_ENVIRONMENT || env.NODE_ENV || 'unknown').trim().toLowerCase();
  if (value === 'development' || value === 'dev') return 'development';
  if (value === 'test' || value === 'testing') return 'test';
  if (value === 'production' || value === 'prod') return 'production';
  return 'unknown';
}

export function describeDatabaseTarget(uri: string | undefined): string {
  if (!uri) return 'unset';
  try {
    const url = new URL(uri);
    return `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}${url.pathname}`;
  } catch {
    return 'invalid or non-URL MongoDB target';
  }
}

export function requireDevelopmentSeed(env: ScriptEnvironmentMap = process.env): void {
  const environment = getScriptEnvironment(env);
  if (environment !== 'development') {
    throw new Error(
      `Refusing development seed in "${environment}" environment. Set NODE_ENV=development and ALLOW_DEVELOPMENT_SEEDS=true.`
    );
  }
  if (env.ALLOW_DEVELOPMENT_SEEDS !== 'true') {
    throw new Error('Refusing development seed: ALLOW_DEVELOPMENT_SEEDS=true is required.');
  }
}

export function requireWriteConfirmation(
  operation: string,
  confirmation: string,
  env: ScriptEnvironmentMap = process.env,
): void {
  if (getScriptEnvironment(env) === 'development') return;

  const confirmed =
    (process.argv?.includes('--confirm-write') ?? false) ||
    env.SCRIPT_CONFIRM_WRITE === 'true';

  if (!confirmed) {
    throw new Error(
      `Refusing ${operation} in "${getScriptEnvironment(env)}" environment without explicit confirmation. ` +
      `Use --confirm-write or set SCRIPT_CONFIRM_WRITE=true.`
    );
  }

  if (env.MONGODB_URI) {
    console.warn(`Confirmed ${operation} target: ${describeDatabaseTarget(env.MONGODB_URI)} (${confirmation})`);
  }
}
