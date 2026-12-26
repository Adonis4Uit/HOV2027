// The report of the month (idea E30): sales, readings, costs, visits and three tips, made from the numbers of the site.
// Pure: components/admin/MonthReport.tsx reads the rows with the rights of who is signed in and gives them here.
type L = "pl" | "en" | "it";
const l = (pl: string, en: string, it: string): Record<L, string> => ({ pl, en, it });
export type Sale = { kind: "piece" | "reading" | "report" | "app"; name: string; pln: number; refunded: boolean; cost?: number | null; slugs?: string[] };
export type MonthData = {
  month: string; test: boolean;
  sales: Sale[]; before: { sales: Sale[]; visits: number };
  stats: { day: string; kind: string; key: string; n: number }[];
  pieces: { slug: string; title: string; status: string; at: string }[];
  users: number; deep: number; ai: { calls: number; usd: number }; subs: { name: string; usd: number }[]; usd: number;
  pending: number; failed: number;
};
export type MonthReport = { title: string; subtitle: string; facts: [string, string][]; body: string; tips: string[] };

const T = {
  title: l("Raport miesiąca", "Report of the month", "Resoconto del mese"), trial: l("z zamówieniami próbnymi", "with test orders", "con gli ordini di prova"),
  f: { money: l("Wpływy", "Income", "Entrate"), sales: l("Sprzedaże", "Sales", "Vendite"), reads: l("Czytania i raporty", "Readings and reports", "Letture e report"), visits: l("Odwiedzający", "Visitors", "Visitatori"), users: l("Nowe konta", "New accounts", "Nuovi account"), costs: l("Koszty AI", "AI costs", "Costi dell'IA") },
  h: { short: l("W skrócie", "In short", "In breve"), sales: l("Sprzedaż", "Sales", "Vendite"), reads: l("Czytania i raporty", "Readings and reports", "Letture e report"), costs: l("Koszty", "Costs", "Costi"), site: l("Strona", "The site", "Il sito"), tips: l("Trzy wskazówki", "Three tips", "Tre consigli") },
  money: l("{m}: {n}, razem {v}.", "{m}: {n}, {v} in all.", "{m}: {n}, in tutto {v}."), noMoney: l("{m}: brak sprzedaży.", "{m}: no sales.", "{m}: nessuna vendita."),
  up: l("To o {p}% więcej niż miesiąc wcześniej ({v}).", "That is {p}% more than the month before ({v}).", "È il {p}% in più del mese prima ({v})."), down: l("To o {p}% mniej niż miesiąc wcześniej ({v}).", "That is {p}% less than the month before ({v}).", "È il {p}% in meno del mese prima ({v})."), flat: l("Prawie tyle samo co miesiąc wcześniej ({v}).", "Almost the same as the month before ({v}).", "Quasi uguale al mese prima ({v})."), first: l("Miesiąc wcześniej nie było sprzedaży, więc nie ma z czym porównać.", "There were no sales the month before, so there is nothing to compare with.", "Il mese prima non c'erano vendite, quindi non c'è un confronto."),
  came: l("Odwiedzający stronę: {n}", "Visitors to the site: {n}", "Visitatori del sito: {n}"), cameWas: l(", miesiąc wcześniej {n}.", ", the month before {n}.", ", il mese prima {n}."),
  k: { piece: l("Rzeczy ze sklepu", "Pieces from the shop", "Capi del negozio"), reading: l("Czytania pisane ręcznie", "Readings written by hand", "Letture scritte a mano"), report: l("Raporty", "Reports", "Report"), app: l("Aplikacja HOV", "HOV APP", "HOV APP") },
  back: l("Zwroty pieniędzy", "Refunds", "Rimborsi"), best: l("Najwyższe sprzedaże", "The highest sales", "Le vendite più alte"), none: l("Brak w tym miesiącu.", "None this month.", "Nessuna in questo mese."),
  most: l("Najczęściej wybierane", "Chosen most often", "Le più scelte"), deep: l("Czytania pogłębione", "Deep readings", "Letture approfondite"), fail: l("Raporty, które się nie udały", "Reports that did not work", "Report non riusciti"),
  aiPaid: l("AI płacona za użycie", "AI paid per use", "IA pagata a consumo"), calls: l("zapytań", "calls", "chiamate"), sub: l("Abonament {n}", "Subscription {n}", "Abbonamento {n}"), bought: l("Zakup sprzedanych rzeczy", "What the sold pieces cost to buy", "Acquisto dei capi venduti"), noCost: l("Koszt zakupu jest zapisany przy {a} z {b} sprzedanych rzeczy.", "The purchase cost is noted for {a} of the {b} sold pieces.", "Il costo d'acquisto è segnato per {a} dei {b} capi venduti."),
  left: l("Zostaje, przed podatkami, wysyłką i prowizjami", "What is left, before taxes, shipping and fees", "Resta, prima di tasse, spedizioni e commissioni"),
  views: l("Obejrzane strony", "Pages viewed", "Pagine viste"), pages: l("Najczęściej oglądane strony", "Most viewed pages", "Pagine più viste"), pieces: l("Najczęściej oglądane rzeczy", "Most viewed pieces", "Capi più visti"), refs: l("Skąd przychodzą", "Where they come from", "Da dove arrivano"), search: l("Czego szukano", "What was searched", "Che cosa hanno cercato"), miss: l("Szukane bez wyniku", "Searched and not found", "Cercato e non trovato"), home: l("Strona główna", "Home page", "Pagina iniziale"),
  sold: l("sprzedane", "sold", "venduto"),
};
const TIP = {
  fail: l("Raporty bez zakończenia: {n}. Zacznij od nich: osoba zapłaciła i czeka. Admin › Raporty › Problemy.", "Reports left unfinished: {n}. Start here: someone paid and is waiting. Admin › Reports › Problems.", "Report rimasti a metà: {n}. Parti da qui: qualcuno ha pagato e aspetta. Admin › Report › Problemi."),
  pending: l("Zamówienia, które czekają na płatność: {n}. Krótka, miła wiadomość często wystarcza. Admin › Zamówienia.", "Orders still waiting for the payment: {n}. A short, kind message is often enough. Admin › Orders.", "Ordini che aspettano ancora il pagamento: {n}. Spesso basta un messaggio breve e gentile. Admin › Ordini."),
  miss: l("Szukano «{x}» ({n}×) i nic się nie znalazło. Dodaj taką rzecz albo dopisz to słowo do opisu podobnej.", "People searched for «{x}» ({n}×) and found nothing. Add such a piece, or put the word in the description of a similar one.", "Hanno cercato «{x}» ({n}×) senza trovare niente. Aggiungi un capo così, oppure metti quella parola nella descrizione di uno simile."),
  view: l("«{x}» ma {n} odsłon i wciąż czeka na kogoś. Sprawdź cenę, dodaj zdjęcie na osobie albo pokaż ją we Wpisie.", "«{x}» has {n} views and is still waiting for someone. Look at the price, add a worn photo, or show it in a post.", "«{x}» ha {n} visite e aspetta ancora qualcuno. Guarda il prezzo, aggiungi una foto indossata oppure mostralo in un post."),
  best: l("Najchętniej wybierano «{x}» ({n}×). Daj temu miejsce na stronie głównej i w następnym Liście.", "«{x}» was chosen most often ({n}×). Give it a place on the home page and in the next Letter.", "La scelta più frequente è stata «{x}» ({n}×). Dalle un posto nella pagina iniziale e nella prossima Lettera."),
  day: l("Najwięcej osób przychodzi {x}. Publikuj nowości dzień wcześniej wieczorem.", "Most people come on {x}. Publish what is new the evening before.", "Il giorno con più visite è {x}. Pubblica le novità la sera prima."),
  piece: l("W tym miesiącu nie doszła żadna nowa rzecz. Nawet dwie w tygodniu wystarczą, żeby było po co wracać.", "No new piece arrived this month. Even two a week give people a reason to come back.", "In questo mese non è arrivato nessun capo nuovo. Anche due a settimana danno un motivo per tornare."),
  cost: l("Przy {n} sprzedanych rzeczach brakuje kosztu zakupu. Dopisz go, a zobaczysz prawdziwy zysk. Admin › Produkty › Dostawcy.", "The purchase cost is missing for {n} of the sold pieces. Add it and you will see the real profit. Admin › Products › Suppliers.", "A {n} dei capi venduti manca il costo d'acquisto. Aggiungilo e vedrai il guadagno vero. Admin › Prodotti › Fornitori."),
  lang: l("{p}% odwiedzających czyta w języku: {x}. Sprawdź, czy ostatnie rzeczy i artykuły mają dobre teksty w tym języku.", "{p}% of the visitors read in {x}. Check that the latest pieces and articles have good texts in that language.", "Il {p}% dei visitatori legge in {x}. Controlla che gli ultimi capi e articoli abbiano buoni testi in quella lingua."),
  letter: l("Napisz List do osób zapisanych: jedno zdanie o każdej nowej rzeczy i jedna zachęta. Admin › Newsletter.", "Write a Letter to the people who signed up: one sentence for each new piece and one invitation. Admin › Newsletter.", "Scrivi una Lettera a chi è iscritto: una frase per ogni capo nuovo e un solo invito. Admin › Newsletter."),
  sky: l("Zaplanuj wpis na najbliższy nów i pełnię: szkice są już gotowe. Admin › Program › Niebo.", "Plan a post for the next new and full Moon: the drafts are ready. Admin › Plan › Sky.", "Programma un post per la prossima luna nuova e piena: le bozze sono già pronte. Admin › Programma › Cielo."),
};
const put = (s: string, x: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(x[k] ?? ""));

