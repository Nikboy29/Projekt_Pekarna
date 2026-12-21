import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app';
import { closeDatabase, openDatabase } from '../src/database/connection';

describe('Produkcijsko serviranje frontenda (SPA) in same-origin', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pekarna-static-test-'));
    fs.writeFileSync(
      path.join(tempDir, 'index.html'),
      '<!doctype html><html><body><h1>Pekarna Brglez</h1></body></html>',
      'utf8',
    );
  });

  afterEach(() => {
    closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('servira index.html na korenski poti in SPA poteh ter ohrani /api/health', async () => {
    const db = openDatabase(':memory:');
    const app = createApp({
      environment: 'production',
      corsOrigins: [],
      database: db,
      staticDir: tempDir,
    });

    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.text).toContain('Pekarna Brglez');
    expect(rootRes.headers['access-control-allow-origin']).toBeUndefined();

    const spaRes = await request(app).get('/ponudba');
    expect(spaRes.status).toBe(200);
    expect(spaRes.text).toContain('Pekarna Brglez');

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');
  });

  it('še vedno vrača JSON 404 za neobstoječe /api poti', async () => {
    const db = openDatabase(':memory:');
    const app = createApp({
      environment: 'production',
      corsOrigins: [],
      database: db,
      staticDir: tempDir,
    });

    const res = await request(app).get('/api/ne-obstaja');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
