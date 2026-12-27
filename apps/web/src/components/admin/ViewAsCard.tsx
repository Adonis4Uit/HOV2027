"use client";
// G20 (switch «viewAs»), Admin › Panels of the team: choose a role or a person and look at everything as they see it.
import { useLocale } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { adminLang } from "@/lib/admin-print-text";
import { DESK_IDS, DESKS } from "@/lib/desks";
import { setViewAs } from "@/lib/view-as";
import type { TeamRow } from "./DesksManager";
import { btnGhost, Card } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = { title: l("Zobacz ich oczami", "See with their eyes", "Guarda con i loro occhi"), lead: l("Wybierz rolę albo osobę: otworzy się jej strona, z jej menu i jej drzwiami. Na górze zostaje pasek, żeby wrócić. Nic się nie zmienia na jej koncie.", "Choose a role or a person: her page opens, with her menu and her doors. A bar stays on top to come back. Nothing changes in her account.", "Scegli un ruolo o una persona: si apre la sua pagina, con il suo menu e le sue porte. In alto resta una barra per tornare. Nel suo account non cambia niente."), note: l("Dane na stronach, na przykład zamówienia, pozostają Twoje. Pełną drogę klientki, z zakupem, przejdziesz kontem testowym w Kontroli.", "The data on the pages, such as orders, stay yours. To walk the whole way of a client, buying included, use the test account in Control.", "I dati nelle pagine, per esempio gli ordini, restano i tuoi. Per fare tutto il giro di una cliente, acquisto compreso, usa l'account di prova in Controllo."), roles: l("Role", "Roles", "Ruoli"), people: l("Osoby", "People", "Persone"), sup: l("Super administrator", "Super administrator", "Super amministratore"), adm: l("Administrator", "Administrator", "Amministratore"), client: l("Klientka", "Client", "Cliente") };
export function ViewAsCard({ people, me, isSuper }: { people: TeamRow[]; me: string; isSuper: boolean }) {
  const on = useFeature("viewAs"), loc = useLocale(), L = adminLang(loc), t = (k: keyof typeof X) => X[k][L]; if (!on) return null;
  const list = people.filter((p) => p.id !== me && (isSuper || !p.sup)), b = "text-left";
  return (
    <div className="mb-8"><Card title={t("title")}><p className="max-w-3xl text-[15.5px] leading-relaxed text-black/70 dark:text-white/70">{t("lead")}</p>
      <h3 className="mt-5 mb-2.5 font-display text-xl">{t("roles")}</h3><div className="flex flex-wrap gap-2">{isSuper && <button type="button" className={btnGhost} onClick={() => setViewAs({ role: "admin", super: true }, loc)}>{t("sup")}</button>}<button type="button" className={btnGhost} onClick={() => setViewAs({ role: "admin" }, loc)}>{t("adm")}</button>{DESK_IDS.map((d) => <button key={d} type="button" className={btnGhost} onClick={() => setViewAs({ role: "customer", desks: [d], name: DESKS[d].name[L] }, loc)}>{DESKS[d].name[L]}</button>)}<button type="button" className={btnGhost} onClick={() => setViewAs({ role: "customer" }, loc)}>{t("client")}</button></div>
      {list.length > 0 && <><h3 className="mt-6 mb-2.5 font-display text-xl">{t("people")}</h3><div className="flex flex-wrap gap-2">{list.map((p) => <button key={p.id} type="button" className={`${btnGhost} ${b}`} onClick={() => setViewAs({ role: p.role, scope: p.team_scope ?? undefined, desks: p.desks, super: p.sup, name: p.card?.name || p.name || p.email }, loc)}>{p.card?.name || p.name || p.email}</button>)}</div></>}
      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-black/60 dark:text-white/60">{t("note")}</p></Card></div>
  );
}
