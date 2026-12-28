import Image from "next/image";
import { SITE_URL } from "@/lib/site-url";
import { CoverPick } from "@/components/admin/PictureChoices";
import { DeskSky } from "@/components/desk/DeskSky";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { MyDesk } from "@/lib/desk-server";
import type { DeskId, L3 } from "@/lib/desks";

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
type Line = { k: string; to: string; need: string; name: L3; hot?: boolean };
/** What can wait on each panel: `k` from desk_todo(), `to` inside the panel, `need` the entry that must be switched on. */
const LINES: Record<DeskId, Line[]> = {
  reader: [
    { k: "live", need: "live", to: "live", hot: true, name: l("Ktoś czeka przy stole", "Somebody waits at the table", "Qualcuno aspetta al tavolo") }, { k: "late", need: "queue", to: "queue", hot: true, name: l("Czytania po terminie", "Readings past their day", "Letture oltre la scadenza") },
    { k: "write", need: "queue", to: "queue", name: l("Czytania do napisania", "Readings to write", "Letture da scrivere") }, { k: "open", need: "live", to: "live", name: l("Otwarte stoły", "Tables open now", "Tavoli aperti adesso") }, { k: "pay", need: "readings", to: "readings", name: l("Czekają na płatność", "Waiting for the payment", "In attesa di pagamento") },
  ],
  moderator: [
    { k: "reports", need: "community", to: "community", hot: true, name: l("Zgłoszenia", "Reports", "Segnalazioni") }, { k: "reviews", need: "community", to: "community", name: l("Opinie do zatwierdzenia", "Reviews to approve", "Recensioni da approvare") }, { k: "messages", need: "inbox", to: "inbox", name: l("Wiadomości bez odpowiedzi", "Messages without an answer", "Messaggi senza risposta") },
    { k: "questions", need: "help", to: "help", name: l("Pytania ze stron", "Questions from the pages", "Domande dalle pagine") }, { k: "requests", need: "inbox", to: "inbox", name: l("Prośby klientek", "Clients' requests", "Richieste delle clienti") },
  ],
  shop: [
    { k: "ship", need: "orders", to: "orders", hot: true, name: l("Do wysłania", "To be sent", "Da spedire") }, { k: "orders", need: "orders", to: "orders", name: l("Czekają na płatność", "Waiting for the payment", "In attesa di pagamento") }, { k: "returns", need: "orders", to: "orders", name: l("Nowe zwroty", "New returns", "Nuovi resi") },
    { k: "questions", need: "products", to: "products?tab=questions", name: l("Pytania o rzeczy", "Questions about the pieces", "Domande sui capi") }, { k: "drafts", need: "products", to: "products", name: l("Rzeczy jeszcze nieopublikowane", "Pieces not published yet", "Capi non ancora pubblicati") }, { k: "holds", need: "products", to: "products", name: l("Rezerwacje", "Pieces on hold", "Capi prenotati") },
  ],
  content: [{ k: "articles", need: "journal", to: "journal", name: l("Artykuły w szkicu", "Articles in draft", "Articoli in bozza") }],
};
const T = {
  pl: { hi: "Witaj", calm: "Nic nie czeka", calmT: "Wszystko zrobione. Możesz zacząć od tego, na co masz ochotę.", todo: "Czeka na Ciebie", start: "Otwórz", note: "Wiadomość od House of Venus" },
  en: { hi: "Hello", calm: "Nothing is waiting", calmT: "All done. Begin with whatever you like.", todo: "Waiting for you", start: "Open", note: "A message from House of Venus" },
  it: { hi: "Ciao", calm: "Niente in attesa", calmT: "Tutto fatto. Comincia da quello che preferisci.", todo: "Ti aspetta", start: "Apri", note: "Un messaggio da House of Venus" },
};

