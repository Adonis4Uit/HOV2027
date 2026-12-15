import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Email links (confirmation, password reset) land here and become a session. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const raw = url.searchParams.get("next") ?? "/en/account";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/en/account";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL(`/en/login?error=link`, url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
