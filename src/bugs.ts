// Planted bugs for scripts/planted.ts. Each one is off unless PLANTED_BUG names it, so the
// suite can be run once per bug to see which tests catch it. Production never sets the variable.
export function planted(name: string): boolean {
  return process.env.PLANTED_BUG === name;
}
