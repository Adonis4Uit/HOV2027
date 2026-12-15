"use client";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { HOME_BLOCK_KEYS, HOME_BLOCK_NEEDS, SECTION_KEYS, SECTION_PATHS, type HomeBlock, type HomeBlockKey, type SectionKey, type Sections, type ZodiacStyle } from "@/lib/sections";
import { useToast } from "./Toaster";
import { btnPrimary, Card, inputClass } from "./ui";
import type { Maintenance } from "@/lib/settings";

type T3 = { pl: string; en: string; it: string };
const S: Record<SectionKey, { icon: IconName; name: T3; help: T3; ns?: string; media?: boolean }> = {
  venus: { icon: "venus", name: { pl: "Przewodnik Wenus", en: "Venus guide", it: "Guida di Venere" }, help: { pl: "12 Wenus i ich garderoby.", en: "The twelve Venuses and their wardrobes.", it: "Le dodici Veneri e i loro guardaroba." }, ns: "Guide", media: true },
  matrix: { icon: "matrix", name: { pl: "Matryca przeznaczenia", en: "Destiny Matrix", it: "Matrice del destino" }, help: { pl: "Kalkulator Matrycy z kartami.", en: "The Matrix calculator with the cards.", it: "Il calcolo della Matrice con le carte." }, ns: "Matrix" },
  astrology: { icon: "star", name: { pl: "Astrologia (hub)", en: "Astrology hub", it: "Astrologia (hub)" }, help: { pl: "Strona łącząca Wenus, Matrycę, tarota, liczby i niebo.", en: "The page joining Venus, Matrix, tarot, numbers and the sky.", it: "La pagina che unisce Venere, Matrice, tarocchi, numeri e cielo." }, ns: "Astrology" },
  calculator: { icon: "calculator", name: { pl: "Kalkulator / paszport", en: "Calculator / passport", it: "Calcolatore / passaporto" }, help: { pl: "Wenus, Ascendent, Słońce i Księżyc.", en: "Venus, Ascendant, Sun and Moon.", it: "Venere, Ascendente, Sole e Luna." }, ns: "Calculator" },
  numerology: { icon: "numerology", name: { pl: "Numerologia", en: "Numerology", it: "Numerologia" }, help: { pl: "Liczby z daty urodzenia.", en: "Numbers from the birth date.", it: "I numeri dalla data di nascita." }, ns: "Numerology" },
  tarot: { icon: "tarot", name: { pl: "Stół tarota", en: "Tarot table", it: "Tavolo dei tarocchi" }, help: { pl: "Losowanie kart z taliami.", en: "Card draws with the decks.", it: "Estrazioni con i mazzi." }, ns: "Tarot" },
  readings: { icon: "reading", name: { pl: "Płatne odczyty", en: "Paid readings", it: "Letture a pagamento" }, help: { pl: "Zamawianie odczytów.", en: "Ordering readings.", it: "Ordinare le letture." }, ns: "Readings" },
  drops: { icon: "drops", name: { pl: "Dropy", en: "Drops", it: "Drop" }, help: { pl: "Kolekcje z odliczaniem (wymaga sklepu).", en: "Countdown collections (needs the shop).", it: "Collezioni con conto alla rovescia (serve lo shop)." }, ns: "Drops" },
  atelier: { icon: "atelier", name: { pl: "Atelier", en: "Atelier", it: "Atelier" }, help: { pl: "Usługi atelier: teksty w „Teksty › Atelier”, zdjęcia w „Obrazy › Atelier”.", en: "Atelier services: texts in “Texts › Atelier”, photos in “Images › Atelier”.", it: "Servizi atelier: testi in “Testi › Atelier”, foto in “Immagini › Atelier”." }, ns: "Atelier", media: true },
  journal: { icon: "journal", name: { pl: "Journal", en: "Journal", it: "Journal" }, help: { pl: "Artykuły magazynu.", en: "Magazine articles.", it: "Gli articoli del magazine." }, ns: "Journal" },
  wishlist: { icon: "heart", name: { pl: "Ulubione", en: "Wishlist", it: "Preferiti" }, help: { pl: "Serduszka na rzeczach i lista w koncie.", en: "Hearts on pieces and the list in the account.", it: "Cuori sui capi e lista nell'account." } },
  newsletter: { icon: "mail", name: { pl: "Newsletter", en: "Newsletter", it: "Newsletter" }, help: { pl: "Formularz zapisu w stopce.", en: "The sign-up form in the footer.", it: "Il modulo d'iscrizione nel footer." }, ns: "Footer" },
  scanner: { icon: "search", name: { pl: "Skaner ubrań (beta)", en: "Clothes scanner (beta)", it: "Scanner dei vestiti (beta)" }, help: { pl: "Zdjęcie ubrania → znak Wenus, tkaniny, kolory.", en: "Photo of a garment → Venus sign, fabrics, colours.", it: "Foto di un capo → segno di Venere, tessuti, colori." } },
  about: { icon: "heart", name: { pl: "O nas", en: "About", it: "Chi siamo" }, help: { pl: "Historia domu, zasady, liczby i dane firmy.", en: "The house story, rules, numbers and company details.", it: "Storia della casa, regole, numeri e dati aziendali." }, ns: "About" },
  gifts: { icon: "gift", name: { pl: "Pomysły na prezent (beta)", en: "Gift finder (beta)", it: "Trova regalo (beta)" }, help: { pl: "Prezent według znaku Wenus osoby obdarowanej.", en: "A gift by the recipient's Venus sign.", it: "Un regalo in base alla Venere di chi lo riceve." } },
};

