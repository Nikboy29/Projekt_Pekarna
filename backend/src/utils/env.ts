import path from 'node:path';
import dotenv from 'dotenv';

// Naloži okoljske spremenljivke iz korenskega .env ali backend/.env (če obstajata).
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface AppEnv {
  nodeEnv: string;
  port: number;
  host: string;
  databasePath: string;
  corsOrigins: string[];
}

function parsePort(rawPort: string | undefined): number {
  const parsed = Number.parseInt(rawPort ?? '3001', 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 65535) {
    return 3001;
  }
  return parsed;
}

function parseCorsOrigins(rawOrigins: string | undefined): string[] {
  const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  if (!rawOrigins || rawOrigins.trim() === '') {
    return defaultOrigins;
  }
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function getEnv(): AppEnv {
  const rawDbPath = process.env.DATABASE_PATH?.trim() || './data/pekarna.db';
  const databasePath =
    rawDbPath === ':memory:' ? rawDbPath : path.resolve(__dirname, '../..', rawDbPath);

  return {
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    port: parsePort(process.env.PORT),
    host: process.env.HOST?.trim() || '127.0.0.1',
    databasePath,
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  };
}
