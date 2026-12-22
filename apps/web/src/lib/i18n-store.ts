import { createHash } from "node:crypto";
import NS from "./i18n-ns.json";

/**
 * The texts for the browser, in a file of their own (/i18n/it-<version>.js) instead of inside every page: they were 350 KB in each
 * page and in many of the pages fetched ahead. The version is the fingerprint of the texts, edits of the dashboard included,
 * so browsers keep the file for a year and a changed text gets a new address.
 */
type Tree = Record<string, unknown>;
/** The last versions, shared by the two halves of the server (the pages and their drawing), which do not share modules. */
const store = ((globalThis as { __hovI18n?: Map<string, { json: string; messages: Tree }> }).__hovI18n ??= new Map());
const all = (NS as string[]).includes("*");

export function i18nVersion(locale: string, messages: Tree): string {
  const mine = all ? messages : Object.fromEntries((NS as string[]).filter((k) => k in messages).map((k) => [k, messages[k]]));
  const json = JSON.stringify(mine);
  const v = `${locale}-${createHash("sha1").update(json).digest("hex").slice(0, 12)}`;
  // Moved to the end: the oldest version not used any more leaves first.
  const hit = store.get(v) ?? { json, messages: mine };
  store.delete(v);
  store.set(v, hit);
  while (store.size > 12) store.delete(store.keys().next().value!);
  return v;
}
export const i18nJson = (v: string) => store.get(v)?.json ?? null;
