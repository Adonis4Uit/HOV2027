"use client";
// The documents of a purchase or of a supplier (C49): receipts, invoices, certificates. Private bucket «house-docs», only administrators; every link lasts five minutes.
import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import type { Doc } from "@/lib/docs";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost } from "./ui";

const T = {
  pl: { add: "Dodaj plik", busy: "Wysyłam…", open: "Otwórz", del: "Usuń", sure: "Usunąć ten plik na zawsze?", err: "Nie udało się.", big: "Plik jest większy niż 20 MB.", hint: "Rachunek, faktura, certyfikat: PDF albo zdjęcie, do 20 MB. Widzą je tylko administratorzy." },
  en: { add: "Add a file", busy: "Uploading…", open: "Open", del: "Delete", sure: "Delete this file for good?", err: "It did not work.", big: "The file is larger than 20 MB.", hint: "Receipt, invoice, certificate: PDF or photo, up to 20 MB. Only administrators see them." },
  it: { add: "Aggiungi un file", busy: "Carico…", open: "Apri", del: "Elimina", sure: "Eliminare per sempre questo file?", err: "Non è andata a buon fine.", big: "Il file è più grande di 20 MB.", hint: "Ricevuta, fattura, certificato: PDF o foto, fino a 20 MB. Li vedono solo gli amministratori." },
} as const;

/** `onChange` saves the list at once and answers whether it worked; a file is deleted only after the list has been saved without it. */
export function DocList({ docs, folder, onChange }: { docs: Doc[]; folder: string; onChange: (d: Doc[]) => Promise<boolean> }) {
  const t = T[adminLang(useLocale())], toast = useToast(), pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false);
  const box = () => supabaseBrowser().storage.from("house-docs");
  const add = async (files: File[]) => {
    if (files.some((f) => f.size > 20 * 1024 * 1024)) return toast(t.big, "error");
    setBusy(true);
    const up: Doc[] = [];
    for (const f of files.slice(0, 10)) {
      const ext = (f.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin", path = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error } = await box().upload(path, f, { contentType: f.type || undefined });
      if (error) toast(`${f.name}: ${t.err}`, "error"); else up.push({ path, name: f.name.slice(0, 120), at: new Date().toISOString() });
    }
    if (up.length && !(await onChange([...docs, ...up]))) { await box().remove(up.map((x) => x.path)); toast(t.err, "error"); }
    setBusy(false);
  };
  const open = async (d: Doc) => {
    // The window opens with the click, so that the browser does not block it while the link is being made.
    const w = window.open("", "_blank"), { data } = await box().createSignedUrl(d.path, 300);
    if (data?.signedUrl && w) { w.opener = null; w.location.href = data.signedUrl; } else { w?.close(); toast(t.err, "error"); }
  };
  const del = async (d: Doc) => { if (!confirm(t.sure)) return; setBusy(true); if (await onChange(docs.filter((x) => x.path !== d.path))) await box().remove([d.path]); else toast(t.err, "error"); setBusy(false); };
  return (
    <div>
      {docs.length > 0 && (
        <ul className="mb-3 divide-y divide-black/8 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/15">
          {docs.map((d) => (
            <li key={d.path} className="flex items-center gap-3 px-3 py-2">
              <button type="button" onClick={() => void open(d)} title={t.open} className="min-h-10 min-w-0 flex-1 truncate text-left text-sm underline decoration-black/20 underline-offset-4 hover:decoration-current dark:decoration-white/25">{d.name}</button>
              <button type="button" disabled={busy} onClick={() => void del(d)} className="min-h-10 shrink-0 px-2 text-sm text-red-700 dark:text-red-300">{t.del}</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <TakePhoto disabled={busy} onFiles={(f) => void add(f)} cls={cn(btnGhost, "h-11")} />
        <input ref={pick} type="file" multiple hidden accept="application/pdf,image/*" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void add(f); }} />
        <button type="button" disabled={busy} onClick={() => pick.current?.click()} className={cn(btnGhost, "h-11")}>{busy ? t.busy : t.add}</button>
      </div>
      <p className="mt-2 text-[13px] leading-snug text-black/55 dark:text-white/55">{t.hint}</p>
    </div>
  );
}
