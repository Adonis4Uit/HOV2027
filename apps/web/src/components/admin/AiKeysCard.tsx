"use client";
/**
 * Keys pasted in the admin, next to the Supabase function secrets (Admin › AI Venus Mini › Providers & keys).
 * The key is kept encrypted in Supabase Vault: the list shows only its last 4 characters; super administrators can show
 * and copy it. Per provider the house chooses where keys come from: Supabase, pasted, or both (secrets first).
 * Database: table ai_keys + RPC ai_keys_list / ai_key_save / ai_key_reveal / ai_key_delete (supabase/sql/2026-12-21_ai_keys.sql).
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { saveAi } from "@/components/aistudio/AiControl";
import { AI_PROVIDERS, type AiSettings, type KeySource } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass } from "./ui";

type Row = { id: string; provider: string; label: string; tail: string; is_on: boolean; updated_at: string };
type Lg = "pl" | "en" | "it";
const T = {
  pl: { title: "Klucze wklejone tutaj", lead: "Drugi sposób obok sekretów Supabase: wklejasz klucz tutaj, jest zapisany zaszyfrowany (Supabase Vault). Dla każdej usługi wybierasz, skąd brać klucze.", add: "Dodaj klucz", prov: "Usługa", label: "Nazwa (dla ciebie)", key: "Klucz", save: "Zapisz", cancel: "Anuluj", show: "Pokaż", hide: "Ukryj", copy: "Kopiuj", copied: "Skopiowano", edit: "Zmień", del: "Usuń", sure: "Usunąć ten klucz? Tego nie da się cofnąć.", on: "Włączony", newKey: "Nowy klucz (puste = bez zmian)", none: "Brak wklejonych kluczy.", src: "Skąd brać klucze", srcLead: "Supabase = tylko sekrety funkcji · Wklejone = tylko klucze z tej listy · Oba = najpierw Supabase, potem wklejone.", supabase: "Supabase", pasted: "Wklejone", both: "Oba", reset: "Przywróć domyślne (Oba)", saved: "Zapisano", onlySuper: "Tylko super administrator może zobaczyć cały klucz.", err: "Błąd", effect: "Zmiany działają w ciągu minuty." },
  en: { title: "Keys pasted here", lead: "A second way next to the Supabase secrets: paste a key here, it is stored encrypted (Supabase Vault). For each service choose where its keys come from.", add: "Add a key", prov: "Service", label: "Name (for you)", key: "Key", save: "Save", cancel: "Cancel", show: "Show", hide: "Hide", copy: "Copy", copied: "Copied", edit: "Edit", del: "Delete", sure: "Delete this key? It cannot be undone.", on: "On", newKey: "New key (empty = unchanged)", none: "No pasted keys yet.", src: "Where keys come from", srcLead: "Supabase = only the function secrets · Pasted = only the keys of this list · Both = Supabase first, then pasted.", supabase: "Supabase", pasted: "Pasted", both: "Both", reset: "Back to default (Both)", saved: "Saved", onlySuper: "Only a super administrator can see the whole key.", err: "Error", effect: "Changes work within a minute." },
  it: { title: "Chiavi incollate qui", lead: "Un secondo modo accanto ai segreti di Supabase: incolli la chiave qui e viene salvata cifrata (Supabase Vault). Per ogni servizio scegli da dove prendere le chiavi.", add: "Aggiungi una chiave", prov: "Servizio", label: "Nome (per te)", key: "Chiave", save: "Salva", cancel: "Annulla", show: "Mostra", hide: "Nascondi", copy: "Copia", copied: "Copiata", edit: "Modifica", del: "Elimina", sure: "Eliminare questa chiave? Non si può annullare.", on: "Accesa", newKey: "Nuova chiave (vuoto = non cambia)", none: "Ancora nessuna chiave incollata.", src: "Da dove prendere le chiavi", srcLead: "Supabase = solo i segreti delle funzioni · Incollate = solo le chiavi di questa lista · Entrambe = prima Supabase, poi le incollate.", supabase: "Supabase", pasted: "Incollate", both: "Entrambe", reset: "Torna al predefinito (Entrambe)", saved: "Salvato", onlySuper: "Solo un super amministratore può vedere la chiave intera.", err: "Errore", effect: "Le modifiche valgono entro un minuto." },
};
const PROVS = AI_PROVIDERS.filter((p) => p.kind !== "nokey");

export function AiKeysCard({ ai }: { ai: AiSettings }) {
  const lc = useLocale();
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lg;
  const t = T[L];
  const toast = useToast();
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<{ id: string | null; provider: string; label: string; key: string; on: boolean } | null>(null);
  const [shown, setShown] = useState<Record<string, string>>({});
  const [src, setSrc] = useState<Record<string, KeySource>>(ai.keysrc ?? {});
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc("ai_keys_list");
    if (!error) setRows((data ?? []) as Row[]);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);
  const name = (k: string) => AI_PROVIDERS.find((p) => p.k === k)?.name ?? k;

  const save = async () => {
    if (!form) return;
    setBusy(true);
    const { error } = await sb.rpc("ai_key_save", { p_id: form.id, p_provider: form.provider, p_label: form.label, p_key: form.key, p_on: form.on });
    setBusy(false);
    if (error) return toast(`${t.err}: ${error.message}`, "error");
    toast(t.saved, "ok");
    setForm(null);
    void load();
  };
  const reveal = async (id: string) => {
    if (shown[id]) return setShown((o) => { const n = { ...o }; delete n[id]; return n; });
    const { data, error } = await sb.rpc("ai_key_reveal", { p_id: id });
    if (error || !data) return toast(error?.message === "forbidden" ? t.onlySuper : `${t.err}: ${error?.message ?? "?"}`, "error");
    setShown((o) => ({ ...o, [id]: String(data) }));
  };
  const copy = async (id: string) => {
    let k = shown[id];
    if (!k) {
      const { data, error } = await sb.rpc("ai_key_reveal", { p_id: id });
      if (error || !data) return toast(error?.message === "forbidden" ? t.onlySuper : `${t.err}: ${error?.message ?? "?"}`, "error");
      k = String(data);
    }
    await navigator.clipboard.writeText(k);
    toast(t.copied, "ok");
  };
  const del = async (id: string) => {
    if (!window.confirm(t.sure)) return;
    const { error } = await sb.rpc("ai_key_delete", { p_id: id });
    if (error) return toast(`${t.err}: ${error.message}`, "error");
    void load();
  };
  const toggle = async (r: Row) => {
    const { error } = await sb.rpc("ai_key_save", { p_id: r.id, p_provider: r.provider, p_label: r.label, p_key: "", p_on: !r.is_on });
    if (error) return toast(`${t.err}: ${error.message}`, "error");
    void load();
  };
  const saveSrc = async (next: Record<string, KeySource>) => {
    setSrc(next);
    const r = await saveAi({ keysrc: next }, ai);
    toast(r.ok ? `${t.saved} · ${t.effect}` : `${t.err}`, r.ok ? "ok" : "error");
  };

  return (
    <Card title={t.title} action={!form && <button type="button" className={btnPrimary} onClick={() => setForm({ id: null, provider: PROVS[0]?.k ?? "gemini", label: "", key: "", on: true })}>+ {t.add}</button>}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.lead}</p>
      {form && (
        <div className="mb-5 grid gap-3 rounded-xl border border-[#B08D57]/40 bg-[#B08D57]/[0.05] p-4 sm:grid-cols-2">
          <label className="block"><span className={labelClass}>{t.prov}</span>
            <select className={inputClass} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
              {PROVS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}
            </select>
          </label>
          <label className="block"><span className={labelClass}>{t.label}</span><input className={inputClass} value={form.label} maxLength={80} onChange={(e) => setForm({ ...form, label: e.target.value })} /></label>
          <label className="block sm:col-span-2"><span className={labelClass}>{form.id ? t.newKey : t.key}</span><input className={cn(inputClass, "font-mono")} type="password" autoComplete="off" spellCheck={false} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={form.on} onChange={(e) => setForm({ ...form, on: e.target.checked })} />{t.on}</label>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <button type="button" className={btnGhost} onClick={() => setForm(null)}>{t.cancel}</button>
            <button type="button" className={btnPrimary} disabled={busy || (!form.id && !form.key.trim())} onClick={() => void save()}>{t.save}</button>
          </div>
        </div>
      )}
      {!rows.length && !form && <p className="text-sm text-black/50 dark:text-white/50">{t.none}</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-black/10 px-3 py-2.5 text-sm dark:border-white/10">
            <span className="font-medium">{name(r.provider)}</span>
            {r.label && <span className="text-black/55 dark:text-white/55">· {r.label}</span>}
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-black/60 dark:text-white/60">{shown[r.id] ?? `••••••••${r.tail}`}</span>
            <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={r.is_on} onChange={() => void toggle(r)} />{t.on}</label>
            <span className="flex flex-wrap gap-1.5">
              <button type="button" className={cn(btnGhost, "h-8 px-3 text-xs")} onClick={() => void reveal(r.id)}>{shown[r.id] ? t.hide : t.show}</button>
              <button type="button" className={cn(btnGhost, "h-8 px-3 text-xs")} onClick={() => void copy(r.id)}>{t.copy}</button>
              <button type="button" className={cn(btnGhost, "h-8 px-3 text-xs")} onClick={() => setForm({ id: r.id, provider: r.provider, label: r.label, key: "", on: r.is_on })}>{t.edit}</button>
              <button type="button" className={cn(btnDanger, "h-8 px-3 text-xs")} onClick={() => void del(r.id)}>{t.del}</button>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-black/10 pt-4 dark:border-white/10">
        <p className="text-sm font-medium">{t.src}</p>
        <p className="mt-1 mb-3 text-xs text-black/55 dark:text-white/55">{t.srcLead}</p>
        <ul className="grid gap-2 md:grid-cols-2">
          {PROVS.map((p) => {
            const cur = src[p.k] ?? "both";
            const n = rows.filter((r) => r.provider === p.k && r.is_on).length;
            return (
              <li key={p.k} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/[0.03] px-3 py-2 dark:bg-white/5">
                <span className="min-w-0 truncate text-sm">{p.name}{n ? <span className="ml-1.5 text-[11px] text-[#8A6A33]">· {n}</span> : null}</span>
                <span className="flex overflow-hidden rounded-full border border-black/10 text-[11px] dark:border-white/15">
                  {(["supabase", "pasted", "both"] as const).map((k) => (
                    <button key={k} type="button" aria-pressed={cur === k} onClick={() => void saveSrc({ ...src, [p.k]: k })} className={cn("px-2.5 py-1.5 whitespace-nowrap", cur === k ? "bg-[#17151A] text-white dark:bg-[#EDE8E0] dark:text-[#17151A]" : "")}>{t[k]}</button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
        <button type="button" className={cn(btnGhost, "mt-3")} onClick={() => void saveSrc({})}>{t.reset}</button>
      </div>
    </Card>
  );
}
