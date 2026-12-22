import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getSettings } from "@/lib/settings";
import { traitBrief } from "@/lib/venus-traits-server";

/** The house guide of the signs in plain English, for the AI functions (reports, deep readings, photo analysis). `?sign=leo` = one sign. */
export async function GET(req: Request) {
  const one = new URL(req.url).searchParams.get("sign");
  const c = (await getSettings()).venusTraits;
  const list = one && (SIGNS as readonly string[]).includes(one) ? [one as Sign] : [...SIGNS];
  return new Response(list.map((s) => traitBrief(c, s)).join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
