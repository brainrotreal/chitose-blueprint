/** The small part of the Firestore REST API Saku needs. Runs as the service account, so security rules don't apply. */
import type { Env } from "./env";
import { accessToken } from "./google";

type Value = Record<string, unknown>;
export type Data = Record<string, unknown>;
export interface Doc {
  id: string;
  /** Path below the database root, e.g. users/abc/sakuState/main */
  path: string;
  data: Data;
}

export interface Write {
  path: string;
  data: Data;
  /** create: must not exist. update: must exist. merge: either. Only the given top-level fields change. */
  mode: "create" | "update" | "merge";
  /** Fields set to the server's time. */
  serverTime?: string[];
  /** Fields to increment. New values come back from commit(), in order. */
  increment?: Record<string, number>;
}

export function encode(v: unknown): Value {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: encodeFields(v as Data) } };
}
const encodeFields = (d: Data) =>
  Object.fromEntries(
    Object.entries(d)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, encode(v)])
  );

/** Timestamps come back as milliseconds. */
export function decode(v: Value): unknown {
  if ("integerValue" in v) return Number(v.integerValue);
  if ("timestampValue" in v) return Date.parse(v.timestampValue as string);
  if ("arrayValue" in v) return ((v.arrayValue as { values?: Value[] }).values ?? []).map(decode);
  if ("mapValue" in v) return decodeFields((v.mapValue as { fields?: Record<string, Value> }).fields);
  if ("nullValue" in v) return null;
  return Object.values(v)[0];
}
const decodeFields = (f: Record<string, Value> = {}): Data => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));

interface RawDoc {
  name: string;
  fields?: Record<string, Value>;
}

export class Firestore {
  private root: string;
  constructor(private env: Env) {
    this.root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  }

  private async call<T>(suffix: string, body: unknown): Promise<T> {
    const res = await fetch(`https://firestore.googleapis.com/v1/${this.root}${suffix}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken(this.env)}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Firestore ${suffix.split(":").pop()} failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
    return (await res.json()) as T;
  }

  private doc(raw: RawDoc): Doc {
    const path = raw.name.slice(this.root.length + 1);
    return { id: path.slice(path.lastIndexOf("/") + 1), path, data: decodeFields(raw.fields) };
  }

  /** Reads several documents in one request. Missing ones are null. */
  async getAll(paths: string[]): Promise<(Data | null)[]> {
    const rows = await this.call<{ found?: RawDoc }[]>(":batchGet", { documents: paths.map((p) => `${this.root}/${p}`) });
    const found = new Map(rows.flatMap((r) => (r.found ? [[r.found.name, this.doc(r.found).data] as const] : [])));
    return paths.map((p) => found.get(`${this.root}/${p}`) ?? null);
  }

  /** Runs a StructuredQuery on a collection below `parent` ("" for the root). */
  async query(parent: string, structuredQuery: Data): Promise<Doc[]> {
    const rows = await this.call<{ document?: RawDoc }[]>(`${parent ? `/${parent}` : ""}:runQuery`, { structuredQuery });
    return rows.flatMap((r) => (r.document ? [this.doc(r.document)] : []));
  }

  /** Applies all writes atomically. Returns the incremented values, in order. */
  async commit(writes: Write[]): Promise<number[]> {
    const res = await this.call<{ writeResults?: { transformResults?: Value[] }[] }>(":commit", {
      writes: writes.map((w) => {
        const fields = encodeFields(w.data);
        const updateTransforms = [
          ...Object.entries(w.increment ?? {}).map(([fieldPath, n]) => ({ fieldPath, increment: encode(n) })),
          ...(w.serverTime ?? []).map((fieldPath) => ({ fieldPath, setToServerValue: "REQUEST_TIME" })),
        ];
        return {
          update: { name: `${this.root}/${w.path}`, fields },
          updateMask: { fieldPaths: Object.keys(fields) },
          ...(updateTransforms.length ? { updateTransforms } : {}),
          ...(w.mode === "merge" ? {} : { currentDocument: { exists: w.mode === "update" } }),
        };
      }),
    });
    return (res.writeResults ?? []).flatMap((r, i) =>
      (r.transformResults ?? []).slice(0, Object.keys(writes[i].increment ?? {}).length).map((v) => Number(decode(v)))
    );
  }
}
