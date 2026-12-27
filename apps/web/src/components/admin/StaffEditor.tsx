"use client";
/** F-RUOLI (N90): what a person of the team can open, and how she appears on the site. In her user page and in Admin, Panels of the team. */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { type Hours, MyPage } from "@/components/desk/reader/MyPage";
import { StaffFace, StaffPanel } from "@/components/team/Staff";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { useRouter } from "@/i18n/navigation";
import { setDesks } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { DeskId } from "@/lib/desks";
import { shrinkImage } from "@/lib/shrink-image";
import { type StaffCard, TITLES, TITLE_NAME } from "@/lib/staff";
import { supabaseBrowser } from "@/lib/supabase/client";
import { RolePicker } from "./RolePicker";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { l } from "./studio/kit";
import { btnGhost, btnPrimary, inputClass } from "./ui";

const T = {
  herPage: l("Jej strona i godziny", "Her page and her hours", "La sua pagina e i suoi orari"),
  open: l("Które panele otwiera", "Which panels she opens", "Quali pannelli apre"), openT: l("Osoba bez roli administratorki widzi tylko swoje panele: administracja dla niej nie istnieje, nawet gdy wpisze adres.", "A person who is not an administrator sees only her panels: the administration does not exist for her, even if she types the address.", "Chi non è amministratrice vede solo i suoi pannelli: per lei l'amministrazione non esiste, neanche scrivendo l'indirizzo."),
  site: l("Jak pokazuje się na stronie", "How she appears on the site", "Come appare sul sito"), titles: l("Tytuły", "Titles", "Titoli"), name: l("Imię na stronie", "Name on the site", "Nome sul sito"), bio: l("Kilka słów", "A few words", "Qualche parola"), shown: l("Pokaż wizytówkę na stronie", "Show the card on the site", "Mostra la scheda sul sito"), shownT: l("Obok odczytów, które napisała, i przy stole na żywo.", "Next to the readings she wrote and at the live table.", "Accanto alle letture che ha scritto e al tavolo dal vivo."), live: l("Czyta przy stole na żywo", "Reads at the live table", "Legge al tavolo dal vivo"), liveT: l("Może usiąść do kart z klientkami i dostaje powiadomienie, gdy ktoś czeka.", "She can sit at the cards with clients and is told when somebody waits.", "Può sedersi alle carte con le clienti e riceve un avviso quando qualcuno aspetta."), sort: l("Kolejność", "Order", "Ordine"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisane", "Saved", "Salvato"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"), drop: l("Usuń zdjęcie", "Remove the photo", "Togli la foto"), see: l("Podgląd", "Preview", "Anteprima"), need: l("Stół na żywo wymaga panelu astrolożki.", "The live table needs the astrologer's panel.", "Il tavolo dal vivo richiede il pannello Astrologa."),
};
const Check = ({ on, set, label, text, disabled }: { on: boolean; set: (v: boolean) => void; label: string; text?: string; disabled?: boolean }) => (
  <label className={cn("flex cursor-pointer items-start gap-3.5 rounded-xl border p-4", on ? "border-[#B08D57] bg-[#B08D57]/8" : "border-black/10 dark:border-white/15", disabled && "cursor-default opacity-60")}><input type="checkbox" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#8A6A33]" /><span><span className="block text-[15.5px] leading-snug font-medium">{label}</span>{text && <span className="mt-1 block text-[14.5px] leading-snug text-black/65 dark:text-white/65">{text}</span>}</span></label>
);

/** Her page on the site and her hours (N96, G7 and G9), set by an administrator for her: opened only when wanted. */
function HerPage({ card, label }: { card: StaffCard; label: string }) {
  const [on, setOn] = useState(false), [h, setH] = useState<Hours | null | undefined>(undefined);
  useEffect(() => { if (!on || h !== undefined) return; let ok = true; void supabaseBrowser().from("staff_hours" as never).select("week, off").eq("user_id", card.user_id).maybeSingle().then(({ data }) => { if (ok) setH((data as Hours | null) ?? null); }); return () => { ok = false; }; }, [on, h, card.user_id]);
  return <section><button type="button" aria-expanded={on} onClick={() => setOn(!on)} className={btnGhost}>{label}</button>{on && h !== undefined && <div className="[&>div]:mt-6"><MyPage first={card} hours={h} uid={card.user_id} /></div>}</section>;
}

