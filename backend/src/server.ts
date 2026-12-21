import type { Server } from 'node:http';
import type { Express } from 'express';
import { createApp } from './app';
import { closeDatabase, openDatabase } from './database/connection';
import { getEnv } from './utils/env';

export interface StartedServer {
  app: Express;
  server: Server;
}

export function startServer(): StartedServer {
  const env = getEnv();

  try {
    openDatabase(env.databasePath);
    console.log(`SQLite baza pripravljena: ${env.databasePath}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Neznana napaka.';
    console.error(`Napaka pri odpiranju SQLite baze: ${message}`);
  }

  const app = createApp({
    environment: env.nodeEnv,
    corsOrigins: env.corsOrigins,
    staticDir: env.serveStatic ? env.staticDir : undefined,
  });

  const onListening = () => {
    const addressLabel = env.host ? `${env.host}:${env.port}` : `vratih ${env.port}`;
    console.log(`Pekarna Brglez strežnik (${env.nodeEnv}) teče na ${addressLabel}`);
  };

  // Brez izrecnega HOST v produkciji, da je poslušanje združljivo s cPanel Phusion Passenger.
  const server = env.host
    ? app.listen(env.port, env.host, onListening)
    : app.listen(env.port, onListening);

  const shutdown = (signal: string): void => {
    console.log(`Prejet signal ${signal}, zapiram strežnik...`);
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return { app, server };
}

if (require.main === module) {
  startServer();
}
