import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { SUPABASE_KEY, SUPABASE_URL } from "./lib/supabase/config";

const intl = createMiddleware(routing);

/** Locale routing, then a session refresh for visitors who are signed in. */
export default async function proxy(request: NextRequest) {
  // First visit: Polish, whatever the browser says. Afterwards the NEXT_LOCALE cookie remembers the choice.
  let req = request;
  if (!request.cookies.has("NEXT_LOCALE")) {
    const headers = new Headers(request.headers);
    headers.set("accept-language", "pl");
    req = new NextRequest(request, { headers });
  }
  const response = intl(req);
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  // Refresh the session, but never keep the page waiting on a slow auth server.
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([supabase.auth.getUser().catch(() => null), new Promise((r) => { timer = setTimeout(r, 4000); })]);
  clearTimeout(timer);
  return response;
}

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
