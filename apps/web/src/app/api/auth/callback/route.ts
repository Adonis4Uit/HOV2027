import { NextResponse, type NextRequest } from "next/server";
import { publicOrigin, safePath } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

/** Email links of the PKCE flow land here and become a session. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = publicOrigin(request);
  const code = url.searchParams.get("code");
  const next = safePath(url.searchParams.get("next"));
  const locale = next.match(/^\/(pl|en|it)(\/|$)/)?.[1] ?? "pl";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL(`/${locale}/login?error=link`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
