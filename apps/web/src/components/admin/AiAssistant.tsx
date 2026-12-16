"use client";
/**
 * Admin › AI: the text side. AiChat = Venus Assistant, the team's agentic chat (reads live shop data through
 * read-only tools in `hov-ai`); AiStudio = quick text tools (write, translate, summarise); AiTextSettings = models
 * per task, house style, tools; AiProvidersList = every text provider and whether it is ready.
 */
import { useLocale } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { aiModels, aiProviders, askAi, type AiMsg } from "@/lib/ai-client";
import { AI_DEFAULT, AI_PROVIDERS, AI_TASKS, AI_TOOLS, type AiSettings, type AiTask } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

const T = {
  en: {
    hello: "Hi, I'm Venus Assistant. Ask me about orders, pieces, members, readings, the HOV APP or the AI: I read the live data (I can't change anything). I can also write texts for you.",
    ph: "Ask or ask for a text…", send: "Send", newChat: "New chat", thinking: "Thinking and reading the data…", used: "Data read", model: "Model", auto: "Automatic (the saved order)", copy: "Copy", copied: "Copied", err: "No answer", tried: "Tried", history: "Chats",
    sugg: ["How did the last 30 days go?", "Which orders are still pending?", "Show the latest pieces added", "How many people use the HOV APP?", "How much did the AI cost this week?", "Write an Instagram post for a 70s silk blouse"],
    studio: { lead: "Quick text tools with the models of each task.", task: "Tool", tasks: { write: "Write", translate: "Translate", summary: "Summarise", agent: "Ask the assistant" }, input: "Text or request", target: "Into", go: "Go", out: "Result", presets: [["write", "Description of a vintage piece: 70s silk blouse, ivory, size M, perfect condition. 60 words, elegant, mention the Venus sign that fits it."], ["write", "Newsletter: the new pieces of the week, warm tone, 120 words, with a call to visit the shop."], ["write", "Instagram caption for a 1980s wool coat in camel, with 5 hashtags."], ["write", "Polite reply to a customer whose parcel is late: apologise, give the tracking, offer help."], ["summary", "Paste a long text here to summarise it in 5 points."], ["translate", "Paste a text to translate into Polish, English or Italian."]] },
    set: { title: "Models for each task", help: "Written provider:model. The first is tried, then the next if it fails (max 6).", tasks: { agent: "Assistant (agentic chat)", write: "Writing", translate: "Translations", summary: "Summaries" }, persona: "House style (added to every brief)", personaPh: "e.g. We use 'you' informally; no emoji; we call pieces 'treasures'; Polish as first language.", temperature: "Creativity (0 = precise, 1.5 = free)", maxTokens: "Longest answer (tokens)", timeout: "Seconds per model", tools: "What the assistant may read", toolNames: { stats: "Statistics (orders, revenue, members)", orders: "Orders", products: "Pieces of the shop", members: "Members", readings: "Astrology readings", app: "HOV APP (members, credits, purchases)", ai: "Use and cost of the AI" }, on: "Text AI switched on", add: "Add", remove: "Remove", up: "Up", down: "Down", catalogue: "Load models of", save: "Save", reset: "Default settings", resetAsk: "Put back the default text AI settings?", saved: "Saved" },
    prov: { title: "Text providers", help: "Free without a key: OVHcloud and Kilo work right away (with limits per address). For the others create a key on their site and add it in Supabase › Edge Functions › Secrets with the name shown.", ready: "ready", missing: "add the key", nokey: "no key needed", sub: "subscription", free: "free plan", paid: "paid" },
  },
  it: {
    hello: "Ciao, sono Venus Assistant. Chiedimi di ordini, capi, iscritti, letture, HOV APP o IA: leggo i dati dal vivo (non posso cambiare niente). Posso anche scrivere testi per te.",
    ph: "Chiedi o fatti scrivere un testo…", send: "Invia", newChat: "Nuova chat", thinking: "Penso e leggo i dati…", used: "Dati letti", model: "Modello", auto: "Automatico (l'ordine salvato)", copy: "Copia", copied: "Copiato", err: "Nessuna risposta", tried: "Provati", history: "Chat",
    sugg: ["Come sono andati gli ultimi 30 giorni?", "Quali ordini sono ancora in attesa?", "Mostrami gli ultimi capi aggiunti", "Quante persone usano la HOV APP?", "Quanto è costata l'IA questa settimana?", "Scrivi un post Instagram per una camicetta di seta anni '70"],
    studio: { lead: "Strumenti rapidi per i testi, con i modelli di ogni compito.", task: "Strumento", tasks: { write: "Scrivi", translate: "Traduci", summary: "Riassumi", agent: "Chiedi all'assistente" }, input: "Testo o richiesta", target: "In", go: "Vai", out: "Risultato", presets: [["write", "Descrizione di un capo vintage: camicetta di seta anni '70, avorio, taglia M, condizioni perfette. 60 parole, elegante, cita il segno di Venere adatto."], ["write", "Newsletter: i nuovi capi della settimana, tono caldo, 120 parole, con invito a visitare il negozio."], ["write", "Didascalia Instagram per un cappotto di lana anni '80 color cammello, con 5 hashtag."], ["write", "Risposta cortese a una cliente il cui pacco è in ritardo: scuse, tracking, offerta di aiuto."], ["summary", "Incolla qui un testo lungo per riassumerlo in 5 punti."], ["translate", "Incolla un testo da tradurre in polacco, inglese o italiano."]] },
    set: { title: "Modelli per ogni compito", help: "Scritti fornitore:modello. Si prova il primo, poi il successivo se fallisce (massimo 6).", tasks: { agent: "Assistente (chat agentica)", write: "Scrittura", translate: "Traduzioni", summary: "Riassunti" }, persona: "Stile della casa (aggiunto a ogni richiesta)", personaPh: "es. Diamo del tu; niente emoji; chiamiamo i capi 'tesori'; il polacco è la prima lingua.", temperature: "Creatività (0 = preciso, 1,5 = libero)", maxTokens: "Risposta più lunga (token)", timeout: "Secondi per modello", tools: "Cosa può leggere l'assistente", toolNames: { stats: "Statistiche (ordini, incassi, iscritti)", orders: "Ordini", products: "Capi del negozio", members: "Iscritti", readings: "Letture astrologiche", app: "HOV APP (iscritti, crediti, acquisti)", ai: "Uso e costo dell'IA" }, on: "IA per i testi accesa", add: "Aggiungi", remove: "Togli", up: "Su", down: "Giù", catalogue: "Carica i modelli di", save: "Salva", reset: "Impostazioni predefinite", resetAsk: "Rimettere le impostazioni predefinite dell'IA per i testi?", saved: "Salvato" },
    prov: { title: "Fornitori per i testi", help: "Gratis senza chiave: OVHcloud e Kilo funzionano subito (con limiti per indirizzo). Per gli altri crea una chiave sul loro sito e aggiungila in Supabase › Edge Functions › Secrets con il nome indicato.", ready: "pronto", missing: "aggiungi la chiave", nokey: "senza chiave", sub: "abbonamento", free: "piano gratuito", paid: "a pagamento" },
  },
  pl: {
    hello: "Cześć, jestem Venus Assistant. Pytaj o zamówienia, rzeczy, użytkowników, odczyty, HOV APP lub AI: czytam dane na żywo (nic nie mogę zmienić). Mogę też pisać dla Ciebie teksty.",
    ph: "Zapytaj lub poproś o tekst…", send: "Wyślij", newChat: "Nowy czat", thinking: "Myślę i czytam dane…", used: "Odczytane dane", model: "Model", auto: "Automatycznie (zapisana kolejność)", copy: "Kopiuj", copied: "Skopiowano", err: "Brak odpowiedzi", tried: "Próbowane", history: "Czaty",
    sugg: ["Jak poszło ostatnie 30 dni?", "Które zamówienia jeszcze czekają?", "Pokaż ostatnio dodane rzeczy", "Ile osób korzysta z HOV APP?", "Ile kosztowało AI w tym tygodniu?", "Napisz post na Instagram o jedwabnej bluzce z lat 70."],
    studio: { lead: "Szybkie narzędzia do tekstów, z modelami każdego zadania.", task: "Narzędzie", tasks: { write: "Pisz", translate: "Tłumacz", summary: "Streść", agent: "Zapytaj asystenta" }, input: "Tekst lub prośba", target: "Na", go: "Start", out: "Wynik", presets: [["write", "Opis rzeczy vintage: jedwabna bluzka z lat 70., kość słoniowa, rozmiar M, idealny stan. 60 słów, elegancko, wspomnij pasujący znak Wenus."], ["write", "Newsletter: nowe rzeczy tygodnia, ciepły ton, 120 słów, z zaproszeniem do sklepu."], ["write", "Podpis na Instagram do wełnianego płaszcza z lat 80. w kolorze camel, z 5 hashtagami."], ["write", "Uprzejma odpowiedź klientce, której paczka się spóźnia: przeprosiny, numer śledzenia, oferta pomocy."], ["summary", "Wklej tu długi tekst, aby streścić go w 5 punktach."], ["translate", "Wklej tekst do przetłumaczenia na polski, angielski lub włoski."]] },
    set: { title: "Modele dla każdego zadania", help: "Zapisywane dostawca:model. Najpierw pierwszy, potem następny, jeśli zawiedzie (maks. 6).", tasks: { agent: "Asystent (czat agentowy)", write: "Pisanie", translate: "Tłumaczenia", summary: "Streszczenia" }, persona: "Styl domu (dodawany do każdego zapytania)", personaPh: "np. Mówimy na ty; bez emoji; rzeczy nazywamy 'skarbami'; polski jest pierwszym językiem.", temperature: "Kreatywność (0 = dokładnie, 1,5 = swobodnie)", maxTokens: "Najdłuższa odpowiedź (tokeny)", timeout: "Sekund na model", tools: "Co asystent może czytać", toolNames: { stats: "Statystyki (zamówienia, przychód, użytkownicy)", orders: "Zamówienia", products: "Rzeczy sklepu", members: "Użytkownicy", readings: "Odczyty astrologiczne", app: "HOV APP (użytkownicy, kredyty, zakupy)", ai: "Użycie i koszt AI" }, on: "AI do tekstów włączone", add: "Dodaj", remove: "Usuń", up: "W górę", down: "W dół", catalogue: "Wczytaj modele", save: "Zapisz", reset: "Ustawienia domyślne", resetAsk: "Przywrócić domyślne ustawienia AI do tekstów?", saved: "Zapisano" },
    prov: { title: "Dostawcy tekstów", help: "Za darmo bez klucza: OVHcloud i Kilo działają od razu (z limitami na adres). Dla pozostałych utwórz klucz na ich stronie i dodaj go w Supabase › Edge Functions › Secrets pod podaną nazwą.", ready: "gotowy", missing: "dodaj klucz", nokey: "bez klucza", sub: "abonament", free: "plan darmowy", paid: "płatny" },
  },
};
const useT = () => { const l = useLocale(); return { t: T[(l as keyof typeof T)] ?? T.en, locale: l }; };

