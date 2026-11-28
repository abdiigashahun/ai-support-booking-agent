'use client';

import { useChat } from '@ai-sdk/react';
import {
  DefaultChatTransport,
  getToolName,
  isTextUIPart,
  isToolUIPart,
} from 'ai';
import {
  AlertCircle,
  Bot,
  Calendar,
  HelpCircle,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MESSAGE_LENGTH } from '@/lib/agent/schemas';
import { cn } from '@/lib/utils';
import { MessageContent } from './message-content';
import { ToolActionChip } from './tool-action-chip';

const STARTER_PROMPTS = [
  {
    icon: HelpCircle,
    label: 'Pricing & Hours',
    prompt: 'What are your clinic hours, and how much is teeth whitening?',
  },
  {
    icon: Calendar,
    label: 'Check Tomorrow',
    prompt: 'What appointment slots are open tomorrow?',
  },
  {
    icon: Sparkles,
    label: 'Lookup Demo Booking',
    prompt: 'Can you look up the appointment for sarah@example.com?',
  },
  {
    icon: ShieldAlert,
    label: 'Billing Support',
    prompt:
      'My insurance denied part of a filling claim and I need a human billing specialist to review it.',
  },
];

function createConversationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `conv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `conv_${Math.random().toString(36).slice(2, 14)}`;
}

function parseFriendlyErrorMessage(error: Error): string {
  const raw = error.message || '';
  try {
    const parsed = JSON.parse(raw) as { message?: string };
    if (parsed && typeof parsed.message === 'string') {
      return parsed.message;
    }
  } catch {
    // Not JSON; return plain message
  }
  if (raw.toLowerCase().includes('429') || raw.toLowerCase().includes('rate limit')) {
    return 'Rate limit reached. Please wait a bit before sending more messages.';
  }
  return raw || 'Unable to reach the assistant right now. Please try again.';
}

export function ChatWidget({
  externalPrompt,
  onExternalPromptConsumed,
}: {
  externalPrompt?: string | null;
  onExternalPromptConsumed?: () => void;
}) {
  const [chatResetCount, setChatResetCount] = useState(0);
  const [input, setInput] = useState('');
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const conversationIdRef = useRef<string | null>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
      }),
    []
  );

  const {
    messages,
    sendMessage,
    setMessages,
    status,
    stop,
    error,
    clearError,
  } = useChat({
    id: `brightsmile-chat-${chatResetCount}`,
    transport,
  });

  const isStreaming = status === 'submitted' || status === 'streaming';
  const trimmedInput = input.trim();
  const isTooLong = input.length > MAX_MESSAGE_LENGTH;
  const canSend = trimmedInput.length > 0 && !isTooLong && !isStreaming;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  useEffect(() => {
    if (externalPrompt && !isStreaming) {
      clearError();
      if (!conversationIdRef.current) {
        conversationIdRef.current = createConversationId();
      }
      void sendMessage(
        { text: externalPrompt },
        { body: { conversationId: conversationIdRef.current } }
      );
      onExternalPromptConsumed?.();
    }
  }, [externalPrompt, isStreaming, sendMessage, clearError, onExternalPromptConsumed]);

  function handleSend(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    if (!text || text.length > MAX_MESSAGE_LENGTH || isStreaming) return;
    clearError();
    if (!textToSend) {
      setInput('');
    }
    if (!conversationIdRef.current) {
      conversationIdRef.current = createConversationId();
    }
    void sendMessage(
      { text },
      { body: { conversationId: conversationIdRef.current } }
    );
  }

  function handleNewConversation() {
    if (isStreaming) stop();
    clearError();
    setMessages([]);
    setInput('');
    conversationIdRef.current = null;
    setChatResetCount((c) => c + 1);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)] min-h-[540px] max-h-[820px] rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">BrightSmile Receptionist</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Agent
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Answers clinic FAQs, checks slots, books appointments &amp; creates tickets
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleNewConversation}
          title="Start a new conversation"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Chat</span>
        </Button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto py-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary mb-3">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold">
              Welcome to BrightSmile Dental
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-5">
              Ask about our treatments, insurance, or clinic hours—or book an
              appointment directly in chat and watch the agent&apos;s tools run live.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
              {STARTER_PROMPTS.map((starter) => {
                const Icon = starter.icon;
                return (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => handleSend(starter.prompt)}
                    className="group flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-left transition-all hover:border-primary/50 hover:bg-accent/30 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Icon className="h-3.5 w-3.5" />
                      <span>{starter.label}</span>
                    </div>
                    <span className="text-xs text-muted-foreground line-clamp-2 group-hover:text-foreground transition-colors">
                      {starter.prompt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            const toolParts = message.parts.filter((part) => isToolUIPart(part));
            const textParts = message.parts.filter((part) => isTextUIPart(part));
            const combinedText = textParts.map((p) => p.text).join('');

            return (
              <div
                key={message.id}
                className={cn(
                  'flex items-start gap-2.5',
                  isUser ? 'flex-row-reverse' : 'flex-row'
                )}
              >
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                    isUser
                      ? 'border-primary/30 bg-primary text-primary-foreground'
                      : 'border-border bg-muted text-foreground'
                  )}
                >
                  {isUser ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>

                <div
                  className={cn(
                    'flex flex-col max-w-[85%] sm:max-w-[78%]',
                    isUser ? 'items-end' : 'items-start'
                  )}
                >
                  {!isUser && toolParts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {toolParts.map((part, idx) => {
                        const toolName = getToolName(part);
                        return (
                          <ToolActionChip
                            key={`${message.id}-tool-${idx}`}
                            toolName={toolName}
                            state={part.state}
                            input={'input' in part ? part.input : undefined}
                            output={'output' in part ? part.output : undefined}
                            errorText={
                              'errorText' in part ? part.errorText : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  )}

                  {(combinedText.length > 0 || isUser) && (
                    <div
                      className={cn(
                        'rounded-2xl px-4 py-2.5 shadow-xs',
                        isUser
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'border border-border bg-muted/50 text-foreground rounded-tl-sm'
                      )}
                    >
                      <MessageContent text={combinedText} />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Typing / Streaming Indicator */}
        {status === 'submitted' && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-foreground">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-tl-sm border border-border bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce" />
                <span className="ml-1.5 text-xs text-muted-foreground">
                  Agent is thinking...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Friendly Error Banner */}
      {error && (
        <div className="mx-4 mb-2 flex items-start justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{parseFriendlyErrorMessage(error)}</span>
          </div>
          <button
            type="button"
            onClick={() => clearError()}
            className="font-medium underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-border bg-muted/30 p-3 sm:p-4"
      >
        <div className="flex items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask about services, prices, or book an appointment..."
            rows={2}
            disabled={isStreaming}
            className="resize-none min-h-[48px] max-h-[140px] bg-card"
          />
          {isStreaming ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stop()}
              aria-label="Stop response"
              className="h-11 w-11 shrink-0"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className="h-11 px-4 shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Enter to send · Shift+Enter for new line</span>
          <span className={cn(isTooLong && 'text-destructive font-medium')}>
            {input.length} / {MAX_MESSAGE_LENGTH}
          </span>
        </div>
      </form>
    </div>
  );
}
