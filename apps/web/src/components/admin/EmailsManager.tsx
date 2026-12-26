"use client";
import { SkyWidget } from "./SkyWidget";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { setMailSecret } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import {
  DEFAULT_MAIL_SETTINGS, DESIGN_NAMES, DESIGNS, GROUPS, KIND_NAMES, LOCALES, designFor, renderEmail, sampleVars,
  type Design, type Kind, type Locale, type MailSettings,
} from "@/lib/emails/house-emails";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

export type MailStatus = { resend: boolean; hook: boolean; sent_24h: number; errors_24h: number } | null;
export type MailLogRow = { id: number; kind: string; to_email: string; locale: string | null; design: string | null; status: string; error: string | null; created_at: string };

const FN_URL = "https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-mail";
const ACCOUNT_KINDS = new Set(GROUPS[0]!.kinds);

const L = {
  pl: {
    keySaved: "Klucz jest zapisany i działa. Nie musisz wklejać go ponownie.", keyNew: "Wklej nowy klucz", cancel: "Anuluj", fAll: "Wszystkie", fSent: "Wysłane", fErr: "Błędy", fFind: "Szukaj adresu lub rodzaju…", shown: "Widoczne",
    groups: { account: "Konto (Supabase Auth)", house: "Życie House of Venus (automatyczne)", campaign: "Kampanie" },
    preview: "Podgląd", code: "Kod HTML", copy: "Kopiuj HTML", copied: "Skopiowano", download: "Pobierz .html", desktop: "Komputer", mobile: "Telefon", subject: "Temat", preheader: "Zajawka w skrzynce",
    design: "Wygląd", useHere: "Ustaw dla tego e-maila", useAll: "Ustaw dla wszystkich", current: "W użyciu", on: "Wysyłany", off: "Wyłączony", saved: "Zapisano",
    test: "Wyślij test do mnie", testSent: "Test wysłany na", testFail: "Test nie wyszedł",
    langNote: "Język wybiera się sam: strona, z której klientka wysłała prośbę (pl / en / it), a potem język zapisany w jej koncie.",
    conn: "Połączenie", connLead: "E-maile wychodzą z hov@houseofvenus.pl przez Resend. Klucze trzymamy w sejfie Supabase (Vault): po zapisaniu nie da się ich odczytać.",
    resend: "Klucz API Resend", hook: "Sekret hooka Supabase", set: "Ustawiony", missing: "Brak", save: "Zapisz", replace: "Zastąp",
    sent24: "Wysłane (24 h)", err24: "Błędy (24 h)",
    hookSteps: ["Supabase › Authentication › Hooks › „Send Email hook” › Add.", "Typ: HTTPS. URL:", "Kliknij „Generate secret”, skopiuj sekret (v1,whsec_…) i wklej go tutaj.", "Zapisz hook w Supabase. Od tej chwili wszystkie e-maile konta wychodzą z tych szablonów, w języku klientki."],
    log: "Ostatnie wysyłki", empty: "Jeszcze nic nie wysłano.", newsletterNote: "Układ do kampanii: skopiuj HTML do Resend › Broadcasts albo Brevo i zastąp pola [[…]].",
  },
  en: {
    keySaved: "The key is saved and working. You do not need to paste it again.", keyNew: "Paste a new key", cancel: "Cancel", fAll: "All", fSent: "Sent", fErr: "Errors", fFind: "Search an address or a kind…", shown: "Shown",
    groups: { account: "Account (Supabase Auth)", house: "House life (automatic)", campaign: "Campaigns" },
    preview: "Preview", code: "HTML code", copy: "Copy HTML", copied: "Copied", download: "Download .html", desktop: "Desktop", mobile: "Phone", subject: "Subject", preheader: "Inbox preview text",
    design: "Design", useHere: "Use for this e-mail", useAll: "Use for all", current: "In use", on: "Sent", off: "Switched off", saved: "Saved",
    test: "Send me a test", testSent: "Test sent to", testFail: "Test failed",
    langNote: "The language picks itself: the page the customer asked from (pl / en / it), then the language saved in her account.",
    conn: "Connection", connLead: "E-mails leave from hov@houseofvenus.pl through Resend. Keys are kept in the Supabase safe (Vault): once saved they cannot be read back.",
    resend: "Resend API key", hook: "Supabase hook secret", set: "Set", missing: "Missing", save: "Save", replace: "Replace",
    sent24: "Sent (24 h)", err24: "Errors (24 h)",
    hookSteps: ["Supabase › Authentication › Hooks › “Send Email hook” › Add.", "Type: HTTPS. URL:", "Click “Generate secret”, copy it (v1,whsec_…) and paste it here.", "Save the hook in Supabase. From then on every account e-mail uses these templates, in the customer's language."],
    log: "Latest sends", empty: "Nothing sent yet.", newsletterNote: "Campaign layout: copy the HTML into Resend › Broadcasts or Brevo and replace the [[…]] fields.",
  },
  it: {
    keySaved: "La chiave è salvata e funziona. Non serve incollarla di nuovo.", keyNew: "Incolla una chiave nuova", cancel: "Annulla", fAll: "Tutte", fSent: "Inviate", fErr: "Errori", fFind: "Cerca un indirizzo o un tipo…", shown: "Visibili",
    groups: { account: "Account (Supabase Auth)", house: "Vita di House of Venus (automatiche)", campaign: "Campagne" },
    preview: "Anteprima", code: "Codice HTML", copy: "Copia HTML", copied: "Copiato", download: "Scarica .html", desktop: "Desktop", mobile: "Telefono", subject: "Oggetto", preheader: "Anteprima in casella",
    design: "Stile", useHere: "Usa per questa email", useAll: "Usa per tutte", current: "In uso", on: "Inviata", off: "Disattivata", saved: "Salvato",
    test: "Mandami un test", testSent: "Test inviato a", testFail: "Test non riuscito",
    langNote: "La lingua si sceglie da sola: la pagina da cui la cliente ha fatto la richiesta (pl / en / it), poi la lingua salvata nel suo account.",
    conn: "Collegamento", connLead: "Le email partono da hov@houseofvenus.pl tramite Resend. Le chiavi stanno nella cassaforte di Supabase (Vault): una volta salvate non si possono rileggere.",
    resend: "Chiave API Resend", hook: "Segreto dell'hook Supabase", set: "Impostata", missing: "Manca", save: "Salva", replace: "Sostituisci",
    sent24: "Inviate (24 h)", err24: "Errori (24 h)",
    hookSteps: ["Supabase › Authentication › Hooks › “Send Email hook” › Add.", "Tipo: HTTPS. URL:", "Clicca “Generate secret”, copialo (v1,whsec_…) e incollalo qui.", "Salva l'hook in Supabase. Da quel momento tutte le email dell'account usano questi modelli, nella lingua della cliente."],
    log: "Ultimi invii", empty: "Ancora nessun invio.", newsletterNote: "Layout per campagne: copia l'HTML in Resend › Broadcasts o Brevo e sostituisci i campi [[…]].",
  },
};

