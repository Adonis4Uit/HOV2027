"use client";
/* Admin › Users: four tabs.
   «Users» = the list (search, filters, role, pause, newsletter, privacy requests);
   «Team and roles» = manage existing accounts (promote to moderator / editor / admin…, edit name, e-mail, language,
   «set a new password» link);
   «New user» = create a REAL account with its role (edge function hov-admin, action realCreate);
   «Test» = test mode of the site and the test users (same tools as Settings). */
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { ALL_ROLES } from "@/lib/admin-i18n";
import { setUserRole } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { isScopeRole } from "@/lib/team";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Link } from "@/i18n/navigation";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, labelClass } from "./ui";

type U = { id: string; email: string; full_name: string | null; role: string; locale?: string | null; super?: boolean | null; blocked?: boolean | null; created_at: string };
type Tab = "list" | "team" | "new" | "test";

const T = {
  pl: {
    list: "Użytkownicy", team: "Zespół i role", new: "Nowy użytkownik", test: "Testy",
    teamLead: "Osoby z rolą w panelu. Wybierz konto, aby zmienić rolę (awans na moderatora, redaktorkę, admina…), imię, e-mail lub język.",
    search: "Szukaj po imieniu lub e-mailu", pick: "Wybierz konto z listy", staff: "Zespół", customers: "Klienci",
    name: "Imię i nazwisko", email: "E-mail", lang: "Język", role: "Rola", save: "Zapisz", saved: "Zapisano",
    link: "Link «ustaw nowe hasło»", linkHelp: "Link jednorazowy: wyślij go tej osobie (e-mail, wiadomość). Otwiera stronę, na której sama ustawia hasło.",
    copy: "Kopiuj", copied: "Skopiowano", mail: "Wyślij e-mailem", open: "Pełna karta", superOnly: "Konto super administratora może zmieniać tylko on sam.",
    self: "Nie możesz odebrać sobie roli admina.", exists: "Ten e-mail ma już konto.", bad: "Nieprawidłowy e-mail.",
    newLead: "Tworzy prawdziwe konto (nie testowe), już potwierdzone. Bez hasła dostaniesz link, dzięki któremu osoba sama ustawi hasło.",
    pass: "Hasło (opcjonalne, min. 8 znaków)", passHelp: "Puste = link do ustawienia hasła (zalecane).", create: "Utwórz konto", created: "Konto utworzone",
    shortPass: "Hasło musi mieć co najmniej 8 znaków.", testLead: "Tryb testowy strony i konta testowe (te same narzędzia co w Ustawieniach).",
    roleWarn: "Admin ma pełny dostęp do wszystkiego, także do ról i ustawień.", count: "osób", none: "Nikt",
    mailSubj: "Twoje konto House of Venus", mailBody: "Cześć! Oto link, aby ustawić hasło do konta House of Venus:",
  },
  en: {
    list: "Users", team: "Team and roles", new: "New user", test: "Test",
    teamLead: "People with a role in the dashboard. Choose an account to change its role (promote to moderator, editor, admin…), name, e-mail or language.",
    search: "Search by name or e-mail", pick: "Choose an account from the list", staff: "Team", customers: "Customers",
    name: "Full name", email: "E-mail", lang: "Language", role: "Role", save: "Save", saved: "Saved",
    link: "«Set a new password» link", linkHelp: "One-time link: send it to this person (e-mail, message). It opens a page where they set their own password.",
    copy: "Copy", copied: "Copied", mail: "Send by e-mail", open: "Full card", superOnly: "The super administrator's account can be changed only by itself.",
    self: "You cannot take the admin role away from yourself.", exists: "This e-mail already has an account.", bad: "Invalid e-mail.",
    newLead: "Creates a real account (not a test one), already confirmed. Without a password you get a link so the person sets their own password.",
    pass: "Password (optional, min. 8 characters)", passHelp: "Empty = a link to set the password (recommended).", create: "Create account", created: "Account created",
    shortPass: "The password needs at least 8 characters.", testLead: "Test mode of the site and test accounts (the same tools as in Settings).",
    roleWarn: "An admin has full access to everything, roles and settings included.", count: "people", none: "Nobody",
    mailSubj: "Your House of Venus account", mailBody: "Hello! Here is the link to set the password of your House of Venus account:",
  },
  it: {
    list: "Utenti", team: "Squadra e ruoli", new: "Nuovo utente", test: "Test",
    teamLead: "Le persone con un ruolo nel pannello. Scegli un account per cambiare ruolo (promuovere a moderatore, redattrice, admin…), nome, e-mail o lingua.",
    search: "Cerca per nome o e-mail", pick: "Scegli un account dall'elenco", staff: "Squadra", customers: "Clienti",
    name: "Nome e cognome", email: "E-mail", lang: "Lingua", role: "Ruolo", save: "Salva", saved: "Salvato",
    link: "Link «imposta una nuova password»", linkHelp: "Link da usare una volta: mandalo a questa persona (e-mail, messaggio). Apre una pagina dove sceglie da sola la password.",
    copy: "Copia", copied: "Copiato", mail: "Manda per e-mail", open: "Scheda completa", superOnly: "L'account del super amministratore lo cambia solo lui.",
    self: "Non puoi toglierti il ruolo di admin.", exists: "Questa e-mail ha già un account.", bad: "E-mail non valida.",
    newLead: "Crea un account vero (non di prova), già confermato. Senza password ricevi un link con cui la persona sceglie la sua password.",
    pass: "Password (facoltativa, almeno 8 caratteri)", passHelp: "Vuota = link per impostare la password (consigliato).", create: "Crea l'account", created: "Account creato",
    shortPass: "La password deve avere almeno 8 caratteri.", testLead: "Modalità test del sito e account di prova (gli stessi strumenti delle Impostazioni).",
    roleWarn: "Un admin ha accesso completo a tutto, anche ai ruoli e alle impostazioni.", count: "persone", none: "Nessuno",
    mailSubj: "Il tuo account House of Venus", mailBody: "Ciao! Ecco il link per impostare la password del tuo account House of Venus:",
  },
};
const LANGS: [string, string][] = [["pl", "Polski"], ["en", "English"], ["it", "Italiano"]];

