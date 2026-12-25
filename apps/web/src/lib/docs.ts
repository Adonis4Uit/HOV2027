/** A private document of the house (C49): bucket «house-docs», only administrators. */
export type Doc = { path: string; name: string; at: string };
export const cleanDocs = (v: unknown): Doc[] => (Array.isArray(v) ? v : []).filter((x): x is Doc => typeof x?.path === "string" && !!x.path).map((x) => ({ path: x.path, name: String(x.name ?? x.path.split("/").pop()).slice(0, 120), at: String(x.at ?? "") }));
