import express from 'express';
import { planted } from './bugs.ts';
import { pool } from './db.ts';
import { isExpired, newInvite } from './invites.ts';
import { sendWelcome } from './mailer.ts';
import { totalCents } from './money.ts';
import { charge } from './payments.ts';

export const app = express();
app.use(express.json());

app.post('/signup', async (req, res) => {
  const { email, name } = req.body ?? {};
  if (typeof email !== 'string' || !email.includes('@') || typeof name !== 'string' || !name) {
    res.status(400).json({ error: 'email and name are required' });
    return;
  }
  const inserted = await pool.query(
    'INSERT INTO users (email, name) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id',
    [email.toLowerCase(), name],
  );
  if (inserted.rowCount === 0) {
    if (planted('welcome-on-duplicate')) await sendWelcome({ email, name }).catch(() => {});
    res.status(409).json({ error: 'email already registered' });
    return;
  }
  // A failed welcome email doesn't fail the signup: the account exists either way.
  await sendWelcome({ email: email.toLowerCase(), name }).catch((err) => {
    console.error('welcome email failed', err.code ?? err.message);
  });
  res.status(201).json({ id: inserted.rows[0].id, email: email.toLowerCase() });
});

app.post('/orders', async (req, res) => {
  const { userId, items, paymentToken, requestId } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0 || typeof paymentToken !== 'string') {
    res.status(400).json({ error: 'items and paymentToken are required' });
    return;
  }
  const { rows } = await pool.query('SELECT sku, price_cents FROM products WHERE sku = ANY($1)', [
    items.map((i: { sku: string }) => i.sku),
  ]);
  const prices = new Map(rows.map((r) => [r.sku as string, r.price_cents as number]));
  let total: number;
  try {
    total = totalCents(items, prices);
  } catch {
    res.status(400).json({ error: 'unknown sku' });
    return;
  }
  const result = await charge({
    amountCents: total,
    token: paymentToken,
    idempotencyKey: planted('charge-random-key') ? crypto.randomUUID() : `order-${requestId}`,
  });
  if (result.status !== 'succeeded' && !planted('order-saved-on-decline')) {
    // #region decline
    if (planted('decline-calls-network')) {
      // Release the card hold by calling the provider directly, without waiting for it.
      fetch(`${process.env.PAYMENTS_URL ?? 'http://127.0.0.1:4242'}/voids/${result.id}`, {
        method: 'POST',
      }).catch(() => {});
    }
    // #endregion
    res.status(402).json({ error: 'payment declined' });
    return;
  }
  const order = await pool.query(
    'INSERT INTO orders (user_id, total_cents, charge_id) VALUES ($1, $2, $3) RETURNING id',
    [userId, total, result.id],
  );
  if (result.status !== 'succeeded') {
    res.status(402).json({ error: 'payment declined' });
    return;
  }
  res.status(201).json({ id: order.rows[0].id, totalCents: total });
});

app.post('/invites', async (req, res) => {
  const { email } = req.body ?? {};
  if (typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'email is required' });
    return;
  }
  const invite = newInvite();
  await pool.query('INSERT INTO invites (token, email, expires_at) VALUES ($1, $2, $3)', [
    invite.token,
    email,
    invite.expiresAt,
  ]);
  res.status(201).json({ token: invite.token, expiresAt: invite.expiresAt.toISOString() });
});

app.post('/invites/:token/accept', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT expires_at, accepted_at FROM invites WHERE token = $1',
    [req.params.token],
  );
  if (rows.length === 0) {
    res.status(404).json({ error: 'no such invite' });
    return;
  }
  if (isExpired(rows[0].expires_at)) {
    res.status(410).json({ error: 'invite expired' });
    return;
  }
  const updated = await pool.query(
    planted('invite-reusable')
      ? 'UPDATE invites SET accepted_at = now() WHERE token = $1'
      : 'UPDATE invites SET accepted_at = now() WHERE token = $1 AND accepted_at IS NULL',
    [req.params.token],
  );
  if (updated.rowCount === 0) {
    res.status(409).json({ error: 'invite already used' });
    return;
  }
  res.status(200).json({ accepted: true });
});
