import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { supportTickets } from '@/db/schema';
import { isAdminAuthenticated } from '@/lib/admin-auth';

const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const { id } = await context.params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    return Response.json({ error: 'INVALID_ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = updateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'INVALID_STATUS' }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(supportTickets)
    .set({ status: parsed.data.status })
    .where(eq(supportTickets.id, ticketId))
    .returning();

  if (!updated) {
    return Response.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  return Response.json({ ticket: updated });
}
