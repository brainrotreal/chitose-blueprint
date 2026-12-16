/** Saku's tools for opening the user's saved exercises. The uid always comes from the verified token, never the model. */
import type { Firestore } from "./firestore";
import {
  containsText,
  describeWork,
  describeWorkList,
  FIND_WORK,
  isDocId,
  isWorkModule,
  parseBound,
  READ_WORK,
  toWorkItem,
  WORK_COLLECTION,
} from "../../src/ai/saku/SakuWork";

const PAGE = 12;
/** A keyword search reads this many per call, then hands back a cursor, to stay inside the free plan's CPU limit. */
const SCAN = 40;

export interface ToolResult {
  content: string;
  isError?: boolean;
}

export async function runWorkTool(
  db: Firestore,
  uid: string,
  name: string,
  input: unknown,
  tzOffsetMin: number
): Promise<ToolResult> {
  const a = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (!isWorkModule(a.module)) return { content: "Unknown module.", isError: true };
  const module = a.module;

  if (name === READ_WORK) {
    if (!isDocId(a.id)) return { content: "That id is not valid. Take it from find_past_work.", isError: true };
    const [data] = await db.getAll([`users/${uid}/${WORK_COLLECTION[module]}/${a.id}`]);
    if (!data) return { content: "No exercise with that id.", isError: true };
    return { content: describeWork(toWorkItem(module, a.id, data), tzOffsetMin) };
  }
  if (name !== FIND_WORK) return { content: `Unknown tool ${name}.`, isError: true };

  const from = parseBound(a.from, false, tzOffsetMin);
  const to = parseBound(a.to, true, tzOffsetMin);
  const needle = typeof a.contains === "string" ? a.contains.trim() : "";
  const limit = needle ? SCAN : PAGE;
  const bound = (op: string, ms: number) => ({
    fieldFilter: { field: { fieldPath: "timestamp" }, op, value: { integerValue: String(ms) } },
  });
  const filters = [
    ...(from === null ? [] : [bound("GREATER_THAN_OR_EQUAL", from)]),
    ...(to === null ? [] : [bound("LESS_THAN_OR_EQUAL", to)]),
  ];
  const docs = await db.query(`users/${uid}`, {
    from: [{ collectionId: WORK_COLLECTION[module] }],
    ...(filters.length ? { where: { compositeFilter: { op: "AND", filters } } } : {}),
    orderBy: [{ field: { fieldPath: "timestamp" }, direction: "DESCENDING" }],
    limit: limit + 1,
  });
  const items = docs.slice(0, limit).map((d) => toWorkItem(module, d.id, d.data));
  const older = docs.length > limit ? new Date(items[items.length - 1].timestamp - 1).toISOString() : null;
  return {
    content: describeWorkList(needle ? items.filter((w) => containsText(w, needle)) : items, older, tzOffsetMin),
  };
}
