import { isStepCount, streamText } from 'ai';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import { describe, expect, it } from 'vitest';
import { KNOWLEDGE_DOCS } from '@/db/seed-data';
import {
  type AgentStore,
  type BookingRecord,
  type SlotItem,
  type TicketRecord,
  type ToolLogInput,
} from '../store';
import {
  handleBookAppointment,
  handleCheckAvailability,
  handleCreateSupportTicket,
  handleEscalateToHuman,
  handleLookupBooking,
  handleSearchKnowledgeBase,
  type ToolContext,
} from '../tool-handlers';
import { createAgentTools } from '../tools';

function createInMemoryStore(): {
  store: AgentStore;
  slots: SlotItem[];
  bookings: BookingRecord[];
  tickets: TicketRecord[];
  logs: ToolLogInput[];
  escalations: Array<{ conversationId: string; reason: string }>;
} {
  const slots: SlotItem[] = [
    {
      id: 1,
      slotDate: '2026-12-01',
      startTime: '09:00',
      endTime: '10:00',
      providerName: 'Dr. Liam Chen, DMD',
      serviceType: 'New Patient Exam & Cleaning',
      isBooked: false,
    },
    {
      id: 2,
      slotDate: '2026-12-01',
      startTime: '15:00',
      endTime: '16:00',
      providerName: 'Dr. Maya Patel, DDS',
      serviceType: 'Cosmetic Consultation / Whitening',
      isBooked: false,
    },
  ];
  const bookings: BookingRecord[] = [];
  const tickets: TicketRecord[] = [];
  const logs: ToolLogInput[] = [];
  const escalations: Array<{ conversationId: string; reason: string }> = [];

  const store: AgentStore = {
    async searchKnowledge(query: string) {
      const q = query.toLowerCase();
      return KNOWLEDGE_DOCS.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.content.toLowerCase().includes(q) ||
          d.tags.some((t) => q.includes(t.toLowerCase()))
      ).map((d) => ({
        slug: d.slug,
        title: d.title,
        category: d.category,
        content: d.content,
      }));
    },

    async getAvailableSlotsByDate(date: string) {
      return slots.filter((s) => s.slotDate === date && !s.isBooked);
    },

    async findSlot(slotDate: string, startTime: string) {
      return (
        slots.find((s) => s.slotDate === slotDate && s.startTime === startTime) ??
        null
      );
    },

    async claimSlotAndCreateBooking({
      slotDate,
      startTime,
      patientName,
      patientEmail,
    }) {
      const slot = slots.find(
        (s) => s.slotDate === slotDate && s.startTime === startTime
      );
      if (!slot) {
        return { ok: false, reason: 'SLOT_NOT_FOUND' };
      }
      if (slot.isBooked) {
        return { ok: false, reason: 'SLOT_UNAVAILABLE' };
      }
      slot.isBooked = true;

      const record: BookingRecord = {
        referenceCode: `BS-TEST-${bookings.length + 1}`,
        patientName,
        patientEmail: patientEmail.toLowerCase(),
        slotLabel: `${slot.slotDate} ${slot.startTime}`,
        providerName: slot.providerName,
        status: 'confirmed',
        createdAt: new Date('2026-11-28T10:00:00Z'),
      };
      bookings.push(record);
      return { ok: true, booking: record };
    },

    async findBookingsByEmail(email: string) {
      const target = email.trim().toLowerCase();
      return bookings.filter((b) => b.patientEmail.toLowerCase() === target);
    },

    async createTicket({ summary, priority }) {
      const ticket: TicketRecord = {
        ticketCode: `TKT-TEST-${tickets.length + 1}`,
        summary,
        priority,
        status: 'open',
        createdAt: new Date('2026-11-28T10:00:00Z'),
      };
      tickets.push(ticket);
      return ticket;
    },

    async escalateConversation({ conversationId, reason }) {
      escalations.push({ conversationId, reason });
      return { escalatedAt: new Date('2026-11-28T10:00:00Z') };
    },

    async logToolCall(entry: ToolLogInput) {
      logs.push(entry);
    },
  };

  return { store, slots, bookings, tickets, logs, escalations };
}

function makeContext(store: AgentStore): ToolContext {
  return {
    conversationId: 'conv_test_001',
    store,
    now: () => new Date('2026-11-28T09:00:00Z'),
  };
}

