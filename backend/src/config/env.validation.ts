import { apiPrefix, corsOrigins, trustProxyHops } from '../security/http-config';

const VALID_QUESTION_SOURCES = new Set(['BANK', 'AI']);

export function validateEnvironment(config: Record<string, unknown>) {
  const nodeEnv = String(config.NODE_ENV ?? 'development');
  const isProduction = nodeEnv === 'production';

  const requiredVars = ['DATABASE_URL', 'JWT_SECRET'];
  const missing: string[] = [];

  for (const varName of requiredVars) {
    const val = config[varName];
    if (typeof val !== 'string' || val.trim() === '') {
      missing.push(varName);
    }
  }

  if (missing.length > 0 && isProduction) {
    throw new Error(`Missing required environment configuration: ${missing.join(', ')}.`);
  }

  const jwtSecret = typeof config.JWT_SECRET === 'string' ? config.JWT_SECRET.trim() : '';
  if (isProduction) {
    const weakSecrets = new Set([
      'default_secret_key_change_in_production',
      'defaultSecret',
      'secret',
      'changeme',
    ]);
    if (weakSecrets.has(jwtSecret) || jwtSecret.length < 16) {
      throw new Error('JWT_SECRET must be a strong secret (at least 16 characters) in production.');
    }
  }

  const portRaw = config.PORT;
  if (portRaw !== undefined && String(portRaw).trim() !== '') {
    const port = Number(portRaw);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be a whole number between 1 and 65535.');
    }
  }

  trustProxyHops(config.TRUST_PROXY_HOPS as string | undefined);
  apiPrefix(config.API_PREFIX as string | undefined);
  if (config.CORS_ORIGINS || config.FRONTEND_URL) {
    corsOrigins(config.CORS_ORIGINS as string | undefined, config.FRONTEND_URL as string | undefined);
  }

  const questionSource = String(config.QUESTION_SOURCE ?? 'BANK').toUpperCase();
  if (!VALID_QUESTION_SOURCES.has(questionSource)) {
    throw new Error('QUESTION_SOURCE must be either BANK or AI.');
  }

  return config;
}
