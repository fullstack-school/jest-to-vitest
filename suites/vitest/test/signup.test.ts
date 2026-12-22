import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.ts';
import { sendWelcome } from '../src/mailer.ts';
import { pool, resetDb } from './helpers/db.ts';
import { outbox } from './helpers/mail.ts';

// Keep the real sendWelcome (so mail reaches the nodemailer mock) but make it a spy,
// so one test can make the welcome email fail.
vi.mock('../src/mailer.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/mailer.ts')>();
  return { ...actual, sendWelcome: vi.fn(actual.sendWelcome) };
});

const mockedSendWelcome = vi.mocked(sendWelcome);

beforeEach(async () => {
  await resetDb();
  outbox.length = 0;
  mockedSendWelcome.mockClear();
});

describe('POST /signup', () => {
  it('creates the user, lowercases the email and sends a welcome email', async () => {
    const res = await request(app).post('/signup').send({ email: 'Ada@Example.com', name: 'Ada' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), email: 'ada@example.com' });

    const { rows } = await pool.query('SELECT id, email, name FROM users');
    expect(rows).toEqual([{ id: res.body.id, email: 'ada@example.com', name: 'Ada' }]);

    expect(outbox).toEqual([
      {
        from: 'hello@shop.test',
        to: 'ada@example.com',
        subject: 'Welcome, Ada',
        text: 'Hi Ada, your account is ready.',
      },
    ]);
  });

  it.each([
    ['no body', undefined],
    ['missing email', { name: 'Ada' }],
    ['email without @', { email: 'ada.example.com', name: 'Ada' }],
    ['non-string email', { email: 42, name: 'Ada' }],
    ['missing name', { email: 'ada@example.com' }],
    ['empty name', { email: 'ada@example.com', name: '' }],
    ['non-string name', { email: 'ada@example.com', name: ['Ada'] }],
  ])('rejects %s with 400 and creates nothing', async (_label, body) => {
    const res = await request(app).post('/signup').send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'email and name are required' });
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
    expect(rows[0].n).toBe(0);
    expect(outbox).toHaveLength(0);
  });

  it('rejects an email that is already registered, ignoring case, with 409', async () => {
    await request(app).post('/signup').send({ email: 'ada@example.com', name: 'Ada' }).expect(201);
    outbox.length = 0;

    const res = await request(app).post('/signup').send({ email: 'ADA@example.com', name: 'Imposter' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'email already registered' });
    const { rows } = await pool.query('SELECT name FROM users');
    expect(rows).toEqual([{ name: 'Ada' }]);
    expect(outbox).toHaveLength(0);
  });

  it('still creates the account when the welcome email fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockedSendWelcome.mockRejectedValueOnce(
      Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }),
    );

    const res = await request(app).post('/signup').send({ email: 'ada@example.com', name: 'Ada' });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('ada@example.com');
    const { rows } = await pool.query('SELECT email FROM users');
    expect(rows).toEqual([{ email: 'ada@example.com' }]);
    expect(error).toHaveBeenCalledWith('welcome email failed', 'ECONNREFUSED');
    expect(outbox).toHaveLength(0);
    error.mockRestore();
  });
});
