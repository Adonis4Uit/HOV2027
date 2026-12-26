import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { getDrafts } from "@/lib/drafts";
import { createPublicClient } from "@/lib/supabase/public";
import { normalizeTraits, traitLines } from "@/lib/venus-traits-server";
import { routing } from "./routing";

type Tree = { [k: string]: string | Tree };

/** Writes "A.b.c" = value into the message tree, only where the key already exists as text. */
function setPath(tree: Tree, key: string, value: string) {
  const parts = key.split(".");
  let node: Tree = tree;
  for (let i = 0; i < parts.length - 1; i++) {
    const next = node[parts[i]!];
    if (!next || typeof next === "string") return;
    node = next;
  }
  const last = parts[parts.length - 1]!;
  if (typeof node[last] === "string") node[last] = value;
}

/** Every text of the site, with the edits made in the dashboard (Texts) laid over the files. */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const base = (await import(`../../messages/${locale}.json`)).default as Tree;
  let messages = base;
  let lines = traitLines(normalizeTraits(null), locale);
  try {
    const db = createPublicClient();
    const [{ data }, { data: st }] = await Promise.all([db.from("site_messages").select("key, value").eq("locale", locale), db.from("site_settings").select("value").eq("key", "venus_traits").maybeSingle()]);
    lines = traitLines(normalizeTraits(st?.value), locale);
    const mine = (await getDrafts())?.text[locale];
    if (data?.length || mine) {
      messages = structuredClone(base);
      // In the open draft a text without a value is the original one again: the published edit is left out.
      for (const r of data ?? []) if (!mine || mine[r.key] !== null) setPath(messages, r.key, r.value);
      for (const [k, v] of Object.entries(mine ?? {})) if (v) setPath(messages, k, v);
    }
  } catch {
    /* files only */
  }
  // Fabrics and silhouettes of the signs come from Admin › Venus features, everywhere the site names them.
  const over = (ns: string, f: (s: keyof typeof lines) => Tree) => Object.fromEntries(Object.entries(messages[ns] as Tree).map(([k, v]) => [k, k in lines && typeof v === "object" ? { ...v, ...f(k as keyof typeof lines) } : v])) as Tree;
  messages = { ...messages, Style: over("Style", (s) => ({ fabrics: lines[s].fabrics })), GuideSigns: over("GuideSigns", (s) => (lines[s].silhouettes ? { silhouettes: lines[s].silhouettes } : ({} as Tree))) };
  // Dates and hours in Polish (and Italian) time, whatever clock the server has: before, between midnight and one the app still showed yesterday.
  return { locale, messages, timeZone: "Europe/Warsaw" };
});
