import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { publicOrigin, safePath } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

const TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

/**
 * Links in the house e-mails (sent by the `hov-mail` function) land here with a token hash.
 * Unlike the PKCE code, a token hash works on any device: the e-mail can be opened on the phone
 * even when the request started on the computer.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = publicOrigin(request);
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") ?? "";
  const next = safePath(url.searchParams.get("next"));
  const locale = next.match(/^\/(pl|en|it)(\/|$)/)?.[1] ?? "pl";
  if (!token_hash || !TYPES.has(type)) return NextResponse.redirect(new URL(`/${locale}/login?error=link`, origin));
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash });
  if (error) {
    const where = type === "recovery" ? "forgot-password" : "login";
    return NextResponse.redirect(new URL(`/${locale}/${where}?error=link`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
