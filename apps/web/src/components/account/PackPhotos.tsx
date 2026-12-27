"use client";
// G12: the photos of her parcel in Account › Orders, only when whoever packed it ticked «The client sees the photos».
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { cleanPacking } from "@/lib/packing";
import { supabaseBrowser } from "@/lib/supabase/client";

export function PackPhotos({ packing }: { packing: unknown }) {
  const t = useTranslations("PackPhotos"), p = useMemo(() => cleanPacking(packing), [packing]), [links, setLinks] = useState<string[]>([]), list = p.show ? (p.photos ?? []) : [], want = list.map((x) => x.p).join();
  useEffect(() => { if (!want) return; let on = true; void supabaseBrowser().storage.from("packing").createSignedUrls(want.split(","), 3600).then(({ data }) => { if (on) setLinks((data ?? []).map((r) => r.signedUrl ?? "").filter(Boolean)); }); return () => { on = false; }; }, [want]);
  if (!links.length) return null;
  return <section className="border-t border-hairline p-6"><h3 className="font-display text-2xl leading-tight">{t("title")}</h3><p className="mt-1.5 text-[16px] leading-relaxed text-muted">{t("lead")}</p><ul className="mt-4 flex gap-3 overflow-x-auto pb-1">{links.map((u) => <li key={u} className="shrink-0"><a href={u} target="_blank" rel="noopener"><img src={u} alt={t("alt")} loading="lazy" className="h-48 w-auto rounded-xl object-cover" /></a></li>)}</ul></section>;
}
