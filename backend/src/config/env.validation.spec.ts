import { validateEnvironment } from './env.validation';

describe('validateEnvironment', () => {
  const validProd = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://user:pass@host:5432/db',
    JWT_SECRET: 'a-very-strong-random-jwt-secret-value-1234',
    PORT: '3001',
    TRUST_PROXY_HOPS: '1',
    API_PREFIX: 'api',
    CORS_ORIGINS: 'https://app.example.org',
    QUESTION_SOURCE: 'BANK',
  };

  it('accepts a valid production environment', () => {
    expect(validateEnvironment({ ...validProd })).toEqual(validProd);
  });

  it('allows missing DATABASE_URL and JWT_SECRET outside production (tests/local)', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'test' })).not.toThrow();
  });

  it('rejects missing required variables and weak secrets in production', () => {
    expect(() => validateEnvironment({ ...validProd, DATABASE_URL: '' })).toThrow(/DATABASE_URL/);
    expect(() => validateEnvironment({ ...validProd, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
    expect(() =>
      validateEnvironment({ ...validProd, JWT_SECRET: 'default_secret_key_change_in_production' }),
    ).toThrow(/JWT_SECRET/);
  });

  it('rejects invalid PORT, TRUST_PROXY_HOPS, API_PREFIX, wildcard CORS, and QUESTION_SOURCE', () => {
    expect(() => validateEnvironment({ ...validProd, PORT: '70000' })).toThrow(/PORT/);
    expect(() => validateEnvironment({ ...validProd, TRUST_PROXY_HOPS: '9' })).toThrow(/TRUST_PROXY_HOPS/);
    expect(() => validateEnvironment({ ...validProd, API_PREFIX: 'a/b' })).toThrow(/API_PREFIX/);
    expect(() => validateEnvironment({ ...validProd, CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
    expect(() => validateEnvironment({ ...validProd, QUESTION_SOURCE: 'RANDOM' })).toThrow(/QUESTION_SOURCE/);
  });
});
