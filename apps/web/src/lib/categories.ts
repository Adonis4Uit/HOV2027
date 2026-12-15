import { tr } from "./articles";
import { createPublicClient } from "./supabase/public";

/** Product categories, managed from the dashboard: names in pl/en/it, order, shown or hidden. */
export type CategoryRow = { slug: string; name: Record<string, string>; sort: number; visible: boolean };

const FALLBACK: CategoryRow[] = [
  { slug: "dresses", name: { pl: "Sukienki", en: "Dresses", it: "Abiti" }, sort: 10, visible: true },
  { slug: "coats", name: { pl: "Płaszcze", en: "Coats", it: "Cappotti" }, sort: 20, visible: true },
  { slug: "tailoring", name: { pl: "Krawiectwo", en: "Tailoring", it: "Sartoria" }, sort: 30, visible: true },
  { slug: "tops", name: { pl: "Bluzki i koszule", en: "Tops & shirts", it: "Top e camicie" }, sort: 40, visible: true },
  { slug: "knitwear", name: { pl: "Dzianina", en: "Knitwear", it: "Maglieria" }, sort: 50, visible: true },
  { slug: "accessories", name: { pl: "Dodatki", en: "Accessories", it: "Accessori" }, sort: 120, visible: true },
];

export async function getCategories(): Promise<CategoryRow[]> {
  try {
    const { data, error } = await createPublicClient().from("product_categories").select("slug, name, sort, visible").order("sort").order("slug");
    if (error || !data?.length) return FALLBACK;
    return data as CategoryRow[];
  } catch {
    return FALLBACK;
  }
}

export const categoryLabel = (c: CategoryRow | undefined, slug: string, locale: string) => (c ? tr(c.name, locale) || slug : slug);
