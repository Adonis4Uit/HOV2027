"use client";
/** One request to /api/admin/draft. After «on», «off» and «publish» the page has to be loaded again: what the browser keeps belongs to the other version. */
export async function draftOp(op: "on" | "off" | "publish" | "drop", row?: { what: string; key: string; lang: string }): Promise<{ ok: boolean; error?: string; n?: number }> {
  try { const r = await fetch("/api/admin/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, ...row }), cache: "no-store" }); return (await r.json()) as { ok: boolean; error?: string; n?: number }; } catch { return { ok: false, error: "net" }; }
}
