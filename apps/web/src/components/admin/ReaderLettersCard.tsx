"use client";
// Dashboard › Journal › Letters (C36): what the clients write about their pieces. Read, give a title, answer, publish; the author gets a message.
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { cleanL3, LANGS3, sayL3, type L3p, type Lang3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fillL3, L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "./ui";

type Row = { id: string; name: string; sign: string | null; locale: Lang3; body: string; photo: string | null; title: L3p; body_i18n: L3p; reply: L3p; status: "new" | "published" | "hidden"; created_at: string; piece: { title: string; slug: string } | null };
const T = {
  pl: { lead: "Klientka zgodziła się na publikację tekstu, zdjęcia, imienia i znaku. List widać na stronie dopiero, gdy go opublikujesz; ona dostaje wtedy wiadomość. Jej słów nie zmieniaj: popraw najwyżej tłumaczenie.", tabs: ["Do przeczytania", "Opublikowane", "Ukryte"], none: "Tu nic nie ma.", title: "Tytuł listu", tph: "Płaszcz, który pojechał nad morze", body: "Tłumaczenie listu", bodyH: "Oryginał zostaje bez zmian i można go pokazać na stronie.", reply: "Odpowiedź House of Venus (jeśli chcesz)", pub: "Opublikuj", save: "Zapisz", hide: "Ukryj", see: "Zobacz na stronie", del: "Usuń", sure: "Usunąć ten list na zawsze?", saved: "Zapisane.", out: "Opublikowany. Autorka dostała wiadomość.", err: "Nie udało się. Spróbuj jeszcze raz.", need: "Daj listowi tytuł.", tr: "Tłumaczę list na pozostałe języki…", half: "Tłumaczenie się nie udało: w brakujących językach widać oryginał.", anon: "Klientka", off: "Listy klientek są wyłączone (Admin › Funkcje): na stronie ich nie widać.", photo: "Pokaż zdjęcie w pełnym rozmiarze" },
  en: { lead: "The client has agreed to the publication of the text, the photo, her first name and sign. A letter appears on the site only when you publish it; she then gets a message. Do not change her words: correct the translation at most.", tabs: ["To read", "Published", "Hidden"], none: "Nothing here.", title: "Title of the letter", tph: "The coat that went to the sea", body: "Translation of the letter", bodyH: "The original stays as it is and can be shown on the site.", reply: "The answer of House of Venus (if you like)", pub: "Publish", save: "Save", hide: "Hide", see: "See it on the site", del: "Delete", sure: "Delete this letter for good?", saved: "Saved.", out: "Published. The author got a message.", err: "It did not work. Try again.", need: "Give the letter a title.", tr: "Translating the letter into the other languages…", half: "The translation did not work: where it is missing the original is shown.", anon: "A client", off: "Letters from clients are switched off (Admin › Features): they are not shown on the site.", photo: "Show the photo in full size" },
  it: { lead: "La cliente ha dato il permesso di pubblicare testo, foto, nome e segno. Una lettera si vede sul sito solo quando la pubblichi, e lei riceve un avviso. Le sue parole non si cambiano: al massimo si corregge la traduzione.", tabs: ["Da leggere", "Pubblicate", "Nascoste"], none: "Qui non c'è niente.", title: "Titolo della lettera", tph: "Il cappotto che è andato al mare", body: "Traduzione della lettera", bodyH: "L'originale resta com'è e sul sito si può mostrare.", reply: "La risposta di House of Venus (se vuoi)", pub: "Pubblica", save: "Salva", hide: "Nascondi", see: "Guardala sul sito", del: "Elimina", sure: "Eliminare questa lettera per sempre?", saved: "Salvato.", out: "Pubblicata. Chi l'ha scritta ha ricevuto un avviso.", err: "Non ha funzionato. Riprova.", need: "Dai un titolo alla lettera.", tr: "Traduco la lettera nelle altre lingue…", half: "La traduzione non è riuscita: dove manca si vede l'originale.", anon: "Una cliente", off: "Le lettere delle clienti sono spente (Admin › Funzioni): sul sito non si vedono.", photo: "Mostra la foto intera" },
} as const;
const ST = ["new", "published", "hidden"] as const;

function One({ r, ai, done }: { r: Row; ai: boolean; done: () => void }) {
  const loc = useLocale(), t = T[adminLang(loc)], ts = useTranslations("Signs"), toast = useToast(), sb = supabaseBrowser();
  const [title, setTitle] = useState<L3p>(r.title), [body, setBody] = useState<L3p>({ ...r.body_i18n, [r.locale]: r.body }), [reply, setReply] = useState<L3p>(r.reply), [busy, setBusy] = useState("");
  const url = r.photo && sb.storage.from("media").getPublicUrl(r.photo).data.publicUrl, db = () => sb.from("reader_letters" as never);
  const save = async (status: Row["status"]) => {
    let ti = cleanL3(title, 120), bo = cleanL3(body, 6000), re = cleanL3(reply, 1500);
    if (status === "published" && !sayL3(ti, "pl")) return toast(t.need, "error");
    const todo = [ti, bo, re].some((x) => sayL3(x, "pl") && LANGS3.some((l) => !x[l]));
    setBusy(status === "published" && ai && todo ? "tr" : "save");
    // Everything missing in a language is translated on the way; when that fails the letter goes out all the same, in the original.
    if (status === "published" && ai && todo) {
      const f = (x: L3p, about: string) => fillL3(x, about).catch(() => { toast(t.half, "error"); return x; });
      [ti, bo, re] = await Promise.all([f(ti, "the title of a letter written by a client"), f(bo, "a letter in which a client tells the story of a second-hand garment she bought; keep her voice and the paragraphs"), f(re, "the answer of House of Venus to a letter of a client")]);
    }
    const rest = { ...bo }; delete rest[r.locale];
    const { error } = await db().update({ title: ti, body_i18n: rest, reply: re, status } as never).eq("id", r.id);
    setBusy("");
    if (error) return toast(t.err, "error");
    toast(status === "published" && r.status !== "published" ? t.out : t.saved); done();
  };
  const del = async () => { if (!confirm(t.sure)) return; const { error } = await db().delete().eq("id", r.id); if (error) return toast(t.err, "error"); if (r.photo) await sb.storage.from("media").remove([r.photo]).catch(() => null); done(); };
  return (
    <li className="rounded-xl border border-black/10 p-4 sm:p-6 dark:border-white/12">
      <div className="flex flex-col gap-5 sm:flex-row">
        {url && <a href={url} target="_blank" rel="noreferrer" aria-label={t.photo} className="shrink-0"><Image src={url} alt="" width={150} height={188} className="h-[188px] w-[150px] rounded-lg object-cover" /></a>}
        <div className="min-w-0 flex-1">
          <p className="font-medium">{r.name || t.anon}{r.sign && ` · ${ts(r.sign)}`}</p>
          <p className="mt-0.5 text-[13px] text-black/60 dark:text-white/60">{new Date(r.created_at).toLocaleDateString(loc, { day: "numeric", month: "long" })} · {r.locale.toUpperCase()}{r.piece && <> · <Link href={`/shop/${r.piece.slug}`} className="underline underline-offset-2">{r.piece.title}</Link></>}</p>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed whitespace-pre-line">{r.body}</p>
        </div>
      </div>
      <div className="mt-6 space-y-5">
        <L3Field label={t.title} value={title} onChange={setTitle} about="the title of a letter written by a client" max={120} placeholder={{ pl: T.pl.tph, en: T.en.tph, it: T.it.tph }} ai={ai} />
        {r.status !== "new" && <L3Field label={t.body} value={body} onChange={(v) => setBody({ ...v, [r.locale]: r.body })} about="a letter in which a client tells the story of a second-hand garment; keep her voice" rows={6} max={6000} help={t.bodyH} ai={ai} />}
        <L3Field label={t.reply} value={reply} onChange={setReply} about="the answer of House of Venus to a letter of a client" rows={3} max={1500} ai={ai} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!!busy} onClick={() => void save("published")} className={btnPrimary}>{busy ? "…" : r.status === "published" ? t.save : t.pub}</button>
        {r.status !== "hidden" && <button type="button" disabled={!!busy} onClick={() => void save("hidden")} className={btnGhost}>{t.hide}</button>}
        {r.status === "published" && <Link href={`/journal/letters#${r.id}`} className={btnGhost}>{t.see}</Link>}
        <button type="button" disabled={!!busy} onClick={() => void del()} className={btnDanger}>{t.del}</button>
        {busy === "tr" && <p role="status" className="text-sm">{t.tr}</p>}
      </div>
    </li>
  );
}

