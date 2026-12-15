import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Server side of sign-out: revokes the session and deletes every Supabase cookie, chunks included. */
export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" }).catch(() => undefined);
  const store = await cookies();
  const res = NextResponse.json({ ok: true });
  for (const c of store.getAll()) {
    if (c.name.startsWith("sb-")) res.cookies.set(c.name, "", { path: "/", maxAge: 0 });
  }
  return res;
}
