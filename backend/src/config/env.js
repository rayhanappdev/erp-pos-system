'use strict';

/** Centralised environment configuration with safe development defaults. */
const env = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  authSecret: process.env.AUTH_SECRET || 'erp-pos-dev-secret-change-in-production',
  tokenTtlHours: Number(process.env.TOKEN_TTL_HOURS) || 12,
  nodeEnv: process.env.NODE_ENV || 'development',
};

module.exports = env;
