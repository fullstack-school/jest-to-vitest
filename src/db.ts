import pg from 'pg';

// One pool per process, from DATABASE_URL. The test setup points each worker at its own database.
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

export const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS products (
    sku text PRIMARY KEY,
    name text NOT NULL,
    price_cents int NOT NULL CHECK (price_cents >= 0)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id serial PRIMARY KEY,
    user_id int NOT NULL REFERENCES users(id),
    total_cents int NOT NULL,
    charge_id text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS invites (
    token text PRIMARY KEY,
    email text NOT NULL,
    expires_at timestamptz NOT NULL,
    accepted_at timestamptz
  );
`;
