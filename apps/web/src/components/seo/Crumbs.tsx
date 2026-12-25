"use client";
// The path of the page for search engines («House of Venus › Astrology › Planets»), written on the server with the page.
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { CRUMBS } from "@/lib/crumbs";
import { JsonLd } from "./JsonLd";

export function Crumbs({ base }: { base: string }) {
  const t = useTranslations("Crumbs"), path = usePathname();
  const parts = path.split("/").filter(Boolean);
  const trail = parts.map((_, i) => parts.slice(0, i + 1).join("/")).filter((x) => x in CRUMBS);
  // «/venus/aries/looks» belongs to «The looks» as well.
  const last = parts.length === 3 ? `${parts[0]}/${parts[2]}` : "";
  if (last in CRUMBS) trail.push(last);
  if (!trail.length) return null;
  const list = [{ name: "House of Venus", item: base }, ...trail.map((x) => ({ name: t(CRUMBS[x]!), item: `${base}/${x}` }))];
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })) }} />;
}
