import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";

const T = {
  title: { pl: "Tej strony nie ma w panelu", en: "This page is not in the dashboard", it: "Questa pagina non c'è nel pannello" },
  lead: { pl: "Adres się zmienił albo tę rzecz usunięto. Wszystko inne znajdziesz w menu.", en: "The address has changed, or this item was deleted. Everything else is in the menu.", it: "L'indirizzo è cambiato, oppure questa voce è stata eliminata. Tutto il resto è nel menu." },
  home: { pl: "Pulpit", en: "Overview", it: "Panoramica" },
  orders: { pl: "Zamówienia", en: "Orders", it: "Ordini" },
  pieces: { pl: "Ubrania", en: "Pieces", it: "Capi" },
};

/** Dashboard: an address that does not exist, inside the dashboard and with its menu. */
export default async function AdminNotFound() {
  const L = adminLang(await getLocale());
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <h1 className="font-display text-[clamp(2.2rem,5vw,3.2rem)] leading-[1.02] text-balance">{T.title[L]}</h1>
      <p className="mt-4 text-[16px] leading-relaxed text-muted">{T.lead[L]}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/admin" className="hov-bt inline-flex min-h-11 items-center rounded-full bg-[#17151A] px-6 text-[15px] text-white dark:bg-[#C6A15B] dark:text-black">{T.home[L]}</Link>
        <Link href="/admin/orders" className="inline-flex min-h-11 items-center rounded-full border border-hairline px-6 text-[15px] hover:border-gold">{T.orders[L]}</Link>
        <Link href="/admin/products" className="inline-flex min-h-11 items-center rounded-full border border-hairline px-6 text-[15px] hover:border-gold">{T.pieces[L]}</Link>
      </div>
    </div>
  );
}
