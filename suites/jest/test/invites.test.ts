import request from 'supertest';
import { app } from '../src/app.ts';
import { INVITE_TTL_MS, isExpired, newInvite } from '../src/invites.ts';
import { pool, resetDb } from './helpers/db.ts';

const START = new Date('2026-01-15T12:00:00.000Z');

beforeEach(async () => {
  await resetDb();
  // Fake only the clock: pg and supertest still need real timers and I/O to make progress.
  jest.useFakeTimers({
    now: START,
    doNotFake: [
      'hrtime',
      'nextTick',
      'performance',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'setImmediate',
      'clearImmediate',
      'setInterval',
      'clearInterval',
      'setTimeout',
      'clearTimeout',
    ],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

async function createInvite(email = 'bob@example.com'): Promise<string> {
  const res = await request(app).post('/invites').send({ email }).expect(201);
  return res.body.token;
}

describe('invites module', () => {
  it('creates a random token that expires after the TTL', () => {
    const a = newInvite();
    const b = newInvite();
    expect(a.token).toMatch(/^[0-9a-f]{32}$/);
    expect(a.token).not.toBe(b.token);
    expect(a.expiresAt).toEqual(new Date(START.getTime() + INVITE_TTL_MS));
  });

  it('is expired from the expiry instant onwards', () => {
    const expiresAt = new Date(START.getTime() + 1000);
    expect(isExpired(expiresAt)).toBe(false);
    jest.advanceTimersByTime(999);
    expect(isExpired(expiresAt)).toBe(false);
    jest.advanceTimersByTime(1);
    expect(isExpired(expiresAt)).toBe(true);
  });
});

describe('POST /invites', () => {
  it('stores an invite that expires 24 hours from now', async () => {
    const res = await request(app).post('/invites').send({ email: 'bob@example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      token: expect.stringMatching(/^[0-9a-f]{32}$/),
      expiresAt: '2026-01-16T12:00:00.000Z',
    });
    const { rows } = await pool.query('SELECT token, email, expires_at, accepted_at FROM invites');
    expect(rows).toEqual([
      {
        token: res.body.token,
        email: 'bob@example.com',
        expires_at: new Date('2026-01-16T12:00:00.000Z'),
        accepted_at: null,
      },
    ]);
  });

  it.each([
    ['no body', undefined],
    ['missing email', {}],
    ['email without @', { email: 'bob.example.com' }],
    ['non-string email', { email: ['bob@example.com'] }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/invites').send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'email is required' });
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM invites');
    expect(rows[0].n).toBe(0);
  });
});

describe('POST /invites/:token/accept', () => {
  it('accepts a fresh invite', async () => {
    const token = await createInvite();

    const res = await request(app).post(`/invites/${token}/accept`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ accepted: true });
    const { rows } = await pool.query('SELECT accepted_at FROM invites WHERE token = $1', [token]);
    expect(rows[0].accepted_at).toBeInstanceOf(Date);
  });

  it('accepts an invite just before it expires', async () => {
    const token = await createInvite();
    jest.advanceTimersByTime(INVITE_TTL_MS - 1);

    await request(app).post(`/invites/${token}/accept`).expect(200);
  });

  it('rejects an invite once 24 hours have passed with 410', async () => {
    const token = await createInvite();
    jest.advanceTimersByTime(INVITE_TTL_MS);

    const res = await request(app).post(`/invites/${token}/accept`);

    expect(res.status).toBe(410);
    expect(res.body).toEqual({ error: 'invite expired' });
    const { rows } = await pool.query('SELECT accepted_at FROM invites WHERE token = $1', [token]);
    expect(rows[0].accepted_at).toBeNull();
  });

  it('returns 404 for an unknown token', async () => {
    const res = await request(app).post('/invites/does-not-exist/accept');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'no such invite' });
  });

  it('rejects a second accept of the same invite with 409', async () => {
    const token = await createInvite();
    await request(app).post(`/invites/${token}/accept`).expect(200);

    const res = await request(app).post(`/invites/${token}/accept`);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'invite already used' });
  });

  it('lets only one of two concurrent accepts succeed', async () => {
    const token = await createInvite();

    const results = await Promise.all([
      request(app).post(`/invites/${token}/accept`),
      request(app).post(`/invites/${token}/accept`),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});
