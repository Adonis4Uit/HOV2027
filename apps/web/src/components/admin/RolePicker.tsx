"use client";
/** N91b: a person can have several roles at once. Ticks, not one choice: administrator, astrologer, moderator, shop, contents; nothing ticked = client. */
import { useLocale } from "next-intl";
import { cn } from "@/lib/cn";
import { DESK_IDS, DESKS, type DeskId } from "@/lib/desks";
import { l } from "./studio/kit";

export type Roles = { admin: boolean; desks: DeskId[] };
export const ROLE_NAMES = { admin: l("Administracja", "Administrator", "Amministratore"), reader: l("Astrologia i karty", "Astrologer", "Astrologo"), moderator: l("Moderacja", "Moderator", "Moderatore"), shop: l("Sklep", "Shop", "Negozio"), content: l("Treści i social media", "Contents and social", "Contenuti e social"), customer: l("Klientka", "Client", "Cliente"), super: l("Super administracja", "Super administrator", "Super amministratore") };
const T = {
  adm: l("Otwiera całą administrację: strona, sklep, osoby, role i ustawienia.", "Opens the whole administration: site, shop, people, roles and settings.", "Apre tutta l'amministrazione: sito, negozio, persone, ruoli e impostazioni."),
  many: l("Zaznacz tyle ról, ile trzeba. Każda rola daje swój panel z osobnym wejściem w menu konta.", "Tick as many roles as you need. Each role gives its own panel, with its own entrance in the account menu.", "Spunta tutti i ruoli che servono. Ogni ruolo dà il suo pannello, con il suo ingresso nel menu dell'account."),
  all: l("Administracja bez innych ról widzi wejścia do wszystkich paneli. Po zaznaczeniu ról widzi tylko te.", "An administrator with no other role ticked sees the entrances of all the panels. With some ticked, only those.", "Un amministratore senza altri ruoli spuntati vede gli ingressi di tutti i pannelli. Se ne spunti qualcuno, vede solo quelli."),
  none: l("Nic nie zaznaczono: zwykłe konto klientki.", "Nothing ticked: an ordinary client account.", "Nessuna spunta: un normale account cliente."), sup: l("Super administracja ma zawsze wszystkie role i wszystkie panele.", "The super administrator always has every role and every panel.", "Il super amministratore ha sempre tutti i ruoli e tutti i pannelli."),
};
export function RolePicker({ value, set, self, sup, noAdmin }: { value: Roles; set: (r: Roles) => void; /** One's own account: the administration cannot be taken away. */ self?: boolean; sup?: boolean; noAdmin?: boolean }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en;
  const box = (k: "admin" | DeskId, on: boolean, flip: () => void, text: string, off?: boolean) => <label key={k} className={cn("flex min-h-14 cursor-pointer items-start gap-3.5 rounded-xl border p-4", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15", off && "cursor-default opacity-70")}><input type="checkbox" checked={on} disabled={off} onChange={flip} className="mt-0.5 h-5 w-5 shrink-0 accent-[#8A6A33]" /><span className="min-w-0"><span className="flex items-center gap-2 text-[15.5px] leading-snug font-medium"><span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: k === "admin" ? "#C6A15B" : DESKS[k].color }} />{ROLE_NAMES[k][L]}</span><span className="mt-1 block text-[14.5px] leading-snug text-black/65 dark:text-white/65">{text}</span></span></label>;
  return <div><p className="mb-3 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t(sup ? "sup" : "many")}</p>
    <div className="grid gap-2.5 sm:grid-cols-2">{!noAdmin && box("admin", value.admin || !!sup, () => set({ ...value, admin: !value.admin }), t("adm"), sup || self)}{DESK_IDS.map((d) => { const on = !!sup || value.desks.includes(d); return box(d, on, () => set({ ...value, desks: on ? value.desks.filter((x) => x !== d) : DESK_IDS.filter((x) => x === d || value.desks.includes(x)) }), DESKS[d].lead[L], sup); })}</div>
    {!sup && (value.admin ? !value.desks.length : !value.desks.length) && <p className="mt-3 text-[14.5px] leading-relaxed text-black/65 dark:text-white/65">{t(value.admin ? "all" : "none")}</p>}</div>;
}
/** The roles as small labels. */
export function RoleChips({ value, sup }: { value: Roles; sup?: boolean }) {
  const L = useLocale() as "pl", c = "rounded-full px-2.5 py-1 text-[13px] leading-none whitespace-nowrap text-white";
  return <span className="flex flex-wrap gap-1.5">{(sup || value.admin) && <span className={cn(c, "bg-[#17151A] dark:bg-[#C6A15B] dark:text-black")}>{ROLE_NAMES[sup ? "super" : "admin"][L]}</span>}{(sup ? [] : value.desks).map((d) => <span key={d} className={c} style={{ background: DESKS[d].color }}>{ROLE_NAMES[d][L]}</span>)}{!sup && !value.admin && !value.desks.length && <span className="rounded-full bg-black/5 px-2.5 py-1 text-[13px] leading-none text-black/70 dark:bg-white/10 dark:text-white/70">{ROLE_NAMES.customer[L]}</span>}</span>;
}
