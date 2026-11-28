import crypto from 'node:crypto';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  appointmentSlots,
  bookings,
  conversations,
  knowledgeDocuments,
  messages,
  supportTickets,
  toolCallLogs,
} from '@/db/schema';

export interface KnowledgeSearchHit {
  slug: string;
  title: string;
  category: string;
  content: string;
}

export interface SlotItem {
  id: number;
  slotDate: string;
  startTime: string;
  endTime: string;
  providerName: string;
  serviceType: string;
  isBooked: boolean;
}

export interface BookingRecord {
  referenceCode: string;
  patientName: string;
  patientEmail: string;
  slotLabel: string;
  providerName: string;
  status: string;
  createdAt: Date;
}

export interface TicketRecord {
  ticketCode: string;
  summary: string;
  priority: string;
  status: string;
  createdAt: Date;
}

export interface ToolLogInput {
  conversationId?: string;
  toolCallId?: string;
  toolName: string;
  inputs: unknown;
  outputs: unknown;
  success: boolean;
  durationMs: number;
}

export interface AgentStore {
  searchKnowledge(query: string): Promise<KnowledgeSearchHit[]>;
  getAvailableSlotsByDate(date: string): Promise<SlotItem[]>;
  findSlot(slotDate: string, startTime: string): Promise<SlotItem | null>;
  claimSlotAndCreateBooking(params: {
    conversationId?: string;
    slotDate: string;
    startTime: string;
    patientName: string;
    patientEmail: string;
  }): Promise<
    | { ok: true; booking: BookingRecord }
    | { ok: false; reason: 'SLOT_NOT_FOUND' | 'SLOT_UNAVAILABLE' }
  >;
  findBookingsByEmail(email: string): Promise<BookingRecord[]>;
  createTicket(params: {
    conversationId?: string;
    summary: string;
    priority: string;
  }): Promise<TicketRecord>;
  escalateConversation(params: {
    conversationId: string;
    reason: string;
  }): Promise<{ escalatedAt: Date }>;
  logToolCall(entry: ToolLogInput): Promise<void>;
}

