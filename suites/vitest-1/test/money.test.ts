import { describe, expect, it } from 'vitest';
import { formatCents, totalCents } from '../src/money.ts';

describe('totalCents', () => {
  const prices = new Map([
    ['mug', 1200],
    ['tee', 2500],
    ['sticker', 0],
  ]);

  it('sums every line times its quantity', () => {
    expect(
      totalCents(
        [
          { sku: 'mug', qty: 2 },
          { sku: 'tee', qty: 1 },
          { sku: 'sticker', qty: 10 },
        ],
        prices,
      ),
    ).toBe(4900);
  });

  it('counts the same sku on several lines', () => {
    expect(
      totalCents(
        [
          { sku: 'mug', qty: 1 },
          { sku: 'mug', qty: 1 },
        ],
        prices,
      ),
    ).toBe(2400);
  });

  it('is zero for no lines', () => {
    expect(totalCents([], prices)).toBe(0);
  });

  it('throws on an unknown sku', () => {
    expect(() => totalCents([{ sku: 'nope', qty: 1 }], prices)).toThrow('unknown sku nope');
  });
});

describe('formatCents', () => {
  it.each([
    [0, '$0.00'],
    [5, '$0.05'],
    [100, '$1.00'],
    [123456, '$1234.56'],
  ])('formats %i as %s', (cents, expected) => {
    expect(formatCents(cents)).toBe(expected);
  });
});
