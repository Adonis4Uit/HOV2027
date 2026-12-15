import { createPublicClient } from "@/lib/supabase/public";

/** Errors that reached a page's error screen in a visitor's browser, kept for the team (Supabase `client_errors`). */
export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { path?: string; message?: string; stack?: string; digest?: string | null };
    await createPublicClient().from("client_errors").insert({
      path: String(b.path ?? "").slice(0, 300),
      message: String(b.message ?? "").slice(0, 500),
      stack: String(b.stack ?? "").slice(0, 2000),
      digest: b.digest ? String(b.digest).slice(0, 100) : null,
      ua: (req.headers.get("user-agent") ?? "").slice(0, 300),
    });
  } catch { /* never fail the visitor */ }
  return new Response(null, { status: 204 });
}