function generateReferenceCode(prefix: string): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${token}`;
}

export function createPostgresAgentStore(db: Database): AgentStore {
  return {
    async searchKnowledge(query: string): Promise<KnowledgeSearchHit[]> {
      const ftsHits = await db
        .select({
          slug: knowledgeDocuments.slug,
          title: knowledgeDocuments.title,
          category: knowledgeDocuments.category,
          content: knowledgeDocuments.content,
        })
        .from(knowledgeDocuments)
        .where(
          sql`to_tsvector('english', ${knowledgeDocuments.title} || ' ' || ${knowledgeDocuments.category} || ' ' || ${knowledgeDocuments.content}) @@ websearch_to_tsquery('english', ${query})`
        )
        .orderBy(
          desc(
            sql`ts_rank(to_tsvector('english', ${knowledgeDocuments.title} || ' ' || ${knowledgeDocuments.category} || ' ' || ${knowledgeDocuments.content}), websearch_to_tsquery('english', ${query}))`
          )
        )
        .limit(4);

      if (ftsHits.length > 0) {
        return ftsHits;
      }

      // Fallback partial keyword match when FTS websearch returns zero rows
      const tokens = query
        .split(/\s+/)
        .map((t) => t.replace(/[^\w-]/g, ''))
        .filter((t) => t.length >= 3)
        .slice(0, 4);

      if (tokens.length === 0) return [];

      const likeConditions = tokens.flatMap((token) => [
        ilike(knowledgeDocuments.title, `%${token}%`),
        ilike(knowledgeDocuments.content, `%${token}%`),
        ilike(knowledgeDocuments.category, `%${token}%`),
      ]);

      return db
        .select({
          slug: knowledgeDocuments.slug,
          title: knowledgeDocuments.title,
          category: knowledgeDocuments.category,
          content: knowledgeDocuments.content,
        })
        .from(knowledgeDocuments)
        .where(or(...likeConditions))
        .limit(4);
    },

    async getAvailableSlotsByDate(date: string): Promise<SlotItem[]> {
      return db
        .select()
        .from(appointmentSlots)
        .where(
          and(eq(appointmentSlots.slotDate, date), eq(appointmentSlots.isBooked, false))
        )
        .orderBy(asc(appointmentSlots.startTime));
    },

    async findSlot(slotDate: string, startTime: string): Promise<SlotItem | null> {
      const rows = await db
        .select()
        .from(appointmentSlots)
        .where(
          and(
            eq(appointmentSlots.slotDate, slotDate),
            eq(appointmentSlots.startTime, startTime)
          )
        )
        .limit(1);

      return rows[0] ?? null;
    },

    async claimSlotAndCreateBooking({
      conversationId,
      slotDate,
      startTime,
      patientName,
      patientEmail,
    }) {
      // Atomic claim prevents double-booking even under concurrent requests
      const claimedRows = await db
        .update(appointmentSlots)
        .set({ isBooked: true })
        .where(
          and(
            eq(appointmentSlots.slotDate, slotDate),
            eq(appointmentSlots.startTime, startTime),
            eq(appointmentSlots.isBooked, false)
          )
        )
        .returning();

      const slotRow = claimedRows[0];
      if (!slotRow) {
        const existing = await this.findSlot(slotDate, startTime);
        return {
          ok: false,
          reason: existing ? 'SLOT_UNAVAILABLE' : 'SLOT_NOT_FOUND',
        };
      }

      const referenceCode = generateReferenceCode('BS');
      const slotLabel = `${slotRow.slotDate} ${slotRow.startTime}`;

      try {
        const [inserted] = await db
          .insert(bookings)
          .values({
            referenceCode,
            conversationId: conversationId ?? null,
            slotId: slotRow.id,
            patientName,
            patientEmail: patientEmail.toLowerCase(),
            slotLabel,
            providerName: slotRow.providerName,
            status: 'confirmed',
          })
          .returning();

        return {
          ok: true,
          booking: {
            referenceCode: inserted.referenceCode,
            patientName: inserted.patientName,
            patientEmail: inserted.patientEmail,
            slotLabel: inserted.slotLabel,
            providerName: inserted.providerName,
            status: inserted.status,
            createdAt: inserted.createdAt,
          },
        };
      } catch (error) {
        // Compensate if booking insert failed after claiming the slot
        await db
          .update(appointmentSlots)
          .set({ isBooked: false })
          .where(eq(appointmentSlots.id, slotRow.id));
        throw error;
      }
    },

    async findBookingsByEmail(email: string): Promise<BookingRecord[]> {
      const normalized = email.trim().toLowerCase();
      return db
        .select({
          referenceCode: bookings.referenceCode,
          patientName: bookings.patientName,
          patientEmail: bookings.patientEmail,
          slotLabel: bookings.slotLabel,
          providerName: bookings.providerName,
          status: bookings.status,
          createdAt: bookings.createdAt,
        })
        .from(bookings)
        .where(eq(sql`lower(${bookings.patientEmail})`, normalized))
        .orderBy(desc(bookings.createdAt))
        .limit(10);
    },

    async createTicket({ conversationId, summary, priority }): Promise<TicketRecord> {
      const ticketCode = generateReferenceCode('TKT');
      const [inserted] = await db
        .insert(supportTickets)
        .values({
          ticketCode,
          conversationId: conversationId ?? null,
          summary,
          priority,
          status: 'open',
        })
        .returning();

      return {
        ticketCode: inserted.ticketCode,
        summary: inserted.summary,
        priority: inserted.priority,
        status: inserted.status,
        createdAt: inserted.createdAt,
      };
    },

    async escalateConversation({ conversationId, reason }) {
      const now = new Date();
      await db
        .insert(conversations)
        .values({
          id: conversationId,
          status: 'escalated',
          escalated: true,
          escalationReason: reason,
          escalatedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: conversations.id,
          set: {
            status: 'escalated',
            escalated: true,
            escalationReason: reason,
            escalatedAt: now,
            updatedAt: now,
          },
        });

      return { escalatedAt: now };
    },

    async logToolCall(entry: ToolLogInput): Promise<void> {
      try {
        await db.insert(toolCallLogs).values({
          conversationId: entry.conversationId ?? null,
          toolCallId: entry.toolCallId ?? null,
          toolName: entry.toolName,
          inputs: entry.inputs ?? {},
          outputs: entry.outputs ?? {},
          success: entry.success,
          durationMs: entry.durationMs,
        });
      } catch {
        // Tool execution should not fail if audit log write encounters a transient issue
      }
    },
  };
}

export async function ensureConversationExists(db: Database, conversationId: string) {
  await db
    .insert(conversations)
    .values({
      id: conversationId,
      status: 'active',
      escalated: false,
    })
    .onConflictDoNothing({ target: conversations.id });
}

export async function saveChatMessage(
  db: Database,
  params: {
    id: string;
    conversationId: string;
    role: 'user' | 'assistant';
    content: string;
    parts: unknown;
  }
) {
  await db
    .insert(messages)
    .values({
      id: params.id,
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      parts: params.parts,
    })
    .onConflictDoNothing({ target: messages.id });

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, params.conversationId));
}
