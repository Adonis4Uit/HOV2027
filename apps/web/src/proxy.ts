import { createServerClient } from "@supabase/ssr";
import { type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { SUPABASE_KEY, SUPABASE_URL } from "./lib/supabase/config";

const intl = createMiddleware(routing);

/** Locale routing, then a session refresh for visitors who are signed in. */
export default async function proxy(request: NextRequest) {
  const response = intl(request);
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
