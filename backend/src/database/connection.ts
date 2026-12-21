import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let activeDatabase: DatabaseSync | null = null;
let activeDatabasePath: string | null = null;

/**
 * Vzpostavi povezavo s SQLite bazo prek vgrajenega modula node:sqlite.
 * V prvi fazi še ne ustvarja poslovnih tabel; pripravi le varno povezavo.
 */
export function openDatabase(databasePath: string): DatabaseSync {
  if (databasePath !== ':memory:') {
    const directory = path.dirname(databasePath);
    fs.mkdirSync(directory, { recursive: true });
  }

  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys = ON;');

  // WAL način izboljša sočasno branje in pisanje pri datotečnih bazah.
  if (databasePath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  activeDatabase = db;
  activeDatabasePath = databasePath;
  return db;
}

export function getDatabase(): DatabaseSync | null {
  return activeDatabase;
}

export function getDatabasePath(): string | null {
  return activeDatabasePath;
}

/**
 * Preveri, ali je povezava s SQLite bazo aktivna in odzivna.
 */
export function pingDatabase(db: DatabaseSync | null = activeDatabase): {
  connected: boolean;
  message: string;
} {
  if (!db) {
    return {
      connected: false,
      message: 'Povezava s podatkovno bazo ni vzpostavljena.',
    };
  }

  try {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
    if (row?.ok === 1) {
      return {
        connected: true,
        message: 'Povezava s SQLite bazo deluje.',
      };
    }
    return {
      connected: false,
      message: 'SQLite baza ni vrnila pričakovanega odgovora.',
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Neznana napaka baze.';
    return {
      connected: false,
      message: `Napaka pri povezavi s SQLite bazo: ${reason}`,
    };
  }
}

export function closeDatabase(): void {
  if (activeDatabase) {
    activeDatabase.close();
    activeDatabase = null;
    activeDatabasePath = null;
  }
}
