import request from 'supertest';
import { createApp } from '../src/app';
import { closeDatabase, openDatabase } from '../src/database/connection';
import type { ErrorResponse, HealthResponse } from '../src/types/api';

describe('Express strežnik in GET /api/health', () => {
  afterEach(() => {
    closeDatabase();
  });

  it('vrne 200 in status ok, ko je SQLite baza povezana', async () => {
    const db = openDatabase(':memory:');
    const app = createApp({ environment: 'test', database: db });

    const response = await request(app).get('/api/health');
    const body = response.body as HealthResponse;

    expect(response.status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.service).toBe('pekarna-brglez-backend');
    expect(body.environment).toBe('test');
    expect(body.database.status).toBe('connected');
    expect(body.database.engine).toBe('sqlite');
    expect(typeof body.timestamp).toBe('string');
    expect(typeof body.uptimeSeconds).toBe('number');
  });

  it('vrne 503, ko povezava s SQLite bazo ni vzpostavljena', async () => {
    const app = createApp({ environment: 'test', database: null });

    const response = await request(app).get('/api/health');
    const body = response.body as HealthResponse;

    expect(response.status).toBe(503);
    expect(body.status).toBe('error');
    expect(body.database.status).toBe('disconnected');
  });

  it('vrne 404 v obliki JSON za neobstoječo pot', async () => {
    const db = openDatabase(':memory:');
    const app = createApp({ environment: 'test', database: db });

    const response = await request(app).get('/api/ne-obstaja');
    const body = response.body as ErrorResponse;

    expect(response.status).toBe(404);
    expect(body.error).toBe('NOT_FOUND');
    expect(body.message).toContain('/api/ne-obstaja');
  });
});
