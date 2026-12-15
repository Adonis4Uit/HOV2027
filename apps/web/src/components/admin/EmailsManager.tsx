"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import index from "../../../public/email-templates/index.json";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type Tpl = { slug: string; where: string; target: string; subject: string; langs: string[] };
const TEMPLATES = index as Tpl[];

const L = {
  pl: {
    preview: "Podgląd", code: "Kod HTML", copy: "Kopiuj HTML", copySubject: "Kopiuj temat", copied: "Skopiowano", download: "Pobierz .html", desktop: "Komputer", mobile: "Telefon", subject: "Temat", pasteIn: "Wklej w",
    names: { "confirm-signup": "Potwierdzenie rejestracji", "reset-password": "Reset hasła", "magic-link": "Link logowania", "change-email": "Zmiana e-maila", invite: "Zaproszenie", reauthentication: "Kod weryfikacyjny", newsletter: "Newsletter", "order-reserved": "Zamówienie zarezerwowane" } as Record<string, string>,
    guideTitle: "Jak to ustawić",
    supabase: ["Otwórz Supabase › Authentication › Email Templates.", "Wybierz szablon o tej samej nazwie (kolumna „Wklej w”).", "Wklej temat i kod HTML, zapisz.", "Języki wybierają się same z konta klientki (pl / en / it). Potwierdzenie rejestracji jest po angielsku.", "Nadawca: Authentication › SMTP Settings z Brevo lub Resend (instrukcja poniżej)."],
    provider: ["W Brevo: Kampanie › Szablony › Importuj HTML; w Resend: Broadcasts › New.", "Zastąp pola [[…]] treścią i linkami do zdjęć (prawy klik na zdjęciu w Obrazach › Kopiuj adres).", "Wyślij test do siebie przed wysyłką."],
    smtpTitle: "Wysyłka e-maili (SMTP)",
    smtp: ["Zalecamy Brevo: darmowe 300 e-maili dziennie, newsletter i SMTP w jednym, firma z UE.", "Alternatywa: Resend (3000/miesiąc, 100 dziennie za darmo), najlepszy do automatycznych e-maili.", "Dodaj domenę houseofvenus.pl u dostawcy i wpisz jego rekordy DNS (SPF, DKIM, DMARC) w Hostinger › DNS.", "W Supabase › Authentication › SMTP: host, port, login i hasło od dostawcy; nadawca noreply@houseofvenus.pl, nazwa House of Venus."],
  },
  en: {
    preview: "Preview", code: "HTML code", copy: "Copy HTML", copySubject: "Copy subject", copied: "Copied", download: "Download .html", desktop: "Desktop", mobile: "Phone", subject: "Subject", pasteIn: "Paste in",
    names: { "confirm-signup": "Sign-up confirmation", "reset-password": "Password reset", "magic-link": "Sign-in link", "change-email": "E-mail change", invite: "Invitation", reauthentication: "Verification code", newsletter: "Newsletter", "order-reserved": "Order reserved" } as Record<string, string>,
    guideTitle: "How to set it up",
    supabase: ["Open Supabase › Authentication › Email Templates.", "Pick the template with the same name (“Paste in”).", "Paste the subject and the HTML code, then save.", "The language follows the customer's account (pl / en / it). The sign-up confirmation is in English.", "Sender: Authentication › SMTP Settings with Brevo or Resend (see below)."],
    provider: ["Brevo: Campaigns › Templates › Import HTML; Resend: Broadcasts › New.", "Replace the [[…]] fields with your text and image links (Images › right click › Copy address).", "Send yourself a test before the real send."],
    smtpTitle: "Sending e-mails (SMTP)",
    smtp: ["We recommend Brevo: 300 free e-mails a day, newsletter and SMTP together, EU company.", "Alternative: Resend (3,000/month, 100/day free), best for automatic e-mails.", "Add houseofvenus.pl at the provider and enter its DNS records (SPF, DKIM, DMARC) in Hostinger › DNS.", "In Supabase › Authentication › SMTP: host, port, login and password from the provider; sender noreply@houseofvenus.pl, name House of Venus."],
  },
  it: {
    preview: "Anteprima", code: "Codice HTML", copy: "Copia HTML", copySubject: "Copia oggetto", copied: "Copiato", download: "Scarica .html", desktop: "Desktop", mobile: "Telefono", subject: "Oggetto", pasteIn: "Incolla in",
    names: { "confirm-signup": "Conferma registrazione", "reset-password": "Reimposta password", "magic-link": "Link di accesso", "change-email": "Cambio email", invite: "Invito", reauthentication: "Codice di verifica", newsletter: "Newsletter", "order-reserved": "Ordine riservato" } as Record<string, string>,
    guideTitle: "Come impostarla",
    supabase: ["Apri Supabase › Authentication › Email Templates.", "Scegli il modello con lo stesso nome (colonna “Incolla in”).", "Incolla l'oggetto e il codice HTML, poi salva.", "La lingua segue l'account della cliente (pl / en / it). La conferma di registrazione è in inglese.", "Mittente: Authentication › SMTP Settings con Brevo o Resend (vedi sotto)."],
    provider: ["Brevo: Campagne › Modelli › Importa HTML; Resend: Broadcasts › New.", "Sostituisci i campi [[…]] con testi e link delle foto (Immagini › tasto destro › Copia indirizzo).", "Manda un test a te stesso prima dell'invio vero."],
    smtpTitle: "Invio delle email (SMTP)",
    smtp: ["Consigliato Brevo: 300 email al giorno gratis, newsletter e SMTP insieme, azienda europea.", "Alternativa: Resend (3.000 al mese, 100 al giorno gratis), il migliore per le email automatiche.", "Aggiungi houseofvenus.pl dal fornitore e inserisci i suoi record DNS (SPF, DKIM, DMARC) in Hostinger › DNS.", "In Supabase › Authentication › SMTP: host, porta, login e password del fornitore; mittente noreply@houseofvenus.pl, nome House of Venus."],
  },
};

