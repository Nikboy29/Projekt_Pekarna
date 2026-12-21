import type { DatabaseSync } from 'node:sqlite';
import { getDatabase, pingDatabase } from '../database/connection';
import type { HealthResponse } from '../types/api';

export interface HealthServiceOptions {
  environment: string;
  database?: DatabaseSync | null;
}

export function buildHealthStatus(options: HealthServiceOptions): HealthResponse {
  const dbToCheck = options.database === undefined ? getDatabase() : options.database;
  const dbCheck = pingDatabase(dbToCheck);

  return {
    status: dbCheck.connected ? 'ok' : 'error',
    service: 'pekarna-brglez-backend',
    environment: options.environment,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: dbCheck.connected ? 'connected' : 'disconnected',
      engine: 'sqlite',
      message: dbCheck.message,
    },
  };
}
