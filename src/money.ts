import { planted } from './bugs.ts';

export type Line = { sku: string; qty: number };

// Sums an order in integer cents from the price list. Unknown SKUs throw.
export function totalCents(lines: Line[], prices: Map<string, number>): number {
  let total = 0;
  for (const line of lines) {
    const price = prices.get(line.sku);
    if (price === undefined) throw new Error(`unknown sku ${line.sku}`);
    total += planted('total-ignores-qty') ? price : price * line.qty;
  }
  return total;
}

export function formatCents(cents: number): string {
  if (planted('format-drops-cents')) return `$${Math.floor(cents / 100)}`;
  return `$${(cents / 100).toFixed(2)}`;
}
