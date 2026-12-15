"use client";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Tester = { id: string; email: string | null; name: string | null; role: string; site: boolean; app: boolean };
const L = {
  it: {
    title: { site: "Modalità test · sito", app: "Modalità test · HOV APP" },
    lead: { site: "Gli account scelti qui «comprano» capi e letture senza pagare: l'ordine risulta subito pagato, con le stesse email e schermate di un pagamento vero. Serve a provare tutto il percorso.", app: "Gli account scelti qui hanno crediti infiniti nell'app: ogni sblocco è gratis e Premium o pacchetti di crediti risultano pagati all'istante." },
    on: "Modalità test attiva", off: "Spenta: nessun account è in prova, anche se è in elenco.", add: "Aggiungi", me: "Aggiungi me", email: "Email dell'account", none: "Nessun account di prova.", remove: "Togli", notFound: "Nessun account con questa email.", onlyAdmin: "Solo gli amministratori possono cambiarla.",
    warn: { site: "Attenzione: un ordine di prova nel negozio riserva davvero il capo. Annulla l'ordine da Ordini per rimetterlo in vendita. Gli ordini di prova sono segnati come test.", app: "Gli ordini di prova compaiono in «Ordini dell'app» segnati come test e non contano come incasso reale." },
  },
  en: {
    title: { site: "Test mode · site", app: "Test mode · HOV APP" },
    lead: { site: "The accounts chosen here “buy” pieces and readings without paying: the order is marked paid at once, with the same e-mails and screens as a real payment. It is there to try the whole journey.", app: "The accounts chosen here have unlimited credits in the app: every unlock is free, and Premium or credit packs are marked paid at once." },
    on: "Test mode is on", off: "Off: no account is in test, even if listed.", add: "Add", me: "Add me", email: "Account e-mail", none: "No test accounts.", remove: "Remove", notFound: "No account with this e-mail.", onlyAdmin: "Only administrators can change it.",
    warn: { site: "Careful: a test order in the shop really reserves the piece. Cancel the order in Orders to put it back on sale. Test orders are marked as test.", app: "Test orders appear in “App orders” marked as test and do not count as real income." },
  },
  pl: {
    title: { site: "Tryb testowy · strona", app: "Tryb testowy · HOV APP" },
    lead: { site: "Wybrane tu konta „kupują” rzeczy i odczyty bez płacenia: zamówienie jest od razu oznaczone jako opłacone, z tymi samymi e-mailami i ekranami co przy prawdziwej płatności. Służy do sprawdzenia całej ścieżki.", app: "Wybrane tu konta mają w aplikacji nieograniczone kredyty: każde odblokowanie jest bezpłatne, a Premium i pakiety kredytów są od razu oznaczane jako opłacone." },
    on: "Tryb testowy włączony", off: "Wyłączony: żadne konto nie jest w teście, nawet jeśli jest na liście.", add: "Dodaj", me: "Dodaj mnie", email: "E-mail konta", none: "Brak kont testowych.", remove: "Usuń", notFound: "Nie ma konta z tym e-mailem.", onlyAdmin: "Zmieniać mogą tylko administratorzy.",
    warn: { site: "Uwaga: zamówienie testowe w sklepie naprawdę rezerwuje rzecz. Anuluj je w Zamówieniach, aby wróciła do sprzedaży. Zamówienia testowe są oznaczone jako test.", app: "Zamówienia testowe pojawiają się w „Zamówieniach w aplikacji” oznaczone jako test i nie liczą się jako prawdziwy przychód." },
  },
} as const;

/** Simulated payments for chosen accounts: one card for the site (Admin › Settings) and one for the app (Admin › HOV APP). */
export function TestMode({ scope, initial, locale, myEmail, admin, savedLabel, errorLabel }: { scope: "site" | "app"; initial: { site: boolean; app: boolean }; locale: string; myEmail: string; admin: boolean; savedLabel: string; errorLabel: string }) {
  const t = L[locale as keyof typeof L] ?? L.en;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState(initial);
  const [list, setList] = useState<Tester[]>([]);
  const [email, setEmail] = useState("");
  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().rpc("list_testers");
    setList(Array.isArray(data) ? (data as Tester[]) : []);
  }, []);
  useEffect(() => void load(), [load]);
  const flip = () =>
    start(async () => {
      const next = { ...mode, [scope]: !mode[scope] };
      const r = await setSetting("test_mode", next);
      toast(r.ok ? savedLabel : `${errorLabel} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) {
        setMode(next);
        router.refresh();
      }
    });
  const set = (mail: string, on: boolean) =>
    start(async () => {
      const cur = list.find((x) => (x.email ?? "").toLowerCase() === mail.toLowerCase());
      const { error } = await supabaseBrowser().rpc("set_tester", { p_email: mail, p_site: scope === "site" ? on : (cur?.site ?? false), p_app: scope === "app" ? on : (cur?.app ?? false) });
      toast(error ? (error.message.includes("not_found") ? t.notFound : `${errorLabel} (${error.message})`) : savedLabel, error ? "error" : "ok");
      if (!error) {
        setEmail("");
        void load();
      }
    });
  const shown = list.filter((x) => x[scope]);
  return (
    <Card title={t.title[scope]}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead[scope]}</p>
      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-black/[0.03] px-4 py-3 dark:bg-white/[0.05]">
        <span className="text-sm font-medium">{mode[scope] ? t.on : t.off}</span>
        <button type="button" role="switch" aria-checked={mode[scope]} disabled={pending || !admin} onClick={flip} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", mode[scope] ? "bg-emerald-600" : "bg-black/15 dark:bg-white/20")}>
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", mode[scope] ? "left-[22px]" : "left-0.5")} />
        </button>
      </div>
      {!admin && <p className="mt-2 text-xs text-black/50 dark:text-white/50">{t.onlyAdmin}</p>}
      <ul className="mt-4 divide-y divide-black/5 dark:divide-white/10">
        {shown.length === 0 && <li className="py-3 text-sm text-black/50 dark:text-white/50">{t.none}</li>}
        {shown.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{x.name || x.email}</span>
              <span className="block truncate text-xs text-black/50 dark:text-white/50">{x.email} · {x.role}</span>
            </span>
            {admin && <button type="button" disabled={pending} className={btnGhost} onClick={() => x.email && set(x.email, false)}>{t.remove}</button>}
          </li>
        ))}
      </ul>
      {admin && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input type="email" className={cn(inputClass, "min-w-0 flex-1")} placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="button" disabled={pending || !email.trim()} className={btnPrimary} onClick={() => set(email.trim(), true)}>{t.add}</button>
          {myEmail && !shown.some((x) => (x.email ?? "").toLowerCase() === myEmail.toLowerCase()) && <button type="button" disabled={pending} className={btnGhost} onClick={() => set(myEmail, true)}>{t.me}</button>}
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.warn[scope]}</p>
    </Card>
  );
}
