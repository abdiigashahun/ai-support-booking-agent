'use client';

import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Ticket,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface SerializedBooking {
  id: number;
  referenceCode: string;
  conversationId: string | null;
  patientName: string;
  patientEmail: string;
  slotLabel: string;
  providerName: string;
  status: string;
  createdAt: string;
}

export interface SerializedMessage {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface SerializedConversation {
  id: string;
  status: string;
  escalated: boolean;
  escalationReason: string | null;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: SerializedMessage[];
}

export interface SerializedTicket {
  id: number;
  ticketCode: string;
  conversationId: string | null;
  summary: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

export interface SerializedToolLog {
  id: number;
  conversationId: string | null;
  toolCallId: string | null;
  toolName: string;
  inputs: unknown;
  outputs: unknown;
  success: boolean;
  durationMs: number;
  createdAt: string;
}

interface AdminDashboardProps {
  bookings: SerializedBooking[];
  conversations: SerializedConversation[];
  tickets: SerializedTicket[];
  toolLogs: SerializedToolLog[];
  databaseError?: string | null;
}

type TabKey = 'bookings' | 'conversations' | 'tickets' | 'tools';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminDashboardClient({
  bookings,
  conversations: initialConversations,
  tickets: initialTickets,
  toolLogs,
  databaseError,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('bookings');
  const [searchQuery, setSearchQuery] = useState('');
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [expandedConvIds, setExpandedConvIds] = useState<Record<string, boolean>>({});
  const [expandedLogIds, setExpandedLogIds] = useState<Record<number, boolean>>({});
  const [tickets, setTickets] = useState(initialTickets);
  const [conversations, setConversations] = useState(initialConversations);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const escalatedCount = conversations.filter((c) => c.escalated).length;
  const openTicketsCount = tickets.filter((t) => t.status !== 'resolved').length;
  const avgDurationMs =
    toolLogs.length > 0
      ? Math.round(
          toolLogs.reduce((acc, item) => acc + item.durationMs, 0) / toolLogs.length
        )
      : 0;

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.refresh();
  }

  async function handleTicketStatusChange(
    ticketId: number,
    status: 'open' | 'in_progress' | 'resolved'
  ) {
    setUpdatingId(`ticket-${ticketId}`);
    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setTickets((prev) =>
          prev.map((t) => (t.id === ticketId ? { ...t, status } : t))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleResolveConversation(conversationId: string) {
    setUpdatingId(`conv-${conversationId}`);
    try {
      const res = await fetch(`/api/admin/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' }),
      });
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? { ...c, status: 'resolved', escalated: false }
              : c
          )
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  const q = searchQuery.trim().toLowerCase();

  const filteredBookings = bookings.filter(
    (b) =>
      !q ||
      b.referenceCode.toLowerCase().includes(q) ||
      b.patientName.toLowerCase().includes(q) ||
      b.patientEmail.toLowerCase().includes(q) ||
      b.slotLabel.toLowerCase().includes(q)
  );

  const filteredConversations = conversations.filter((c) => {
    if (escalatedOnly && !c.escalated) return false;
    if (!q) return true;
    return (
      c.id.toLowerCase().includes(q) ||
      (c.escalationReason ?? '').toLowerCase().includes(q) ||
      c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  const filteredTickets = tickets.filter(
    (t) =>
      !q ||
      t.ticketCode.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.status.toLowerCase().includes(q)
  );

  const filteredLogs = toolLogs.filter(
    (l) =>
      !q ||
      l.toolName.toLowerCase().includes(q) ||
      (l.conversationId ?? '').toLowerCase().includes(q) ||
      JSON.stringify(l.inputs).toLowerCase().includes(q)
  );

  const tabs: Array<{ key: TabKey; label: string; count: number; icon: typeof CalendarCheck }> = [
    { key: 'bookings', label: 'Bookings', count: bookings.length, icon: CalendarCheck },
    {
      key: 'conversations',
      label: 'Conversations',
      count: conversations.length,
      icon: MessageSquare,
    },
    { key: 'tickets', label: 'Support Tickets', count: tickets.length, icon: Ticket },
    { key: 'tools', label: 'Tool Call Logs', count: toolLogs.length, icon: Wrench },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16 gap-3">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Chat Widget</span>
              </Button>
            </Link>
            <div>
              <h1 className="text-base font-bold tracking-tight">
                BrightSmile Admin Dashboard
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Monitor live bookings, escalations, tickets &amp; tool telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              title="Refresh data"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {databaseError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            <strong>Database Notice:</strong> {databaseError}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                Bookings
                <CalendarCheck className="h-4 w-4 text-primary" />
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">{bookings.length}</div>
              <p className="text-[11px] text-muted-foreground">Confirmed slots</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                Conversations
                <MessageSquare className="h-4 w-4 text-sky-500" />
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">{conversations.length}</div>
              <p className="text-[11px] text-muted-foreground">Total sessions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                Escalations
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">{escalatedCount}</div>
              <p className="text-[11px] text-muted-foreground">Needs human review</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                Open Tickets
                <Ticket className="h-4 w-4 text-rose-500" />
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">{openTicketsCount}</div>
              <p className="text-[11px] text-muted-foreground">
                of {tickets.length} total
              </p>
            </CardContent>
          </Card>

          <Card className="col-span-2 lg:col-span-1">
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                Tool Calls
                <Activity className="h-4 w-4 text-emerald-500" />
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">{toolLogs.length}</div>
              <p className="text-[11px] text-muted-foreground">
                Avg latency: {avgDurationMs} ms
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Controls & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px]',
                      active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {activeTab === 'conversations' && (
              <Button
                type="button"
                variant={escalatedOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEscalatedOnly((prev) => !prev)}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Escalated ({escalatedCount})</span>
              </Button>
            )}
            <div className="relative flex-1 sm:w-64">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter records..."
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Tab Panels */}
        {activeTab === 'bookings' && (
          <Card>
            <CardContent className="p-0">
              {filteredBookings.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  No bookings match your filter yet. Try booking an appointment in the chat!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Reference</th>
                        <th className="px-4 py-3 font-medium">Patient</th>
                        <th className="px-4 py-3 font-medium">Appointment Slot</th>
                        <th className="px-4 py-3 font-medium">Provider</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Booked At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBookings.map((booking) => (
                        <tr key={booking.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-mono font-semibold text-primary">
                            {booking.referenceCode}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium">{booking.patientName}</div>
                            <div className="text-xs text-muted-foreground">
                              {booking.patientEmail}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono">{booking.slotLabel}</td>
                          <td className="px-4 py-3">{booking.providerName}</td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                booking.status === 'confirmed' ? 'success' : 'secondary'
                              }
                            >
                              {booking.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {formatDateTime(booking.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'conversations' && (
          <div className="space-y-3">
            {filteredConversations.length === 0 ? (
              <Card>
                <CardContent className="p-10 text-center text-sm text-muted-foreground">
                  No conversations match your filter.
                </CardContent>
              </Card>
            ) : (
              filteredConversations.map((conv) => {
                const isExpanded = Boolean(expandedConvIds[conv.id]);
                return (
                  <Card key={conv.id}>
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold">
                            {conv.id}
                          </span>
                          <Badge
                            variant={
                              conv.escalated
                                ? 'warning'
                                : conv.status === 'resolved'
                                  ? 'success'
                                  : 'info'
                            }
                          >
                            {conv.escalated ? 'escalated' : conv.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {conv.messages.length} message
                            {conv.messages.length === 1 ? '' : 's'} · Updated{' '}
                            {formatDateTime(conv.updatedAt)}
                          </span>
                        </div>
                        {conv.escalationReason && (
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            Escalation reason: {conv.escalationReason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {conv.escalated && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={updatingId === `conv-${conv.id}`}
                            onClick={() => handleResolveConversation(conv.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Resolved</span>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setExpandedConvIds((prev) => ({
                              ...prev,
                              [conv.id]: !prev[conv.id],
                            }))
                          }
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                          <span>Transcript</span>
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border bg-muted/30 p-4 space-y-2.5">
                        {conv.messages.length === 0 ? (
                          <p className="text-xs text-muted-foreground">
                            No messages recorded.
                          </p>
                        ) : (
                          conv.messages.map((msg) => (
                            <div
                              key={msg.id}
                              className="rounded-lg border border-border bg-card p-3 text-xs"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold uppercase tracking-wide text-[10px] text-primary">
                                  {msg.role}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatDateTime(msg.createdAt)}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap text-foreground">
                                {msg.content || '(Tool invocation only)'}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="space-y-3">
            {filteredTickets.length === 0 ? (
              <Card>
                <CardContent className="p-10 text-center text-sm text-muted-foreground">
                  No support tickets found.
                </CardContent>
              </Card>
            ) : (
              filteredTickets.map((ticket) => (
                <Card key={ticket.id}>
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary">
                          {ticket.ticketCode}
                        </span>
                        <Badge
                          variant={
                            ticket.priority === 'urgent' || ticket.priority === 'high'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {ticket.priority} priority
                        </Badge>
                        <Badge
                          variant={
                            ticket.status === 'resolved'
                              ? 'success'
                              : ticket.status === 'in_progress'
                                ? 'info'
                                : 'warning'
                          }
                        >
                          {ticket.status.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(ticket.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground">{ticket.summary}</p>
                      {ticket.conversationId && (
                        <p className="text-[11px] font-mono text-muted-foreground">
                          Conversation: {ticket.conversationId}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(['open', 'in_progress', 'resolved'] as const).map((status) => (
                        <Button
                          key={status}
                          size="sm"
                          variant={ticket.status === status ? 'default' : 'outline'}
                          disabled={updatingId === `ticket-${ticket.id}`}
                          onClick={() => handleTicketStatusChange(ticket.id, status)}
                        >
                          {status === 'in_progress'
                            ? 'In Progress'
                            : status.charAt(0).toUpperCase() + status.slice(1)}
                        </Button>
                      ))}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {activeTab === 'tools' && (
          <div className="space-y-2.5">
            {filteredLogs.length === 0 ? (
              <Card>
                <CardContent className="p-10 text-center text-sm text-muted-foreground">
                  No tool calls logged yet.
                </CardContent>
              </Card>
            ) : (
              filteredLogs.map((log) => {
                const isExpanded = Boolean(expandedLogIds[log.id]);
                return (
                  <Card key={log.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLogIds((prev) => ({
                          ...prev,
                          [log.id]: !prev[log.id],
                        }))
                      }
                      className="w-full p-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className="font-mono text-xs font-semibold text-primary">
                          {log.toolName}
                        </span>
                        <Badge variant={log.success ? 'success' : 'destructive'}>
                          {log.success ? 'success' : 'failed'}
                        </Badge>
                        {log.conversationId && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {log.conversationId}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3" />
                          {log.durationMs} ms
                        </span>
                        <span>{formatDateTime(log.createdAt)}</span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border bg-muted/30 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                        <div>
                          <div className="font-semibold text-foreground mb-1">
                            Inputs
                          </div>
                          <pre className="rounded-lg border border-border bg-card p-2.5 overflow-x-auto max-h-60">
                            {JSON.stringify(log.inputs, null, 2)}
                          </pre>
                        </div>
                        <div>
                          <div className="font-semibold text-foreground mb-1">
                            Outputs
                          </div>
                          <pre className="rounded-lg border border-border bg-card p-2.5 overflow-x-auto max-h-60">
                            {JSON.stringify(log.outputs, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
