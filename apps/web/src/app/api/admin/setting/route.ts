import { NextRequest, NextResponse } from "next/server";
import { setSetting } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";

/**
 * Save one site setting (the same checks as the server action `setSetting`: role per key, allowed keys).
 * The dashboard saves through this route: a route keeps working when a new version of the site was published while
 * the page was open (a server action of the old page would not be found any more and the page would reload).
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { key?: unknown; value?: unknown } | null;
  if (!body || typeof body.key !== "string") return NextResponse.json({ ok: false, error: "json" }, { status: 400 });
  try {
    const r = await setSetting(body.key, body.value);
    return NextResponse.json(r, { status: r.ok ? 200 : r.error === "forbidden" ? 403 : 400 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message.slice(0, 200) : "error" }, { status: 500 });
  }
}