/** The house e-mails: preview each one (per language, desktop or phone), copy its code and subject, with the setup guide. */
export function EmailsManager() {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const toast = useToast();
  const [sel, setSel] = useState(TEMPLATES[0]!.slug);
  const tpl = TEMPLATES.find((x) => x.slug === sel)!;
  const [lang, setLang] = useState(loc);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [code, setCode] = useState("");
  const l = tpl.langs.includes(lang) ? lang : tpl.langs[0]!;

  useEffect(() => {
    setCode("");
    void fetch(`/email-templates/${sel}.html`).then((r) => r.text()).then(setCode).catch(() => setCode(""));
  }, [sel]);

  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      toast(t.copied);
    } catch {
      toast("Clipboard blocked", "error");
    }
  };
  const steps = tpl.where === "supabase" ? t.supabase : t.provider;

  return (
    <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-1 xl:sticky xl:top-6 xl:self-start">
        {TEMPLATES.map((x) => (
          <button key={x.slug} type="button" onClick={() => setSel(x.slug)} className={cn("block w-full rounded-lg px-3 py-2.5 text-left transition", sel === x.slug ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "hover:bg-black/5 dark:hover:bg-white/10")}>
            <span className="block text-sm font-medium">{t.names[x.slug] ?? x.slug}</span>
            <span className="block text-[10px] tracking-[0.1em] uppercase opacity-60">{x.where === "supabase" ? "Supabase" : "Brevo / Resend"} · {x.langs.join(" ")}</span>
          </button>
        ))}
      </aside>

      <div className="min-w-0 space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-full bg-black/5 p-0.5 text-xs dark:bg-white/10">
              {(["preview", "code"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-3 py-1.5", tab === k && "bg-white shadow-sm dark:bg-[#2A272E]")}>{t[k]}</button>
              ))}
            </div>
            {tab === "preview" && tpl.langs.length > 1 && (
              <div className="flex gap-1 rounded-full bg-black/5 p-0.5 text-xs uppercase dark:bg-white/10">
                {tpl.langs.map((x) => (
                  <button key={x} type="button" onClick={() => setLang(x)} className={cn("rounded-full px-3 py-1.5", l === x && "bg-white shadow-sm dark:bg-[#2A272E]")}>{x}</button>
                ))}
              </div>
            )}
            {tab === "preview" && (
              <div className="flex gap-1 rounded-full bg-black/5 p-0.5 text-xs dark:bg-white/10">
                {(["desktop", "mobile"] as const).map((w) => (
                  <button key={w} type="button" onClick={() => setWidth(w)} className={cn("rounded-full px-3 py-1.5", width === w && "bg-white shadow-sm dark:bg-[#2A272E]")}>{t[w]}</button>
                ))}
              </div>
            )}
            <div className="ml-auto flex flex-wrap gap-2">
              {tpl.subject && <button type="button" onClick={() => copy(tpl.subject)} className={btnGhost}>{t.copySubject}</button>}
              <a href={`/email-templates/${sel}.html`} download={`${sel}.html`} className={btnGhost}><Icon name="upload" className="h-4 w-4 rotate-180" /> {t.download}</a>
              <button type="button" disabled={!code} onClick={() => copy(code)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t.copy}</button>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.pasteIn}</dt><dd className="font-medium">{tpl.where === "supabase" ? `Supabase › Email Templates › ${tpl.target}` : tpl.target}</dd></div>
            {tpl.subject && <div><dt className="text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.subject}</dt><dd className="truncate font-mono text-xs" title={tpl.subject}>{tpl.subject}</dd></div>}
          </dl>
        </Card>

        {tab === "preview" ? (
          <div className="flex justify-center rounded-xl bg-[#E9E4DC] p-4 dark:bg-black/40">
            <iframe key={`${sel}-${l}`} title={sel} src={`/email-templates/${sel}.preview.${l}.html`} className={cn("h-[760px] rounded-lg bg-white shadow-xl transition-all duration-500", width === "mobile" ? "w-[380px]" : "w-full max-w-[720px]")} />
          </div>
        ) : (
          <pre className="max-h-[760px] overflow-auto rounded-xl bg-[#111014] p-5 font-mono text-[11px] leading-relaxed text-[#EDE8E0]" data-lenis-prevent>{code || "…"}</pre>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title={t.guideTitle}>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </Card>
          <Card title={t.smtpTitle}>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">{t.smtp.map((s) => <li key={s}>{s}</li>)}</ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
