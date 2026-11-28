import crypto from 'node:crypto';
import {
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai';
import { getDb, isDatabaseConfigured } from '@/db';
import { buildSystemPrompt } from '@/lib/agent/prompt';
import {
  chatRequestSchema,
  MAX_MESSAGE_LENGTH,
} from '@/lib/agent/schemas';
import {
  createPostgresAgentStore,
  ensureConversationExists,
  saveChatMessage,
} from '@/lib/agent/store';
import { createAgentTools } from '@/lib/agent/tools';
import { classifyAiError } from '@/lib/ai';
import { checkChatRateLimit } from '@/lib/rate-limit';

export const maxDuration = 30;

function extractTextFromUiMessage(msg: UIMessage): string {
  if (Array.isArray(msg.parts)) {
    return msg.parts
      .filter((part): part is { type: 'text'; text: string } => part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n')
      .trim();
  }
  return '';
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { error: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      {
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid chat payload.',
      },
      { status: 400 }
    );
  }

  const uiMessages = parsed.data.messages as unknown as UIMessage[];
  const lastMessage = uiMessages[uiMessages.length - 1];
  if (!lastMessage || lastMessage.role !== 'user') {
    return Response.json(
      {
        error: 'VALIDATION_ERROR',
        message: 'The latest message must be from the user.',
      },
      { status: 400 }
    );
  }

  const latestUserText = extractTextFromUiMessage(lastMessage);
  if (!latestUserText) {
    return Response.json(
      {
        error: 'EMPTY_MESSAGE',
        message: 'Please enter a message before sending.',
      },
      { status: 400 }
    );
  }

  if (latestUserText.length > MAX_MESSAGE_LENGTH) {
    return Response.json(
      {
        error: 'MESSAGE_TOO_LONG',
        message: `Messages are limited to ${MAX_MESSAGE_LENGTH} characters (received ${latestUserText.length}).`,
      },
      { status: 400 }
    );
  }

  const rateLimit = await checkChatRateLimit(request);
  const rateLimitHeaders = {
    'X-RateLimit-Limit': String(rateLimit.limit),
    'X-RateLimit-Remaining': String(rateLimit.remaining),
    'X-RateLimit-Reset': rateLimit.resetAt.toISOString(),
  };

  if (!rateLimit.allowed) {
    const retrySeconds = Math.max(
      1,
      Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
    );
    return Response.json(
      {
        error: 'RATE_LIMIT_EXCEEDED',
        message: `Daily demo limit reached (${rateLimit.limit} messages per day). Please try again tomorrow or call BrightSmile Dental at (512) 555-0148.`,
      },
      {
        status: 429,
        headers: {
          ...rateLimitHeaders,
          'Retry-After': String(retrySeconds),
        },
      }
    );
  }

  if (!isDatabaseConfigured()) {
    return Response.json(
      {
        error: 'DATABASE_NOT_CONFIGURED',
        message:
          'DATABASE_URL is not configured yet. Add your Neon Postgres connection string and run migrations + seed.',
      },
      { status: 503, headers: rateLimitHeaders }
    );
  }

  try {
    const model = await import('@/lib/ai').then((m) => m.getGeminiModel());
    const db = getDb();
    const conversationId = parsed.data.conversationId ?? `conv_${crypto.randomUUID()}`;

    await ensureConversationExists(db, conversationId);
    await saveChatMessage(db, {
      id: lastMessage.id || `user_${crypto.randomUUID()}`,
      conversationId,
      role: 'user',
      content: latestUserText,
      parts: lastMessage.parts ?? [{ type: 'text', text: latestUserText }],
    });

    const store = createPostgresAgentStore(db);
    const tools = createAgentTools({ conversationId, store });
    const modelMessages = await convertToModelMessages(uiMessages, {
      tools,
      ignoreIncompleteToolCalls: true,
    });

    const result = streamText({
      model,
      system: buildSystemPrompt(),
      messages: modelMessages,
      tools,
      stopWhen: isStepCount(6),
      abortSignal: request.signal,
    });

    const stream = toUIMessageStream({
      stream: result.stream,
      tools,
      originalMessages: uiMessages,
      generateMessageId: createIdGenerator({ prefix: 'msg', size: 16 }),
      onError: (err) => classifyAiError(err).message,
      onEnd: async ({ responseMessage, isAborted }) => {
        if (isAborted) return;
        const assistantText = extractTextFromUiMessage(responseMessage);
        try {
          await saveChatMessage(db, {
            id: responseMessage.id || `asst_${crypto.randomUUID()}`,
            conversationId,
            role: 'assistant',
            content: assistantText,
            parts: responseMessage.parts ?? [],
          });
        } catch {
          // Do not fail stream finalization if history write has a transient issue
        }
      },
    });

    return createUIMessageStreamResponse({
      stream,
      headers: rateLimitHeaders,
    });
  } catch (error) {
    const friendly = classifyAiError(error);
    return Response.json(
      {
        error: friendly.code,
        message: friendly.message,
      },
      { status: friendly.status, headers: rateLimitHeaders }
    );
  }
}
