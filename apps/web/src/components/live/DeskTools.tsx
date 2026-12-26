"use client";
/** What only the person who reads sees at the live table: the words for the client, the meanings, the person, a draft, and the text that stays at the end. */
import { useEffect, useMemo, useRef, useState } from "react";
import { AstroTable, type TableSpread } from "@/components/admin/AstroTable";
import { openPhrases } from "@/components/admin/AdminPhrases";
import type { Face, Reading } from "@/components/tarot-room/kit";
import { l } from "@/components/desk/kit";
import { Icon } from "@/components/icons/Icon";
import { useLocale } from "next-intl";
import { aiErrText, askAi } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import type { LiveView, useLive } from "@/lib/live";
import { liveMine } from "@/lib/live";
import type { Person } from "@/lib/reading-table";
import type { Spread } from "@/lib/spreads";
import { supabaseBrowser } from "@/lib/supabase/client";

const T = {
  talk: l("Rozmowa", "The talk", "Il dialogo"), mean: l("Znaczenia", "Meanings", "Significati"), who: l("Osoba", "The person", "La persona"), ai: l("Szkic", "Draft", "Bozza"), end: l("Zakończ", "Finish", "Concludi"),
  q: l("Pytanie", "Question", "Domanda"), noQ: l("Nie wpisała pytania.", "She wrote no question.", "Non ha scritto una domanda."), all: l("Do całości", "For the whole", "Per tutto"), ph: l("Napisz, a ona przeczyta od razu", "Write, and she reads it at once", "Scrivi, lei legge subito"), send: l("Wyślij", "Send", "Invia"), ph2: l("Gotowe zdania", "Ready phrases", "Frasi pronte"),
  wait: l("Znaczenia pojawią się, gdy wszystkie karty będą na stole.", "The meanings appear when all the cards are on the table.", "I significati arrivano quando tutte le carte sono sul tavolo."), put: l("Do pola", "To the field", "Nel testo"), whole: l("Karty razem", "The cards together", "Le carte insieme"), rev: l("odwrócona", "reversed", "rovesciata"),
  noWho: l("Brak danych o tej osobie.", "There is no data about this person.", "Non ci sono dati su questa persona."), aiT: l("Szkic widzisz tylko Ty. Przeczytaj go, zmień i dopiero wtedy wyślij.", "Only you see the draft. Read it, change it, and only then send it.", "La bozza la vedi solo tu. Leggila, cambiala e solo dopo inviala."), aiGo: l("Przygotuj szkic", "Prepare a draft", "Prepara una bozza"), aiWait: l("Przygotowuję…", "Preparing…", "Preparo…"),
  endT: l("Ten tekst trafi na konto klientki jako jej odczyt. Możesz go poprawić.", "This text goes into the client's account as her reading. You can correct it.", "Questo testo finisce nell'account della cliente come sua lettura. Puoi correggerlo."), give: l("Zakończ i oddaj odczyt", "Finish and give the reading", "Concludi e consegna la lettura"), shut: l("Zamknij bez tekstu", "Close without a text", "Chiudi senza testo"), sure: l("Naprawdę zamknąć bez tekstu?", "Really close without a text?", "Chiudere davvero senza testo?"),
  done: l("Stół zamknięty. Odczyt jest na koncie klientki.", "The table is closed. The reading is in the client's account.", "Tavolo chiuso. La lettura è nell'account della cliente."), done0: l("Stół zamknięty.", "The table is closed.", "Tavolo chiuso."), bad: l("Nie udało się. Spróbuj ponownie.", "It did not work. Try again.", "Non ha funzionato. Riprova."), me: l("Ty", "You", "Tu"), edit: l("Popraw", "Edit", "Modifica"), lang: l("Język klientki", "The client's language", "Lingua della cliente"),
};
const LANG = { pl: l("polski", "Polish", "polacco"), en: l("angielski", "English", "inglese"), it: l("włoski", "Italian", "italiano") };
const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-5 text-[16px] leading-tight text-[#1A0A14] disabled:opacity-50", ghost = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-4 text-[15.5px] leading-tight hover:border-[#C9A46A] disabled:opacity-50", area = "w-full rounded-[16px] border border-white/25 bg-black/30 p-3.5 text-[16.5px] leading-relaxed outline-none focus:border-[#C9A46A]";
const plain = (s: string) => s.replace(/^#+\s*/gm, "").replace(/\*\*/g, "").trim();

export function DeskTools({ v, act, send, spread, faces, reads, tools, pick, setPick, client }: { v: LiveView; act: ReturnType<typeof useLive>["act"]; send: ReturnType<typeof useLive>["send"]; spread: Spread; faces: Face[]; reads: Reading | null; pick: number | null; setPick: (p: number | null) => void; client: string; tools: { spreads: TableSpread[]; cards: string[]; ai: boolean } }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, told = v.lang, cards = v.state.cards, up = spread.pos.map((_, p) => p).filter((p) => cards.find((c) => c.p === p)?.up), over = v.status !== "open" && v.status !== "wait";
  const [tab, setTab] = useState<"talk" | "mean" | "who" | "ai" | "end">("talk"), [b, setB] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState(""), ask = useRef(0), box = useRef<HTMLTextAreaElement>(null), roll = useRef<HTMLDivElement>(null);
  const name = (p: number, inL: "pl" | "en" | "it" = L) => { const c = cards.find((x) => x.p === p); return `${spread.pos[p]?.name[inL] ?? ""}: ${(inL === told ? reads?.cards[p]?.name : undefined) ?? faces.find((f) => f.n === c?.c)?.name ?? ""}${c?.r ? `, ${T.rev[inL]}` : ""}`; };
  const go = async () => { if (!b.trim() || busy) return; setBusy(true); const e = await act("line", { body: b.trim(), ...(pick !== null ? { card: pick } : {}) }); setBusy(false); setBad(e ? t("bad") : ""); if (!e) setB(""); };
  const put = (s: string, p: number | null = null) => { setB((x) => `${x.trim() ? `${x.trim()}\n\n` : ""}${plain(s)}`.slice(0, 4000)); if (p !== null) setPick(p); setTab("talk"); setTimeout(() => box.current?.focus(), 60); };
  useEffect(() => { if (tab === "talk") roll.current?.scrollTo({ top: roll.current.scrollHeight }); }, [v.lines.length, tab]);
  // The person: her date, hour and city stay in this browser (AstroTable sends only numbers and degrees).
  const [who, setWho] = useState<Person | null | undefined>();
  useEffect(() => { if (tab !== "who" || who !== undefined) return; void (async () => {
    const id = (await liveMine(true)).find((x) => x.code === v.code)?.client; if (!id) { setWho(null); return; }
    const { data } = await supabaseBrowser().rpc("desk_clients" as never, { p_user: id } as never), r = (data as unknown as { name: string; date: string | null; time: string | null; city_id: number | null }[] | null)?.[0]; if (!r) { setWho(null); return; }
    const city = r.city_id ? await fetch(`/api/cities?id=${r.city_id}`).then((x) => x.json()).then((j: { cities?: Person["city"][] }) => j.cities?.[0] ?? null, () => null) : null;
    setWho({ name: r.name, date: r.date ?? "", time: city ? (r.time ?? "") : "", city });
  })(); }, [tab, who, v.code]);
  const [draft, setDraft] = useState("");
  const write = async () => {
    setBusy(true); setBad("");
    const facts = up.map((p) => `${name(p, told)}. ${plain([reads?.cards[p]?.text, reads?.cards[p]?.here].filter(Boolean).join(" "))}`).join("\n"), said = v.lines.map((x) => `${x.side === "reader" ? "reader" : "client"}: ${x.body}`).join("\n");
    const r = await askAi("write", [{ role: "user", content: `A tarot reader is reading live for a client. Prepare for the reader a draft of what to say now, in ${{ pl: "Polish", en: "English", it: "Italian" }[told]}, warm, concrete and simple, 120 to 180 words, speaking to the client directly, no headings, no lists, no long dashes, no predictions of illness, death or legal outcomes. Use only these cards and meanings and answer the question.\nQuestion: ${v.state.q || "none"}\nCards:\n${facts}\nAlready said:\n${said || "nothing"}` }], told, undefined, { place: "text", plain: true, maxTokens: 700, live: true });
    setBusy(false); if (r.ok) setDraft(r.reply.trim()); else setBad(aiErrText(r.error));
  };
  const full = useMemo(() => {
    const mine = v.lines.filter((x) => x.side === "reader"), loose = mine.filter((x) => x.card === null), before = loose.filter((x) => !mine.some((y) => y.card !== null && y.id < x.id)), after = loose.filter((x) => !before.includes(x));
    return [...(v.state.q ? [`> ${v.state.q}`] : []), ...before.map((x) => x.body), ...spread.pos.flatMap((_, p) => { const m = mine.filter((x) => x.card === p); return cards.some((c) => c.p === p) ? [`## ${name(p, told)}`, ...m.map((x) => x.body)] : []; }), ...(after.length ? [`## ${T.whole[told]}`, ...after.map((x) => x.body)] : [])].join("\n\n");
  }, [v.lines, v.state.q, cards, reads, faces]); // eslint-disable-line react-hooks/exhaustive-deps
  const [body, setBody] = useState<string | null>(null), [sure, setSure] = useState(false), finish = async (text: string) => { setBusy(true); const e = await act("end", { body: text }); setBusy(false); setBad(e ? t("bad") : ""); };
  const tabs = (["talk", "mean", "who", ...(tools.ai ? ["ai"] : []), "end"] as ("talk")[]);
  if (over) return <section className="flex flex-1 items-center border-white/15 px-7 py-10 max-lg:border-t lg:border-l"><p className="font-display text-[1.7rem] leading-tight">{t(v.reading ? "done" : "done0")}</p></section>;
  return (
    <section className="flex min-h-0 flex-1 flex-col border-white/15 bg-black/25 max-lg:border-t lg:border-l">
      <div role="tablist" className="hov-noscrollbar flex shrink-0 gap-1.5 overflow-x-auto px-4 py-3">{tabs.map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); if ((k as string) === "end") setBody(full); }} className={cn("min-h-11 shrink-0 rounded-full px-4 text-[16px]", tab === k ? "bg-[#C9A46A] text-[#1A0A14]" : "hover:bg-white/10")}>{t(k)}</button>)}</div>
      {tab === "talk" && <>
        <div ref={roll} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
          <p className="border-l-2 border-[#C9A46A] pl-4 text-[17px] leading-snug">{v.state.q || t("noQ")}<span className="mt-1 block text-[14.5px] text-white/65">{t("lang")}: {LANG[told][L]}</span></p>
          {v.lines.map((x) => <div key={x.id} className={cn("max-w-[92%] rounded-[18px] px-4 py-3", x.side === "reader" ? "ml-auto bg-[#C9A46A]/18" : "bg-white/10")}><p className="text-[14px] text-[#E3C98F]">{x.side === "reader" ? t("me") : client}{x.card !== null ? ` · ${name(x.card)}` : ""}</p><p className="mt-0.5 text-[16.5px] leading-relaxed whitespace-pre-line">{x.body}</p></div>)}
        </div>
        <div className="shrink-0 border-t border-white/15 px-4 pt-3 pb-[calc(0.8rem+env(safe-area-inset-bottom))]" lang={told}>
          <div className="hov-noscrollbar flex gap-1.5 overflow-x-auto pb-2.5"><button type="button" aria-pressed={pick === null} onClick={() => setPick(null)} className={cn(ghost, "min-h-10 shrink-0", pick === null && "border-[#C9A46A] bg-[#C9A46A]/20")}>{t("all")}</button>{up.map((p) => <button key={p} type="button" aria-pressed={pick === p} onClick={() => setPick(p)} className={cn(ghost, "min-h-10 shrink-0", pick === p && "border-[#C9A46A] bg-[#C9A46A]/20")}>{spread.pos[p]!.name[L]}</button>)}</div>
          <textarea ref={box} rows={3} maxLength={4000} value={b} placeholder={t("ph")} onChange={(e) => { setB(e.target.value); if (Date.now() - ask.current > 2500) { ask.current = Date.now(); send({ k: "typing" }); } }} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void go(); } }} className={cn(area, "max-h-64 [field-sizing:content] min-h-24")} />
          <div className="mt-2.5 flex items-center justify-between gap-3"><button type="button" onClick={openPhrases} className={ghost}><Icon name="edit" className="h-4 w-4" />{t("ph2")}</button><button type="button" disabled={busy || !b.trim()} onClick={() => void go()} className={btn}>{t("send")}</button></div>
          {bad && <p role="alert" className="mt-2 text-[15.5px] text-[#F3A7A0]">{bad}</p>}
        </div>
      </>}
      {tab === "mean" && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8" lang={told}>
        {!reads ? <p className="text-[17px] leading-relaxed text-white/80">{t("wait")}</p> : <ul className="divide-y divide-white/15">{reads.cards.map((c, p) => <li key={p} className="py-4"><p className="text-[15px] text-[#E3C98F]">{c.pos}</p><p className="font-display text-[1.35rem] leading-tight">{c.name}{c.rev ? `, ${T.rev[told]}` : ""}</p><p className="mt-1.5 text-[16px] leading-relaxed text-white/85">{plain([c.text, c.here].filter(Boolean).join(" "))}</p><button type="button" onClick={() => put([c.text, c.here].filter(Boolean).join(" "), p)} className={cn(ghost, "mt-3")}>{t("put")}</button></li>)}
          {[reads.answer?.text, reads.tiesText, ...reads.crossings.map((x) => x.text), reads.synthesis?.text].filter(Boolean).map((x, i) => <li key={`w${i}`} className="py-4"><p className="text-[15px] text-[#E3C98F]">{T.whole[L]}</p><p className="mt-1 text-[16px] leading-relaxed text-white/85">{plain(x!)}</p><button type="button" onClick={() => { setPick(null); put(x!); }} className={cn(ghost, "mt-3")}>{t("put")}</button></li>)}</ul>}
      </div>}
      {tab === "who" && <div className="dark min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8" data-theme="dark">{who === undefined ? <p className="animate-pulse">…</p> : who === null ? <p className="text-[17px]">{t("noWho")}</p> : <AstroTable who={who} lang={told} first={who.date ? "sky" : "cards"} spreads={tools.spreads} cards={tools.cards} question={v.state.q ?? ""} onPut={(md) => { setPick(null); put(md); }} />}</div>}
      {tab === "ai" && <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8" lang={told}><p className="text-[16.5px] leading-relaxed text-white/85">{t("aiT")}</p><button type="button" disabled={busy || !up.length} onClick={() => void write()} className={cn(btn, "mt-4")}>{t(busy ? "aiWait" : "aiGo")}</button>{bad && <p role="alert" className="mt-3 text-[15.5px] text-[#F3A7A0]">{bad}</p>}{draft && <><textarea rows={12} value={draft} onChange={(e) => setDraft(e.target.value)} className={cn(area, "mt-5")} /><button type="button" onClick={() => { setPick(null); put(draft); }} className={cn(ghost, "mt-3")}>{t("put")}</button></>}</div>}
      {tab === "end" && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]" lang={told}><p className="text-[16.5px] leading-relaxed text-white/85">{t("endT")}</p><textarea rows={14} value={body ?? full} onChange={(e) => setBody(e.target.value)} className={cn(area, "mt-4 min-h-64 flex-1")} /><div className="mt-4 grid gap-2.5"><button type="button" disabled={busy || (body ?? full).trim().length < 20} onClick={() => void finish(body ?? full)} className={btn}>{t("give")}</button><button type="button" disabled={busy} onClick={() => (sure ? void finish("") : setSure(true))} className={ghost}>{t(sure ? "sure" : "shut")}</button></div>{bad && <p role="alert" className="mt-3 text-[15.5px] text-[#F3A7A0]">{bad}</p>}</div>}
    </section>
  );
}