const B: Record<HomeBlockKey, T3> = {
  transit: { pl: "Pasek tranzytu Wenus", en: "Venus transit bar", it: "Barra del transito di Venere" },
  hero: { pl: "Hero (wideo i data urodzenia)", en: "Hero (video and birth date)", it: "Hero (video e data di nascita)" },
  marquee: { pl: "Przewijany pasek słów", en: "Scrolling word ribbon", it: "Nastro di parole che scorre" },
  manifesto: { pl: "Manifest", en: "Manifesto", it: "Manifesto" },
  arrivals: { pl: "Nowości ze sklepu", en: "New arrivals", it: "Nuovi arrivi" },
  drop: { pl: "Drop z odliczaniem", en: "Drop with countdown", it: "Drop con conto alla rovescia" },
  signs: { pl: "12 znaków Wenus", en: "Twelve Venus signs", it: "I dodici segni di Venere" },
  oracleTrio: { pl: "Trzy wyrocznie", en: "The three oracles", it: "I tre oracoli" },
  dailyOracle: { pl: "Karta dnia", en: "Card of the day", it: "Carta del giorno" },
  readings: { pl: "Pas odczytów (wachlarz kart)", en: "Readings band (card fan)", it: "Fascia letture (ventaglio)" },
  atelier: { pl: "Atelier", en: "Atelier", it: "Atelier" },
  calculator: { pl: "Pas kalkulatora", en: "Calculator band", it: "Fascia calcolatore" },
  journal: { pl: "Journal", en: "Journal", it: "Journal" },
};