export function StaffEditor({ id, admin, sup, desks: first, card, name, onSaved }: { id: string; admin: boolean; sup?: boolean; desks: DeskId[]; card: StaffCard | null; name: string; onSaved?: (d: DeskId[], c: StaffCard) => void }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, toast = useToast(), router = useRouter(), [desks, setD] = useState(first), [c, setC] = useState<StaffCard>(card ?? { user_id: id, titles: [], name, photo: null, bio: {}, shown: false, live: false, at_table: null, sort: 0 }), [busy, setBusy] = useState(false), reads = admin || desks.includes("reader");
  const pick = async (f?: File) => { if (!f) return; setBusy(true); const sb = supabaseBrowser(), { data } = await sb.auth.getSession(), small = await shrinkImage(f, 900, 0.86).catch(() => f), path = `${data.session?.user.id}/team-${Date.now().toString(36)}.${(small.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`, { error } = await sb.storage.from("avatars").upload(path, small, { contentType: small.type, cacheControl: "31536000" }); setBusy(false); if (error) toast(t("bad"), "error"); else setC((x) => ({ ...x, photo: sb.storage.from("avatars").getPublicUrl(path).data.publicUrl })); };
  const save = async () => {
    setBusy(true); const r = sup ? { ok: true as const } : await setDesks(id, desks), next = { ...c, live: c.live && reads };
    const { error } = r.ok ? await supabaseBrowser().from("staff_cards" as never).upsert({ user_id: id, titles: next.titles, name: next.name.trim(), photo: next.photo || null, bio: next.bio, shown: next.shown, live: next.live, sort: next.sort, updated_at: new Date().toISOString() } as never) : { error: { message: r.error } };
    setBusy(false); if (error) { toast(error.message || t("bad"), "error"); return; } toast(t("saved"), "ok"); onSaved?.(desks, next); router.refresh();
  };
  return (
    <div className="space-y-8">
      <section><h3 className="font-display text-[1.35rem] leading-tight">{t("open")}</h3><div className="mt-3"><RolePicker value={{ admin, desks }} set={(r) => setD(r.desks)} sup={sup} noAdmin />{!admin && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("openT")}</p>}</div></section>
      <section><h3 className="font-display text-[1.35rem] leading-tight">{t("site")}</h3>
        <div className="mt-4 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"><div className="space-y-5">
          <div><p className="mb-2 text-[15px]">{t("titles")}</p><div className="flex flex-wrap gap-2">{TITLES.map((x) => { const on = c.titles.includes(x); return <button key={x} type="button" aria-pressed={on} onClick={() => setC({ ...c, titles: on ? c.titles.filter((y) => y !== x) : [...c.titles, x] })} className={cn("min-h-11 rounded-full border px-4 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/12" : "border-black/10 dark:border-white/15")}>{TITLE_NAME[x][L]}</button>; })}</div></div>
          <div className="flex flex-wrap items-center gap-3"><StaffFace c={c} className="h-20 w-20" /><TakePhoto selfie disabled={busy} onFiles={(f) => void pick(f[0])} /><ChoosePhoto disabled={busy} onFiles={(f) => void pick(f[0])} />{c.photo && <button type="button" onClick={() => setC({ ...c, photo: null })} className={btnGhost}>{t("drop")}</button>}</div>
          <div className="flex flex-wrap gap-4"><label className="block min-w-0 flex-1 basis-56 text-[15px]">{t("name")}<input value={c.name} maxLength={80} onChange={(e) => setC({ ...c, name: e.target.value })} className={cn(inputClass, "mt-1.5 w-full")} /></label><label className="block text-[15px]">{t("sort")}<input type="number" min={0} max={99} value={c.sort} onChange={(e) => setC({ ...c, sort: Number(e.target.value) || 0 })} className={cn(inputClass, "mt-1.5 block w-24")} /></label></div>
          <L3Field label={t("bio")} value={c.bio} onChange={(bio) => setC({ ...c, bio })} about="a few words of a person of the team about herself" rows={4} max={900} />
          <div className="grid gap-2.5 sm:grid-cols-2"><Check on={c.shown} set={(shown) => setC({ ...c, shown })} label={t("shown")} text={t("shownT")} /><Check on={c.live && reads} disabled={!reads} set={(live) => setC({ ...c, live })} label={t("live")} text={t(reads ? "liveT" : "need")} /></div>
        </div><aside><p className="mb-2 text-[15px]">{t("see")}</p><StaffPanel c={c} lang={L} className="border-black/12 dark:border-white/15" /></aside></div>
      </section>
      <button type="button" disabled={busy} onClick={() => void save()} className={btnPrimary}>{t("save")}</button>
      {card && c.titles.length > 0 && <HerPage card={card} label={t("herPage")} />}
    </div>
  );
}
