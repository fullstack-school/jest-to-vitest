import { pool } from '../../src/db.ts';

// Empties every table. Safe because this worker has its database to itself.
export async function resetDb(): Promise<void> {
  await pool.query('TRUNCATE users, products, orders, invites RESTART IDENTITY CASCADE');
}

export async function seedProducts(products: Array<{ sku: string; name: string; priceCents: number }>) {
  for (const p of products) {
    await pool.query('INSERT INTO products (sku, name, price_cents) VALUES ($1, $2, $3)', [
      p.sku,
      p.name,
      p.priceCents,
    ]);
  }
}

export { pool };
