import type { NextRequest } from "next/server";

interface Bucket {
  timestamps: number[];
}

const MAX_BUCKETS = 5000;
const buckets = new Map<string, Bucket>();
const inFlightCounts = new Map<string, number>();
let lastPruneAt = 0;

function pruneBuckets(now: number, maxWindowMs: number): void {
  if (now - lastPruneAt >= 60_000) {
    lastPruneAt = now;
    for (const [key, bucket] of buckets.entries()) {
      const fresh = bucket.timestamps.filter((t) => now - t < maxWindowMs);
      if (fresh.length === 0) buckets.delete(key);
      else bucket.timestamps = fresh;
    }
  }
  while (buckets.size > MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Lightweight sliding-window in-memory rate limiter for API routes.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneBuckets(now, Math.max(windowMs, 15 * 60_000));

  const bucket = buckets.get(key) ?? { timestamps: [] };
  const cutoff = now - windowMs;
  const active = bucket.timestamps.filter((t) => t > cutoff);

  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    bucket.timestamps = active;
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  active.push(now);
  bucket.timestamps = active;
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    retryAfterSec: 0,
  };
}

/**
 * Bounded per-key in-flight concurrency limiter. Returns a release callback,
 * or null if maxConcurrent is already reached.
 */
export function acquireConcurrencySlot(
  key: string,
  maxConcurrent: number
): (() => void) | null {
  const current = inFlightCounts.get(key) ?? 0;
  if (current >= maxConcurrent) return null;
  inFlightCounts.set(key, current + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const next = (inFlightCounts.get(key) ?? 1) - 1;
    if (next <= 0) inFlightCounts.delete(key);
    else inFlightCounts.set(key, next);
  };
}

export function getClientIp(req: NextRequest): string {
  const vercelFwd = req.headers.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    const ip = vercelFwd.split(",")[0]?.trim();
    if (ip) return ip.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "local";
}
