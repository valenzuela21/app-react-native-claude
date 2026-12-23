/**
 * Retry scheduling helpers.
 *
 * The delay ladder follows `system-architecture.md` §12.8 (5s, 15s, 30s, 60s,
 * then exponential with a ceiling) and adds jitter so that many devices coming
 * back online together do not stampede the backend in lockstep.
 */

const BASE_DELAYS_MS: readonly number[] = [5_000, 15_000, 30_000, 60_000];
const MAX_DELAY_MS = 15 * 60 * 1000;
const JITTER_RATIO = 0.25;

/**
 * Delay before the next attempt.
 *
 * @param retryCount Attempts already made, including the one that just failed.
 */
export function backoffDelayMs(retryCount: number, random: () => number = Math.random): number {
  const index = Math.max(0, retryCount - 1);

  let base: number;

  if (index < BASE_DELAYS_MS.length) {
    base = BASE_DELAYS_MS[index];
  } else {
    const lastBase = BASE_DELAYS_MS[BASE_DELAYS_MS.length - 1];
    const exponent = index - BASE_DELAYS_MS.length + 1;
    base = Math.min(MAX_DELAY_MS, lastBase * 2 ** exponent);
  }

  const jitter = base * JITTER_RATIO * random();
  return Math.round(Math.min(MAX_DELAY_MS * (1 + JITTER_RATIO), base + jitter));
}

/** Absolute ISO-8601 UTC deadline for the next attempt. */
export function nextAttemptAt(
  retryCount: number,
  from: Date = new Date(),
  random: () => number = Math.random
): string {
  return new Date(from.getTime() + backoffDelayMs(retryCount, random)).toISOString();
}

/** Cutoff for the retention policy, as an ISO-8601 UTC string. */
export function retentionCutoff(days: number, from: Date = new Date()): string {
  return new Date(from.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}
