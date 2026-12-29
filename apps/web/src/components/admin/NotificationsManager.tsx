"use client";
import { SIGNS } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { broadcastNotification, unsendNotification } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

export type Batch = { id: number; audience: Record<string, unknown>; title: Record<string, string>; body: Record<string, string>; href: string | null; sent: number; read?: number; created_at: string };
const LANGS = ["pl", "en", "it"] as const;
const MEMBER_KINDS = ["order", "reading", "reply", "message", "wall", "like", "venus", "live"] as const;
const TEAM_KINDS = ["order", "reading", "app_order", "request", "question", "review", "report", "member", "subscriber", "privacy", "withdrawal", "plan", "book", "style", "live"] as const;

const T = {
  it: { compose: "Nuovo messaggio ai membri", title: "Titolo", body: "Testo", link: "Link (facoltativo)", linkPh: "/velvet oppure /shop", to: "Destinatari", all: "Tutti i membri", signs: "Venere in", elements: "Elemento", roles: "Ruoli", newsletter: "Iscritti alla newsletter", emails: "Email precise (una per riga)", preview: "Anteprima", send: "Invia", sent: "Inviato a", people: "persone", history: "Inviati", readOf: "letti", unsend: "Ritira", none: "Ancora nessun invio.", auto: "Notifiche automatiche ai membri", autoLead: "Compaiono nella campanella del sito. Ogni membro può spegnerle in Impostazioni.", team: "Avvisi per il team (campanella del pannello)", save: "Salva", saved: "Salvato", need: "Scrivi almeno un titolo e scegli i destinatari.",
    member: { order: "Ordini (riservato, pagato, spedito, consegnato, annullato)", reading: "Letture confermate", reply: "Risposte nel Salon", message: "Messaggi privati nel Salon", wall: "Messaggi sulla propria bacheca", like: "Mi piace ai propri post", venus: "Capi nuovi per la propria Venere", live: "Tavolo dal vivo: invito, orario confermato, tavolo aperto" },
    teamK: { order: "Nuovo ordine", reading: "Nuova lettura", app_order: "Ordine HOV APP", request: "Richiesta (ricerca, permuta, dal vivo, stampa)", question: "Domanda da una pagina", review: "Nuova recensione", report: "Segnalazione", member: "Nuovo membro", subscriber: "Iscrizione newsletter", privacy: "Richiesta sui dati personali", withdrawal: "Recesso o reso", plan: "Una cosa programmata non è riuscita", book: "Libro ordinato", style: "Stilista e pacchetto Matrice", live: "Tavolo dal vivo" },
    el: { fire: "Fuoco", earth: "Terra", air: "Aria", water: "Acqua" } },
  en: { compose: "New message to members", title: "Title", body: "Text", link: "Link (optional)", linkPh: "/velvet or /shop", to: "Audience", all: "All members", signs: "Venus in", elements: "Element", roles: "Roles", newsletter: "Newsletter subscribers", emails: "Exact e-mails (one per line)", preview: "Preview", send: "Send", sent: "Sent to", people: "people", history: "Sent", readOf: "read", unsend: "Withdraw", none: "Nothing sent yet.", auto: "Automatic member notifications", autoLead: "They appear in the site's bell. Each member can switch them off in Settings.", team: "Team alerts (dashboard bell)", save: "Save", saved: "Saved", need: "Write at least a title and choose the audience.",
    member: { order: "Orders (reserved, paid, shipped, delivered, cancelled)", reading: "Readings confirmed", reply: "Replies in the Salon", message: "Private messages in the Salon", wall: "Posts on their wall", like: "Likes on their posts", venus: "New pieces for their Venus", live: "Live table: invitation, confirmed time, table open" },
    teamK: { order: "New order", reading: "New reading", app_order: "HOV APP order", request: "Request (hunt, trade-in, live, print)", question: "Question from a page", review: "New review", report: "Report", member: "New member", subscriber: "Newsletter sign-up", privacy: "Request about personal data", withdrawal: "Withdrawal or return", plan: "Something planned did not work", book: "Book ordered", style: "Stylist and Matrix pack", live: "Live table" },
    el: { fire: "Fire", earth: "Earth", air: "Air", water: "Water" } },
  pl: { compose: "Nowa wiadomość do członków", title: "Tytuł", body: "Treść", link: "Link (opcjonalnie)", linkPh: "/velvet lub /shop", to: "Odbiorcy", all: "Wszyscy członkowie", signs: "Wenus w", elements: "Żywioł", roles: "Role", newsletter: "Subskrybenci newslettera", emails: "Konkretne e-maile (jeden w linii)", preview: "Podgląd", send: "Wyślij", sent: "Wysłano do", people: "osób", history: "Wysłane", readOf: "przeczytane", unsend: "Wycofaj", none: "Jeszcze nic nie wysłano.", auto: "Automatyczne powiadomienia członków", autoLead: "Pojawiają się w dzwonku na stronie. Każdy członek może je wyłączyć w Ustawieniach.", team: "Alerty dla zespołu (dzwonek panelu)", save: "Zapisz", saved: "Zapisano", need: "Napisz przynajmniej tytuł i wybierz odbiorców.",
    member: { order: "Zamówienia (rezerwacja, płatność, wysyłka, dostawa, anulowanie)", reading: "Potwierdzone odczyty", reply: "Odpowiedzi w Salonie", message: "Prywatne wiadomości w Salonie", wall: "Wpisy na ich tablicy", like: "Polubienia ich wpisów", venus: "Nowe rzeczy dla ich Wenus", live: "Stół na żywo: zaproszenie, potwierdzony termin, otwarty stół" },
    teamK: { order: "Nowe zamówienie", reading: "Nowy odczyt", app_order: "Zamówienie HOV APP", request: "Prośba (poszukiwania, wymiana, na żywo, wydruk)", question: "Pytanie ze strony", review: "Nowa opinia", report: "Zgłoszenie", member: "Nowy członek", subscriber: "Zapis do newslettera", privacy: "Prośba dotycząca danych osobowych", withdrawal: "Odstąpienie lub zwrot", plan: "Coś zaplanowanego się nie udało", book: "Zamówiona książka", style: "Stylistka i pakiet Matrycy", live: "Stół na żywo" },
    el: { fire: "Ogień", earth: "Ziemia", air: "Powietrze", water: "Woda" } },
};

