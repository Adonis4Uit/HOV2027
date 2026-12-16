"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const T = {
  it: { title: "Anteprima", reload: "Ricarica", phone: "Telefono", tablet: "Tablet", desktop: "Computer", note: "Il menu si apre da solo. Dopo «Salva» l'anteprima si aggiorna." },
  en: { title: "Preview", reload: "Reload", phone: "Phone", tablet: "Tablet", desktop: "Desktop", note: "The menu opens by itself. After «Save» the preview refreshes." },
  pl: { title: "Podgląd", reload: "Odśwież", phone: "Telefon", tablet: "Tablet", desktop: "Komputer", note: "Menu otwiera się samo. Po «Zapisz» podgląd się odświeża." },
} as const;
const DEV = { phone: [390, 760, 0.62], tablet: [820, 1060, 0.4], desktop: [1440, 900, 0.3] } as const;

/** The fan menu in a live page, opened, for Admin › Menus › Fan menu. */
export function DockPreview({ locale }: { locale: string }) {
  const t = T[locale as keyof typeof T] ?? T.en;
  const f = useRef<HTMLIFrameElement>(null);
  const [d, setD] = useState<keyof typeof DEV>("phone");
  const [k, setK] = useState(0);
  useEffect(() => {
    const on = () => setTimeout(() => setK((x) => x + 1), 500);
    window.addEventListener("hov-saved", on);
    return () => window.removeEventListener("hov-saved", on);
  }, []);
  const [w, h, sc] = DEV[d];
  return (
    <aside className="xl:sticky xl:top-6 xl:self-start">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-[11px] font-medium tracking-[0.12em] text-black/50 uppercase dark:text-white/50">{t.title}</p>
        {(Object.keys(DEV) as (keyof typeof DEV)[]).map((x) => <button key={x} type="button" onClick={() => setD(x)} className={cn("rounded-full px-3 py-1 text-xs", d === x ? "bg-black/10 dark:bg-white/15" : "text-black/50")}>{t[x]}</button>)}
        <button type="button" onClick={() => setK((x) => x + 1)} className="rounded-full px-3 py-1 text-xs text-black/50 hover:bg-black/5">↻ {t.reload}</button>
      </div>
      <div className="mx-auto overflow-hidden rounded-[22px] border-[6px] border-[#17151A] bg-white shadow-xl" style={{ width: w * sc + 12, height: h * sc + 12 }}>
        <div className="origin-top-left" style={{ width: w, height: h, transform: `scale(${sc})` }}>
          <iframe key={`${k}-${d}`} ref={f} src={`/${locale}?dock=open`} title={t.title} className="h-full w-full border-0" />
        </div>
      </div>
      <p className="mt-3 text-xs text-black/50 dark:text-white/50">{t.note}</p>
    </aside>
  );
}