/** Light markdown: paragraphs, lists, **bold**, `code`, headings; everything escaped first. */
function Md({ text }: { text: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code class='rounded bg-black/5 px-1 dark:bg-white/10'>$1</code>");
  const out: string[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { out.push(`<ul class="my-2 list-disc space-y-1 ps-5">${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`); list = []; } };
  text.split("\n").forEach((l) => {
    const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m) return list.push(m[1]!);
    flush();
    const h = l.match(/^#{1,4}\s+(.*)$/);
    if (h) return out.push(`<p class="mt-3 font-medium">${inline(h[1]!)}</p>`);
    if (l.trim()) out.push(`<p class="my-1.5">${inline(l)}</p>`);
  });
  flush();
  return <div className="text-sm leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: out.join("") }} />;
}

type Chat = { id: string; title: string; msgs: (AiMsg & { meta?: string; steps?: string[] })[]; at: number };
const KEY = "hov.admin.ai.chats";

export function AiChat({ settings }: { settings: AiSettings }) {
  const { t, locale } = useT();
  const [chats, setChats] = useState<Chat[]>([]);
  const [cur, setCur] = useState<string>("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState("");
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Chat[]; setChats(c); setCur(c[0]?.id ?? ""); } catch { /* */ } }, []);
  const persist = (c: Chat[]) => { setChats(c); try { localStorage.setItem(KEY, JSON.stringify(c.slice(0, 30))); } catch { /* */ } };
  const chat = chats.find((c) => c.id === cur);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat?.msgs.length, busy]);

  const send = async (q = text) => {
    const msg = q.trim();
    if (!msg || busy) return;
    setErr("");
    setText("");
    let c = chat;
    if (!c) { c = { id: String(Date.now()), title: msg.slice(0, 50), msgs: [], at: Date.now() }; }
    const next: Chat = { ...c, msgs: [...c.msgs, { role: "user", content: msg }], at: Date.now() };
    const list = [next, ...chats.filter((x) => x.id !== next.id)];
    persist(list);
    setCur(next.id);
    setBusy(true);
    const r = await askAi("agent", next.msgs.map(({ role, content }) => ({ role, content })), locale, model || undefined);
    setBusy(false);
    if (!r.ok) { const tr = "tried" in r ? r.tried : undefined; setErr(`${t.err}: ${r.error}${tr?.length ? ` · ${t.tried}: ${tr.join(" | ")}` : ""}`); return; }
    const done: Chat = { ...next, msgs: [...next.msgs, { role: "assistant", content: r.reply, meta: `${r.model} · ${(r.ms / 1000).toFixed(1)} s`, steps: r.steps.map((s) => `${s.ok ? "✓" : "✗"} ${s.tool}`) }] };
    persist([done, ...list.filter((x) => x.id !== done.id)]);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
      <aside className="min-w-0 space-y-2">
        <button type="button" onClick={() => setCur("")} className={cn(btnPrimary, "w-full")}>{t.newChat}</button>
        <p className="pt-2 text-[10px] tracking-[0.16em] text-black/45 uppercase dark:text-white/45">{t.history}</p>
        <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
          {chats.map((c) => (
            <li key={c.id} className="group flex items-center gap-1">
              <button type="button" onClick={() => setCur(c.id)} className={cn("min-w-0 flex-1 truncate rounded px-2 py-1.5 text-left text-sm", c.id === cur ? "bg-[#B08D57]/15" : "hover:bg-black/[0.04] dark:hover:bg-white/5")}>{c.title}</button>
              <button type="button" aria-label="×" onClick={() => persist(chats.filter((x) => x.id !== c.id))} className="h-7 w-7 shrink-0 rounded text-black/40 opacity-0 group-hover:opacity-100 hover:text-red-600 dark:text-white/40">×</button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="flex min-h-[60vh] min-w-0 flex-col rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.06] px-4 py-3 dark:border-white/10">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#B08D57,#6B4E7A)] text-sm text-white">♀</span>
          <span className="font-display text-lg leading-none">Venus Assistant</span>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="ms-auto h-8 max-w-[60%] rounded-md border border-black/10 bg-transparent px-2 text-xs dark:border-white/15">
            <option value="">{t.auto}</option>
            {settings.models.agent.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {!chat?.msgs.length && (
            <div>
              <p className="text-sm text-black/65 dark:text-white/65">{t.hello}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {t.sugg.map((s) => <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-black/10 px-3 py-1.5 text-left text-xs hover:border-[#B08D57] dark:border-white/15">{s}</button>)}
              </div>
            </div>
          )}
          {chat?.msgs.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[88%] rounded-2xl px-4 py-3", m.role === "user" ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-[#111014]" : "bg-black/[0.04] dark:bg-white/[0.06]")}>
                {m.role === "user" ? <p className="text-sm whitespace-pre-wrap">{m.content}</p> : <Md text={m.content} />}
                {m.role === "assistant" && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-black/45 dark:text-white/45">
                    {m.steps?.length ? <span>{t.used}: {m.steps.join(" · ")}</span> : null}
                    {m.meta && <span>· {m.meta}</span>}
                    <button type="button" onClick={() => void navigator.clipboard?.writeText(m.content)} className="underline">{t.copy}</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <p className="flex items-center gap-2 text-sm text-[#B08D57]"><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />{t.thinking}</p>}
          {err && <p className="text-sm break-words text-red-700 dark:text-red-300">{err}</p>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex gap-2 border-t border-black/[0.06] p-3 dark:border-white/10">
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} rows={2} placeholder={t.ph} className={cn(textareaClass, "min-w-0 flex-1 resize-none")} />
          <button type="submit" disabled={busy || !text.trim()} className={cn(btnPrimary, "h-auto self-stretch")}>{t.send}</button>
        </form>
      </section>
    </div>
  );
}

export function AiStudio() {
  const { t, locale } = useT();
  const [task, setTask] = useState<AiTask>("write");
  const [input, setInput] = useState("");
  const [to, setTo] = useState(locale === "pl" ? "en" : "pl");
  const [out, setOut] = useState("");
  const [meta, setMeta] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!input.trim()) return;
    setBusy(true);
    setOut("");
    const content = task === "translate" ? `Translate into ${{ pl: "Polish", en: "English", it: "Italian" }[to]}:\n\n${input}` : input;
    const r = await askAi(task, [{ role: "user", content }], locale);
    setBusy(false);
    if (r.ok) { setOut(r.reply); setMeta(`${r.model} · ${(r.ms / 1000).toFixed(1)} s`); } else setOut(`${t.err}: ${r.error}`);
  };
  return (
    <Card>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.studio.lead}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["write", "translate", "summary", "agent"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTask(k)} className={cn("h-9 rounded-full border px-4 text-sm", task === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{t.studio.tasks[k]}</button>
        ))}
        {task === "translate" && (
          <select value={to} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-full border border-black/10 bg-transparent px-3 text-sm dark:border-white/15">
            <option value="pl">→ Polski</option><option value="en">→ English</option><option value="it">→ Italiano</option>
          </select>
        )}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {(t.studio.presets as [AiTask, string][]).map(([k, p]) => <button key={p} type="button" onClick={() => { setTask(k); setInput(p); }} className="max-w-full truncate rounded-full border border-dashed border-black/15 px-3 py-1 text-xs hover:border-[#B08D57] dark:border-white/20">{p.slice(0, 48)}…</button>)}
      </div>
      <label className="block"><span className={labelClass}>{t.studio.input}</span><textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} className={textareaClass} /></label>
      <button type="button" onClick={() => void go()} disabled={busy || !input.trim()} className={cn(btnPrimary, "mt-3")}>{busy ? "…" : t.studio.go}</button>
      {out && (
        <div className="mt-5 rounded-lg border border-black/[0.06] p-4 dark:border-white/10">
          <p className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-black/45 dark:text-white/45"><span>{t.studio.out} · {meta}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(out)} className="underline">{t.copy}</button></p>
          <Md text={out} />
        </div>
      )}
    </Card>
  );
}

