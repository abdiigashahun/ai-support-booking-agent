import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const knowledgeDocuments = pgTable(
  'knowledge_documents',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    content: text('content').notNull(),
    tags: text('tags').array().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('knowledge_documents_category_idx').on(table.category)]
);

export const appointmentSlots = pgTable(
  'appointment_slots',
  {
    id: serial('id').primaryKey(),
    slotDate: text('slot_date').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    providerName: text('provider_name').notNull(),
    serviceType: text('service_type').notNull().default('General Consultation & Cleaning'),
    isBooked: boolean('is_booked').notNull().default(false),
  },
  (table) => [
    uniqueIndex('appointment_slots_date_time_uniq').on(table.slotDate, table.startTime),
    index('appointment_slots_date_booked_idx').on(table.slotDate, table.isBooked),
  ]
);

export const conversations = pgTable(
  'conversations',
  {
    id: text('id').primaryKey(),
    status: text('status').notNull().default('active'),
    escalated: boolean('escalated').notNull().default(false),
    escalationReason: text('escalation_reason'),
    escalatedAt: timestamp('escalated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('conversations_escalated_idx').on(table.escalated),
    index('conversations_updated_at_idx').on(table.updatedAt),
  ]
);

export const messages = pgTable(
  'messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    parts: jsonb('parts'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('messages_conversation_idx').on(table.conversationId, table.createdAt)]
);

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    conversationId: text('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    slotId: integer('slot_id')
      .notNull()
      .unique()
      .references(() => appointmentSlots.id, { onDelete: 'restrict' }),
    patientName: text('patient_name').notNull(),
    patientEmail: text('patient_email').notNull(),
    slotLabel: text('slot_label').notNull(),
    providerName: text('provider_name').notNull(),
    status: text('status').notNull().default('confirmed'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('bookings_email_idx').on(table.patientEmail),
    index('bookings_created_at_idx').on(table.createdAt),
  ]
);

export const supportTickets = pgTable(
  'support_tickets',
  {
    id: serial('id').primaryKey(),
    ticketCode: text('ticket_code').notNull().unique(),
    conversationId: text('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    summary: text('summary').notNull(),
    category: text('category').notNull().default('general'),
    priority: text('priority').notNull().default('normal'),
    status: text('status').notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('support_tickets_status_idx').on(table.status),
    index('support_tickets_created_at_idx').on(table.createdAt),
  ]
);

export const toolCallLogs = pgTable(
  'tool_call_logs',
  {
    id: serial('id').primaryKey(),
    conversationId: text('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    toolCallId: text('tool_call_id'),
    toolName: text('tool_name').notNull(),
    inputs: jsonb('inputs').notNull(),
    outputs: jsonb('outputs').notNull(),
    success: boolean('success').notNull().default(true),
    durationMs: integer('duration_ms').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('tool_call_logs_tool_name_idx').on(table.toolName),
    index('tool_call_logs_created_at_idx').on(table.createdAt),
  ]
);

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

export type KnowledgeDocument = typeof knowledgeDocuments.$inferSelect;
export type AppointmentSlot = typeof appointmentSlots.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type MessageRecord = typeof messages.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type ToolCallLog = typeof toolCallLogs.$inferSelect;
