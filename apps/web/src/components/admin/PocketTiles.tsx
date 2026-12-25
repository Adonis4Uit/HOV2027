import { useFormatter } from "next-intl";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PocketPhoto } from "./PocketPhoto";

const T = {
  pl: { nav: "Na szybko", ship: "Wyślij", shipN: "Do wysłania: {n}", ship0: "Nic nie czeka", reply: "Odpowiedz", replyN: "Pytania i prośby: {n}", reply0: "Wszystko odpisane", sales: "Sprzedaż", day: "Dziś", week: "7 dni", month: "30 dni" },
  en: { nav: "In a hurry", ship: "Ship", shipN: "To be sent: {n}", ship0: "Nothing is waiting", reply: "Answer", replyN: "Questions and requests: {n}", reply0: "All answered", sales: "Sales", day: "Today", week: "7 days", month: "30 days" },
  it: { nav: "Al volo", ship: "Spedisci", shipN: "Da spedire: {n}", ship0: "Niente in attesa", reply: "Rispondi", replyN: "Domande e richieste: {n}", reply0: "Hai risposto a tutte", sales: "Vendite", day: "Oggi", week: "7 giorni", month: "30 giorni" },
};

/** What the pocket panel shows (null = not for this role). */
export function PocketTiles({ locale, ship, reply, photo, sales }: { locale: string; ship: number | null; reply: number | null; photo: boolean; sales: [number, number, number] | null }) {
  const t = T[locale as "it"] ?? T.en, fmt = useFormatter(), money = (n: number) => fmt.number(n, { style: "currency", currency: "PLN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const tile = (href: string, icon: IconName, title: string, sub: string, hot: boolean) => (
    <Link href={href} className={cn("flex min-h-36 flex-col justify-between rounded-2xl p-4 transition active:scale-[0.98]", hot ? "bg-[#6E2340] text-white" : "border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.04]")}>
      <span className={cn("grid h-11 w-11 place-items-center rounded-full", hot ? "bg-white/15" : "bg-[#B08D57]/15 text-[#8A6A38] dark:text-[#D9B978]")}><Icon name={icon} className="h-5 w-5" /></span>
      <span><span className="block font-display text-[1.7rem] leading-none">{title}</span><span className={cn("mt-1.5 block text-[13px] leading-snug", hot ? "text-white/85" : "text-black/60 dark:text-white/60")}>{sub}</span></span>
    </Link>
  );
  return (
    <nav aria-label={t.nav} className="mb-6 grid grid-cols-2 gap-3 md:hidden">
      {ship != null && tile("/admin/orders?status=paid", "truck", t.ship, ship ? t.shipN.replace("{n}", String(ship)) : t.ship0, ship > 0)}
      {reply != null && tile("/admin/inbox", "mail", t.reply, reply ? t.replyN.replace("{n}", String(reply)) : t.reply0, reply > 0)}
      {photo && <PocketPhoto />}
      {sales && (
        <Link href="/admin/orders" className="col-span-2 rounded-2xl border border-black/[0.06] bg-white p-4 transition active:scale-[0.98] dark:border-white/10 dark:bg-white/[0.04]">
          <span className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#B08D57]/15 text-[#8A6A38] dark:text-[#D9B978]"><Icon name="chart" className="h-5 w-5" /></span><span className="font-display text-[1.7rem] leading-none">{t.sales}</span></span>
          <span className="mt-4 flex justify-between gap-3">
            {[t.day, t.week, t.month].map((k, i) => [k, sales[i]!] as const).map(([k, n]) => (
              <span key={k} className="min-w-0"><span className="block text-[13px] text-black/55 dark:text-white/55">{k}</span><span className="mt-0.5 block font-display text-[1.4rem] leading-tight whitespace-nowrap">{money(n)}</span></span>
            ))}
          </span>
        </Link>
      )}
    </nav>
  );
}