export function AiTextSettings({ initial }: { initial: AiSettings }) {
  const { t } = useT();
  const s = t.set;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [add, setAdd] = useState<Record<string, string>>({});
  const [cat, setCat] = useState<string[]>([]);
  const [catP, setCatP] = useState("ovh");
  const save = (next = v) => start(async () => { const r = await setSetting("ai", next); toast(r.ok ? s.saved : `Error (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); });
  const setList = (k: AiTask, l: string[]) => setV({ ...v, models: { ...v.models, [k]: l.slice(0, 6) } });
  return (
    <>
      <Card action={<div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{s.save}</button><button type="button" disabled={pending} onClick={() => { if (window.confirm(s.resetAsk)) { setV(AI_DEFAULT); save(AI_DEFAULT); } }} className={btnGhost}>{s.reset}</button></div>}>
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{s.on}</label>
      </Card>
      <Card title={s.title}>
        <p className="mb-4 text-xs text-black/50 dark:text-white/50">{s.help}</p>
        <div className="grid gap-6 lg:grid-cols-2">
          {AI_TASKS.map((k) => (
            <div key={k} className="min-w-0">
              <p className={labelClass}>{s.tasks[k]}</p>
              <ol className="space-y-1.5">
                {v.models[k].map((m, i) => (
                  <li key={m} className="flex items-center gap-1.5 rounded border border-black/[0.06] px-2 py-1.5 dark:border-white/10">
                    <span className="w-4 shrink-0 font-mono text-[11px] opacity-50">{i + 1}</span>
                    <span className="min-w-0 flex-1 break-all font-mono text-[11px]">{m}</span>
                    <button type="button" disabled={i === 0} onClick={() => { const l = [...v.models[k]]; [l[i - 1], l[i]] = [l[i]!, l[i - 1]!]; setList(k, l); }} className="h-7 shrink-0 rounded border border-black/10 px-1.5 text-[11px] disabled:opacity-30 dark:border-white/15">{s.up}</button>
                    <button type="button" disabled={v.models[k].length <= 1} onClick={() => setList(k, v.models[k].filter((x) => x !== m))} className="h-7 shrink-0 rounded px-1.5 text-[11px] text-red-700 disabled:opacity-30 dark:text-red-300">{s.remove}</button>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex gap-2">
                <input list="ai-text-models" value={add[k] ?? ""} onChange={(e) => setAdd({ ...add, [k]: e.target.value })} placeholder="ovh:… / nano:… / arliai:…" className={cn(inputClass, "min-w-0 flex-1")} />
                <button type="button" onClick={() => { const x = (add[k] ?? "").trim(); if (x && !v.models[k].includes(x)) setList(k, [...v.models[k], x]); setAdd({ ...add, [k]: "" }); }} className={btnGhost}>{s.add}</button>
              </div>
            </div>
          ))}
        </div>
        <datalist id="ai-text-models">{cat.map((m) => <option key={m} value={m} />)}</datalist>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <select value={catP} onChange={(e) => setCatP(e.target.value)} className="h-10 rounded-md border border-black/10 bg-transparent px-3 text-sm dark:border-white/15">{AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}</select>
          <button type="button" onClick={() => void aiModels(catP).then((r) => setCat(r.ok && "models" in r ? r.models ?? [] : []))} className={btnGhost}>{s.catalogue}</button>
          {cat.length > 0 && <span className="text-xs text-black/50 dark:text-white/50">{cat.length}</span>}
        </div>
      </Card>
      <Card>
        <label className="block"><span className={labelClass}>{s.persona}</span><textarea rows={4} maxLength={1500} value={v.persona} onChange={(e) => setV({ ...v, persona: e.target.value })} placeholder={s.personaPh} className={textareaClass} /></label>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {([["temperature", 0, 1.5, 0.1], ["maxTokens", 256, 8000, 100], ["timeout", 10, 90, 1]] as const).map(([k, lo, hi, st]) => (
            <label key={k} className="block min-w-0"><span className={labelClass}>{s[k]}</span><NumInput type="number" min={lo} max={hi} step={st} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(lo, Math.min(hi, Number(e.target.value) || 0)) })} className={inputClass} /></label>
          ))}
        </div>
      </Card>
      <Card title={s.tools}>
        <div className="grid gap-3 sm:grid-cols-2">
          {AI_TOOLS.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={v.tools[k]} onChange={(e) => setV({ ...v, tools: { ...v.tools, [k]: e.target.checked } })} className="h-4 w-4 accent-[#B08D57]" />{s.toolNames[k]}</label>
          ))}
        </div>
      </Card>
    </>
  );
}

export function AiProvidersList() {
  const { t } = useT();
  const [st, setSt] = useState<Record<string, { ready: boolean }> | null>(null);
  useEffect(() => { void aiProviders().then((r) => setSt("providers" in r && r.providers ? r.providers : {})); }, []);
  return (
    <Card title={t.prov.title}>
      <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.prov.help}</p>
      <ul className="grid gap-2 md:grid-cols-2">
        {AI_PROVIDERS.map((p) => {
          const ok = st?.[p.k]?.ready;
          return (
            <li key={p.k} className="flex min-w-0 items-start gap-3 rounded-md border border-black/[0.06] p-3 dark:border-white/10">
              <img src={`https://icons.duckduckgo.com/ip3/${new URL(p.site).hostname}.ico`} alt="" className="mt-0.5 h-5 w-5 shrink-0 rounded" />
              <div className="min-w-0 flex-1">
                <a href={p.site} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:underline">{p.name}</a>
                <p className="mt-0.5 text-[11px] text-black/50 dark:text-white/50"><code>{p.k}:</code> · {t.prov[p.kind]}{p.secret ? <> · <code className="break-all">{p.secret}</code></> : null}</p>
              </div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px]", st === null ? "bg-black/5 dark:bg-white/10" : ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300")}>
                {st === null ? "…" : !p.secret ? t.prov.nokey : ok ? t.prov.ready : t.prov.missing}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
