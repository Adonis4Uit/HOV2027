// Admin › Today › Front page (D48): the morning in one screen, set like the first page of a newspaper. A headline, three things to do, the
// numbers of yesterday, orders, messages, what is not right, the sky. Every person sees only what her role may read (the database decides).
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { loadInbox } from "@/lib/admin-inbox";
import { cn } from "@/lib/cn";
import { NOTICE_KINDS } from "@/lib/notice-kinds";
import { getSettings } from "@/lib/settings";
import { skyNow, weekAhead } from "@/lib/sky";
import { FrontBlocks } from "./FrontBlocks";

type L = "pl" | "en" | "it";
/** One, few (2–4 in Polish) and many. */
type N3 = [string, string, string];
const T = {
  pl: { hi: ["Dzień dobry", "Dobry wieczór"], calm: "Spokojny poranek", calmText: "Nic pilnego nie czeka. To dobra chwila na coś nowego.", first: "Najpierw to", three: "Trzy rzeczy na dziś", rest: "Wszystko, co jest do zrobienia", numbers: "Wczoraj w liczbach", vs: "średnio w tygodniu {n}", visits: "odwiedziny", views: "obejrzane strony", orders: "zamówienia", money: "sprzedaż", members: "nowe osoby", ord: "Ostatnie zamówienia", ordNone: "Żadnych zamówień w ostatnich trzech dniach.", msg: "Wiadomości", msgNone: "Na wszystko już jest odpowiedź.", wrong: "Co nie działa", wrongNone: "Wszystko działa.", errs: "{n} błędów na stronach w ostatniej dobie", links: "{n} zerwanych linków", checks: "Poranna kontrola znalazła problemy: {n}", sky: "Niebo dziś", moonIn: "{phase}, Księżyc {sign}", next: "Wkrótce", draft: "Gotowe teksty na tę okazję", all: "Wszystkie powiadomienia", every: "Wszystkie zamówienia", start: "Zrób z tego swoją pierwszą stronę panelu", go: "Otwórz",
    what: { orders: ["zamówienie do potwierdzenia", "zamówienia do potwierdzenia", "zamówień do potwierdzenia"], gen: ["raport do uratowania", "raporty do uratowania", "raportów do uratowania"], back: ["zwrot do rozpatrzenia", "zwroty do rozpatrzenia", "zwrotów do rozpatrzenia"], privacy: ["prośba o dane", "prośby o dane", "próśb o dane"], ask: ["pytanie bez odpowiedzi", "pytania bez odpowiedzi", "pytań bez odpowiedzi"], readings: ["odczyt do potwierdzenia", "odczyty do potwierdzenia", "odczytów do potwierdzenia"], app: ["zamówienie z HOV APP", "zamówienia z HOV APP", "zamówień z HOV APP"], req: ["otwarta prośba", "otwarte prośby", "otwartych próśb"], rem: ["przypomnienie na dziś", "przypomnienia na dziś", "przypomnień na dziś"], rev: ["opinia do zatwierdzenia", "opinie do zatwierdzenia", "opinii do zatwierdzenia"], rep: ["zgłoszenie do przeczytania", "zgłoszenia do przeczytania", "zgłoszeń do przeczytania"], pic: ["rzecz bez zdjęcia", "rzeczy bez zdjęcia", "rzeczy bez zdjęcia"], drafts: ["szkic czeka w Dzienniku", "szkice czekają w Dzienniku", "szkiców czeka w Dzienniku"] } as Record<string, N3>,
    idea: { month: "Raport miesiąca jest gotowy: {x}", check: "Zobacz, co znalazła poranna kontrola", links: "Napraw zerwane linki", errors: "Zajrzyj do błędów na stronach", sky: "Przygotuj wpis: {x}", asked: "Przeczytaj, o co pytają klientki, i wybierz temat artykułu", piece: "Dodaj nową rzecz do sklepu", letter: "Napisz List do jednej z grup" } },
  en: { hi: ["Good morning", "Good evening"], calm: "A quiet morning", calmText: "Nothing urgent is waiting. A good moment for something new.", first: "This one first", three: "Three things for today", rest: "Everything there is to do", numbers: "Yesterday in numbers", vs: "{n} on average this week", visits: "visits", views: "pages seen", orders: "orders", money: "sales", members: "new members", ord: "Latest orders", ordNone: "No orders in the last three days.", msg: "Messages", msgNone: "Everything has its answer.", wrong: "What is not working", wrongNone: "Everything works.", errs: "{n} errors on the pages in the last 24 hours", links: "{n} broken links", checks: "Problems found by the morning check: {n}", sky: "The sky today", moonIn: "{phase}, Moon {sign}", next: "Soon", draft: "The texts for this day are ready", all: "All the notices", every: "All the orders", start: "Make this the first page of your dashboard", go: "Open",
    what: { orders: ["order to confirm", "orders to confirm", "orders to confirm"], gen: ["report to rescue", "reports to rescue", "reports to rescue"], back: ["return to look at", "returns to look at", "returns to look at"], privacy: ["data request", "data requests", "data requests"], ask: ["question without an answer", "questions without an answer", "questions without an answer"], readings: ["reading to confirm", "readings to confirm", "readings to confirm"], app: ["HOV APP order", "HOV APP orders", "HOV APP orders"], req: ["open request", "open requests", "open requests"], rem: ["reminder for today", "reminders for today", "reminders for today"], rev: ["review to approve", "reviews to approve", "reviews to approve"], rep: ["report from a reader", "reports from readers", "reports from readers"], pic: ["piece without a photo", "pieces without a photo", "pieces without a photo"], drafts: ["draft waiting in the Journal", "drafts waiting in the Journal", "drafts waiting in the Journal"] } as Record<string, N3>,
    idea: { month: "The report of the month is ready: {x}", check: "See what the morning check found", links: "Fix the broken links", errors: "Have a look at the errors on the pages", sky: "Prepare a post: {x}", asked: "Read what clients ask and choose a subject for an article", piece: "Add a new piece to the shop", letter: "Write a Letter to one of the groups" } },
  it: { hi: ["Buongiorno", "Buonasera"], calm: "Una mattina tranquilla", calmText: "Non aspetta niente di urgente. È un buon momento per qualcosa di nuovo.", first: "Prima questo", three: "Tre cose per oggi", rest: "Tutto quello che c'è da fare", numbers: "Ieri in numeri", vs: "in media {n} questa settimana", visits: "visite", views: "pagine viste", orders: "ordini", money: "vendite", members: "nuove persone", ord: "Ultimi ordini", ordNone: "Nessun ordine negli ultimi tre giorni.", msg: "Messaggi", msgNone: "Tutto ha già una risposta.", wrong: "Cosa non funziona", wrongNone: "Funziona tutto.", errs: "{n} errori nelle pagine nelle ultime 24 ore", links: "{n} link rotti", checks: "Problemi trovati dal controllo del mattino: {n}", sky: "Il cielo di oggi", moonIn: "{phase}, Luna {sign}", next: "In arrivo", draft: "I testi per questo giorno sono pronti", all: "Tutti gli avvisi", every: "Tutti gli ordini", start: "Falla diventare la prima pagina del tuo pannello", go: "Apri",
    what: { orders: ["ordine da confermare", "ordini da confermare", "ordini da confermare"], gen: ["report da recuperare", "report da recuperare", "report da recuperare"], back: ["reso da guardare", "resi da guardare", "resi da guardare"], privacy: ["richiesta sui dati", "richieste sui dati", "richieste sui dati"], ask: ["domanda senza risposta", "domande senza risposta", "domande senza risposta"], readings: ["lettura da confermare", "letture da confermare", "letture da confermare"], app: ["ordine della HOV APP", "ordini della HOV APP", "ordini della HOV APP"], req: ["richiesta aperta", "richieste aperte", "richieste aperte"], rem: ["promemoria per oggi", "promemoria per oggi", "promemoria per oggi"], rev: ["recensione da approvare", "recensioni da approvare", "recensioni da approvare"], rep: ["segnalazione da leggere", "segnalazioni da leggere", "segnalazioni da leggere"], pic: ["capo senza foto", "capi senza foto", "capi senza foto"], drafts: ["bozza ferma nel Journal", "bozze ferme nel Journal", "bozze ferme nel Journal"] } as Record<string, N3>,
    idea: { month: "Il resoconto del mese è pronto: {x}", check: "Guarda cosa ha trovato il controllo del mattino", links: "Sistema i link rotti", errors: "Dai un'occhiata agli errori nelle pagine", sky: "Prepara un post: {x}", asked: "Leggi cosa chiedono le clienti e scegli il tema di un articolo", piece: "Aggiungi un capo nuovo in negozio", letter: "Scrivi una Lettera a uno dei gruppi" } },
};
const MSG = new Set(["question", "piece_question", "contact", "reader_letter", "request", "withdrawal", "review", "report"]);
const day = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

