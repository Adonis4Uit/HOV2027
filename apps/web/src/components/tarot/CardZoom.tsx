"use client";
/* eslint-disable @next/next/no-img-element */
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { lightImg } from "@/lib/light-img";

/** The picture of a card: a tap shows it whole and large. The large file is asked for only then. */
export function CardZoom({ src, name }: { src: string; name: string }) {
  const t = useTranslations("MinorArcana");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`${t("zoom")}: ${name}`} className="absolute inset-0 cursor-zoom-in">
        <img {...lightImg(src, 290)} alt={name} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      </button>
      {open && (
        <dialog ref={box} onClose={() => setOpen(false)} onClick={() => box.current?.close()} aria-label={name} className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-[#07050B]/92">
          <img src={src} alt={name} className="max-h-[92svh] max-w-[94vw] animate-[hov-fade-in_.35s_both] cursor-zoom-out rounded-xl" />
          <button type="button" autoFocus onClick={() => box.current?.close()} aria-label={t("close")} className="absolute top-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-black/60 text-xl text-white">×</button>
        </dialog>
      )}
    </>
  );
}