/** First and last moment of a month «2026-11», on the clock of this device. */
export function monthRange(m: string): [Date, Date] { const [y, k] = m.split("-").map(Number) as [number, number]; return [new Date(y, k - 1, 1), new Date(y, k, 1)]; }
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function monthReport(d: MonthData, lang: L): MonthReport {
  const num = (n: number) => new Intl.NumberFormat(lang).format(Math.round(n)), pln = (n: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "PLN", maximumFractionDigits: 0 }).format(n);
  const name = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(monthRange(d.month)[0]), h = (k: keyof typeof T.h) => `## ${T.h[k][lang]}`, row = (a: string, b: string) => `- **${a}**: ${b}`;
  const good = d.sales.filter((x) => !x.refunded), sum = (a: Sale[]) => a.reduce((s, x) => s + x.pln, 0), total = sum(good), was = sum(d.before.sales.filter((x) => !x.refunded)), back = d.sales.filter((x) => x.refunded);
  const top = (k: string, f: (x: string) => string = (x) => x) => { const m = new Map<string, number>(); for (const r of d.stats) if (r.kind === k) m.set(f(r.key), (m.get(f(r.key)) ?? 0) + r.n); m.delete(""); return [...m].sort((a, b) => b[1] - a[1]); };
  const all = (k: string) => d.stats.filter((x) => x.kind === k).reduce((s, x) => s + x.n, 0), visits = all("visit");
  const times = (a: Sale[]) => { const m = new Map<string, number>(); for (const x of a) m.set(x.name, (m.get(x.name) ?? 0) + 1); return [...m].sort((p, q) => q[1] - p[1]); };
  const pieceSales = good.filter((x) => x.kind === "piece"), reads = good.filter((x) => x.kind === "reading" || x.kind === "report"), known = pieceSales.filter((x) => x.cost != null), bought = known.reduce((s, x) => s + (x.cost ?? 0), 0);
  const subs = d.subs.reduce((s, x) => s + x.usd, 0), ai = (d.ai.usd + subs) * d.usd, title = new Map(d.pieces.map((p) => [p.slug, p]));
  const bare = (p: string) => p.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/", inShop = (p: string) => /^\/shop\/[^/]+$/.test(p) && !p.endsWith("/sold");
  const seen = top("path", (p) => (inShop(bare(p)) ? bare(p).slice(6) : "")), pages = top("path", (p) => (inShop(bare(p)) ? "" : bare(p)));
  const list = (t: string, a: (readonly [string, number])[], n = 5) => (a.length ? [`### ${t}`, "", ...a.slice(0, n).map(([k, v]) => row(k, num(v))), ""] : []);

  const diff = was ? Math.round(((total - was) / was) * 100) : 0, L0: string[] = [h("short"), ""];
  L0.push(total ? put(T.money[lang], { m: name[0]!.toUpperCase() + name.slice(1), n: `${num(good.length)} ${count(good.length, lang)}`, v: pln(total) }) + " " + put((was ? (Math.abs(diff) < 3 ? T.flat : diff > 0 ? T.up : T.down) : T.first)[lang], { p: Math.abs(diff), v: pln(was) }) : put(T.noMoney[lang], { m: name[0]!.toUpperCase() + name.slice(1) }), "");
  if (visits) L0.push(put(T.came[lang], { n: num(visits) }) + (d.before.visits ? put(T.cameWas[lang], { n: num(d.before.visits) }) : "."), "");

  const S: string[] = [h("sales"), ""];
  if (!good.length) S.push(T.none[lang], "");
  else {
    for (const k of ["piece", "reading", "report", "app"] as const) { const a = good.filter((x) => x.kind === k); if (a.length) S.push(row(T.k[k][lang], `${pln(sum(a))} (${num(a.length)})`)); }
    if (back.length) S.push(row(T.back[lang], `${pln(sum(back))} (${num(back.length)})`));
    S.push("", `### ${T.best[lang]}`, "", ...[...good].sort((a, b) => b.pln - a.pln).slice(0, 6).map((x) => row(x.name, pln(x.pln))), "");
  }
  const R: string[] = [];
  if (reads.length || d.deep || d.failed) R.push(h("reads"), "", ...(reads.length ? [`### ${T.most[lang]}`, "", ...times(reads).slice(0, 6).map(([k, n]) => row(k, `${n}×`)), ""] : []), ...(d.deep ? [row(T.deep[lang], num(d.deep))] : []), ...(d.failed ? [row(T.fail[lang], num(d.failed))] : []), "");

  const C: string[] = [h("costs"), "", row(T.aiPaid[lang], `${pln(d.ai.usd * d.usd)} (${num(d.ai.calls)} ${T.calls[lang]})`), ...d.subs.map((s) => row(put(T.sub[lang], { n: s.name }), pln(s.usd * d.usd)))];
  if (known.length) C.push(row(T.bought[lang], pln(bought)));
  C.push(row(T.left[lang], pln(total - ai - bought)), "");
  if (pieceSales.length) C.push(put(T.noCost[lang], { a: known.length, b: pieceSales.length }), "");

  const W: string[] = visits || all("view") ? [h("site"), "", row(T.f.visits[lang], num(visits)), row(T.views[lang], num(all("view"))), row(T.f.users[lang], num(d.users)), "", ...list(T.pages[lang], pages.map(([k, n]) => [k === "/" ? T.home[lang] : k, n] as const)), ...list(T.pieces[lang], seen.map(([k, n]) => [(title.get(k)?.title ?? k) + (title.get(k)?.status === "sold" ? ` (${T.sold[lang]})` : ""), n] as const)), ...list(T.refs[lang], top("ref")), ...list(T.search[lang], top("search")), ...list(T.miss[lang], top("miss"))] : [];

  // The three tips: what helps most first; the last ones are always possible, so there are always three.
  const tips: string[] = [], tip = (k: keyof typeof TIP, x: Record<string, string | number> = {}) => { if (tips.length < 3) tips.push(put(TIP[k][lang], x)); };
  if (d.failed) tip("fail", { n: d.failed });
  if (d.pending) tip("pending", { n: d.pending });
  const miss = top("miss")[0]; if (miss && miss[1] >= 2) tip("miss", { x: miss[0], n: miss[1] });
  const waits = seen.find(([k, n]) => title.get(k)?.status === "available" && n >= 10); if (waits) tip("view", { x: title.get(waits[0])!.title, n: num(waits[1]) });
  const b = times(reads)[0]; if (b && b[1] >= 2) tip("best", { x: b[0], n: b[1] });
  if (known.length < pieceSales.length) tip("cost", { n: pieceSales.length - known.length });
  const [from, to] = monthRange(d.month); if (d.pieces.length && !d.pieces.some((p) => Date.parse(p.at) >= +from && Date.parse(p.at) < +to)) tip("piece");
  const wd = new Map<number, number>(); for (const r of d.stats) if (r.kind === "visit") { const x = new Date(`${r.day}T12:00:00Z`).getUTCDay(); wd.set(x, (wd.get(x) ?? 0) + r.n); }
  const bd = [...wd].sort((x, y) => y[1] - x[1])[0]; if (bd && visits >= 50) tip("day", { x: DAYS[lang][bd[0]]! });
  const lg = top("lang")[0], lt = all("lang"); if (lg && lt && ["pl", "en", "it"].includes(lg[0]) && lg[1] / lt > 0.4) tip("lang", { p: Math.round((lg[1] / lt) * 100), x: LANGS[lang][lg[0] as L] });
  tip("letter"); tip("sky"); tip("piece");

  return {
    title: `${T.title[lang]}`, subtitle: name + (d.test ? `, ${T.trial[lang]}` : ""),
    facts: [[T.f.money[lang], pln(total)], [T.f.sales[lang], num(good.length)], [T.f.reads[lang], num(reads.length)], [T.f.visits[lang], num(visits)], [T.f.users[lang], num(d.users)], [T.f.costs[lang], pln(ai)]],
    body: [...L0, h("tips"), "", ...tips.map((x, i) => `${i + 1}. ${x}`), "", ...S, ...R, ...C, ...W].join("\n"), tips,
  };
}
const DAYS: Record<L, string[]> = { pl: ["w niedziele", "w poniedziałki", "we wtorki", "w środy", "w czwartki", "w piątki", "w soboty"], en: ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"], it: ["la domenica", "il lunedì", "il martedì", "il mercoledì", "il giovedì", "il venerdì", "il sabato"] };
const LANGS: Record<L, Record<L, string>> = { pl: { pl: "polski", en: "angielski", it: "włoski" }, en: { pl: "Polish", en: "English", it: "Italian" }, it: { pl: "polacco", en: "inglese", it: "italiano" } };
const count = (n: number, g: L) => (g === "en" ? (n === 1 ? "sale" : "sales") : g === "it" ? (n === 1 ? "vendita" : "vendite") : n === 1 ? "sprzedaż" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "sprzedaże" : "sprzedaży");
