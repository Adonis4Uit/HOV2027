"use client";
// Dashboard › Today › Morning check (C48): what the site tried by itself during the night, and «Check now».
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnPrimary, Card } from "./ui";

export type CheckRow = { id: number; started_at: string; done_at: string | null; bad: number | null; results: { k: string; ok: boolean; note: string }[] | null };
const T = {
  pl: { good: "Wszystko działa", bad: (n: number) => (n === 1 ? "Jedna rzecz do sprawdzenia" : `Rzeczy do sprawdzenia: ${n}`), never: "Jeszcze żadnej kontroli. Pierwsza odbędzie się dziś w nocy albo teraz, jeśli chcesz.", go: "Sprawdź teraz", going: "Sprawdzam, jeszcze", s: "s", wait: "Kontrola była przed chwilą: poczekaj dwie minuty.", err: "Kontrola się nie udała. Spróbuj jeszcze raz.", last: "Ostatnia kontrola", past: "Poprzednie noce", off: "Nocna kontrola jest wyłączona w Admin › Funkcje. „Sprawdź teraz” działa.", open: "Otwórz", how: "Co noc o 5:10 strona otwiera swoje najważniejsze strony, próbuje odłożyć rzecz do koszyka (i od razu ją oddaje), sprawdza rejestrację, e-maile i płatność. Jeśli coś nie działa, dostajesz powiadomienie.", pages: "Strony", shop: "Sklep i konto",
    n: { auth: "Rejestracja i logowanie", bag: "Odkładanie rzeczy do koszyka", prices: "Ceny rzeczy w sprzedaży", mail: "E-maile z ostatniej doby", pay: "Dane do płatności (IBAN albo BLIK)", errors: "Błędy u odwiedzających", jobs: "Automatyczne zadania" }, w: { auth: "Rejestracja nie odpowiada albo jest zamknięta.", bag: "Nie udało się odłożyć rzeczy do koszyka.", prices: "Rzeczy bez ceny:", mail: "Nie wysłane:", pay: "Brakuje IBAN-u albo telefonu BLIK: klientka nie wie, gdzie zapłacić.", errors: "Błędów w ciągu doby:", jobs: "Zadania, które się nie udały:", page: "Strona nie otwiera się dobrze:" } },
  en: { good: "Everything works", bad: (n: number) => (n === 1 ? "One thing to look at" : `Things to look at: ${n}`), never: "No check yet. The first is tonight, or now if you like.", go: "Check now", going: "Checking, still", s: "s", wait: "There was a check a moment ago: wait two minutes.", err: "The check did not work. Try again.", last: "Last check", past: "The nights before", off: "The night check is switched off in Admin › Features. «Check now» works.", open: "Open", how: "Every night at 5:10 the site opens its main pages, tries to put a piece in the bag (and gives it back at once), and checks sign-up, e-mails and payment. If something is wrong you get a notice.", pages: "Pages", shop: "Shop and account",
    n: { auth: "Sign-up and sign-in", bag: "Putting a piece in the bag", prices: "Prices of the pieces on sale", mail: "E-mails of the last day", pay: "Payment details (IBAN or BLIK)", errors: "Errors of the visitors", jobs: "Automatic jobs" }, w: { auth: "Sign-up does not answer or is closed.", bag: "A piece could not be put in the bag.", prices: "Pieces without a price:", mail: "Not sent:", pay: "The IBAN or the BLIK phone is missing: a client does not know where to pay.", errors: "Errors in a day:", jobs: "Jobs that failed:", page: "The page does not open well:" } },
  it: { good: "Funziona tutto", bad: (n: number) => (n === 1 ? "Una cosa da guardare" : `Cose da guardare: ${n}`), never: "Ancora nessun controllo. Il primo è stanotte, o adesso se vuoi.", go: "Controlla adesso", going: "Controllo, ancora", s: "s", wait: "C'è appena stato un controllo: aspetta due minuti.", err: "Il controllo non è riuscito. Riprova.", last: "Ultimo controllo", past: "Le notti prima", off: "Il controllo di notte è spento in Admin › Funzioni. «Controlla adesso» funziona.", open: "Apri", how: "Ogni notte alle 5:10 il sito apre le sue pagine principali, prova a mettere un capo nella borsa (e lo restituisce subito), controlla registrazione, email e pagamento. Se qualcosa non va ti arriva un avviso.", pages: "Pagine", shop: "Negozio e account",
    n: { auth: "Registrazione e accesso", bag: "Mettere un capo nella borsa", prices: "Prezzi dei capi in vendita", mail: "Email dell'ultimo giorno", pay: "Dati per il pagamento (IBAN o BLIK)", errors: "Errori di chi visita", jobs: "Lavori automatici" }, w: { auth: "La registrazione non risponde o è chiusa.", bag: "Non è stato possibile mettere un capo nella borsa.", prices: "Capi senza prezzo:", mail: "Non inviate:", pay: "Manca l'IBAN o il telefono BLIK: una cliente non sa dove pagare.", errors: "Errori in un giorno:", jobs: "Lavori non riusciti:", page: "La pagina non si apre bene:" } },
} as const;
const GO: Record<string, string> = { prices: "/admin/products?tab=table", mail: "/admin/emails", pay: "/admin/settings", errors: "/admin/today?tab=health", jobs: "/admin/today?tab=health" };
const WAIT = 40;

