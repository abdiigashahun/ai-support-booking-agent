import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'brightsmile_admin_session';

function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD?.trim();
  return password && password.length > 0 ? password : null;
}

function signSessionToken(password: string, issuedAt: string): string {
  return crypto.createHmac('sha256', password).update(`admin:${issuedAt}`).digest('hex');
}

export function verifyAdminPassword(candidate: string): boolean {
  const configured = getAdminPassword();
  if (!configured) return false;

  const a = Buffer.from(candidate);
  const b = Buffer.from(configured);
  if (a.length !== b.length) {
    // Compare dummy equal-length buffer to keep timing constant
    crypto.timingSafeEqual(Buffer.alloc(32), Buffer.alloc(32));
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionCookieValue(): string {
  const configured = getAdminPassword();
  if (!configured) {
    throw new Error('ADMIN_PASSWORD is not configured.');
  }
  const issuedAt = String(Date.now());
  const sig = signSessionToken(configured, issuedAt);
  return `${issuedAt}.${sig}`;
}

export function isValidAdminCookieValue(cookieValue: string | undefined): boolean {
  if (!cookieValue) return false;
  const configured = getAdminPassword();
  if (!configured) return false;

  const [issuedAt, sig] = cookieValue.split('.');
  if (!issuedAt || !sig) return false;

  const issuedMs = Number(issuedAt);
  if (!Number.isFinite(issuedMs)) return false;

  // Session expires after 24 hours
  if (Date.now() - issuedMs > 1000 * 60 * 60 * 24) return false;

  const expected = signSessionToken(configured, issuedAt);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return isValidAdminCookieValue(token);
}

export function isAdminPasswordConfigured(): boolean {
  return getAdminPassword() !== null;
}
