export type Limits = { perMinute: number; perDay: number; globalPerDay: number };

export const DEFAULT_LIMITS: Limits = { perMinute: 8, perDay: 40, globalPerDay: 1500 };

const MINUTE = 60_000;
const DAY = 86_400_000;

/*
 * Best-effort limits held in this server instance's memory. On serverless
 * hosting each instance counts separately, so this slows a casual abuser but
 * is not a spending cap: set a spend limit on the API key as the real ceiling.
 */
export function createLimiter(limits: Limits) {
  const byClient = new Map<string, number[]>();
  let all: number[] = [];
  return function allow(client: string): boolean {
    const now = Date.now();
    all = all.filter((t) => now - t < DAY);
    const mine = (byClient.get(client) ?? []).filter((t) => now - t < DAY);
    const lastMinute = mine.filter((t) => now - t < MINUTE).length;
    if (all.length >= limits.globalPerDay || mine.length >= limits.perDay || lastMinute >= limits.perMinute) {
      byClient.set(client, mine);
      return false;
    }
    mine.push(now);
    all.push(now);
    byClient.set(client, mine);
    if (byClient.size > 5000) byClient.clear();
    return true;
  };
}
