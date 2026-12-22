export type Charge = { id: string; status: 'succeeded' | 'declined' };

// The payment provider's charge call. The idempotency key makes a retried request charge once.
export async function charge(input: {
  amountCents: number;
  token: string;
  idempotencyKey: string;
}): Promise<Charge> {
  const res = await fetch(`${process.env.PAYMENTS_URL ?? 'http://127.0.0.1:4242'}/charges`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': input.idempotencyKey },
    body: JSON.stringify({ amount: input.amountCents, source: input.token }),
  });
  if (!res.ok && res.status !== 402) throw new Error(`payments ${res.status}`);
  return (await res.json()) as Charge;
}