const SWATCH: Record<Design, [string, string, string]> = { noir: ["#0C0B0D", "#F6F1E9", "#C9A46A"], atelier: ["#FBF8F2", "#7A2948", "#B08D57"], celeste: ["#0B0910", "#15111C", "#D9B87A"] };

function Pills<T extends string>({ items, value, onChange, label }: { items: readonly T[]; value: T; onChange: (v: T) => void; label?: (v: T) => string }) {
  return (
    <div className="flex gap-1 rounded-full bg-black/5 p-0.5 text-xs dark:bg-white/10">
      {items.map((x) => (
        <button key={x} type="button" onClick={() => onChange(x)} className={cn("rounded-full px-3 py-1.5 transition", value === x && "bg-white shadow-sm dark:bg-[#2A272E]")}>{label ? label(x) : x}</button>
      ))}
    </div>
  );
}

/** The house e-mails: every message, three languages, three designs; live preview, test send, connection and log. */
export function EmailsManager({ initial, status, log }: { initial: Partial<MailSettings> | null; status: MailStatus; log: MailLogRow[] }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const ui = (loc in L ? loc : "en") as Locale;
  const toast = useToast();
  const [cfg, setCfg] = useState<MailSettings>({ ...DEFAULT_MAIL_SETTINGS, ...(initial ?? {}) });
  const [kind, setKind] = useState<Kind>("recovery");
  const [lang, setLang] = useState<Locale>(ui);
  const [design, setDesign] = useState<Design>(designFor("recovery", cfg));
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [gender, setGender] = useState<"x" | "f" | "m">("x");
  const [busy, start] = useTransition();
  const [testing, setTesting] = useState(false);
  const [secrets, setSecrets] = useState({ resend_api_key: "", send_email_hook_secret: "" });
  const [st, setSt] = useState(status);
  const [editKey, setEditKey] = useState<Record<string, boolean>>({});
  const [logFilter, setLogFilter] = useState<"all" | "sent" | "error">("all");
  const [logFind, setLogFind] = useState("");

  const r = useMemo(() => renderEmail(kind, lang, design, sampleVars(kind, lang, typeof window === "undefined" ? undefined : window.location.origin, gender)), [kind, lang, design, gender]);
  const inUse = designFor(kind, cfg);

  const pick = (k: Kind) => {
    setKind(k);
    setDesign(designFor(k, cfg));
  };
  const save = (next: MailSettings) => {
    setCfg(next);
    start(async () => {
      const res = await setSetting("emails", next);
      toast(res.ok ? t.saved : res.error, res.ok ? "ok" : "error");
    });
  };
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      toast(t.copied);
    } catch {
      toast("Clipboard blocked", "error");
    }
  };
  const test = async () => {
    setTesting(true);
    const { data, error } = await supabaseBrowser().functions.invoke("hov-mail", { body: { test: true, kind, locale: lang, design, gender } });
    setTesting(false);
    if (error || !data?.ok) toast(`${t.testFail}: ${error?.message ?? JSON.stringify(data?.error ?? "")}`, "error");
    else toast(`${t.testSent} ${data.to}`);
  };
  const saveSecret = (name: "resend_api_key" | "send_email_hook_secret") =>
    start(async () => {
      const res = await setMailSecret(name, secrets[name]);
      if (res.ok) {
        setSecrets((s) => ({ ...s, [name]: "" }));
        setEditKey((e) => ({ ...e, [name]: false }));
        setSt((s) => (s ? { ...s, [name === "resend_api_key" ? "resend" : "hook"]: true } : s));
      }
      toast(res.ok ? t.saved : res.error, res.ok ? "ok" : "error");
    });

  const isOff = cfg.off?.includes(kind);
  const fmt = new Intl.DateTimeFormat(loc, { dateStyle: "short", timeStyle: "short" });
  const q = logFind.trim().toLowerCase();
  const shownLog = log.filter((x) => (logFilter === "all" || (logFilter === "sent" ? x.status === "sent" : x.status !== "sent" && x.status !== "skipped")) && (!q || x.to_email.toLowerCase().includes(q) || x.kind.includes(q) || (KIND_NAMES[x.kind as Kind]?.[ui] ?? "").toLowerCase().includes(q)));

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[270px_minmax(0,1fr)] [&>*]:min-w-0">
      <aside className="space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
        {GROUPS.map((g) => (
          <div key={g.id}>
            <p className="mb-1.5 px-3 text-[10px] font-medium tracking-[0.14em] text-black/45 uppercase dark:text-white/45">{t.groups[g.id]}</p>
            <div className="space-y-0.5">
              {g.kinds.map((k) => (
                <button key={k} type="button" onClick={() => pick(k)} className={cn("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition", kind === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "hover:bg-black/5 dark:hover:bg-white/10")}>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10" style={{ background: SWATCH[designFor(k, cfg)][0] }} />
                  <span className={cn("flex-1", cfg.off?.includes(k) && "line-through opacity-50")}>{KIND_NAMES[k][ui]}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      <div className="min-w-0 space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <Pills items={["preview", "code"] as const} value={tab} onChange={setTab} label={(x) => t[x]} />
            <Pills items={LOCALES} value={lang} onChange={setLang} label={(x) => x.toUpperCase()} />
            <Pills items={["x", "f", "m"] as const} value={gender} onChange={setGender} label={(x) => ({ x: "⚥", f: "♀", m: "♂" })[x]} />
            {tab === "preview" && <Pills items={["desktop", "mobile"] as const} value={width} onChange={setWidth} label={(x) => t[x]} />}
            <div className="ml-auto flex flex-wrap gap-2">
              {kind !== "newsletter" && (
                <button type="button" disabled={testing} onClick={test} className={btnGhost}><Icon name="mail" className="h-4 w-4" /> {testing ? "…" : t.test}</button>
              )}
              <button type="button" onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([r.html], { type: "text/html" }));
                a.download = `${kind}.${design}.${lang}.html`;
                a.click();
              }} className={btnGhost}><Icon name="upload" className="h-4 w-4 rotate-180" /> {t.download}</button>
              <button type="button" onClick={() => copy(r.html)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t.copy}</button>
            </div>
          </div>

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.subject} · {lang.toUpperCase()}</dt>
              <dd className="mt-0.5 font-medium break-words">{r.subject}</dd>
            </div>
            <div>
              <dt className="text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.preheader}</dt>
              <dd className="mt-0.5 text-black/70 dark:text-white/70">{r.preheader}</dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
            <p className="text-[10px] font-medium tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.design}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {DESIGNS.map((d) => (
                <button key={d} type="button" onClick={() => setDesign(d)} className={cn("group flex items-center gap-3 rounded-xl border p-2.5 text-left transition", design === d ? "border-[#C6A15B] ring-2 ring-[#C6A15B]/30" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
                  <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-black/10">
                    {SWATCH[d].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{DESIGN_NAMES[d][ui]}</span>
                    {inUse === d && <span className="text-[10px] tracking-[0.1em] text-[#9B7A3D] uppercase">● {t.current}</span>}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" disabled={busy || inUse === design} onClick={() => save({ ...cfg, per: { ...cfg.per, [kind]: design } })} className={btnGhost}>{t.useHere}</button>
              <button type="button" disabled={busy} onClick={() => save({ ...cfg, design, per: {} })} className={btnGhost}>{t.useAll}</button>
              {!ACCOUNT_KINDS.has(kind) && kind !== "newsletter" && (
                <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={!isOff} onChange={(e) => save({ ...cfg, off: e.target.checked ? (cfg.off ?? []).filter((x) => x !== kind) : [...(cfg.off ?? []), kind] })} className="h-4 w-4 accent-[#C6A15B]" />
                  {isOff ? t.off : t.on}
                </label>
              )}
            </div>
            <p className="mt-3 text-xs text-black/55 dark:text-white/55">{kind === "newsletter" ? t.newsletterNote : t.langNote}</p>
            {kind === "newsletter" && <SkyWidget />}
          </div>
        </Card>

        {tab === "preview" ? (
          <div className="flex justify-center-safe overflow-x-auto rounded-xl bg-[#E9E4DC] p-3 sm:p-4 dark:bg-black/40">
            <iframe key={`${kind}-${lang}-${design}`} title={kind} srcDoc={r.html} className={cn("h-[780px] rounded-lg bg-white shadow-xl transition-all duration-500", width === "mobile" ? "w-[375px] max-w-full" : "w-full max-w-[720px]")} />
          </div>
        ) : (
          <pre className="max-h-[780px] overflow-auto rounded-xl bg-[#111014] p-5 font-mono text-[11px] leading-relaxed text-[#EDE8E0]" data-lenis-prevent>{r.html}</pre>
        )}

        <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          <Card title={t.conn} className="overflow-hidden">
            <p className="text-sm leading-relaxed text-black/65 dark:text-white/65">{t.connLead}</p>
            {st && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-black/5 px-3 py-1 dark:bg-white/10">{t.sent24}: <b>{st.sent_24h}</b></span>
                <span className={cn("rounded-full px-3 py-1", st.errors_24h ? "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-200" : "bg-black/5 dark:bg-white/10")}>{t.err24}: <b>{st.errors_24h}</b></span>
              </div>
            )}
            {(["resend_api_key", "send_email_hook_secret"] as const).map((name) => {
              const ok = name === "resend_api_key" ? st?.resend : st?.hook;
              return (
                <div key={name} className="mt-4">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {name === "resend_api_key" ? t.resend : t.hook}
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] tracking-[0.08em] uppercase", ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200" : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200")}>{ok ? t.set : t.missing}</span>
                  </p>
                  {ok && !editKey[name] ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3 py-2.5 dark:bg-emerald-500/10">
                      <Icon name="check" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block font-mono tracking-[0.2em] text-emerald-900 dark:text-emerald-100">{name === "resend_api_key" ? "re_" : "v1,whsec_"}••••••••••••</span>
                        <span className="block text-xs text-emerald-900/70 dark:text-emerald-100/70">{t.keySaved}</span>
                      </span>
                      <button type="button" onClick={() => setEditKey((e) => ({ ...e, [name]: true }))} className={btnGhost}>{t.replace}</button>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <input type="password" autoComplete="off" aria-label={t.keyNew} value={secrets[name]} onChange={(e) => setSecrets((s) => ({ ...s, [name]: e.target.value }))} placeholder={name === "resend_api_key" ? "re_…" : "v1,whsec_…"} className={cn(inputClass, "min-w-0 flex-1")} />
                      <button type="button" disabled={busy || secrets[name].length < 10} onClick={() => saveSecret(name)} className={btnPrimary}>{t.save}</button>
                      {ok && <button type="button" onClick={() => setEditKey((e) => ({ ...e, [name]: false }))} className={btnGhost}>{t.cancel}</button>}
                    </div>
                  )}
                </div>
              );
            })}
            <ol className="mt-5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
              {t.hookSteps.map((s, i) => (
                <li key={s} className="break-words [overflow-wrap:anywhere]">
                  {s}
                  {i === 1 && (
                    <button type="button" onClick={() => copy(FN_URL)} className="mt-1 block w-full truncate rounded bg-black/5 px-2 py-1 text-left font-mono text-[11px] dark:bg-white/10">{FN_URL}</button>
                  )}
                </li>
              ))}
            </ol>
          </Card>

          <Card title={t.log} className="overflow-hidden">
            {log.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Pills items={["all", "sent", "error"] as const} value={logFilter} onChange={setLogFilter} label={(x) => ({ all: t.fAll, sent: t.fSent, error: t.fErr })[x]} />
                <input value={logFind} onChange={(e) => setLogFind(e.target.value)} placeholder={t.fFind} className={cn(inputClass, "h-9 min-w-0 flex-1")} />
                <span className="text-xs text-black/45 dark:text-white/45">{t.shown}: {shownLog.length}</span>
              </div>
            )}
            {log.length === 0 ? (
              <p className="text-sm text-black/55 dark:text-white/55">{t.empty}</p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-black/5 overflow-auto text-sm dark:divide-white/10" data-lenis-prevent>
                {shownLog.map((x) => (
                  <li key={x.id} className="flex items-start gap-3 py-2">
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", x.status === "sent" ? "bg-emerald-500" : x.status === "skipped" ? "bg-black/25" : "bg-red-500")} title={x.status} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{KIND_NAMES[x.kind as Kind]?.[ui] ?? x.kind} <span className="font-normal text-black/45 uppercase dark:text-white/45">· {x.locale}</span></span>
                      <span className="block truncate text-xs text-black/55 dark:text-white/55">{x.to_email}</span>
                      {x.error && <span className="block truncate text-xs text-red-700 dark:text-red-300" title={x.error}>{x.error}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-black/45 dark:text-white/45">{fmt.format(new Date(x.created_at))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
