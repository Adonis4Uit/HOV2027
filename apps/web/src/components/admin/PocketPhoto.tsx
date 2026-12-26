"use client";
import { hereAdmin } from "@/lib/desks";
import { useLocale } from "next-intl";
import { useState } from "react";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { useRouter } from "@/i18n/navigation";
import { uploadImage } from "@/lib/files/upload";
import { useToast } from "./Toaster";

const T = {
  pl: { title: "Sfotografuj rzecz", lead: "Zdjęcie otwiera nową kartę: resztę dopiszesz, kiedy chcesz.", busy: "Wysyłam zdjęcia: {n}…" },
  en: { title: "Photograph a piece", lead: "The photo opens a new piece: the rest can be written later.", busy: "Uploading photos: {n}…" },
  it: { title: "Fotografa un capo", lead: "La foto apre una scheda nuova: il resto lo scrivi quando vuoi.", busy: "Carico le foto: {n}…" },
};

/** The third tile of the pocket panel: camera or gallery, and the photos are already in a new piece (nothing is saved until she saves). */
export function PocketPhoto() {
  const t = T[useLocale() as "it"] ?? T.en, router = useRouter(), toast = useToast(), [n, setN] = useState(0);
  const go = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/")).slice(0, 12), urls: string[] = [];
    setN(list.length);
    for (const f of list) {
      const up = await uploadImage(`products/${crypto.randomUUID()}.${(f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg"}`, f);
      if (up.ok) urls.push(up.url); else toast(`${f.name}: ${up.error}`, "error");
      setN((x) => x - 1);
    }
    if (urls.length) router.push(hereAdmin(`/admin/products/new?${new URLSearchParams(urls.map((u) => ["img", u]))}`));
  };
  const btn = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/30 px-3 text-[15px] leading-tight text-white active:bg-white/10";
  return (
    <section className="col-span-2 rounded-2xl bg-[#17151A] p-4 text-white dark:border dark:border-[#C6A15B]/40">
      <h2 className="font-display text-[1.7rem] leading-none">{t.title}</h2>
      <p className="mt-1.5 text-[13px] leading-snug text-white/75">{t.lead}</p>
      {n > 0 ? <p role="status" className="mt-4 flex min-h-12 animate-pulse items-center text-[15px]">{t.busy.replace("{n}", String(n))}</p> : <div className="mt-4 flex gap-2"><TakePhoto cls={btn} onFiles={(f) => void go(f)} /><ChoosePhoto multiple cls={btn} onFiles={(f) => void go(f)} /></div>}
    </section>
  );
}
