"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { L3Field } from "@/components/admin/L3Field";
import { useToast } from "@/components/admin/Toaster";
import { StaffFace, StaffPanel } from "@/components/team/Staff";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import type { L3 } from "@/lib/desks";
import { shrinkImage } from "@/lib/shrink-image";
import { atTable, titlesOf, type StaffCard } from "@/lib/staff";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";
import { Chip, dBtn, dField, dGhost, l } from "../kit";

const T = {
  name: l("Imię na stronie", "Name on the site", "Nome sul sito"), bio: l("Kilka słów o Tobie", "A few words about you", "Qualche parola su di te"), save: l("Zapisz", "Save", "Salva"), saved: l("Zapisane", "Saved", "Salvato"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"),
  photo: l("Zdjęcie", "Photo", "Foto"), noPhoto: l("Bez zdjęcia tutaj klientka widzi zdjęcie albo znak z Twojego profilu.", "Without a photo here, the client sees the picture or the emblem of your profile.", "Senza una foto qui, la cliente vede l'immagine o l'emblema del tuo profilo."), drop: l("Usuń zdjęcie", "Remove the photo", "Togli la foto"), titles: l("Twoje tytuły", "Your titles", "I tuoi titoli"), titlesT: l("Nadaje je administratorka.", "An administrator gives them.", "Li assegna l'amministrazione."), noTitles: l("Jeszcze żadnego", "None yet", "Ancora nessuno"),
  see: l("Tak to wygląda", "This is how it looks", "Ecco come si vede"), off: l("Wizytówka nie jest jeszcze na stronie: włącza ją administratorka.", "The card is not on the site yet: an administrator switches it on.", "La scheda non è ancora sul sito: la accende l'amministrazione."), on: l("Wizytówka jest na stronie.", "The card is on the site.", "La scheda è sul sito."),
  here: l("Siedzę przy stole", "I am at the table", "Sono al tavolo"), hereT: l("Przez dwie godziny klientki widzą, że możesz czytać na żywo, a Ty dostajesz powiadomienie, gdy ktoś usiądzie.", "For two hours clients see that you can read live, and you are told when somebody sits down.", "Per due ore le clienti vedono che puoi leggere dal vivo e ricevi un avviso quando qualcuno si siede."), up: l("Wstaję od stołu", "I leave the table", "Mi alzo dal tavolo"), now: l("Jesteś przy stole", "You are at the table", "Sei al tavolo"),
};
export function MyCard({ uid, first, name }: { uid: string; first: StaffCard | null; name: string }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, toast = useToast(), [c, setC] = useState<StaffCard>(first ?? { user_id: uid, titles: [], name, photo: null, bio: {}, shown: false, live: false, at_table: null, sort: 0 }), [busy, setBusy] = useState(false);
  const send = async (p: { p_name?: string; p_photo?: string; p_bio?: Partial<L3>; p_here?: boolean }) => { setBusy(true); const { data, error } = await supabaseBrowser().rpc("staff_card_mine" as never, p as never); setBusy(false); if (error || !data) { toast(t("bad"), "error"); return; } const x = data as unknown as StaffCard; setC({ ...x, photo: x.photo || null }); toast(t("saved"), "ok"); };
  const pick = async (f?: File) => {
    if (!f) return; setBusy(true); const sb = supabaseBrowser(), small = await shrinkImage(f, 900, 0.86).catch(() => f), path = `${uid}/card-${Date.now().toString(36)}.${(small.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const { error } = await sb.storage.from("avatars").upload(path, small, { contentType: small.type, cacheControl: "31536000" }); setBusy(false);
    if (error) { toast(t("bad"), "error"); return; } await send({ p_photo: sb.storage.from("avatars").getPublicUrl(path).data.publicUrl });
  };
  const here = atTable(c);
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="space-y-8">
        {c.live && <section className="rounded-[24px] bg-[var(--desk)] p-6 text-[#FBF3E8] sm:p-7"><h2 className="font-display text-[1.6rem] leading-tight">{t(here ? "now" : "here")}</h2><p className="mt-2 text-[16px] leading-relaxed opacity-85">{t("hereT")}</p><button type="button" disabled={busy} onClick={() => void send({ p_here: !here })} className="mt-5 min-h-12 rounded-full bg-[#E8C27A] px-6 text-[16px] text-[#1A0A14] disabled:opacity-50">{t(here ? "up" : "here")}</button></section>}
        <section><p className="mb-3 text-[16px]">{t("photo")}</p><div className="flex flex-wrap items-center gap-4"><StaffFace c={c} className="h-24 w-24" /><div className="flex flex-wrap gap-2.5"><TakePhoto selfie disabled={busy} cls={dGhost} onFiles={(f) => void pick(f[0])} /><ChoosePhoto disabled={busy} cls={dGhost} onFiles={(f) => void pick(f[0])} />{c.photo && <button type="button" disabled={busy} onClick={() => void send({ p_photo: "" })} className="min-h-12 px-3 text-[16px] underline underline-offset-4">{t("drop")}</button>}</div></div>{!c.photo && <p className="mt-3 max-w-md text-[15.5px] leading-relaxed opacity-75">{t("noPhoto")}</p>}</section>
        <label className="block text-[16px]">{t("name")}<input value={c.name} maxLength={80} onChange={(e) => setC({ ...c, name: e.target.value })} className={cn(dField, "mt-2 max-w-md")} /></label>
        <L3Field label={t("bio")} value={c.bio} onChange={(bio) => setC({ ...c, bio })} about="a few words of a person of the team about herself" rows={5} max={900} />
        <section><p className="text-[16px]">{t("titles")}</p><p className="mt-2 flex flex-wrap gap-2">{titlesOf(c, L).length ? titlesOf(c, L).map((x) => <Chip key={x}>{x}</Chip>) : <span className="text-[16px] opacity-75">{t("noTitles")}</span>}</p><p className="mt-2 text-[15px] opacity-70">{t("titlesT")}</p></section>
        <button type="button" disabled={busy || !c.name.trim()} onClick={() => void send({ p_name: c.name.trim(), p_bio: c.bio })} className={dBtn}>{t("save")}</button>
      </div>
      <aside><p className="mb-3 text-[16px]">{t("see")}</p><StaffPanel c={c} lang={L} /><p className="mt-3 text-[15px] leading-relaxed opacity-75">{t(c.shown ? "on" : "off")}</p></aside>
    </div>
  );
}
