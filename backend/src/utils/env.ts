import path from 'node:path';
import dotenv from 'dotenv';

// Naloži okoljske spremenljivke iz korenskega .env ali backend/.env (če obstajata).
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface AppEnv {
  nodeEnv: string;
  port: number;
  host: string | undefined;
  databasePath: string;
  corsOrigins: string[];
  serveStatic: boolean;
  staticDir: string;
}

function parsePort(rawPort: string | undefined): number {
  const parsed = Number.parseInt(rawPort ?? '3001', 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 65535) {
    return 3001;
  }
  return parsed;
}

function parseCorsOrigins(rawOrigins: string | undefined, nodeEnv: string): string[] {
  if (rawOrigins && rawOrigins.trim() !== '') {
    return rawOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
  }

  // V produkciji aplikacija deluje na isti domeni (brez odvisnosti od localhost).
  if (nodeEnv === 'production') {
    return [];
  }

  return ['http://localhost:5173', 'http://127.0.0.1:5173'];
}

function resolveDatabasePath(rawDbPath: string | undefined): string {
  const trimmed = rawDbPath?.trim() || './data/pekarna.db';
  if (trimmed === ':memory:' || path.isAbsolute(trimmed)) {
    return trimmed;
  }
  return path.resolve(__dirname, '../..', trimmed);
}

export function getEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const rawHost = process.env.HOST?.trim();
  const host =
    rawHost && rawHost.length > 0 ? rawHost : nodeEnv === 'production' ? undefined : '127.0.0.1';
  const rawServeStatic = process.env.SERVE_STATIC?.trim().toLowerCase();
  const serveStatic = rawServeStatic ? rawServeStatic === 'true' : nodeEnv === 'production';

  return {
    nodeEnv,
    port: parsePort(process.env.PORT),
    host,
    databasePath: resolveDatabasePath(process.env.DATABASE_PATH),
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN, nodeEnv),
    serveStatic,
    staticDir: path.resolve(__dirname, '../../../frontend/dist'),
  };
}
