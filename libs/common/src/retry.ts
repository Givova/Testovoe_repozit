export function nextRetryDelay(baseDelayMs: number, attempt: number): number {
  return baseDelayMs * Math.max(1, attempt);
}

export function readNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