export function ReaderLettersCard({ on, ai }: { on: boolean; ai: boolean }) {
  const t = T[adminLang(useLocale())], [tab, setTab] = useState<Row["status"]>("new"), [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("reader_letters" as never).select("id, name, sign, locale, body, photo, title, body_i18n, reply, status, created_at, piece:products(title, slug)").order("created_at", { ascending: false }).limit(300);
    setBad(!!error); setRows((data ?? []) as unknown as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const shown = (rows ?? []).filter((r) => r.status === tab);
  return (
    <Card>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      {!on && <p className="mt-4 rounded-lg bg-amber-500/12 px-4 py-3 text-sm">{t.off}</p>}
      <div className="mt-5 flex flex-wrap gap-2">{ST.map((s, i) => <button key={s} type="button" aria-pressed={tab === s} onClick={() => setTab(s)} className={cn("min-h-11 rounded-full border px-4 text-sm", tab === s ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15")}>{t.tabs[i]}{rows ? ` (${rows.filter((r) => r.status === s).length})` : ""}</button>)}</div>
      {bad ? <p className="mt-6 text-sm">{t.err}</p> : rows && !shown.length ? <p className="mt-6 text-sm text-black/60 dark:text-white/60">{t.none}</p> : <ul className="mt-5 space-y-4">{shown.map((r) => <One key={r.id + r.status} r={r} ai={ai} done={() => void load()} />)}</ul>}
    </Card>
  );
}
