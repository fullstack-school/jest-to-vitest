import { randomBytes } from 'node:crypto';
import { planted } from './bugs.ts';

export const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

export function newInvite(now = Date.now()): { token: string; expiresAt: Date } {
  const ttl = planted('invite-ttl-days') ? INVITE_TTL_MS * 24 : INVITE_TTL_MS;
  return { token: randomBytes(16).toString('hex'), expiresAt: new Date(now + ttl) };
}

export function isExpired(expiresAt: Date, now = Date.now()): boolean {
  if (planted('invite-expiry-inclusive')) return now > expiresAt.getTime();
  return now >= expiresAt.getTime();
}
