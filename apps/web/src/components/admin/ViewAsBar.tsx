"use client";
// G20: the line that says «you are looking as…», on every page while it lasts, with the way back. Drawn by AuthProvider.
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { type ViewAs, readViewAs, setViewAs, viewCookie } from "@/lib/view-as";

const T = { pl: { as: "Patrzysz jako", back: "Wróć do siebie", me: "Super administrator", names: { admin: "Administrator", customer: "Klientka", moderator: "Moderator", editor: "Redakcja", shop_manager: "Sklep", astrologer: "Astrolog", team: "Zespół" } }, en: { as: "You are looking as", back: "Back to yourself", me: "Super administrator", names: { admin: "Administrator", customer: "Client", moderator: "Moderator", editor: "Editor", shop_manager: "Shop", astrologer: "Astrologer", team: "Team" } }, it: { as: "Stai guardando come", back: "Torna a te", me: "Super amministratore", names: { admin: "Amministratore", customer: "Cliente", moderator: "Moderatore", editor: "Redazione", shop_manager: "Negozio", astrologer: "Astrologa", team: "Team" } } };
export function ViewAsBar({ admin }: { /** The real account is an administrator. */ admin: boolean }) {
  const loc = useLocale(), t = T[loc as "it"] ?? T.en, [v, setV] = useState<ViewAs | null>(null);
  useEffect(() => setV(readViewAs(viewCookie())), []);
  if (!v || !admin) return null;
  const role = v.role === "admin" ? (v.super ? t.me : t.names.admin) : v.role === "customer" ? (v.desks?.length || v.scope ? t.names.team : t.names.customer) : t.names[v.role as "editor"];
  return <div role="status" data-print-hide className="fixed top-2 left-1/2 z-[140] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-[#4A1530] py-1.5 pr-1.5 pl-5 text-[15px] text-white shadow-xl print:hidden"><span className="min-w-0 truncate">{t.as}: <b className="font-medium">{v.name || role}</b>{v.name && `, ${role.toLowerCase()}`}</span><button type="button" onClick={() => setViewAs(null, loc)} className="min-h-10 shrink-0 rounded-full bg-[#F3E3C7] px-4 whitespace-nowrap text-[#2A1230]">{t.back}</button></div>;
}
