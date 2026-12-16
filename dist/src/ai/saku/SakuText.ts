// Pure text helpers: tokenizing for memory recall, similarity for de-duplication, and loose date parsing.

const STOP = new Set(
  "a an the and or but if then so to of in on at for with from by is are was were be been am i me my mine you your it its this that these those we our they them their he she his her do did does done have has had not no yes just really very can could would should will want wanted get got go going about into out up down over more most some any all what when where why how which who".split(
    " "
  )
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/'s$/, ""))
    .filter((w) => w.length > 2 && !STOP.has(w));
}

export function jaccard(a: string, b: string): number {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((w) => {
    if (B.has(w)) inter++;
  });
  return inter / (A.size + B.size - inter);
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/**
 * Finds a rough "when" in free text, e.g. "tomorrow", "on friday", "tonight", "next week", "in 3 days".
 * Returns a timestamp a little after the event so Saku can ask how it went, or null.
 */
export function parseWhen(text: string, now = new Date()): number | null {
  const t = text.toLowerCase();
  const at = (d: Date, hour: number) => {
    const x = new Date(d);
    x.setHours(hour, 0, 0, 0);
    return x.getTime();
  };
  const addDays = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return d;
  };

  if (/\btonight\b/.test(t)) return at(addDays(1), 9);
  if (/\btoday\b/.test(t)) return at(now, 21);
  if (/\btomorrow\b/.test(t)) return at(addDays(1), 20);

  const inDays = t.match(/\bin (\d{1,2}) days?\b/);
  if (inDays) return at(addDays(Number(inDays[1])), 20);
  const inHours = t.match(/\bin (\d{1,2}) hours?\b/);
  if (inHours) return now.getTime() + Number(inHours[1]) * 3600_000;

  if (/\bnext week\b/.test(t)) return at(addDays(7), 19);
  if (/\bthis weekend\b|\bon the weekend\b/.test(t)) {
    const toSat = (6 - now.getDay() + 7) % 7 || 7;
    return at(addDays(toSat + 1), 19);
  }

  for (let i = 0; i < WEEKDAYS.length; i++) {
    if (new RegExp(`\\b(on |this |next )?${WEEKDAYS[i]}\\b`).test(t)) {
      let diff = (i - now.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      if (new RegExp(`\\bnext ${WEEKDAYS[i]}\\b`).test(t) && diff < 7) diff += 7;
      return at(addDays(diff), 20);
    }
  }
  return null;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function hoursBetween(a: number, b: number): number {
  return Math.abs(b - a) / 3600_000;
}

/** Extract the first JSON object from a model reply (handles code fences and leading prose). */
export function extractJsonObject(raw: string): unknown | null {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Local hour 0-23. With tzOffsetMin (from Date.getTimezoneOffset) it works on a server in UTC too. */
export function localHour(now: number, tzOffsetMin?: number): number {
  if (typeof tzOffsetMin !== "number") return new Date(now).getHours();
  return new Date(now - tzOffsetMin * 60_000).getUTCHours();
}

/** True when both times fall on the same local calendar day. */
export function sameLocalDay(a: number, b: number, tzOffsetMin?: number): boolean {
  if (typeof tzOffsetMin !== "number") return new Date(a).toDateString() === new Date(b).toDateString();
  const day = (t: number) => Math.floor((t - tzOffsetMin * 60_000) / 86_400_000);
  return day(a) === day(b);
}
