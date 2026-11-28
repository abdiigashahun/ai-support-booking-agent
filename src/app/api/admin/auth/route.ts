import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionCookieValue,
  isAdminPasswordConfigured,
  verifyAdminPassword,
} from '@/lib/admin-auth';

const loginSchema = z.object({
  password: z.string().min(1, 'Password is required.').max(200),
});

export async function POST(request: Request) {
  if (!isAdminPasswordConfigured()) {
    return Response.json(
      {
        error: 'ADMIN_NOT_CONFIGURED',
        message: 'ADMIN_PASSWORD is not set in environment variables.',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'INVALID_JSON', message: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid password.' },
      { status: 400 }
    );
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    return Response.json(
      { error: 'INVALID_PASSWORD', message: 'Incorrect admin password.' },
      { status: 401 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, createAdminSessionCookieValue(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });

  return Response.json({ authenticated: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return Response.json({ authenticated: false });
}