const L = {
  pl: { maint: "Tryb konserwacji", maintLead: "Odwiedzający widzą stronę „Wracamy wkrótce”; ty i zespół (zalogowani) widzicie stronę ze złotym paskiem i możecie pracować.", maintOn: "Strona w konserwacji", maintMsg: "Wiadomość (puste = domyślna)", maintSave: "Zapisz wiadomość", lead: "Włączaj i wyłączaj części strony. Wyłączona sekcja znika z menu i stopki, a jej strony zwracają 404.", sections: "Sekcje strony", home: "Bloki strony głównej", homeLead: "Kolejność i widoczność. Blok zależny od wyłączonej sekcji jest ukryty automatycznie.", zodiac: "Znaki zodiaku", zodiacLead: "Jak rysować znaki w dużych miejscach (strona Wenus, profil, kalkulator). Małe ikonki zostają liniowe.", line: "Ikony liniowe (SVG)", emblem: "Złote emblematy", mobile: "Nawigacja na telefonie", mobileLead: "Dolny pasek z ikonami jak w aplikacji, menu hamburger albo wybór użytkownika w koncie.", bar: "Dolny pasek ikon", menu: "Tylko menu hamburger", choice: "Wybiera użytkownik (domyślnie pasek)", texts: "Teksty", images: "Obrazy", open: "Otwórz", needs: "wymaga", off: "wyłączona", save: "Zapisz kolejność", up: "W górę", down: "W dół", shop: "sklep" },
  en: { maint: "Maintenance mode", maintLead: "Visitors see a “Back soon” page; you and the team (signed in) see the site under a gold strip and keep working.", maintOn: "Site under maintenance", maintMsg: "Message (empty = default)", maintSave: "Save message", lead: "Switch parts of the site on and off. A section that is off disappears from menus and footer and its pages answer 404.", sections: "Site sections", home: "Home page blocks", homeLead: "Order and visibility. A block that depends on a section that is off hides itself.", zodiac: "Zodiac signs", zodiacLead: "How signs are drawn in large places (Venus pages, profile, calculator). Small icons stay as lines.", line: "Line icons (SVG)", emblem: "Gilded emblems", mobile: "Mobile navigation", mobileLead: "App-like bottom icon bar, hamburger menu only, or each user chooses in their account.", bar: "Bottom icon bar", menu: "Hamburger menu only", choice: "User chooses (bar by default)", texts: "Texts", images: "Images", open: "Open", needs: "needs", off: "off", save: "Save order", up: "Up", down: "Down", shop: "shop" },
  it: { maint: "Modalità manutenzione", maintLead: "Chi visita vede la pagina “Torniamo presto”; tu e il team (con accesso) vedete il sito con una striscia dorata e lavorate normalmente.", maintOn: "Sito in manutenzione", maintMsg: "Messaggio (vuoto = predefinito)", maintSave: "Salva il messaggio", lead: "Accendi e spegni le parti del sito. Una sezione spenta sparisce da menu e footer e le sue pagine rispondono 404.", sections: "Sezioni del sito", home: "Blocchi della home", homeLead: "Ordine e visibilità. Un blocco che dipende da una sezione spenta si nasconde da solo.", zodiac: "Segni zodiacali", zodiacLead: "Come disegnare i segni nei punti grandi (pagine Venere, profilo, calcolatore). Le icone piccole restano lineari.", line: "Icone lineari (SVG)", emblem: "Emblemi dorati", mobile: "Navigazione su mobile", mobileLead: "Barra di icone in basso come un'app, solo menu hamburger, o sceglie ogni utente nel suo account.", bar: "Barra di icone in basso", menu: "Solo menu hamburger", choice: "Sceglie l'utente (barra di default)", texts: "Testi", images: "Immagini", open: "Apri", needs: "richiede", off: "spenta", save: "Salva l'ordine", up: "Su", down: "Giù", shop: "shop" },
};
export const sectionsLead = (locale: string) => L[(locale in L ? locale : "en") as keyof typeof L].lead;

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function SectionsManager({ initial, shopEnabled, savedLabel, errorLabel }: { initial: { sections: Sections; home: HomeBlock[]; zodiacStyle: ZodiacStyle; mobileNav: "bar" | "menu" | "choice"; maintenance: Maintenance }; shopEnabled: boolean; savedLabel: string; errorLabel: string }) {
  const locale = useLocale() as keyof typeof L;
  const t = L[locale] ?? L.en;
  const lang = (locale in L ? locale : "en") as "pl" | "en" | "it";
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sections, setSections] = useState(initial.sections);
  const [home, setHome] = useState(initial.home);
  const [zodiac, setZodiac] = useState(initial.zodiacStyle);
  const [mobile, setMobile] = useState(initial.mobileNav);
  const [maint, setMaint] = useState<Maintenance>(initial.maintenance);
  const homeDirty = JSON.stringify(home) !== JSON.stringify(initial.home);

  const save = (key: string, value: unknown, what: string) =>
    start(async () => {
      const r = await setSetting(key, value);
      toast(r.ok ? `${what} · ${savedLabel}` : `${errorLabel} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) router.refresh();
    });

  const move = (i: number, j: number) => {
    if (j < 0 || j >= home.length) return;
    const next = [...home];
    const [x] = next.splice(i, 1);
    next.splice(j, 0, x!);
    setHome(next);
  };
  const blockAvailable = (k: HomeBlockKey) => {
    const need = HOME_BLOCK_NEEDS[k];
    return !need || (need === "shop" ? shopEnabled : sections[need]);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card title={t.maint} className={cn("xl:col-span-2", maint.enabled && "border-[#B08D57] bg-[#B08D57]/5")}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4 lg:w-80">
            <Switch
              on={maint.enabled}
              disabled={pending}
              label={t.maintOn}
              onChange={(v) => {
                const next = { ...maint, enabled: v };
                setMaint(next);
                save("maintenance", next, t.maintOn);
              }}
            />
            <div>
              <p className="text-sm font-medium">{t.maintOn}</p>
              <p className="mt-1 text-xs text-black/50 dark:text-white/50">{t.maintLead}</p>
            </div>
          </div>
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            {(["pl", "en", "it"] as const).map((l) => (
              <label key={l} className="block">
                <span className="mb-1 block text-[10px] font-medium tracking-[0.1em] text-black/50 uppercase dark:text-white/50">{t.maintMsg} · {l}</span>
                <input value={maint[l] ?? ""} onChange={(e) => setMaint({ ...maint, [l]: e.target.value.slice(0, 200) })} className={inputClass} />
              </label>
            ))}
            <button type="button" disabled={pending} onClick={() => save("maintenance", maint, t.maint)} className={cn(btnPrimary, "sm:col-span-3 sm:justify-self-start")}>
              <Icon name="check" className="h-4 w-4" /> {t.maintSave}
            </button>
          </div>
        </div>
      </Card>
      <Card title={t.sections}>
        <ul className="-my-2 divide-y divide-black/5 dark:divide-white/10">
          {SECTION_KEYS.map((k) => {
            const s = S[k];
            const on = sections[k];
            return (
              <li key={k} className="flex items-center gap-3 py-3">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition", on ? "bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#C6A15B]" : "bg-black/5 text-black/30 dark:bg-white/5 dark:text-white/30")}>
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm font-medium", !on && "text-black/45 dark:text-white/45")}>
                    {s.name[lang]} {!on && <span className="ml-1 rounded bg-black/5 px-1.5 py-0.5 text-[10px] uppercase dark:bg-white/10">{t.off}</span>}
                  </p>
                  <p className="text-xs text-black/50 dark:text-white/50">{s.help[lang]}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                    {SECTION_PATHS[k] && on && <Link href={SECTION_PATHS[k]!} target="_blank" className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.open} ↗</Link>}
                    {s.ns && <Link href={`/admin/content?ns=${s.ns}`} className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.texts}</Link>}
                    {s.media && <Link href="/admin/media" className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.images}</Link>}
                  </p>
                </div>
                <Switch
                  on={on}
                  disabled={pending}
                  label={s.name[lang]}
                  onChange={(v) => {
                    const next = { ...sections, [k]: v };
                    setSections(next);
                    save("sections", next, s.name[lang]);
                  }}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="space-y-4">
        <Card title={t.home}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.homeLead}</p>
          <ul className="space-y-1.5">
            {home.map((b, i) => {
              const avail = blockAvailable(b.key);
              const need = HOME_BLOCK_NEEDS[b.key];
              return (
                <li key={b.key} className={cn("flex items-center gap-2 rounded-lg border border-black/[0.06] px-2 py-1.5 dark:border-white/10", (!b.visible || !avail) && "opacity-55")}>
                  <span className="w-5 text-center font-mono text-[10px] text-black/40 dark:text-white/40">{i + 1}</span>
                  <div className="flex flex-col">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={t.up} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3 w-3 -rotate-90" /></button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === home.length - 1} aria-label={t.down} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3 w-3 rotate-90" /></button>
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {B[b.key][lang]}
                    {!avail && need && <span className="ml-2 text-[10px] text-black/45 dark:text-white/45">({t.needs} {need === "shop" ? t.shop : S[need].name[lang]})</span>}
                  </span>
                  <Switch on={b.visible} label={B[b.key][lang]} onChange={(v) => setHome(home.map((x, k) => (k === i ? { ...x, visible: v } : x)))} />
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={!homeDirty || pending} onClick={() => save("home_blocks", home.filter((b) => (HOME_BLOCK_KEYS as readonly string[]).includes(b.key)), t.home)} className={cn(btnPrimary, "mt-4 w-full")}>
            <Icon name="check" className="h-4 w-4" /> {t.save}
          </button>
        </Card>

        <Card title={t.zodiac}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.zodiacLead}</p>
          <div className="grid grid-cols-2 gap-3">
            {(["line", "emblem"] as const).map((z) => (
              <button
                key={z}
                type="button"
                disabled={pending}
                onClick={() => {
                  setZodiac(z);
                  save("zodiac_style", z, t.zodiac);
                }}
                className={cn("rounded-xl border p-3 text-left transition", zodiac === z ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:border-black/30 dark:border-white/15")}
              >
                <span className="grid grid-cols-4 gap-1.5 text-[#B08D57]">
                  {SIGNS.slice(0, 4).map((s) =>
                    z === "line" ? (
                      <Icon key={s} name={ZODIAC_ICONS[s]} className="h-7 w-7" />
                    ) : (
                      <span key={s} className="relative h-8 w-8"><Image src={`/media/emblems/${s}.webp`} alt="" fill sizes="32px" className="object-contain" /></span>
                    ),
                  )}
                </span>
                <span className="mt-2 block text-xs font-medium">{z === "line" ? t.line : t.emblem}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card title={t.mobile}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.mobileLead}</p>
          <div className="space-y-2">
            {(["choice", "bar", "menu"] as const).map((m) => (
              <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition", mobile === m ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                <input
                  type="radio"
                  name="mobile_nav"
                  checked={mobile === m}
                  onChange={() => {
                    setMobile(m);
                    save("mobile_nav", m, t.mobile);
                  }}
                  className="accent-[#B08D57]"
                />
                {t[m]}
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
