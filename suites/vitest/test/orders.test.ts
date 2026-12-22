import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.ts';
import { charge } from '../src/payments.ts';
import { pool, resetDb, seedProducts } from './helpers/db.ts';

vi.mock('../src/payments.ts');

const mockedCharge = vi.mocked(charge);
let userId: number;

beforeAll(() => {
  // The payment provider is mocked; any real network call is a test bug.
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network disabled in tests'));
});

beforeEach(async () => {
  await resetDb();
  mockedCharge.mockReset();
  mockedCharge.mockResolvedValue({ id: 'ch_123', status: 'succeeded' });
  await seedProducts([
    { sku: 'mug', name: 'Mug', priceCents: 1200 },
    { sku: 'tee', name: 'T-shirt', priceCents: 2500 },
  ]);
  const { rows } = await pool.query(
    "INSERT INTO users (email, name) VALUES ('ada@example.com', 'Ada') RETURNING id",
  );
  userId = rows[0].id;
});

// #region guard
afterAll(() => {
  expect(globalThis.fetch).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
// #endregion

async function orderCount(): Promise<number> {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM orders');
  return rows[0].n;
}

describe('POST /orders', () => {
  it('charges the total and records the order', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        userId,
        items: [
          { sku: 'mug', qty: 2 },
          { sku: 'tee', qty: 1 },
        ],
        paymentToken: 'tok_visa',
        requestId: 'req-1',
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), totalCents: 4900 });

    expect(mockedCharge).toHaveBeenCalledTimes(1);
    expect(mockedCharge).toHaveBeenCalledWith({
      amountCents: 4900,
      token: 'tok_visa',
      idempotencyKey: 'order-req-1',
    });

    const { rows } = await pool.query('SELECT id, user_id, total_cents, charge_id FROM orders');
    expect(rows).toEqual([{ id: res.body.id, user_id: userId, total_cents: 4900, charge_id: 'ch_123' }]);
  });

  it('uses the same idempotency key when a request is retried', async () => {
    const body = { userId, items: [{ sku: 'mug', qty: 1 }], paymentToken: 'tok_visa', requestId: 'req-7' };

    await request(app).post('/orders').send(body).expect(201);
    await request(app).post('/orders').send(body).expect(201);

    expect(mockedCharge.mock.calls.map(([input]) => input.idempotencyKey)).toEqual([
      'order-req-7',
      'order-req-7',
    ]);
  });

  it.each([
    ['no body', undefined],
    ['missing items', { paymentToken: 'tok_visa' }],
    ['items not an array', { items: { sku: 'mug', qty: 1 }, paymentToken: 'tok_visa' }],
    ['empty items', { items: [], paymentToken: 'tok_visa' }],
    ['missing paymentToken', { items: [{ sku: 'mug', qty: 1 }] }],
    ['non-string paymentToken', { items: [{ sku: 'mug', qty: 1 }], paymentToken: 123 }],
  ])('rejects %s with 400 without charging', async (_label, body) => {
    const res = await request(app)
      .post('/orders')
      .send(body && { userId, requestId: 'req-1', ...body });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'items and paymentToken are required' });
    expect(mockedCharge).not.toHaveBeenCalled();
    expect(await orderCount()).toBe(0);
  });

  it('rejects an unknown sku with 400 without charging', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        userId,
        items: [
          { sku: 'mug', qty: 1 },
          { sku: 'nope', qty: 1 },
        ],
        paymentToken: 'tok_visa',
        requestId: 'req-1',
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'unknown sku' });
    expect(mockedCharge).not.toHaveBeenCalled();
    expect(await orderCount()).toBe(0);
  });

  it('returns 402 and records nothing when the payment is declined', async () => {
    mockedCharge.mockResolvedValueOnce({ id: 'ch_declined', status: 'declined' });

    const res = await request(app)
      .post('/orders')
      .send({ userId, items: [{ sku: 'tee', qty: 1 }], paymentToken: 'tok_declined', requestId: 'req-1' });

    expect(res.status).toBe(402);
    expect(res.body).toEqual({ error: 'payment declined' });
    expect(mockedCharge).toHaveBeenCalledTimes(1);
    expect(await orderCount()).toBe(0);
  });

  it('returns 500 and records nothing when the payment provider errors', async () => {
    mockedCharge.mockRejectedValueOnce(new Error('payments 503'));

    const res = await request(app)
      .post('/orders')
      .send({ userId, items: [{ sku: 'tee', qty: 1 }], paymentToken: 'tok_visa', requestId: 'req-1' });

    expect(res.status).toBe(500);
    expect(await orderCount()).toBe(0);
  });
});
