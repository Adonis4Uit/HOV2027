import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { createPublicClient } from "@/lib/supabase/public";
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
  try {
    const { data } = await createPublicClient().from("site_messages").select("key, value").eq("locale", locale);
    if (data?.length) {
      messages = structuredClone(base);
      for (const r of data) setPath(messages, r.key, r.value);
    }
  } catch {
    /* files only */
  }
  return { locale, messages };
});
