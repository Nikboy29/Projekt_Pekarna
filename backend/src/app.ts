import cors from 'cors';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHealthRouter } from './routes/healthRoutes';

export interface CreateAppOptions {
  environment?: string;
  corsOrigins?: string[];
  database?: DatabaseSync | null;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const environment = options.environment ?? 'development';
  const corsOrigins = options.corsOrigins ?? ['http://localhost:5173', 'http://127.0.0.1:5173'];

  app.disable('x-powered-by');

  app.use(
    cors({
      origin: corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createHealthRouter({ environment, database: options.database }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
