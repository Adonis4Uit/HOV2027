import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { redirect } from "@/i18n/navigation";
import { getDesks } from "@/lib/desk-server";

type Any = Record<string, string | string[] | undefined>;
type Page = ComponentType<{ params: Promise<never>; searchParams: Promise<never> }>;
const as = (f: () => Promise<{ default: unknown }>) => async () => (await f()).default as Page;
/** The tools of the administration that a panel can hold: the same page, drawn inside the panel. `*` = one thing opened by its number. */
const TOOLS: Record<string, () => Promise<Page>> = {
  readings: as(() => import("../../../admin/readings/page")), style: as(() => import("../../../admin/style/page")), guides: as(() => import("../../../admin/guides/page")), community: as(() => import("../../../admin/community/page")), inbox: as(() => import("../../../admin/inbox/page")),
  help: as(() => import("../../../admin/help/page")), users: as(() => import("../../../admin/users/page")), "users/*": as(() => import("../../../admin/users/[id]/page")), newsletter: as(() => import("../../../admin/newsletter/page")),
  orders: as(() => import("../../../admin/orders/page")), "orders/*": as(() => import("../../../admin/orders/[id]/page")), products: as(() => import("../../../admin/products/page")), "products/new": as(() => import("../../../admin/products/new/page")),
  "orders/notebook": as(() => import("../../../admin/orders/notebook/page")), "products/series": as(() => import("../../../admin/products/series/page")), "guides/start": as(() => import("../../../admin/guides/start/page")),
  offers: as(() => import("../../../admin/offers/page")), "products/month": as(() => import("../../../admin/products/month/page")),
  "products/steps": as(() => import("../../../admin/products/steps/page")), "products/tags": as(() => import("../../../admin/products/tags/page")),
  "products/market": as(() => import("../../../admin/products/market/page")), "products/photos": as(() => import("../../../admin/products/photos/page")), "products/still": as(() => import("../../../admin/products/still/page")),
  "products/suppliers": as(() => import("../../../admin/products/suppliers/page")), "products/trials": as(() => import("../../../admin/products/trials/page")), "products/*": as(() => import("../../../admin/products/[id]/page")),
  categories: as(() => import("../../../admin/categories/page")), discounts: as(() => import("../../../admin/discounts/page")), media: as(() => import("../../../admin/media/page")), stats: as(() => import("../../../admin/stats/page")),
  letters: as(() => import("../../../admin/letters/page")), journal: as(() => import("../../../admin/journal/page")), "journal/new": as(() => import("../../../admin/journal/new/page")), "journal/*": as(() => import("../../../admin/journal/[id]/page")),
  social: as(() => import("../../../admin/social/page")), content: as(() => import("../../../admin/content/page")), plan: as(() => import("../../../admin/plan/page")), zine: as(() => import("../../../admin/zine/page")),
  podcast: as(() => import("../../../admin/podcast/page")), pages: as(() => import("../../../admin/pages/page")),
};
/** Pages made for the panels. */
const OWN: Record<string, () => Promise<Page>> = {
  "reader/queue": as(() => import("@/components/desk/reader/QueuePage")), "reader/live": as(() => import("@/components/desk/reader/LivePage")), "reader/clients": as(() => import("@/components/desk/reader/ClientsPage")),
  "reader/phrases": as(() => import("@/components/desk/reader/PhrasesPage")), "reader/card": as(() => import("@/components/desk/reader/CardPage")), "reader/after": as(() => import("@/components/desk/reader/AfterPage")), "reader/stats": as(() => import("@/components/desk/reader/StatsPage")),
};

export default async function DeskTool({ params, searchParams }: { params: Promise<{ locale: string; desk: string; rest: string[] }>; searchParams: Promise<Any> }) {
  const { locale, desk, rest } = await params;
  setRequestLocale(locale);
  const { mine } = await getDesks(), d = mine.find((x) => x.id === desk);
  if (!d) return redirect({ href: "/desk", locale });
  const [first = "", second] = rest, item = d.items.find((i) => (i.admin ?? i.id) === first);
  if (!item || rest.length > 2) notFound();
  const load = item.admin ? (second ? (TOOLS[`${first}/${second}`] ?? TOOLS[`${first}/*`]) : TOOLS[first]) : second ? undefined : OWN[`${desk}/${first}`];
  if (!load) notFound();
  const Tool = await load();
  return <Tool params={Promise.resolve({ locale, id: second }) as unknown as Promise<never>} searchParams={searchParams as unknown as Promise<never>} />;
}
