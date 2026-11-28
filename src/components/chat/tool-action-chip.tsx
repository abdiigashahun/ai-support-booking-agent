'use client';

import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  CalendarSearch,
  ChevronDown,
  ChevronRight,
  Headphones,
  Loader2,
  Search,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface ToolActionChipProps {
  toolName: string;
  state: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function getChipPresentation(
  toolName: string,
  state: string,
  input: unknown,
  output: unknown
) {
  const isRunning = state === 'input-streaming' || state === 'input-available';
  const isErrorState = state === 'output-error';
  const inObj = asRecord(input);
  const outObj = asRecord(output);

  switch (toolName) {
    case 'searchKnowledgeBase': {
      const query = typeof inObj?.query === 'string' ? inObj.query : '';
      const results = Array.isArray(outObj?.results) ? outObj.results.length : 0;
      return {
        icon: BookOpen,
        label: isRunning
          ? 'Searching clinic docs...'
          : query
            ? `Searched docs (${results} match${results === 1 ? '' : 'es'})`
            : 'Searched clinic docs',
        tone: isErrorState ? 'error' : 'info',
      } as const;
    }

    case 'checkAvailability': {
      const date = typeof inObj?.date === 'string' ? inObj.date : '';
      const count =
        typeof outObj?.availableCount === 'number' ? outObj.availableCount : null;
      return {
        icon: CalendarSearch,
        label: isRunning
          ? `Checking availability${date ? ` (${date})` : ''}...`
          : count !== null
            ? `Checked ${date || 'availability'} · ${count} open`
            : `Checked availability${date ? ` (${date})` : ''}`,
        tone: isErrorState ? 'error' : 'info',
      } as const;
    }

    case 'bookAppointment': {
      const slot = typeof inObj?.slot === 'string' ? inObj.slot : '';
      const booked = outObj?.booked === true;
      const refCode =
        typeof outObj?.referenceCode === 'string' ? outObj.referenceCode : '';
      return {
        icon: CalendarCheck,
        label: isRunning
          ? `Booking ${slot || 'appointment'}...`
          : booked
            ? `Booked ${slot}${refCode ? ` · ${refCode}` : ''}`
            : `Slot unavailable (${slot || 'booking failed'})`,
        tone: isErrorState || (!isRunning && !booked) ? 'warning' : 'success',
      } as const;
    }

    case 'lookupBooking': {
      const count = typeof outObj?.count === 'number' ? outObj.count : null;
      return {
        icon: Search,
        label: isRunning
          ? 'Looking up booking...'
          : count !== null
            ? count > 0
              ? `Found ${count} booking${count === 1 ? '' : 's'}`
              : 'No bookings found'
            : 'Looked up booking',
        tone: isErrorState ? 'error' : 'info',
      } as const;
    }

    case 'createSupportTicket': {
      const ticketCode =
        typeof outObj?.ticketCode === 'string' ? outObj.ticketCode : '';
      return {
        icon: Ticket,
        label: isRunning
          ? 'Creating support ticket...'
          : ticketCode
            ? `Created ticket ${ticketCode}`
            : 'Created support ticket',
        tone: isErrorState ? 'error' : 'warning',
      } as const;
    }

    case 'escalateToHuman': {
      return {
        icon: Headphones,
        label: isRunning
          ? 'Escalating to front desk...'
          : 'Escalated to human coordinator',
        tone: isErrorState ? 'error' : 'warning',
      } as const;
    }

    default:
      return {
        icon: AlertTriangle,
        label: isRunning ? `Running ${toolName}...` : `Ran ${toolName}`,
        tone: isErrorState ? 'error' : 'info',
      } as const;
  }
}

export function ToolActionChip({
  toolName,
  state,
  input,
  output,
  errorText,
}: ToolActionChipProps) {
  const [expanded, setExpanded] = useState(false);
  const isRunning = state === 'input-streaming' || state === 'input-available';
  const { icon: Icon, label, tone } = getChipPresentation(
    toolName,
    state,
    input,
    output
  );

  const toneClasses = {
    info: 'border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-200',
    success:
      'border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
    warning:
      'border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-200',
    error: 'border-red-500/25 bg-red-500/10 text-red-800 dark:text-red-200',
  }[tone];

  return (
    <div className="my-1">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer',
          toneClasses
        )}
      >
        {isRunning ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        ) : (
          <Icon className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{label}</span>
        {!isRunning &&
          (expanded ? (
            <ChevronDown className="h-3 w-3 opacity-70" />
          ) : (
            <ChevronRight className="h-3 w-3 opacity-70" />
          ))}
      </button>

      {expanded && !isRunning && (
        <div className="mt-1.5 rounded-lg border border-border bg-muted/60 p-2.5 text-[11px] font-mono text-muted-foreground overflow-x-auto max-w-full">
          <div className="font-semibold text-foreground mb-1">
            {toolName}
          </div>
          {input !== undefined && (
            <div className="mb-1.5">
              <span className="text-foreground/70">Input: </span>
              <span className="break-all">{JSON.stringify(input)}</span>
            </div>
          )}
          {errorText ? (
            <div className="text-destructive">Error: {errorText}</div>
          ) : output !== undefined ? (
            <div>
              <span className="text-foreground/70">Output: </span>
              <span className="break-all">
                {JSON.stringify(output, null, 0).slice(0, 500)}
              </span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