export function NotificationsManager({ batches, member, team, extra }: { batches: Batch[]; member: Record<string, boolean>; team: Record<string, boolean>; extra?: React.ReactNode }) {
  const loc = useLocale();
  const t = T[(loc in T ? loc : "en") as keyof typeof T];
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [lang, setLang] = useState<(typeof LANGS)[number]>("pl");
  const [title, setTitle] = useState<Record<string, string>>({ pl: "", en: "", it: "" });
  const [body, setBody] = useState<Record<string, string>>({ pl: "", en: "", it: "" });
  const [href, setHref] = useState("");
  const [all, setAll] = useState(false);
  // A notice prepared from an article (G17) opens here, to read and send.
  useEffect(() => { try { const v = JSON.parse(sessionStorage.getItem("hov.notice.draft") ?? "null") as { title: Record<string, string>; body: Record<string, string>; href: string } | null; if (!v) return; sessionStorage.removeItem("hov.notice.draft"); setTitle({ pl: "", en: "", it: "", ...v.title }); setBody({ pl: "", en: "", it: "", ...v.body }); setHref(v.href); } catch { /* an empty form */ } }, []);
  const [signs, setSigns] = useState<string[]>([]);
  const [els, setEls] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [news, setNews] = useState(false);
  const [emails, setEmails] = useState("");
  const [m, setM] = useState<Record<string, boolean>>(Object.fromEntries(MEMBER_KINDS.map((k) => [k, member[k] !== false])));
  const [tm, setTm] = useState<Record<string, boolean>>(Object.fromEntries(TEAM_KINDS.map((k) => [k, team[k] !== false])));
  const tog = (list: string[], v: string, set: (x: string[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) => cn("h-9 rounded-full border px-4 text-xs transition", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 dark:border-white/15");
  const audience = { all, signs, elements: els, roles, newsletter: news, emails: emails.split(/[\s,;]+/).filter((x) => x.includes("@")) };
  const hasAudience = all || signs.length || els.length || roles.length || news || audience.emails.length;

  return (
    <div className="grid gap-8 xl:grid-cols-[1.3fr_1fr]">
      <div className="space-y-8">
        <Card title={t.compose}>
          <div className="space-y-5">
            <div className="flex gap-1">{LANGS.map((l) => <button key={l} type="button" onClick={() => setLang(l)} className={chip(lang === l)}>{l.toUpperCase()}{title[l] ? " ✓" : ""}</button>)}</div>
            <Field label={`${t.title} · ${lang.toUpperCase()}`}><input value={title[lang] ?? ""} maxLength={120} onChange={(e) => setTitle({ ...title, [lang]: e.target.value })} className={inputClass} /></Field>
            <Field label={`${t.body} · ${lang.toUpperCase()}`}><textarea value={body[lang] ?? ""} maxLength={400} rows={3} onChange={(e) => setBody({ ...body, [lang]: e.target.value })} className={textareaClass} /></Field>
            <Field label={t.link}><input value={href} placeholder={t.linkPh} onChange={(e) => setHref(e.target.value)} className={inputClass} /></Field>
            <div>
              <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.to}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setAll(!all)} className={chip(all)}>{t.all}</button>
                <button type="button" onClick={() => setNews(!news)} className={chip(news)}>{t.newsletter}</button>
                {(["admin", "shop_manager", "editor", "astrologer", "moderator", "customer"] as const).map((r) => <button key={r} type="button" onClick={() => tog(roles, r, setRoles)} className={chip(roles.includes(r))}>{r}</button>)}
              </div>
              <p className="mt-4 mb-2 text-xs text-black/55 dark:text-white/55">{t.signs}</p>
              <div className="flex flex-wrap gap-1.5">{SIGNS.map((s) => <button key={s} type="button" onClick={() => tog(signs, s, setSigns)} className={chip(signs.includes(s))}>{s}</button>)}</div>
              <p className="mt-4 mb-2 text-xs text-black/55 dark:text-white/55">{t.elements}</p>
              <div className="flex flex-wrap gap-1.5">{(["fire", "earth", "air", "water"] as const).map((e) => <button key={e} type="button" onClick={() => tog(els, e, setEls)} className={chip(els.includes(e))}>{t.el[e]}</button>)}</div>
              <Field label={t.emails} className="mt-4"><textarea value={emails} rows={2} onChange={(e) => setEmails(e.target.value)} className={textareaClass} /></Field>
            </div>
            <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
              <p className="text-[10px] tracking-[0.2em] text-black/45 uppercase dark:text-white/45">{t.preview} · {lang.toUpperCase()}</p>
              <p className="mt-2 font-medium">{title[lang] || title.pl || title.en || "—"}</p>
              <p className="text-sm text-black/60 dark:text-white/60">{body[lang] || body.pl || body.en}</p>
            </div>
            <button type="button" disabled={pending} className={btnPrimary} onClick={() => {
              if (!(title.pl || title.en || title.it) || !hasAudience) return toast(t.need, "error");
              start(async () => {
                const r = await broadcastNotification({ audience, title, body, href });
                if (r.ok) { toast(`${t.sent} ${r.sent} ${t.people}`); setTitle({ pl: "", en: "", it: "" }); setBody({ pl: "", en: "", it: "" }); router.refresh(); } else toast(r.error, "error");
              });
            }}>{t.send}</button>
          </div>
        </Card>

        <Card title={t.history}>
          {batches.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{t.none}</p> : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {batches.map((b) => (
                <li key={b.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{b.title[loc] || b.title.pl || b.title.en}</p>
                    <p className="text-xs text-black/50 dark:text-white/50">{new Date(b.created_at).toLocaleString(loc)} · {t.sent} {b.sent} · {b.read ?? 0} {t.readOf}</p>
                  </div>
                  <button type="button" disabled={pending} onClick={() => start(async () => { await unsendNotification(b.id); router.refresh(); })} className={btnGhost}>{t.unsend}</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-8">
        {extra}
        <Card title={t.auto}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.autoLead}</p>
          <div className="space-y-3">
            {MEMBER_KINDS.map((k) => <label key={k} className="flex items-center justify-between gap-3 text-sm">{t.member[k]}<input type="checkbox" checked={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.checked })} /></label>)}
          </div>
          <button type="button" className={cn(btnGhost, "mt-5")} onClick={() => start(async () => { const r = await setSetting("notifications", m); r.ok ? toast(t.saved) : toast(r.error, "error"); })}>{t.save}</button>
        </Card>
        <Card title={t.team}>
          <div className="space-y-3">
            {TEAM_KINDS.map((k) => <label key={k} className="flex items-center justify-between gap-3 text-sm">{t.teamK[k]}<input type="checkbox" checked={tm[k]} onChange={(e) => setTm({ ...tm, [k]: e.target.checked })} /></label>)}
          </div>
          <button type="button" className={cn(btnGhost, "mt-5")} onClick={() => start(async () => { const r = await setSetting("admin_events", tm); r.ok ? toast(t.saved) : toast(r.error, "error"); })}>{t.save}</button>
        </Card>
      </div>
    </div>
  );
}