export function DeskHome({ desk, todo, lang, name, cover, own, old }: { /** The choice of the cover, for whoever may change pictures. */ own?: boolean; old?: string[]; cover?: string; desk: MyDesk; todo: Record<string, number>; lang: keyof L3; name: string }) {
  const t = T[lang], has = new Set(desk.items.map((i) => i.id)), lines = LINES[desk.id].filter((x) => has.has(x.need) && (todo[x.k] ?? 0) > 0);
  return (
    <div>
      <header className="relative isolate overflow-hidden rounded-[28px] bg-[var(--desk)] text-[#FBF3E8]">
        {cover && <div aria-hidden className="hov-desk-pic relative h-44 sm:h-56 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[68%]"><Image src={cover} alt="" fill priority sizes="(min-width: 1024px) 62vw, 100vw" className="hov-desk-zoom object-cover object-[80%_50%]" /></div>}
        <div className="relative -mt-14 px-6 pt-0 pb-8 sm:px-10 lg:mt-0 lg:flex lg:min-h-[24rem] lg:max-w-[60%] lg:flex-col lg:justify-end lg:p-12">
          <h1 className="hov-two-in font-display text-[clamp(2.6rem,7vw,4.4rem)] leading-[0.98] text-balance">{t.hi}{name ? `, ${name}` : ""}</h1>
          <p className="hov-two-in mt-4 max-w-xl text-[17px] leading-relaxed text-[#FBF3E8]/90" style={{ animationDelay: "90ms" }}>{desk.lead}</p>
          {desk.id === "reader" && <DeskSky lang={lang} />}
          {lines[0] && <p className="hov-two-in mt-6" style={{ animationDelay: "180ms" }}><Link href={`/desk/${desk.id}/${lines[0].to}`} className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#E8C27A] px-6 text-[16.5px] font-medium text-[#1A0A14] transition-[filter] hover:brightness-110"><span>{lines[0].name[lang]}: {todo[lines[0].k]}</span><Icon name="arrow" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" /></Link></p>}
        </div>
        {own && cover && <CoverPick slot={`desk.${desk.id}`} first={`${SITE_URL}/gen/desk/${desk.id}.jpg`} now={cover} old={old} className="absolute top-3 right-3 z-10 sm:top-5 sm:right-5" />}
      </header>
      {desk.note && <div className="mt-8 max-w-2xl rounded-[22px] bg-[var(--desk)] px-6 py-5 text-[#FBF3E8]"><p className="text-[15px] text-[#E8C27A]">{t.note}</p><p className="mt-1.5 text-[17px] leading-relaxed whitespace-pre-line">{desk.note}</p></div>}
      <h2 className="mt-12 font-display text-[1.9rem] leading-tight">{lines.length ? t.todo : t.calm}</h2>
      {lines.length ? (
        <ul className="mt-4 divide-y divide-black/10 border-y border-black/10 dark:divide-white/12 dark:border-white/12">
          {lines.map((x) => <li key={x.k}><Link href={`/desk/${desk.id}/${x.to}`} className="group flex min-h-20 items-center gap-5 py-3 sm:gap-8"><span className={`w-16 shrink-0 text-right font-display text-[2.6rem] leading-none tabular-nums sm:w-20 ${x.hot ? "text-[#B0325A] dark:text-[#F08CAB]" : ""}`}>{todo[x.k]}</span><span className="min-w-0 flex-1 text-[17px] leading-snug">{x.name[lang]}</span><Icon name="arrow" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" /></Link></li>)}
        </ul>
      ) : <p className="mt-2 text-[17px] opacity-75">{t.calmT}</p>}
      <ul className="mt-12 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {desk.items.map((i) => <li key={i.id}><Link href={`/desk/${desk.id}/${i.admin ?? i.id}`} className="group flex min-h-[4.5rem] items-center gap-4 rounded-[20px] border border-black/10 px-5 transition-colors hover:border-[var(--desk)] dark:border-white/12 dark:hover:border-[#E8C27A]"><Icon name={i.icon as IconName} className="h-6 w-6 shrink-0 text-[var(--desk)] dark:text-[#E8C27A]" /><span className="min-w-0 flex-1 text-[17px] leading-tight">{i.name}</span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-40 transition-transform group-hover:translate-x-1 group-hover:opacity-100" /></Link></li>)}
      </ul>
    </div>
  );
}
