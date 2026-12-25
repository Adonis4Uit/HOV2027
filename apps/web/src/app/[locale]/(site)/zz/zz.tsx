"use client";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useState } from "react";
import { PhotoReport, PhotoVerdict } from "@/components/admin/PhotoCheck";
import { PriceHint } from "@/components/admin/PriceHint";
import { PocketTiles } from "@/components/admin/PocketTiles";
import { Card } from "@/components/admin/ui";
import { StaleTexts } from "@/components/admin/StaleTexts";
const m = "/media/products/";
export function ZZ() {
  const k = useSearchParams().get("k") ?? "", loc = useLocale();
  const [im, setIm] = useState([m + "1958-taffeta-cocktail-dress.jpg", "/zz/dark.jpg", "/zz/blur.jpg", "/zz/small.jpg", m + "1965-graphic-silk-scarf.jpg"]), [pr, setPr] = useState(420);
  return <div className="space-y-8 bg-[#F6F4F1] p-4 dark:bg-[#0E0D10]">
    {k.includes("k") && <PocketTiles locale={loc} ship={2} reply={0} photo sales={[389, 2140, 12890]} />}
    {k.includes("v") && <Card title="Foto"><PhotoVerdict images={im} onChange={setIm} /></Card>}
    {k.includes("h") && <Card title="Prezzo"><p>{pr} zł</p><PriceHint p={{ title: "Abito", category: "dresses", maker: "", year: 1983, era: "80s", fabric: "Silk", condition: "Excellent", price: pr } as never} onUse={setPr} /></Card>}
    {k.includes("s") && <StaleTexts items={[{ tbl: "products", row_key: "1", field: "text", lang: "en", newer: "it", since: "2026-12-24T18:20:00Z", name: "Abito da cocktail in taffetà con fiocco", fresh: "Abito da cocktail in taffetà di seta, corpetto con stecche e gonna a ruota. Lavato a secco.", old: "Silk taffeta cocktail dress, boned bodice and full skirt.", href: "/admin/products/1" }, { tbl: "site_messages", row_key: "Shop.empty", field: "value", lang: "pl", newer: "en", since: "2026-12-23T08:20:00Z", name: "Shop.empty.titleOfTheEmptyPageWithoutResults", fresh: "Nothing here yet", old: "", href: "/admin/content?q=a" }] as never} />}
    {k.includes("r") && <PhotoReport pieces={[{ id: "1", title: "Abito da cocktail in taffetà con fiocco", images: im }, { id: "2", title: "Foulard in seta", images: [m + "1965-graphic-silk-scarf.jpg"] }, { id: "3", title: "Cappotto senza foto", images: [] }, { id: "4", title: "Giacca", images: [m + "1976-suede-safari-jacket.jpg"] }]} />}
  </div>;
}
