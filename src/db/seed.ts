import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import { and, eq } from 'drizzle-orm';
import { getDb } from './index';
import {
  appointmentSlots,
  bookings,
  conversations,
  knowledgeDocuments,
  messages,
  supportTickets,
  toolCallLogs,
} from './schema';
import { KNOWLEDGE_DOCS, generateUpcomingSlots } from './seed-data';

loadEnv({ path: '.env.local', override: false });

async function seed() {
  const db = getDb();

  console.log('Seeding BrightSmile Dental knowledge base...');
  for (const doc of KNOWLEDGE_DOCS) {
    await db
      .insert(knowledgeDocuments)
      .values({
        slug: doc.slug,
        title: doc.title,
        category: doc.category,
        content: doc.content,
        tags: doc.tags,
      })
      .onConflictDoUpdate({
        target: knowledgeDocuments.slug,
        set: {
          title: doc.title,
          category: doc.category,
          content: doc.content,
          tags: doc.tags,
          updatedAt: new Date(),
        },
      });
  }

  console.log('Seeding upcoming appointment slots...');
  const slotsToInsert = generateUpcomingSlots(new Date(), 14);
  for (const slot of slotsToInsert) {
    await db
      .insert(appointmentSlots)
      .values(slot)
      .onConflictDoNothing({
        target: [appointmentSlots.slotDate, appointmentSlots.startTime],
      });
  }

  // Seed a demo conversation, booking, ticket, and tool logs for admin preview
  const demoConvId = 'demo-conv-sarah-001';
  const escalatedConvId = 'demo-conv-billing-002';

  await db
    .insert(conversations)
    .values([
      {
        id: demoConvId,
        status: 'active',
        escalated: false,
      },
      {
        id: escalatedConvId,
        status: 'escalated',
        escalated: true,
        escalationReason: 'Patient requested billing adjustment review for an out-of-network claim.',
        escalatedAt: new Date(Date.now() - 1000 * 60 * 45),
      },
    ])
    .onConflictDoNothing({ target: conversations.id });

  await db
    .insert(messages)
    .values([
      {
        id: 'demo-msg-1',
        conversationId: demoConvId,
        role: 'user',
        content: 'Hi, how much is a routine cleaning and can I book an appointment?',
        parts: [{ type: 'text', text: 'Hi, how much is a routine cleaning and can I book an appointment?' }],
      },
      {
        id: 'demo-msg-2',
        conversationId: demoConvId,
        role: 'assistant',
        content:
          'A routine adult cleaning at BrightSmile Dental is $110 (or included in our $299/year Wellness Membership). I have booked your cleaning with Dr. Liam Chen!',
        parts: [
          {
            type: 'text',
            text: 'A routine adult cleaning at BrightSmile Dental is $110 (or included in our $299/year Wellness Membership). I have booked your cleaning with Dr. Liam Chen!',
          },
        ],
      },
      {
        id: 'demo-msg-3',
        conversationId: escalatedConvId,
        role: 'user',
        content: 'My insurance denied part of my crown claim from last month, can someone review it?',
        parts: [
          {
            type: 'text',
            text: 'My insurance denied part of my crown claim from last month, can someone review it?',
          },
        ],
      },
      {
        id: 'demo-msg-4',
        conversationId: escalatedConvId,
        role: 'assistant',
        content:
          'I have created support ticket TKT-1001 and escalated this conversation to our billing coordinator so they can review your claim directly.',
        parts: [
          {
            type: 'text',
            text: 'I have created support ticket TKT-1001 and escalated this conversation to our billing coordinator so they can review your claim directly.',
          },
        ],
      },
    ])
    .onConflictDoNothing({ target: messages.id });

  // Book the first open 15:00 slot for Sarah Johnson if not already booked
  const existingSarahBooking = await db
    .select()
    .from(bookings)
    .where(eq(bookings.referenceCode, 'BS-2026-1001'))
    .limit(1);

  if (existingSarahBooking.length === 0 && slotsToInsert.length > 0) {
    const targetSlot = slotsToInsert.find((s) => s.startTime === '15:00') ?? slotsToInsert[0];
    const [slotRow] = await db
      .update(appointmentSlots)
      .set({ isBooked: true })
      .where(
        and(
          eq(appointmentSlots.slotDate, targetSlot.slotDate),
          eq(appointmentSlots.startTime, targetSlot.startTime),
          eq(appointmentSlots.isBooked, false)
        )
      )
      .returning();

    if (slotRow) {
      await db
        .insert(bookings)
        .values({
          referenceCode: 'BS-2026-1001',
          conversationId: demoConvId,
          slotId: slotRow.id,
          patientName: 'Sarah Johnson',
          patientEmail: 'sarah@example.com',
          slotLabel: `${slotRow.slotDate} ${slotRow.startTime}`,
          providerName: slotRow.providerName,
          status: 'confirmed',
          notes: 'Routine cleaning & checkup',
        })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(supportTickets)
    .values({
      ticketCode: 'TKT-1001',
      conversationId: escalatedConvId,
      summary: 'Patient reports partial insurance denial on recent porcelain crown claim and requested itemized EOB review.',
      category: 'billing',
      priority: 'high',
      status: 'open',
    })
    .onConflictDoNothing({ target: supportTickets.ticketCode });

  const existingLogs = await db.select().from(toolCallLogs).limit(1);
  if (existingLogs.length === 0) {
    await db.insert(toolCallLogs).values([
      {
        conversationId: demoConvId,
        toolCallId: 'seed-call-1',
        toolName: 'searchKnowledgeBase',
        inputs: { query: 'routine cleaning price' },
        outputs: { found: true, resultCount: 1 },
        success: true,
        durationMs: 28,
      },
      {
        conversationId: demoConvId,
        toolCallId: 'seed-call-2',
        toolName: 'checkAvailability',
        inputs: { date: slotsToInsert[0]?.slotDate ?? '2026-12-01' },
        outputs: { availableCount: 4 },
        success: true,
        durationMs: 21,
      },
      {
        conversationId: escalatedConvId,
        toolCallId: 'seed-call-3',
        toolName: 'createSupportTicket',
        inputs: { summary: 'Insurance denial review for porcelain crown claim' },
        outputs: { created: true, ticketCode: 'TKT-1001' },
        success: true,
        durationMs: 34,
      },
      {
        conversationId: escalatedConvId,
        toolCallId: 'seed-call-4',
        toolName: 'escalateToHuman',
        inputs: { reason: 'Billing adjustment review for out-of-network claim' },
        outputs: { escalated: true },
        success: true,
        durationMs: 19,
      },
    ]);
  }

  console.log('Seed complete.');
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seed failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  });
