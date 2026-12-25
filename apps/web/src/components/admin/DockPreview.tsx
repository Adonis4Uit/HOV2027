"use client";
import { useEffect, useState } from "react";
import { DevicePreview } from "./DevicePreview";

const T = {
  it: { title: "Anteprima", note: "Il menu si apre da solo. Dopo «Salva» l'anteprima si aggiorna." },
  en: { title: "Preview", note: "The menu opens by itself. After «Save» the preview refreshes." },
  pl: { title: "Podgląd", note: "Menu otwiera się samo. Po «Zapisz» podgląd się odświeża." },
} as const;

/** The fan menu in a live page, opened, for Admin › Menus › Fan menu. */
export function DockPreview({ locale }: { locale: string }) {
  const t = T[locale as keyof typeof T] ?? T.en;
  const [k, setK] = useState(0);
  useEffect(() => {
    const on = () => setTimeout(() => setK((x) => x + 1), 500);
    window.addEventListener("hov-saved", on);
    return () => window.removeEventListener("hov-saved", on);
  }, []);
  return (
    <aside className="xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
      <DevicePreview src={`/${locale}?dock=open`} title={t.title} locale={locale} initial="phone" reloadKey={k} note={t.note} />
    </aside>
  );
}
