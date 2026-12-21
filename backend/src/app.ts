import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHealthRouter } from './routes/healthRoutes';

export interface CreateAppOptions {
  environment?: string;
  corsOrigins?: string[];
  database?: DatabaseSync | null;
  staticDir?: string;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const environment = options.environment ?? 'development';
  const corsOrigins = options.corsOrigins ?? [];

  app.disable('x-powered-by');

  // CORS omogočimo le za izrecno nastavljene izvore (v produkciji na isti domeni ni potreben).
  if (corsOrigins.length > 0) {
    app.use(
      cors({
        origin: corsOrigins,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      }),
    );
  }

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createHealthRouter({ environment, database: options.database }));

  // V produkciji Express servira zgrajen React frontend in SPA poti na isti domeni.
  if (options.staticDir) {
    const resolvedStaticDir = path.resolve(options.staticDir);
    const indexHtmlPath = path.join(resolvedStaticDir, 'index.html');

    if (fs.existsSync(indexHtmlPath)) {
      app.use(express.static(resolvedStaticDir));
      app.get('/{*splat}', (req, res, next) => {
        if (req.path === '/api' || req.path.startsWith('/api/')) {
          next();
          return;
        }
        // { root } prepreči, da bi Express blokiral poti s skrito nadmapo (npr. .gemini).
        res.sendFile('index.html', { root: resolvedStaticDir });
      });
    }
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
