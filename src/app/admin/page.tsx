import { asc, desc } from 'drizzle-orm';
import { Suspense } from 'react';
import {
  AdminDashboardClient,
  type SerializedBooking,
  type SerializedConversation,
  type SerializedTicket,
  type SerializedToolLog,
} from '@/components/admin/admin-dashboard-client';
import { AdminLoginForm } from '@/components/admin/admin-login-form';
import { getDb, isDatabaseConfigured } from '@/db';
import {
  bookings,
  conversations,
  messages,
  supportTickets,
  toolCallLogs,
} from '@/db/schema';
import {
  isAdminAuthenticated,
  isAdminPasswordConfigured,
} from '@/lib/admin-auth';

interface AdminDashboardData {
  bookings: SerializedBooking[];
  conversations: SerializedConversation[];
  tickets: SerializedTicket[];
  toolLogs: SerializedToolLog[];
  databaseError: string | null;
}

async function loadAdminDashboardData(): Promise<AdminDashboardData> {
  if (!isDatabaseConfigured()) {
    return {
      bookings: [],
      conversations: [],
      tickets: [],
      toolLogs: [],
      databaseError:
        'DATABASE_URL is not configured yet. Add your Neon Postgres connection string to .env.local and run migrations + seed.',
    };
  }

  try {
    const db = getDb();
    const [bookingRows, conversationRows, messageRows, ticketRows, logRows] =
      await Promise.all([
        db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(100),
        db
          .select()
          .from(conversations)
          .orderBy(desc(conversations.updatedAt))
          .limit(100),
        db
          .select()
          .from(messages)
          .orderBy(asc(messages.createdAt))
          .limit(500),
        db
          .select()
          .from(supportTickets)
          .orderBy(desc(supportTickets.createdAt))
          .limit(100),
        db
          .select()
          .from(toolCallLogs)
          .orderBy(desc(toolCallLogs.createdAt))
          .limit(200),
      ]);

    const messagesByConv = new Map<string, SerializedConversation['messages']>();
    for (const msg of messageRows) {
      const list = messagesByConv.get(msg.conversationId) ?? [];
      list.push({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        createdAt: msg.createdAt.toISOString(),
      });
      messagesByConv.set(msg.conversationId, list);
    }

    return {
      bookings: bookingRows.map((b) => ({
        id: b.id,
        referenceCode: b.referenceCode,
        conversationId: b.conversationId,
        patientName: b.patientName,
        patientEmail: b.patientEmail,
        slotLabel: b.slotLabel,
        providerName: b.providerName,
        status: b.status,
        createdAt: b.createdAt.toISOString(),
      })),
      conversations: conversationRows.map((c) => ({
        id: c.id,
        status: c.status,
        escalated: c.escalated,
        escalationReason: c.escalationReason,
        escalatedAt: c.escalatedAt ? c.escalatedAt.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        messages: messagesByConv.get(c.id) ?? [],
      })),
      tickets: ticketRows.map((t) => ({
        id: t.id,
        ticketCode: t.ticketCode,
        conversationId: t.conversationId,
        summary: t.summary,
        category: t.category,
        priority: t.priority,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
      })),
      toolLogs: logRows.map((l) => ({
        id: l.id,
        conversationId: l.conversationId,
        toolCallId: l.toolCallId,
        toolName: l.toolName,
        inputs: l.inputs,
        outputs: l.outputs,
        success: l.success,
        durationMs: l.durationMs,
        createdAt: l.createdAt.toISOString(),
      })),
      databaseError: null,
    };
  } catch (error) {
    return {
      bookings: [],
      conversations: [],
      tickets: [],
      toolLogs: [],
      databaseError:
        error instanceof Error
          ? error.message
          : 'Unable to load dashboard records from Postgres.',
    };
  }
}

async function AdminContent() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm isConfigured={isAdminPasswordConfigured()} />;
  }

  const data = await loadAdminDashboardData();

  return (
    <AdminDashboardClient
      bookings={data.bookings}
      conversations={data.conversations}
      tickets={data.tickets}
      toolLogs={data.toolLogs}
      databaseError={data.databaseError}
    />
  );
}

function AdminLoadingSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-4xl space-y-4 animate-pulse">
        <div className="h-12 rounded-xl bg-muted" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoadingSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}
