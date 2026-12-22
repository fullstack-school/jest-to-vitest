import { describe, expect, it } from 'vitest';
import { formatCents, totalCents } from '../src/money.ts';

describe('money', () => {
  it('formats cents as dollars', () => {
    expect(formatCents(1999)).toBe('$19.99');
    expect(formatCents(5)).toBe('$0.05');
  });

  it('multiplies by quantity', () => {
    const prices = new Map([['mug', 1200]]);
    expect(totalCents([{ sku: 'mug', qty: 3 }], prices)).toBe(3600);
  });
});
