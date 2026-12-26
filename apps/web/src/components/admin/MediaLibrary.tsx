"use client";
/* eslint-disable @next/next/no-img-element */
import { SourceBadge } from "@/components/admin/SourceBadge";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { listMediaLibrary } from "@/lib/actions/admin";
import bundled from "@/lib/bundled-media.json";
import { cn } from "@/lib/cn";
import { ZoomButton } from "./Lightbox";

type Item = { url: string; name: string; group: string };

/** The site's own images (uploads and bundled pictures), to pick instead of uploading again. */
const L = {
  pl: { title: "Biblioteka obrazów", uploads: "Wgrane", site: "Strony", search: "Szukaj po nazwie lub folderze…", choose: "Wybierz", empty: "Brak obrazów", open: "Z biblioteki" },
  en: { title: "Image library", uploads: "Uploads", site: "Site images", search: "Search by name or folder…", choose: "Choose", empty: "No images", open: "From library" },
  it: { title: "Libreria immagini", uploads: "Caricate", site: "Del sito", search: "Cerca per nome o cartella…", choose: "Scegli", empty: "Nessuna immagine", open: "Dalla libreria" },
};
export const libraryLabels = (locale: string) => L[(locale in L ? locale : "en") as keyof typeof L];

export function MediaLibrary({ open, onClose, onPick, multiple, above }: { /** Over the tools of «Correct on the page». */ above?: boolean;  open: boolean; onClose: () => void; onPick: (urls: string[]) => void; multiple?: boolean }) {
  const labels = libraryLabels(useLocale());
  const [uploads, setUploads] = useState<Item[] | null>(null);
  const [tab, setTab] = useState<"uploads" | "site">("uploads");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => {
    if (!open || uploads) return;
    void listMediaLibrary().then((r) => setUploads(r.ok ? r.items.map((x) => ({ url: x.url, name: x.name, group: x.name.split("/")[0] ?? "" })) : []));
  }, [open, uploads]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  const site: Item[] = useMemo(() => (bundled as string[]).map((u) => ({ url: u, name: u.replace("/media/", ""), group: u.split("/")[2] ?? "" })), []);
  const list = (tab === "uploads" ? uploads ?? [] : site).filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  const groups = [...new Set(list.map((x) => x.group))];
  if (!open) return null;
  return createPortal(
    <div data-edit-ui style={above ? { zIndex: 2147483200 } : undefined} className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={labels.title}>
      <div className="flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl dark:bg-[#17151A]">
        <div className="flex items-center gap-3 border-b border-black/10 p-4 dark:border-white/10">
          <p className="font-display text-xl">{labels.title}</p>
          <div className="ml-2 flex gap-1 rounded-full bg-black/5 p-0.5 text-xs dark:bg-white/10">
            {(["uploads", "site"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-3 py-1", tab === k && "bg-white shadow-sm dark:bg-[#2A272E]")}>{k === "uploads" ? labels.uploads : labels.site}</button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="ml-auto rounded p-2 hover:bg-black/5" aria-label="close"><Icon name="close" className="h-5 w-5" /></button>
        </div>
        <div className="border-b border-black/10 p-3 dark:border-white/10">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="h-10 w-full rounded-md border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
        </div>
        <div className="flex-1 overflow-y-auto p-4" data-lenis-prevent>
          {tab === "uploads" && !uploads ? (
            <span className="mx-auto mt-10 block h-6 w-6 animate-spin rounded-full border-2 border-[#B08D57] border-t-transparent" />
          ) : !list.length ? (
            <p className="p-10 text-center text-sm text-black/50">{labels.empty}</p>
          ) : (
            groups.map((g) => (
              <section key={g} className="mb-6">
                <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{g}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                  {list.filter((x) => x.group === g).map((x) => {
                    const on = sel.includes(x.url);
                    return (
                      <div key={x.url} className="group relative">
                        <button
                          type="button"
                          title={x.name}
                          onClick={() => (multiple ? setSel(on ? sel.filter((u) => u !== x.url) : [...sel, x.url]) : (onPick([x.url]), onClose()))}
                          className={cn("relative block aspect-square w-full overflow-hidden rounded-md bg-black/5 ring-2 transition", on ? "ring-[#B08D57]" : "ring-transparent hover:ring-black/20")}
                        >
                          <img src={x.url} alt="" loading="lazy" className="h-full w-full object-cover" /><SourceBadge src={x.url} className="top-1 left-1" />
                          {on && <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#B08D57] text-[10px] text-black">{sel.indexOf(x.url) + 1}</span>}
                        </button>
                        <ZoomButton images={list.filter((y) => y.group === g).map((y) => y.url)} index={list.filter((y) => y.group === g).findIndex((y) => y.url === x.url)} className="absolute bottom-1 left-1 h-7 w-7 opacity-100 md:opacity-0 md:group-hover:opacity-100" />
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
        {multiple && (
          <div className="flex justify-end border-t border-black/10 p-3 dark:border-white/10">
            <button type="button" disabled={!sel.length} onClick={() => { onPick(sel); setSel([]); onClose(); }} className="inline-flex h-10 items-center gap-2 rounded-md bg-[#17151A] px-5 text-sm text-white disabled:opacity-40 dark:bg-[#C6A15B] dark:text-black">
              <Icon name="check" className="h-4 w-4" /> {labels.choose} {sel.length > 0 && `(${sel.length})`}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
