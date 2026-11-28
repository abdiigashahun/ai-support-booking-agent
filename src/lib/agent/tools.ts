import { tool } from 'ai';
import {
  bookAppointmentSchema,
  checkAvailabilitySchema,
  createSupportTicketSchema,
  escalateToHumanSchema,
  lookupBookingSchema,
  searchKnowledgeBaseSchema,
} from './schemas';
import {
  handleBookAppointment,
  handleCheckAvailability,
  handleCreateSupportTicket,
  handleEscalateToHuman,
  handleLookupBooking,
  handleSearchKnowledgeBase,
  type ToolContext,
} from './tool-handlers';

export function createAgentTools(ctx: ToolContext) {
  return {
    searchKnowledgeBase: tool({
      description:
        'Search BrightSmile Dental FAQ and policy documents for verified pricing, hours, insurance, providers, emergency rules, and prep instructions.',
      inputSchema: searchKnowledgeBaseSchema,
      execute: async (input, options) =>
        handleSearchKnowledgeBase(input, ctx, options?.toolCallId),
    }),

    checkAvailability: tool({
      description:
        'Check open dental appointment slots for a specific date (YYYY-MM-DD). Always call this before suggesting or booking a slot.',
      inputSchema: checkAvailabilitySchema,
      execute: async (input, options) =>
        handleCheckAvailability(input, ctx, options?.toolCallId),
    }),

    bookAppointment: tool({
      description:
        'Book an open appointment slot for a patient after confirming their full name, email address, and exact YYYY-MM-DD HH:MM slot. Prevents double-booking.',
      inputSchema: bookAppointmentSchema,
      execute: async (input, options) =>
        handleBookAppointment(input, ctx, options?.toolCallId),
    }),

    lookupBooking: tool({
      description:
        'Look up existing appointment bookings by the patient email address.',
      inputSchema: lookupBookingSchema,
      execute: async (input, options) =>
        handleLookupBooking(input, ctx, options?.toolCallId),
    }),

    createSupportTicket: tool({
      description:
        'Create a support ticket for billing, insurance claims, cancellations, medical records, or requests the AI assistant cannot resolve directly.',
      inputSchema: createSupportTicketSchema,
      execute: async (input, options) =>
        handleCreateSupportTicket(input, ctx, options?.toolCallId),
    }),

    escalateToHuman: tool({
      description:
        'Flag this conversation for urgent or human front-desk staff follow-up when the patient asks for a human, has severe dental symptoms, or needs staff intervention.',
      inputSchema: escalateToHumanSchema,
      execute: async (input, options) =>
        handleEscalateToHuman(input, ctx, options?.toolCallId),
    }),
  };
}
