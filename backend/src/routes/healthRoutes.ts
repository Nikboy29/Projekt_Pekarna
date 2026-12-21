import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createHealthController } from '../controllers/healthController';

export interface HealthRouterOptions {
  environment: string;
  database?: DatabaseSync | null;
}

export function createHealthRouter(options: HealthRouterOptions): Router {
  const router = Router();
  const getHealth = createHealthController(options);

  router.get('/health', getHealth);

  return router;
}
