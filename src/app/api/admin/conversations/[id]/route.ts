import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { conversations } from '@/db/schema';
import { isAdminAuthenticated } from '@/lib/admin-auth';

const updateConversationSchema = z.object({
  status: z.enum(['active', 'escalated', 'resolved']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return Response.json({ error: 'INVALID_ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = updateConversationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'INVALID_STATUS' }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(conversations)
    .set({
      status: parsed.data.status,
      escalated: parsed.data.status === 'escalated',
      updatedAt: new Date(),
    })
    .where(eq(conversations.id, id))
    .returning();

  if (!updated) {
    return Response.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  return Response.json({ conversation: updated });
}
