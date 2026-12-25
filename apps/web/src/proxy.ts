import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { CONSENT_COOKIE, parseConsent } from "./lib/legal";
import { SITE_URL } from "./lib/site-url";
import { SUPABASE_KEY, SUPABASE_URL } from "./lib/supabase/config";

const intl = createMiddleware(routing);

/** Locale routing, then a session refresh for visitors who are signed in. */
export default async function proxy(request: NextRequest) {
  // One address only: with «www» the visitor would have a second bag, a second sign-in and second settings.
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(",")[0]!.trim().toLowerCase();
  if (request.method === "GET" && host === `www.${new URL(SITE_URL).host}`) return NextResponse.redirect(`${SITE_URL}${request.nextUrl.pathname}${request.nextUrl.search}`, 308);
  // First visit: Polish, whatever the browser says. Afterwards the NEXT_LOCALE cookie remembers the choice.
  let req = request;
  if (!request.cookies.has("NEXT_LOCALE")) {
    const headers = new Headers(request.headers);
    headers.set("accept-language", "pl");
    req = new NextRequest(request, { headers });
  }
  const response = intl(req);
  // For search engines: every page says which address is its own (without filters and tracking words), and the pages inside
  // the HOV APP, which repeat those of the site, stay out of the results. The page that presents the app stays in.
  const at = request.nextUrl.pathname.replace(/\/+$/, "");
  if (/^\/(pl|en|it)(\/|$)/.test(at) && !response.headers.get("location")) {
    if (/^\/[a-z]{2}\/hovapp\/./.test(at)) response.headers.set("X-Robots-Tag", "noindex, follow");
    else response.headers.append("Link", `<${SITE_URL}${at}>; rel="canonical"`);
  }
  // Optional cookies only after the visitor said yes in the cookie banner (Admin › Legal & cookies).
  const consent = parseConsent(request.cookies.get(CONSENT_COOKIE)?.value);
  // Home A/B test: a lasting random bucket 0-99 for this browser (the share of version B is set in Admin › Extras).
  if (consent?.a && !request.cookies.has("hov_ab")) response.cookies.set("hov_ab", String(Math.floor(Math.random() * 100)), { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  // Country from the host's geo header, when there is one: visitors outside Poland see euro prices first.
  if (consent?.p && !request.cookies.has("hov_cc")) {
    const cc = ["cf-ipcountry", "x-vercel-ip-country", "cloudfront-viewer-country", "x-country-code", "x-geo-country", "x-hcdn-country", "x-client-country"].map((h) => request.headers.get(h)).find((v) => v && /^[A-Za-z]{2}$/.test(v));
    if (cc) response.cookies.set("hov_cc", cc.toUpperCase(), { path: "/", maxAge: 2_592_000, sameSite: "lax" });
  }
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
