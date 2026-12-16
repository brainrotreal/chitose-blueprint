// Streaks count calendar days on the user's device, not 24-hour blocks.

/** Whole calendar days from `iso` to `now`. Infinity when the date is missing or unreadable. */
export function daysSince(iso: string | undefined, now = new Date()): number {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return Infinity;
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.max(0, Math.round((day(now) - day(d)) / 86_400_000));
}

/** The streak after finishing a rep now. */
export function nextStreak(current: number, lastActive: string | undefined, now = new Date()): number {
  const gap = daysSince(lastActive, now);
  if (gap === 0) return Math.max(1, current);
  return gap === 1 ? current + 1 : 1;
}

/** The streak to show: a missed day means it is over, even before the next rep resets it. */
export function liveStreak(p: { streak?: number; lastActiveDate?: string } | null | undefined, now = new Date()): number {
  return p?.streak && daysSince(p.lastActiveDate, now) <= 1 ? p.streak : 0;
}
