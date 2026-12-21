import type { Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { buildHealthStatus } from '../services/healthService';

export interface HealthControllerOptions {
  environment: string;
  database?: DatabaseSync | null;
}

export function createHealthController(options: HealthControllerOptions) {
  return function getHealth(_req: Request, res: Response): void {
    const health = buildHealthStatus({
      environment: options.environment,
      database: options.database,
    });

    const statusCode = health.status === 'ok' ? 200 : 503;
    res.status(statusCode).json(health);
  };
}
