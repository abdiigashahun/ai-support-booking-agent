import { createGoogleGenerativeAI } from '@ai-sdk/google';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
}

export function getGeminiModel() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  const google = createGoogleGenerativeAI({ apiKey });
  const modelId = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  return google(modelId);
}

export interface FriendlyApiError {
  status: number;
  code: string;
  message: string;
}

export function classifyAiError(error: unknown): FriendlyApiError {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMessage.toLowerCase();

  if (rawMessage === 'MISSING_GEMINI_API_KEY' || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 503,
      code: 'AI_NOT_CONFIGURED',
      message:
        'The AI assistant is temporarily unavailable because the Gemini API key is missing or invalid. Please contact the site administrator.',
    };
  }

  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Our AI assistant has reached its free-tier Gemini request quota for the moment. Please wait a minute and try again, or call BrightSmile Dental at (512) 555-0148.',
    };
  }

  if (lower.includes('database_url') || lower.includes('econnrefused') || lower.includes('neon')) {
    return {
      status: 503,
      code: 'DATABASE_UNAVAILABLE',
      message:
        'Our clinic booking database is temporarily unreachable. Please try again shortly or call (512) 555-0148.',
    };
  }

  return {
    status: 500,
    code: 'ASSISTANT_ERROR',
    message:
      'Something went wrong while generating a response. Please try again in a moment.',
  };
}
