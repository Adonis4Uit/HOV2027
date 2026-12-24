import { articleBySlug, coverOf, tr } from "./articles";
import { CHECKED, placesOf, type VintagePlaces } from "./vintage-places";

/** What the guide needs, the same on the site and in the app: the places, the picture of the article on markets, the article itself. */
export async function vintageProps(set: VintagePlaces, locale: string) {
  const a = await articleBySlug("paris-flea-market"), c = a ? coverOf(a) : null;
  return { places: placesOf(set), checked: CHECKED, img: typeof c === "string" ? c : (c?.src ?? null), story: a ? { slug: a.slug, title: tr(a.title, locale) } : null };
}
