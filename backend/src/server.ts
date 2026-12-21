import { createApp } from './app';
import { closeDatabase, openDatabase } from './database/connection';
import { getEnv } from './utils/env';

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
});

const server = app.listen(env.port, env.host, () => {
  console.log(`Pekarna Brglez backend teče na http://${env.host}:${env.port}`);
});

function shutdown(signal: string): void {
  console.log(`Prejet signal ${signal}, zapiram strežnik...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
