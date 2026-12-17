/**
 * POST /api/files/put — the edge functions store a file on the site server.
 * Headers: x-hov-files-key (Vault key), x-path (relative path), x-private: "1" for the vault folder. Body: the bytes.
 * → { ok, path, url, dup }  (url only for public files: /files/<path>)
 */
import { keyOk } from "@/lib/files/auth";
import { put } from "@/lib/files/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await keyOk(req.headers.get("x-hov-files-key")))) return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  const rel = req.headers.get("x-path") ?? "";
  const scope = req.headers.get("x-private") === "1" ? "private" : "public";
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > 60 * 1024 * 1024) return Response.json({ ok: false, error: "size" }, { status: 400 });
  try {
    const r = await put(scope, rel, bytes);
    return Response.json({ ok: true, ...r });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "error" }, { status: 500 });
  }
}

/** DELETE /api/files/put?path=…&private=1 — the edge functions remove a file they stored. */
export async function DELETE(req: Request) {
  if (!(await keyOk(req.headers.get("x-hov-files-key")))) return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  const u = new URL(req.url);
  const { remove } = await import("@/lib/files/store");
  await remove(u.searchParams.get("private") === "1" ? "private" : "public", u.searchParams.get("path") ?? "").catch(() => null);
  return Response.json({ ok: true });
}

/** GET /api/files/put?path=…&private=1 — the edge functions read a file back (to move it between folders). */
export async function GET(req: Request) {
  if (!(await keyOk(req.headers.get("x-hov-files-key")))) return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  const u = new URL(req.url);
  const { read, mimeOf } = await import("@/lib/files/store");
  const p = u.searchParams.get("path") ?? "";
  try {
    const b = await read(u.searchParams.get("private") === "1" ? "private" : "public", p);
    return new Response(b as unknown as BodyInit, { headers: { "Content-Type": mimeOf(p), "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: "notfound" }, { status: 404 });
  }
}
