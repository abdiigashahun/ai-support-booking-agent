import { z } from 'zod';

export const MAX_MESSAGE_LENGTH = 1500;
export const MAX_MESSAGES_COUNT = 50;

export const searchKnowledgeBaseSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, 'Search query must be at least 2 characters.')
    .max(200, 'Search query must be 200 characters or less.')
    .describe('Keywords or question to search in BrightSmile Dental FAQs, pricing, insurance, and policies.'),
});

export const checkAvailabilitySchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format (for example, 2026-12-01).')
    .describe('Target appointment date in YYYY-MM-DD format.'),
});

export const bookAppointmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Patient full name must be at least 2 characters.')
    .max(100, 'Patient name must be 100 characters or less.')
    .describe('Patient full name.'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(160, 'Email must be 160 characters or less.')
    .describe('Patient email address for booking confirmation and lookup.'),
  slot: z
    .string()
    .trim()
    .regex(
      /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/,
      'Slot must be in "YYYY-MM-DD HH:MM" format (for example, "2026-12-01 15:00").'
    )
    .describe('Exact appointment slot returned by checkAvailability, formatted as "YYYY-MM-DD HH:MM".'),
});

export const lookupBookingSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.')
    .max(160, 'Email must be 160 characters or less.')
    .describe('Patient email address used when booking.'),
});

export const createSupportTicketSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(10, 'Ticket summary must be at least 10 characters.')
    .max(1000, 'Ticket summary must be 1000 characters or less.')
    .describe('Clear summary of the patient issue or request that requires staff follow-up.'),
  priority: z
    .enum(['low', 'normal', 'high', 'urgent'])
    .optional()
    .default('normal')
    .describe('Ticket urgency level.'),
});

export const escalateToHumanSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Escalation reason must be at least 5 characters.')
    .max(500, 'Escalation reason must be 500 characters or less.')
    .describe('Why this conversation should be reviewed by a human front-desk coordinator.'),
});

export const chatRequestSchema = z.object({
  conversationId: z
    .string()
    .trim()
    .min(6)
    .max(100)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid conversationId format.')
    .optional(),
  messages: z
    .array(z.record(z.string(), z.unknown()))
    .min(1, 'At least one message is required.')
    .max(MAX_MESSAGES_COUNT, `Conversation cannot exceed ${MAX_MESSAGES_COUNT} messages.`),
});

export type SearchKnowledgeBaseInput = z.infer<typeof searchKnowledgeBaseSchema>;
export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;
export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;
export type LookupBookingInput = z.infer<typeof lookupBookingSchema>;
export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
export type EscalateToHumanInput = z.infer<typeof escalateToHumanSchema>;
