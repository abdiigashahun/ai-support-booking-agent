import crypto from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { rateLimits } from '@/db/schema';

export const DAILY_MESSAGE_LIMIT = 20;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
  provider: 'upstash' | 'postgres' | 'memory';
}

let upstashLimiter: Ratelimit | null = null;

function getUpstashLimiter(): Ratelimit | null {
  if (upstashLimiter) return upstashLimiter;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const redis = new Redis({ url, token });
  upstashLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(DAILY_MESSAGE_LIMIT, '24 h'),
    prefix: 'brightsmile:chat',
  });
  return upstashLimiter;
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export function hashIdentifier(raw: string): string {
  const salt = process.env.ADMIN_PASSWORD || 'brightsmile-rate-limit';
  return crypto.createHmac('sha256', salt).update(raw).digest('hex').slice(0, 24);
}

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

function getNextUtcMidnight(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

export async function checkChatRateLimit(request: Request): Promise<RateLimitResult> {
  const ipHash = hashIdentifier(extractClientIp(request));

  const upstash = getUpstashLimiter();
  if (upstash) {
    const res = await upstash.limit(ipHash);
    return {
      allowed: res.success,
      limit: res.limit,
      remaining: Math.max(0, res.remaining),
      resetAt: new Date(res.reset),
      provider: 'upstash',
    };
  }

  const nextReset = getNextUtcMidnight();

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const key = `chat:${ipHash}`;
      const [row] = await db
        .insert(rateLimits)
        .values({
          key,
          count: 1,
          resetAt: nextReset,
        })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            count: sql`CASE WHEN ${rateLimits.resetAt} <= now() THEN 1 ELSE ${rateLimits.count} + 1 END`,
            resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= now() THEN ${nextReset.toISOString()}::timestamptz ELSE ${rateLimits.resetAt} END`,
          },
        })
        .returning();

      const count = row?.count ?? 1;
      return {
        allowed: count <= DAILY_MESSAGE_LIMIT,
        limit: DAILY_MESSAGE_LIMIT,
        remaining: Math.max(0, DAILY_MESSAGE_LIMIT - count),
        resetAt: row?.resetAt ?? nextReset,
        provider: 'postgres',
      };
    } catch {
      // Fall back to process memory if DB is unavailable
    }
  }

  const nowMs = Date.now();
  const existing = memoryBuckets.get(ipHash);
  if (!existing || existing.resetAt <= nowMs) {
    const resetAtMs = nextReset.getTime();
    memoryBuckets.set(ipHash, { count: 1, resetAt: resetAtMs });
    return {
      allowed: true,
      limit: DAILY_MESSAGE_LIMIT,
      remaining: DAILY_MESSAGE_LIMIT - 1,
      resetAt: nextReset,
      provider: 'memory',
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= DAILY_MESSAGE_LIMIT,
    limit: DAILY_MESSAGE_LIMIT,
    remaining: Math.max(0, DAILY_MESSAGE_LIMIT - existing.count),
    resetAt: new Date(existing.resetAt),
    provider: 'memory',
  };
}