export function UsersHub({ users, me, meSuper, roles, roleHelp, list, test }: {
  users: U[]; me: string; meSuper: boolean; roles: Record<string, string>; roleHelp: Record<string, string>;
  list: React.ReactNode; test: React.ReactNode;
}) {
  const loc = useLocale();
  const t = T[(loc in T ? loc : "en") as keyof typeof T];
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("list");
  useEffect(() => {
    const h = window.location.hash.replace("#", "");
    if (h === "team" || h === "new" || h === "test" || h === "list") setTab(h);
  }, []);
  const go = (k: Tab) => { setTab(k); try { history.replaceState(null, "", `#${k}`); } catch { /* */ } };

  const [rows, setRows] = useState(users);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string>("");
  const cur = rows.find((u) => u.id === sel) ?? null;
  const [f, setF] = useState({ name: "", email: "", locale: "pl", role: "customer" });
  const [busy, setBusy] = useState("");
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);
  useEffect(() => { if (cur) setF({ name: cur.full_name ?? "", email: cur.email, locale: cur.locale ?? "pl", role: cur.role }); setLink(null); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  const sb = supabaseBrowser();
  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await sb.functions.invoke("hov-admin", { body });
    if (error) {
      let msg = error.message;
      try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* plain */ }
      toast(msg === "exists" ? t.exists : msg === "email" ? t.bad : msg === "self" ? t.self : msg === "super" ? t.superOnly : msg === "password" ? t.shortPass : msg, "error");
      return null;
    }
    return data as Record<string, unknown>;
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((u) => !s || u.email.toLowerCase().includes(s) || (u.full_name ?? "").toLowerCase().includes(s));
  }, [rows, q]);
  const staff = shown.filter((u) => u.role !== "customer");
  const customers = shown.filter((u) => u.role === "customer").slice(0, 60);
  const locked = !!cur?.super && !meSuper;

  const tabs: [Tab, string][] = [["list", t.list], ["team", t.team], ["new", t.new], ["test", t.test]];
  const row = (u: U) => (
    <button key={u.id} type="button" onClick={() => setSel(u.id)}
      className={cn("flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition",
        sel === u.id ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:bg-black/[0.03] dark:border-white/10 dark:hover:bg-white/[0.04]")}>
      <span className="min-w-0">
        <span className="block truncate font-medium">{u.full_name || u.email}{u.id === me ? " ·  ★" : ""}</span>
        <span className="block truncate text-xs text-black/55 dark:text-white/55">{u.email}</span>
      </span>
      <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[10px] tracking-[0.08em] uppercase dark:bg-white/10">{u.super ? roles.super ?? "super" : roles[u.role] ?? u.role}</span>
    </button>
  );
  const mailto = (email: string, url: string) => `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(t.mailSubj)}&body=${encodeURIComponent(`${t.mailBody}\n\n${url}\n`)}`;
  const LinkBox = ({ l }: { l: { email: string; url: string } }) => (
    <div className="mt-4 space-y-2 rounded-lg border border-[#B08D57]/40 bg-[#B08D57]/10 p-3 text-sm">
      <p className="font-medium">{t.link}</p>
      <p className="text-xs text-black/60 dark:text-white/60">{t.linkHelp}</p>
      <input readOnly value={l.url} className={cn(inputClass, "text-xs")} onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={async () => { try { await navigator.clipboard.writeText(l.url); toast(t.copied, "ok"); } catch { /* */ } }}>{t.copy}</button>
        <a className={btnGhost} href={mailto(l.email, l.url)}>{t.mail}</a>
      </div>
    </div>
  );

  // New user form
  const [n, setN] = useState({ name: "", email: "", locale: loc in T ? loc : "pl", role: "customer", password: "" });
  const [made, setMade] = useState<{ email: string; url: string | null; id: string } | null>(null);

  return (
    <div className="space-y-6">
      <div role="tablist" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {tabs.map(([k, lab]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => go(k)}
            className={cn("min-h-11 rounded-full border px-5 text-center text-sm leading-snug", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 dark:border-white/15")}>
            {lab}
          </button>
        ))}
      </div>

      {tab === "list" && <div>{list}</div>}

      {tab === "team" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Card title={t.team}>
            <p className="mb-3 text-sm text-black/60 dark:text-white/60">{t.teamLead}</p>
            <input className={inputClass} placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
            <p className={cn(labelClass, "mt-4")}>{t.staff} · {staff.length} {t.count}</p>
            <div className="space-y-2">{staff.length ? staff.map(row) : <p className="text-sm text-black/50">{t.none}</p>}</div>
            <p className={cn(labelClass, "mt-5")}>{t.customers}</p>
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">{customers.map(row)}</div>
          </Card>
          <Card title={cur ? cur.full_name || cur.email : t.pick}>
            {!cur ? <p className="text-sm text-black/55 dark:text-white/55">{t.pick}</p> : (
              <div className="space-y-4">
                {locked && <p className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{t.superOnly}</p>}
                <fieldset disabled={locked || !!busy} className="space-y-4">
                  <label className="block"><span className={labelClass}>{t.name}</span><input className={inputClass} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
                  <label className="block"><span className={labelClass}>{t.email}</span><input type="email" className={inputClass} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
                  <label className="block"><span className={labelClass}>{t.lang}</span>
                    <select className={inputClass} value={f.locale} onChange={(e) => setF({ ...f, locale: e.target.value })}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                  <div>
                    <span className={labelClass}>{t.role}</span>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ALL_ROLES.map((r) => (
                        <button key={r} type="button" onClick={() => setF({ ...f, role: r })} disabled={cur.id === me && r !== "admin"}
                          className={cn("rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-40", f.role === r ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10")}>
                          <span className="block font-medium">{roles[r] ?? r}</span>
                          <span className="block text-xs text-black/55 dark:text-white/55">{roleHelp[r] ?? ""}</span>
                        </button>
                      ))}
                    </div>
                    {f.role === "admin" && cur.role !== "admin" && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{t.roleWarn}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnPrimary} onClick={async () => {
                      setBusy("save");
                      const r = await call({ action: "realUpdate", user: cur.id, name: f.name, email: f.email, locale: f.locale });
                      const rr = r?.ok && f.role !== cur.role ? await setUserRole(cur.id, f.role) : null;
                      setBusy("");
                      if (rr && !rr.ok) { toast(rr.error === "self" ? t.self : rr.error, "error"); return; }
                      if (r?.ok) { setRows(rows.map((u) => (u.id === cur.id ? { ...u, full_name: f.name || null, email: f.email.trim().toLowerCase(), locale: f.locale, role: f.role } : u))); toast(t.saved, "ok"); }
                    }}>{t.save}</button>
                    <button type="button" className={btnGhost} onClick={async () => {
                      setBusy("link"); const r = await call({ action: "realLink", user: cur.id, locale: f.locale }); setBusy("");
                      if (r?.url) setLink({ email: cur.email, url: String(r.url) });
                    }}>{t.link}</button>
                    <Link href={`/admin/users/${cur.id}`} className={btnGhost}>{t.open}</Link>
                  </div>
                </fieldset>
                {link && <LinkBox l={link} />}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "new" && (
        <Card title={t.new}>
          <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.newLead}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={labelClass}>{t.name}</span><input className={inputClass} value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /></label>
            <label className="block"><span className={labelClass}>{t.email}</span><input type="email" className={inputClass} value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} /></label>
            <label className="block"><span className={labelClass}>{t.lang}</span>
              <select className={inputClass} value={n.locale} onChange={(e) => setN({ ...n, locale: e.target.value })}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="block"><span className={labelClass}>{t.pass}</span><input type="text" autoComplete="new-password" className={inputClass} value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} /><span className="mt-1 block text-xs text-black/50 dark:text-white/50">{t.passHelp}</span></label>
          </div>
          <span className={cn(labelClass, "mt-4")}>{t.role}</span>
          <div className="grid gap-2 sm:grid-cols-3">
            {ALL_ROLES.map((r) => (
              <button key={r} type="button" onClick={() => setN({ ...n, role: r })}
                className={cn("rounded-lg border px-3 py-2 text-left text-sm", n.role === r ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10")}>
                <span className="block font-medium">{roles[r] ?? r}</span>
                <span className="block text-xs text-black/55 dark:text-white/55">{roleHelp[r] ?? ""}</span>
              </button>
            ))}
          </div>
          {n.role === "admin" && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{t.roleWarn}</p>}
          <div className="mt-5">
            <button type="button" className={btnPrimary} disabled={!!busy || !n.email.trim()} onClick={async () => {
              if (n.password && n.password.length < 8) { toast(t.shortPass, "error"); return; }
              setBusy("new"); const r = await call({ action: "realCreate", ...n, role: isScopeRole(n.role) ? "customer" : n.role });
              const rr = r?.ok && isScopeRole(n.role) ? await setUserRole(String(r.id), n.role) : null;
              setBusy("");
              if (rr && !rr.ok) toast(rr.error, "error");
              if (r?.ok) {
                toast(t.created, "ok");
                setMade({ email: String(r.email), url: r.url ? String(r.url) : null, id: String(r.id) });
                setRows([{ id: String(r.id), email: String(r.email), full_name: n.name || null, role: rr && !rr.ok ? "customer" : n.role, locale: n.locale, created_at: new Date().toISOString() }, ...rows]);
                setN({ ...n, name: "", email: "", password: "" });
              }
            }}>{t.create}</button>
          </div>
          {made && (
            <div className="mt-4 text-sm">
              <p>{t.created}: <b>{made.email}</b> · <Link className="underline" href={`/admin/users/${made.id}`}>{t.open}</Link></p>
              {made.url && <LinkBox l={{ email: made.email, url: made.url }} />}
            </div>
          )}
        </Card>
      )}

      {tab === "test" && (
        <div className="space-y-6">
          <p className="text-sm text-black/60 dark:text-white/60">{t.testLead}</p>
          {test}
        </div>
      )}
    </div>
  );
}
