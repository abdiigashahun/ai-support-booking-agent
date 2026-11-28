import { isDatabaseConfigured } from '@/db';
import { isAdminPasswordConfigured } from '@/lib/admin-auth';
import { getGeminiApiKey } from '@/lib/ai';

export async function GET() {
  return Response.json({
    ok: true,
    configured: {
      gemini: Boolean(getGeminiApiKey()),
      database: isDatabaseConfigured(),
      adminAuth: isAdminPasswordConfigured(),
      upstash: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
      ),
    },
  });
}