export async function FrontPage({ locale }: { locale: string }) {
  const { supabase: db, profile, user, allowed, role, d } = await getAdmin(), l = (locale in T ? locale : "en") as L, t = T[l], boss = role === "admin", now = new Date(), today = day(now), yest = day(new Date(+now - 864e5));
  const since = (n: number) => new Date(+now - n * 864e5).toISOString(), none = Promise.resolve({ data: null, count: 0 });
  const [td, inbox, st, orders, week, people, pics, drafts, pq, cm, rl, fb, chk, lnk, errs, set, fmt, tw, tb, tin, ta] = await Promise.all([
    db.rpc("admin_todo"), loadInbox(db, user!.id),
    db.from("site_stats").select("day, kind, n").in("kind", ["view", "visit"]).gte("day", day(new Date(+now - 8 * 864e5))),
    allowed("orders") ? db.from("orders").select("id, number, status, total, currency, created_at").gte("created_at", since(3)).order("created_at", { ascending: false }).limit(5) : none,
    allowed("orders") ? db.from("orders").select("status, total, currency, created_at").gte("created_at", since(9)).limit(2000) : none,
    allowed("users") ? db.from("profiles").select("created_at").gte("created_at", since(9)).limit(3000) : none,
    allowed("products") ? db.from("products").select("id, images").eq("status", "available").limit(1000) : none,
    allowed("journal") ? db.from("articles").select("id", { count: "exact", head: true }).neq("status", "published") : none,
    db.from("piece_questions").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "open"),
    db.from("reader_letters").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("page_feedback").select("id", { count: "exact", head: true }).eq("status", "open").is("passage" as never, null),
    boss ? db.from("site_checks" as never).select("bad, done_at").not("done_at", "is", null).order("id", { ascending: false }).limit(1).maybeSingle() : none,
    boss ? db.from("site_links" as never).select("dead").not("done_at", "is", null).order("id", { ascending: false }).limit(1).maybeSingle() : none,
    boss ? db.from("client_errors").select("id", { count: "exact", head: true }).gte("at", since(1)) : none,
    getSettings(), getFormatter(), getTranslations("WeekAhead"), getTranslations("Astrology.bodies"), getTranslations("SignsIn"), getTranslations("Astrology"),
  ]);
  const n = (td.data ?? {}) as Record<string, number>, rows = inbox.list, bad = ((chk.data as unknown as { bad?: number } | null)?.bad) ?? 0, dead = ((lnk.data as unknown as { dead?: number } | null)?.dead) ?? 0, nErr = errs.count ?? 0;
  const many = (k: string, x: number) => { const w = t.what[k]!, few = x % 10 >= 2 && x % 10 <= 4 && !(x % 100 >= 12 && x % 100 <= 14); return `${x} ${x === 1 ? w[0] : few || l !== "pl" ? w[1] : w[2]}`; };
  const next = weekAhead(now, 6), say = (e: (typeof next)[number]) => (e.kind === "ingress" ? tw("ingress", { body: tb(e.body!), sign: e.sign ? tin(e.sign) : "" }) : `${tw(e.kind)}${e.sign ? ` ${tw("inSign", { sign: tin(e.sign) })}` : ""}`);
  const kind = (k: string) => rows.filter((r) => r.kind === k).length, noPic = ((pics.data ?? []) as { images: string[] | null }[]).filter((p) => !p.images?.length).length;
  const asks = [[pq.count ?? 0, "/admin/products?tab=questions", "products"], [cm.count ?? 0, "/admin/inbox", "inbox"], [rl.count ?? 0, "/admin/journal?tab=letters", "journal"], [fb.count ?? 0, "/admin/help?tab=questions", "help"]] as [number, string, string][];
  const askN = asks.reduce((s, a) => s + a[0], 0), askTo = [...asks].sort((a, b) => b[0] - a[0])[0]![1];
  // What waits, the most urgent first; when little waits, a suggestion for something new.
  const all: { text: string; href: string; on: boolean }[] = [
    { text: many("orders", n.orders ?? 0), href: "/admin/orders?status=pending", on: !!n.orders && allowed("orders") },
    { text: many("gen", kind("gen")), href: "/admin/reports?tab=problems", on: kind("gen") > 0 },
    { text: many("back", kind("withdrawal")), href: "/admin/legal", on: kind("withdrawal") > 0 },
    { text: t.idea.check, href: "/admin/today?tab=morning", on: bad > 0 },
    { text: many("privacy", n.privacy ?? 0), href: "/admin/users", on: !!n.privacy && allowed("users") },
    { text: many("ask", askN), href: askTo, on: askN > 0 },
    { text: many("readings", n.readings ?? 0), href: "/admin/readings", on: !!n.readings && allowed("readings") },
    { text: many("app", n.app_orders ?? 0), href: "/admin/hovapp", on: !!n.app_orders && allowed("hovapp") },
    { text: many("req", n.requests ?? 0), href: "/admin/lab", on: !!n.requests && allowed("lab") },
    { text: many("rem", kind("reminder")), href: "/admin/today?tab=todo", on: kind("reminder") > 0 },
    { text: t.idea.links, href: "/admin/today?tab=links", on: dead > 0 },
    { text: many("rep", n.reports ?? 0), href: "/admin/community", on: !!n.reports && allowed("community") },
    { text: many("rev", n.reviews ?? 0), href: "/admin/community", on: !!n.reviews && allowed("community") },
    { text: t.idea.errors, href: "/admin/today?tab=health", on: nErr > 5 },
  ];
  const ideas = [
    // From the 1st to the 7th: the report of the month that has just ended (idea E30).
    { text: t.idea.month.replace("{x}", fmt.dateTime(new Date(+now - 8 * 864e5), { month: "long", year: "numeric", timeZone: "Europe/Warsaw" })), href: "/admin/stats#month", on: Number(today.slice(8)) <= 7 && boss && set.features.monthReport !== false },
    { text: t.idea.sky.replace("{x}", next[0] ? say(next[0]) : ""), href: "/admin/plan?tab=sky", on: !!next[0] && allowed("plan") && set.features.skyDrafts !== false },
    { text: many("pic", noPic), href: "/admin/products", on: noPic > 0 },
    { text: many("drafts", drafts.count ?? 0), href: "/admin/journal", on: !!drafts.count },
    { text: t.idea.asked, href: "/admin/journal?tab=asked", on: allowed("journal") },
    { text: t.idea.piece, href: "/admin/products/new", on: allowed("products") },
    { text: t.idea.letter, href: "/admin/letters", on: allowed("letters") },
  ].filter((x) => x.on);
  const must = all.filter((x) => x.on), three = [...must, ...ideas].slice(0, 3), lead = must[0];

  const stats = (st.data ?? []) as { day: string; kind: string; n: number }[], sum = (k: string, ok: (x: string) => boolean) => stats.filter((x) => x.kind === k && ok(x.day)).reduce((s, x) => s + x.n, 0);
  const before = (x: string) => x < yest && x >= day(new Date(+now - 8 * 864e5)), ow = (week.data ?? []) as { status: string; total: number; currency: string; created_at: string }[], pw = (people.data ?? []) as { created_at: string }[];
  const at = (iso: string) => day(new Date(iso)), paid = (x: { status: string; currency: string }) => ["paid", "shipped", "delivered"].includes(x.status) && x.currency === "PLN", pln = (x: number) => fmt.number(x, { style: "currency", currency: "PLN", maximumFractionDigits: 0 }), avg = (x: number) => fmt.number(x / 7, { maximumFractionDigits: 1 });
  const nums: { k: string; v: string; was: string }[] = [
    ...(st.data ? [{ k: t.visits, v: fmt.number(sum("visit", (x) => x === yest)), was: avg(sum("visit", before)) }, { k: t.views, v: fmt.number(sum("view", (x) => x === yest)), was: avg(sum("view", before)) }] : []),
    ...(week.data ? [{ k: t.orders, v: fmt.number(ow.filter((x) => at(x.created_at) === yest).length), was: avg(ow.filter((x) => before(at(x.created_at))).length) }, { k: t.money, v: pln(ow.filter((x) => paid(x) && at(x.created_at) === yest).reduce((s, x) => s + Number(x.total), 0)), was: pln(ow.filter((x) => paid(x) && before(at(x.created_at))).reduce((s, x) => s + Number(x.total), 0) / 7) }] : []),
    ...(people.data ? [{ k: t.members, v: fmt.number(pw.filter((x) => at(x.created_at) === yest).length), was: avg(pw.filter((x) => before(at(x.created_at))).length) }] : []),
  ];
  const seen = new Set(inbox.seen), msgs = rows.filter((r) => MSG.has(r.kind) && !seen.has(r.id)).slice(0, 5), faults = rows.filter((r) => (r.kind === "error" || r.kind === "gen") && !seen.has(r.id) && (r.kind === "gen" || Date.parse(r.at) > +now - 864e5)).slice(0, 4);
  const sky = skyNow(now), moon = sky.planets.find((p) => p.body === "Moon")!, venus = sky.planets.find((p) => p.body === "Venus")!, phases = ta.raw("phases") as string[];
  const when = (iso: string) => fmt.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), hour = Number(now.toLocaleString("en-GB", { timeZone: "Europe/Warsaw", hour: "2-digit", hour12: false })), name = String((profile as { full_name?: string } | null)?.full_name ?? "").trim().split(/\s+/)[0];
  const quiet = "text-[15px] leading-relaxed text-black/65 dark:text-white/65", more = "mt-4 inline-flex min-h-11 items-center text-[15px] underline underline-offset-4", H = ({ children }: { children: ReactNode }) => <h2 className="border-t-2 border-[#17151A] pt-3 font-display text-2xl leading-tight dark:border-white/70">{children}</h2>;
  const line = (href: string, a: string, b: string, k: string) => <li key={k}><Link href={href} className="block py-3 hover:text-[#8A6A33] dark:hover:text-[#D9B978]"><span className="line-clamp-2 text-[16px] leading-snug break-words">{a}</span><span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{b}</span></Link></li>, list = "mt-1 divide-y divide-black/[0.08] dark:divide-white/12";
  const blocks: { k: string; name: string; node: ReactNode; wide?: boolean }[] = [
    { k: "numbers", name: t.numbers, wide: true, node: nums.length > 0 && <><H>{t.numbers}</H><dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">{nums.map((x) => <div key={x.k} className="min-w-0"><dd className="font-display text-4xl leading-none tabular-nums md:text-5xl">{x.v}</dd><dt className="mt-2 text-[15px] leading-snug">{x.k}</dt><p className="text-[13px] text-black/60 dark:text-white/60">{t.vs.replace("{n}", x.was)}</p></div>)}</dl></> },
    { k: "orders", name: t.ord, node: allowed("orders") && <><H>{t.ord}</H>{orders.data?.length ? <ul className={list}>{(orders.data as { id: string; number: string; status: string; total: number; currency: string; created_at: string }[]).map((o) => line(`/admin/orders/${o.id}`, `${o.number}, ${fmt.number(Number(o.total), { style: "currency", currency: o.currency })}`, `${(d.status as Record<string, string>)[o.status] ?? o.status}, ${when(o.created_at)}`, o.id))}</ul> : <p className={cn(quiet, "mt-3")}>{t.ordNone}</p>}<Link href="/admin/orders" className={more}>{t.every}</Link></> },
    { k: "messages", name: t.msg, node: <><H>{t.msg}</H>{msgs.length ? <ul className={list}>{msgs.map((m) => line(m.href, m.title, `${NOTICE_KINDS[m.kind]?.[l] ?? m.kind}, ${when(m.at)}`, m.id))}</ul> : <p className={cn(quiet, "mt-3")}>{t.msgNone}</p>}{allowed("inbox") && <Link href="/admin/inbox" className={more}>{t.all}</Link>}</> },
    { k: "wrong", name: t.wrong, node: boss && <><H>{t.wrong}</H>{bad || dead || nErr || faults.length ? <ul className={list}>{bad > 0 && line("/admin/today?tab=morning", t.checks.replace("{n}", String(bad)), t.go, "chk")}{dead > 0 && line("/admin/today?tab=links", t.links.replace("{n}", String(dead)), t.go, "lnk")}{nErr > 0 && line("/admin/today?tab=health", t.errs.replace("{n}", String(nErr)), t.go, "err")}{faults.map((m) => line(m.href, m.title, `${NOTICE_KINDS[m.kind]?.[l] ?? m.kind}, ${when(m.at)}`, m.id))}</ul> : <p className={cn(quiet, "mt-3")}>{t.wrongNone}</p>}</> },
    { k: "sky", name: t.sky, node: <><H>{t.sky}</H><div className="mt-4 flex items-center gap-5"><MoonGlyph angle={sky.moon.angle} className="h-20 w-20 shrink-0" /><div className="min-w-0 text-[16px] leading-relaxed"><p className="first-letter:uppercase">{t.moonIn.replace("{phase}", phases[sky.moon.step] ?? "").replace("{sign}", tw("inSign", { sign: tin(moon.sign) }))}</p><p>{tb("Venus")} {tw("inSign", { sign: tin(venus.sign) })}</p></div></div>{next[0] && <p className={cn(quiet, "mt-4")}>{t.next}: {fmt.dateTime(new Date(next[0].date), { weekday: "long", day: "numeric", month: "long" })}, {say(next[0])}</p>}{next[0] && allowed("plan") && set.features.skyDrafts !== false && <Link href="/admin/plan?tab=sky" className={more}>{t.draft}</Link>}</> },
  ];
  return (
    <article className="rounded-xl border border-black/8 bg-[#FDFBF6] px-5 py-6 text-[#17151A] sm:px-8 md:px-10 md:py-9 dark:border-white/10 dark:bg-[#17151B] dark:text-white">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-[#17151A] pb-4 dark:border-white/60">
        <p className="font-display text-3xl leading-tight md:text-4xl">{hour >= 4 && hour < 18 ? t.hi[0] : t.hi[1]}{name ? `, ${name}` : ""}</p>
        <p className="text-[15px] first-letter:uppercase">{fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" })}</p>
      </header>
      <div className="mt-1 grid gap-x-12 gap-y-8 border-t-4 border-double border-[#17151A] pt-7 lg:grid-cols-[1.25fr_1fr] dark:border-white/60">
        <div className="min-w-0">
          <p className="text-[15px] text-[#8A6A33] dark:text-[#D9B978]">{lead ? t.first : t.calm}</p>
          {lead ? <Link href={lead.href} className="mt-1 block font-display text-[2.6rem] leading-[1.04] text-balance decoration-1 underline-offset-8 hover:underline md:text-6xl">{lead.text}</Link> : <p className="mt-1 font-display text-[2.1rem] leading-[1.08] text-balance md:text-5xl">{t.calmText}</p>}
        </div>
        <div className="min-w-0">
          <H>{t.three}</H>
          <ol className="divide-y divide-black/[0.08] dark:divide-white/12">{three.map((x, i) => <li key={x.href + i}><Link href={x.href} className="group flex min-h-14 items-center gap-4 py-3"><span aria-hidden className="w-7 shrink-0 font-display text-4xl leading-none text-[#B08D57]">{i + 1}</span><span className="min-w-0 flex-1 text-[17px] leading-snug first-letter:uppercase group-hover:text-[#8A6A33] dark:group-hover:text-[#D9B978]">{x.text}</span></Link></li>)}</ol>
          <Link href="/admin/today?tab=todo" className={more}>{t.rest}</Link>
        </div>
      </div>
      <FrontBlocks blocks={blocks.filter((b) => b.node)} />
      <p className="mt-9 border-t border-black/10 pt-4 dark:border-white/15"><Link href="/admin/paneleditor" className="inline-flex min-h-11 items-center text-[15px] underline underline-offset-4">{t.start}</Link></p>
    </article>
  );
}
