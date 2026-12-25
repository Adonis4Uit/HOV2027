import "server-only";
import en from "../../messages/en.json";
import it from "../../messages/it.json";
import pl from "../../messages/pl.json";
import { PLACES } from "./places";
import index from "./text-index.json";
import { openable } from "./text-open";
import type { L, NsWhere } from "./text-kind";

const NS = (index as unknown as { ns: Record<string, string[]> }).ns;
const M = { pl, en, it } as unknown as Record<L, Record<string, Record<string, unknown>>>;
const say = (x: unknown) => (typeof x === "string" && x.length < 90 ? x.replace(/<[^>]+>/g, "").replace(/\{[^}]+\}/g, "…").split(/ [|·] House of Venus/)[0]! : "");
/** The name of a page for people: from the list of places, otherwise from its own title. */
function pageName(route: string, lang: L): string {
  const at = PLACES.find((p) => p.route === route);
  if (at) return at.name[lang];
  const app = route.startsWith("/hovapp/");
  const own = Object.entries(NS).filter(([, p]) => p.includes(route)).sort((a, b) => a[1].length - b[1].length).slice(0, 6);
  for (const w of ["metaTitle", "title", "h1"]) for (const [n, p] of own) if (p.length < 5) { const v = say(M[lang][n]?.[w]); if (v) return app && !/HOV APP/i.test(v) ? `HOV APP › ${v}` : v; }
  // A page of the app that repeats one of the site has the same name.
  if (app && Object.values(NS).some((p) => p.includes(route.slice(7)))) return `HOV APP › ${pageName(route.slice(7), lang)}`;
  return route;
}
const kept: Partial<Record<L, Record<string, NsWhere>>> = {};
/** For every group of texts, the pages that show it. */
export function textWhere(lang: L): Record<string, NsWhere> {
  return (kept[lang] ??= Object.fromEntries(Object.entries(NS).map(([n, p]) => {
    if (p[0] === "*") return [n, { all: true, pages: [], more: 0 }];
    // The page closest to the group first: short addresses of the site, then the app.
    const list = [...p].sort((a, b) => Number(a.startsWith("/hovapp")) - Number(b.startsWith("/hovapp")));
    const pages = list.slice(0, 8).map((r) => ({ route: r, name: pageName(r, lang), link: openable(r) ?? "" }));
    return [n, { pages, more: list.length - pages.length }];
  })));
}
