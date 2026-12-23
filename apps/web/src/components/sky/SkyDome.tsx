"use client";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { createPortal } from "react-dom";

const Planetarium = dynamic(() => import("./Planetarium").then((m) => m.Planetarium), { ssr: false, loading: () => <div className="hov-3dwait fixed inset-0 z-[120] bg-[#04030a]" /> });

/** The door of the planetarium (Planetarium.tsx): its code and its sky arrive only when somebody goes in. */
export function SkyDomeButton({ signs, className, children }: { signs: Record<string, string>; className?: string; children?: React.ReactNode }) {
  const t = useTranslations("SkyDome");
  const [on, setOn] = useState(false);
  return (<>
    <button type="button" onClick={() => setOn(true)} aria-label={children ? t("open") : undefined} className={className}>{children ?? t("open")}</button>
    {on && createPortal(<Planetarium signs={signs} onClose={() => setOn(false)} />, document.body)}
  </>);
}