describe('Agent Tools & Business Logic', () => {
  it('searches knowledge base and wraps results in untrusted document tags', async () => {
    const { store, logs } = createInMemoryStore();
    const res = await handleSearchKnowledgeBase(
      { query: 'whitening' },
      makeContext(store),
      'call_1'
    );

    expect(res.found).toBe(true);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0]?.wrappedContent).toContain('<knowledge_document');
    expect(res.results[0]?.wrappedContent).toContain('</knowledge_document>');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.toolName).toBe('searchKnowledgeBase');
    expect(logs[0]?.success).toBe(true);
    expect(logs[0]?.durationMs).toBeGreaterThan(0);
  });

  it('checks availability for valid future weekday and rejects Sundays or past dates', async () => {
    const { store } = createInMemoryStore();
    const ctx = makeContext(store);

    const openRes = await handleCheckAvailability({ date: '2026-12-01' }, ctx);
    expect(openRes.available).toBe(true);
    expect(openRes.slots).toHaveLength(2);
    expect(openRes.slots[0]?.slot).toBe('2026-12-01 09:00');

    const pastRes = await handleCheckAvailability({ date: '2026-11-20' }, ctx);
    expect(pastRes.available).toBe(false);
    expect(pastRes.message).toContain('past');

    // 2026-11-29 is a Sunday
    const sundayRes = await handleCheckAvailability({ date: '2026-11-29' }, ctx);
    expect(sundayRes.available).toBe(false);
    expect(sundayRes.message).toContain('Sundays');
  });

  it('books an open appointment and prevents double-booking on subsequent or concurrent requests', async () => {
    const { store, bookings, logs } = createInMemoryStore();
    const ctx = makeContext(store);

    const [first, second] = await Promise.all([
      handleBookAppointment(
        {
          name: 'Alex Rivera',
          email: 'Alex@Example.com',
          slot: '2026-12-01 15:00',
        },
        ctx
      ),
      handleBookAppointment(
        {
          name: 'Jamie Lee',
          email: 'jamie@example.com',
          slot: '2026-12-01 15:00',
        },
        ctx
      ),
    ]);

    const outcomes = [first, second];
    const succeeded = outcomes.filter((o) => o.booked === true);
    const rejected = outcomes.filter((o) => o.booked === false);

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({
      booked: false,
      error: 'SLOT_UNAVAILABLE',
    });
    expect(bookings).toHaveLength(1);
    expect(bookings[0]?.patientEmail).toBe('alex@example.com');
    expect(logs).toHaveLength(2);
  });

  it('looks up bookings by email case-insensitively', async () => {
    const { store } = createInMemoryStore();
    const ctx = makeContext(store);

    await handleBookAppointment(
      {
        name: 'Sarah Johnson',
        email: 'Sarah@Example.com',
        slot: '2026-12-01 09:00',
      },
      ctx
    );

    const found = await handleLookupBooking({ email: 'sarah@example.com' }, ctx);
    expect(found.found).toBe(true);
    expect(found.bookings).toHaveLength(1);
    expect(found.bookings[0]?.slot).toBe('2026-12-01 09:00');

    const missing = await handleLookupBooking({ email: 'nobody@example.com' }, ctx);
    expect(missing.found).toBe(false);
    expect(missing.bookings).toHaveLength(0);
  });

  it('creates support tickets and flags escalated conversations', async () => {
    const { store, tickets, escalations } = createInMemoryStore();
    const ctx = makeContext(store);

    const ticketRes = await handleCreateSupportTicket(
      {
        summary: 'Patient needs EOB breakdown for porcelain crown claim denial.',
        priority: 'high',
      },
      ctx
    );
    expect(ticketRes.created).toBe(true);
    expect(tickets).toHaveLength(1);
    expect(tickets[0]?.priority).toBe('high');

    const escRes = await handleEscalateToHuman(
      {
        reason: 'Patient requested human billing specialist review.',
      },
      ctx
    );
    expect(escRes.escalated).toBe(true);
    expect(escalations).toHaveLength(1);
    expect(escalations[0]?.conversationId).toBe('conv_test_001');
  });

  it('runs a multi-step streamText loop with mocked Gemini model and executes tools', async () => {
    const { store, logs } = createInMemoryStore();
    const tools = createAgentTools(makeContext(store));

    let callCount = 0;
    const mockModel = new MockLanguageModelV4({
      doStream: async () => {
        callCount += 1;
        if (callCount === 1) {
          return {
            stream: simulateReadableStream({
              chunks: [
                {
                  type: 'tool-call',
                  toolCallId: 'tc_avail_1',
                  toolName: 'checkAvailability',
                  input: JSON.stringify({ date: '2026-12-01' }),
                },
                {
                  type: 'finish',
                  finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
                  usage: {
                    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
                    outputTokens: { total: 10, text: 0, reasoning: 0 },
                  },
                },
              ],
            }),
          };
        }

        return {
          stream: simulateReadableStream({
            chunks: [
              { type: 'text-start', id: 'txt_1' },
              {
                type: 'text-delta',
                id: 'txt_1',
                delta: 'We have openings at 09:00 and 15:00 on 2026-12-01.',
              },
              { type: 'text-end', id: 'txt_1' },
              {
                type: 'finish',
                finishReason: { unified: 'stop', raw: 'stop' },
                usage: {
                  inputTokens: { total: 20, noCache: 20, cacheRead: 0, cacheWrite: 0 },
                  outputTokens: { total: 12, text: 12, reasoning: 0 },
                },
              },
            ],
          }),
        };
      },
    });

    const result = streamText({
      model: mockModel,
      prompt: 'What slots are open on 2026-12-01?',
      tools,
      stopWhen: isStepCount(6),
    });

    const fullText = await result.text;
    expect(fullText).toContain('09:00');
    expect(fullText).toContain('15:00');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.toolName).toBe('checkAvailability');
  });
});
