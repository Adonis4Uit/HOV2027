export type ChangeRow = { id: number; at: string; user_id: string | null; tbl: string; row_key: string; op: "insert" | "update" | "delete"; before: Record<string, unknown> | null; after: Record<string, unknown> | null; undone_at: string | null };
export type Diff = { path: string; from: string; to: string };

const short = (v: unknown) => { const s = v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v); return s.length > 160 ? `${s.slice(0, 160)}…` : s; };
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
/** The single fields that differ between two values, in the order they appear; at most `max`, and how many were left out. */
export function diffs(before: unknown, after: unknown, max = 10): { list: Diff[]; more: number } {
  const all: Diff[] = [];
  const walk = (a: unknown, b: unknown, path: string) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if (plain(a) && plain(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], path ? `${path} › ${k}` : k); return; }
    all.push({ path, from: short(a), to: short(b) });
  };
  walk(before ?? {}, after ?? {}, "");
  // Settings and contents keep everything in one column called «value»: it says nothing to a person.
  return { list: all.slice(0, max).map((d) => ({ ...d, path: d.path.replace(/^value( › )?/, "") })), more: Math.max(0, all.length - max) };
}
