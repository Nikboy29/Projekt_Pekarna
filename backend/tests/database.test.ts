import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, getDatabase, openDatabase, pingDatabase } from '../src/database/connection';

describe('SQLite povezava', () => {
  afterEach(() => {
    closeDatabase();
  });

  it('odpre SQLite bazo v pomnilniku in uspešno izvede ping', () => {
    const db = openDatabase(':memory:');

    expect(getDatabase()).toBe(db);
    expect(pingDatabase(db)).toEqual({
      connected: true,
      message: 'Povezava s SQLite bazo deluje.',
    });
  });

  it('ustvari imenik in datotečno SQLite bazo ter omogoči tuje ključe', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pekarna-db-test-'));
    const dbPath = path.join(tempDir, 'podmapa', 'test.db');

    try {
      const db = openDatabase(dbPath);
      expect(fs.existsSync(dbPath)).toBe(true);

      const pragma = db.prepare('PRAGMA foreign_keys').get() as { foreign_keys?: number };
      expect(pragma.foreign_keys).toBe(1);
      expect(pingDatabase(db).connected).toBe(true);

      closeDatabase();
      expect(getDatabase()).toBeNull();
    } finally {
      closeDatabase();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('vrne connected=false, kadar povezava ni vzpostavljena', () => {
    const result = pingDatabase(null);

    expect(result.connected).toBe(false);
    expect(result.message).toContain('ni vzpostavljena');
  });
});