export function MorningCheck({ rows, on }: { rows: CheckRow[]; on: boolean }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), router = useRouter(), [left, setLeft] = useState(0);
  const last = rows.find((r) => r.done_at) ?? null, list = last?.results ?? [], bad = last?.bad ?? 0;
  useEffect(() => {
    if (!left) return;
    const id = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      void supabaseBrowser().rpc("site_check_finish" as never).then(({ error }) => { setLeft(0); if (error) toast(t.err, "error"); router.refresh(); });
    }, 1000);
    return () => clearTimeout(id);
  }, [left, router, toast, t]);
  const go = async () => { const { error } = await supabaseBrowser().rpc("site_check_start" as never); if (error) return toast(/wait/.test(error.message) ? t.wait : t.err, "error"); setLeft(WAIT); };
  const when = (s: string) => new Date(s).toLocaleString(loc, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const name = (k: string) => (k.startsWith("page:") ? k.slice(5) : (t.n[k as "auth"] ?? k));
  const why = (r: { k: string; note: string }) => (r.k.startsWith("page:") ? `${t.w.page} ${r.note}` : ["prices", "mail", "errors", "jobs"].includes(r.k) ? `${t.w[r.k as "mail"]} ${r.note}` : t.w[r.k as "auth"] ?? r.note);
  const Block = ({ title, rows: xs }: { title: string; rows: typeof list }) => !xs.length ? null : (
    <Card title={title}>
      <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
        {[...xs].sort((a, b) => Number(a.ok) - Number(b.ok)).map((r) => { const page = r.k.startsWith("page:"), href = page ? r.k.slice(5) : GO[r.k]; return (
          <li key={r.k} className="flex items-start gap-3 py-3">
            <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", r.ok ? "bg-emerald-600/12 text-emerald-700 dark:text-emerald-300" : "bg-red-600/12 text-red-700 dark:text-red-300")}><Icon name={r.ok ? "check" : "close"} className="h-3.5 w-3.5" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[15px] leading-snug break-words">{name(r.k)}</span>{!r.ok && <span className="mt-0.5 block text-sm text-red-700 dark:text-red-300">{why(r)}</span>}</span>
            {!r.ok && href && (page ? <a href={href} target="_blank" rel="noopener" className="shrink-0 text-sm underline underline-offset-4">{t.open}</a> : <Link href={href} className="shrink-0 text-sm underline underline-offset-4">{t.open}</Link>)}
          </li>
        ); })}
      </ul>
    </Card>
  );
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full", !last ? "bg-black/5 dark:bg-white/10" : bad ? "bg-red-600/12 text-red-700 dark:text-red-300" : "bg-emerald-600/12 text-emerald-700 dark:text-emerald-300")}><Icon name={!last ? "sun" : bad ? "eye" : "check"} className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1 basis-56"><p className="font-display text-2xl leading-tight md:text-3xl">{!last ? t.never : bad ? t.bad(bad) : t.good}</p>{last && <p className="mt-1.5 text-sm text-black/60 dark:text-white/60">{t.last}: {when(last.started_at)}</p>}</div>
          <button type="button" disabled={left > 0} onClick={() => void go()} className={cn(btnPrimary, "!h-12 tabular-nums")}>{left ? `${t.going} ${left} ${t.s}` : t.go}</button>
        </div>
        <p className="mt-5 max-w-3xl border-t border-black/[0.06] pt-4 text-sm leading-relaxed text-black/60 dark:border-white/10 dark:text-white/60">{t.how}{!on && <span className="mt-2 block text-amber-800 dark:text-amber-300">{t.off}</span>}</p>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2"><Block title={t.shop} rows={list.filter((r) => !r.k.startsWith("page:"))} /><Block title={t.pages} rows={list.filter((r) => r.k.startsWith("page:"))} /></div>
      {rows.filter((r) => r.done_at).length > 1 && (
        <Card title={t.past}><ul className="flex flex-wrap gap-2">{rows.filter((r) => r.done_at && r !== last).slice(0, 30).map((r) => <li key={r.id} title={(r.results ?? []).filter((x) => !x.ok).map((x) => name(x.k)).join(", ") || undefined} className={cn("flex min-h-9 items-center gap-2 rounded-full border px-3 text-[13px]", r.bad ? "border-red-600/30 text-red-800 dark:text-red-300" : "border-black/10 dark:border-white/15")}><span aria-hidden className={cn("h-2 w-2 rounded-full", r.bad ? "bg-red-600" : "bg-emerald-600")} />{new Date(r.started_at).toLocaleDateString(loc, { day: "numeric", month: "short" })}{!!r.bad && ` · ${r.bad}`}</li>)}</ul></Card>
      )}
    </div>
  );
}
