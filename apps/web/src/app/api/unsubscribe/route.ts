import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Newsletter unsubscribe by personal token. POST only (one-click from the mail client, RFC 8058,
 * and the button on /unsubscribe): link scanners that open GET links cannot remove anyone.
 */
export async function POST(request: NextRequest) {
  const t = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(t)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("newsletter_unsubscribe", { p_token: t });
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true, removed: !!data });
}
