import { hasLocale } from "next-intl";
import { getMessages } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { i18nJson, i18nVersion } from "@/lib/i18n-store";

export const dynamic = "force-dynamic";

/** /i18n/it-<version>.js: the texts of the site for the browser (see lib/i18n-store.ts). */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = /^([a-z]{2})-([0-9a-f]{12})\.js$/.exec((await params).file);
  if (!m || !hasLocale(routing.locales, m[1])) return new Response("", { status: 404 });
  const asked = `${m[1]}-${m[2]}`;
  let v = asked, json = i18nJson(asked);
  // After a new publication the server starts empty: the texts of now, which are nearly always the same version.
  if (!json) { v = i18nVersion(m[1], (await getMessages({ locale: m[1] })) as Record<string, unknown>); json = i18nJson(v); }
  const safe = (json ?? "{}").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return new Response(`(self.__hovI18n=self.__hovI18n||{})[${JSON.stringify(asked)}]=${safe};dispatchEvent(new Event("hov:i18n"));`, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      // Another version than the one asked for (an old page still open): shown, but not kept.
      "Cache-Control": v === asked ? "public, max-age=31536000, immutable" : "public, max-age=60",
    },
  });
}
