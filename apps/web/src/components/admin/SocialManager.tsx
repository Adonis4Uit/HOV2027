"use client";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { SocialIcon, SOCIAL_NAMES, type SocialNetwork } from "@/components/icons/SocialIcons";
import { setMailSecret, setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { Contact } from "@/lib/settings";
import type { SocialPost } from "@/lib/social";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

type Status = { instagram_token: boolean; posts: number; last_sync: string | null } | null;
type L3 = { pl: string; en: string; it: string };

const T: Record<string, L3> = {
  links: { pl: "Profile i linki", en: "Profiles and links", it: "Profili e link" },
  linksHelp: { pl: "Pojawiają się w stopce, na stronie /social, w pasie na stronie głównej i w e-mailach.", en: "Shown in the footer, on /social, in the home band and in e-mails.", it: "Compaiono nel footer, nella pagina /social, nella fascia della home e nelle email." },
  fbHint: { pl: "Brak strony na Facebooku? Wklej link do Instagrama: ikona prowadzi tam.", en: "No Facebook page yet? Paste the Instagram link: the icon will lead there.", it: "Nessuna pagina Facebook? Incolla il link di Instagram: l'icona porterà lì." },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisane", en: "Saved", it: "Salvato" },
  add: { pl: "Dodaj post z linku", en: "Add a post from its link", it: "Aggiungi un post dal link" },
  addHelp: { pl: "Wklej link do posta, rolki lub filmu z Instagrama albo TikToka. Podgląd i opis z TikToka pobierają się same; z Instagrama, gdy to możliwe — inaczej dodaj zdjęcie okładki.", en: "Paste the link of an Instagram post, reel or a TikTok video. TikTok previews and captions are fetched automatically; Instagram when possible, otherwise upload a cover.", it: "Incolla il link di un post, reel di Instagram o video TikTok. Anteprima e testo di TikTok arrivano da soli; da Instagram quando possibile, altrimenti carica una copertina." },
  addBtn: { pl: "Dodaj", en: "Add", it: "Aggiungi" },
  needImage: { pl: "Dodano. Instagram nie dał podglądu: wgraj okładkę przy poście poniżej.", en: "Added. Instagram gave no preview: upload a cover on the post below.", it: "Aggiunto. Instagram non ha dato l'anteprima: carica una copertina sul post qui sotto." },
  posts: { pl: "Posty", en: "Posts", it: "Post" },
  none: { pl: "Brak postów. Dodaj pierwszy z linku powyżej.", en: "No posts yet. Add the first one from its link above.", it: "Ancora nessun post. Aggiungi il primo dal link qui sopra." },
  caption: { pl: "Opis", en: "Caption", it: "Testo" },
  date: { pl: "Data", en: "Date", it: "Data" },
  visible: { pl: "Widoczny", en: "Visible", it: "Visibile" },
  pinned: { pl: "Przypięty", en: "Pinned", it: "In evidenza" },
  cover: { pl: "Okładka", en: "Cover", it: "Copertina" },
  refresh: { pl: "Odśwież podgląd", en: "Refresh preview", it: "Aggiorna anteprima" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Usunąć ten post ze strony?", en: "Remove this post from the site?", it: "Togliere questo post dal sito?" },
  noImage: { pl: "Bez okładki: niewidoczny na stronie", en: "No cover: hidden on the site", it: "Senza copertina: non appare sul sito" },
  sync: { pl: "Automatyczna synchronizacja Instagrama", en: "Automatic Instagram sync", it: "Sincronizzazione automatica Instagram" },
  syncHelp: {
    pl: "Konto Instagram musi być firmowe lub twórcy. W Meta for Developers utwórz aplikację z produktem „Instagram API with Instagram Login”, połącz konto i wygeneruj długoterminowy token (60 dni). Wklej go tutaj: zapisuje się w sejfie Supabase, odnawia się sam, a posty synchronizują się codziennie.",
    en: "The Instagram account must be Business or Creator. In Meta for Developers create an app with “Instagram API with Instagram Login”, connect the account and generate a long-lived token (60 days). Paste it here: it is kept in the Supabase vault, renews itself, and posts sync every day.",
    it: "L'account Instagram deve essere Business o Creator. Su Meta for Developers crea un'app con “Instagram API with Instagram Login”, collega l'account e genera un token di lunga durata (60 giorni). Incollalo qui: resta nella cassaforte di Supabase, si rinnova da solo e i post si sincronizzano ogni giorno.",
  },
  tiktokNote: { pl: "TikTok: automatyczny import wymaga zatwierdzonej aplikacji TikTok; do tego czasu dodawaj filmy linkiem (podgląd pobiera się sam).", en: "TikTok: automatic import needs an approved TikTok app; until then add videos by link (the preview is fetched for you).", it: "TikTok: l'import automatico richiede un'app TikTok approvata; nel frattempo aggiungi i video col link (l'anteprima arriva da sola)." },
  token: { pl: "Token Instagrama", en: "Instagram token", it: "Token Instagram" },
  connected: { pl: "Połączono", en: "Connected", it: "Collegato" },
  notConnected: { pl: "Nie połączono", en: "Not connected", it: "Non collegato" },
  syncNow: { pl: "Synchronizuj teraz", en: "Sync now", it: "Sincronizza ora" },
  lastSync: { pl: "Ostatnia synchronizacja", en: "Last sync", it: "Ultima sincronizzazione" },
  open: { pl: "Otwórz", en: "Open", it: "Apri" },
  all: { pl: "Wszystkie", en: "All", it: "Tutti" },
};

export function SocialManager({ contact, posts, status, isAdmin }: { contact: Contact; posts: SocialPost[]; status: Status; isAdmin: boolean }) {
  const lang = (useLocale() as keyof L3) ?? "en";
  const t = (k: keyof typeof T) => T[k]![lang] ?? T[k]!.en;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [links, setLinks] = useState({ instagram: contact.instagram ?? "", tiktok: contact.tiktok ?? "", facebook: contact.facebook ?? "", pinterest: contact.pinterest ?? "" });
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [token, setToken] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  const saveLinks = () =>
    start(async () => {
      const r = await setSetting("contact", { ...contact, ...links });
      toast(r.ok ? t("saved") : r.error ?? "error", r.ok ? undefined : "error");
      router.refresh();
    });

  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabaseBrowser().functions.invoke("hov-social", { body });
    if (error || data?.error) throw new Error(error?.message ?? String(data?.error));
    return data;
  };

  const add = async () => {
    if (!url.trim()) return;
    setAdding(true);
    try {
      const r = await call({ action: "add", url: url.trim() });
      toast(r.needImage ? t("needImage") : t("saved"), r.needImage ? "error" : undefined);
      setUrl("");
      router.refresh();
    } catch (e) {
      toast(String((e as Error).message), "error");
    }
    setAdding(false);
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await call({ action: "sync" });
      toast(`${t("saved")} · ${r.seen ?? 0} / +${r.added ?? 0}`);
      router.refresh();
    } catch (e) {
      toast(String((e as Error).message), "error");
    }
    setSyncing(false);
  };

  const shown = filter === "all" ? posts : posts.filter((p) => p.network === filter);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Card title={t("add")}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t("addHelp")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="https://www.instagram.com/p/… · https://www.tiktok.com/@houseofvenus.pl/video/…" className={cn(inputClass, "flex-1")} />
            <button type="button" onClick={add} disabled={adding || !url.trim()} className={btnPrimary}>{adding ? "…" : t("addBtn")}</button>
          </div>
        </Card>

        <Card title={`${t("posts")} (${posts.length})`} action={
          <div className="flex gap-1">
            {["all", "instagram", "tiktok"].map((n) => (
              <button key={n} type="button" onClick={() => setFilter(n)} className={cn("rounded-full px-3 py-1 text-xs", filter === n ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 dark:text-white/55")}>{n === "all" ? t("all") : SOCIAL_NAMES[n as SocialNetwork]}</button>
            ))}
          </div>
        }>
          {shown.length === 0 ? (
            <p className="py-10 text-center text-sm text-black/45 dark:text-white/45">{t("none")}</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {shown.map((p) => <PostCard key={p.id} p={p} t={t} call={call} />)}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card title={t("links")}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t("linksHelp")}</p>
          <div className="space-y-3">
            {(Object.keys(links) as (keyof typeof links)[]).map((k) => (
              <label key={k} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#17151A] text-white dark:bg-white/10"><SocialIcon network={k} className="h-4 w-4" /></span>
                <input value={links[k]} onChange={(e) => setLinks({ ...links, [k]: e.target.value })} placeholder={`${SOCIAL_NAMES[k]} URL`} className={inputClass} />
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-black/45 dark:text-white/45">{t("fbHint")}</p>
          <button type="button" onClick={saveLinks} disabled={pending} className={cn(btnPrimary, "mt-4 w-full")}>{t("save")}</button>
        </Card>

        <Card title={t("sync")}>
          <p className={cn("mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs", status?.instagram_token ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-black/5 text-black/55 dark:bg-white/10 dark:text-white/55")}>
            <SocialIcon network="instagram" className="h-3.5 w-3.5" /> {status?.instagram_token ? t("connected") : t("notConnected")}
          </p>
          <p className="text-sm leading-relaxed text-black/55 dark:text-white/55">{t("syncHelp")}</p>
          {isAdmin && (
            <div className="mt-4">
              <span className={labelClass}>{t("token")}</span>
              <div className="flex gap-2">
                <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="IGAA…" className={inputClass} autoComplete="off" />
                <button type="button" disabled={pending || token.length < 10} onClick={() => start(async () => { const r = await setMailSecret("instagram_token", token); toast(r.ok ? t("saved") : r.error ?? "error", r.ok ? undefined : "error"); if (r.ok) setToken(""); router.refresh(); })} className={btnGhost}>{t("save")}</button>
              </div>
            </div>
          )}
          {status?.instagram_token && (
            <button type="button" onClick={sync} disabled={syncing} className={cn(btnPrimary, "mt-4 w-full")}>{syncing ? "…" : t("syncNow")}</button>
          )}
          {status?.last_sync && <p className="mt-2 text-xs text-black/45 dark:text-white/45">{t("lastSync")}: {new Date(status.last_sync).toLocaleString()}</p>}
          <p className="mt-4 border-t border-black/5 pt-4 text-xs leading-relaxed text-black/45 dark:border-white/10 dark:text-white/45">{t("tiktokNote")}</p>
        </Card>
      </div>
    </div>
  );
}

function PostCard({ p, t, call }: { p: SocialPost; t: (k: keyof typeof T) => string; call: (b: Record<string, unknown>) => Promise<{ needImage?: boolean }> }) {
  const router = useRouter();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState(p.caption ?? "");
  const [date, setDate] = useState(p.posted_at.slice(0, 10));
  const [busy, setBusy] = useState(false);
  const sb = supabaseBrowser();
  const update = async (patch: Partial<SocialPost>) => {
    setBusy(true);
    const { error } = await sb.from("social_posts").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", p.id);
    setBusy(false);
    toast(error ? error.message : t("saved"), error ? "error" : undefined);
    router.refresh();
  };
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `social/manual-${p.id.slice(0, 8)}-${Date.now().toString(36)}.${ext}`;
    const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
    if (error) {
      setBusy(false);
      toast(error.message, "error");
      return;
    }
    await update({ image: sb.storage.from("media").getPublicUrl(path).data.publicUrl });
  };
  const dirty = caption !== (p.caption ?? "") || date !== p.posted_at.slice(0, 10);
  return (
    <li className={cn("overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]", !p.visible && "opacity-60")}>
      <div className="relative aspect-[4/5] bg-[#0C0B0D]">
        {p.image ? <Image src={p.image} alt="" fill sizes="320px" className="object-cover" /> : <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-white/60">{t("noImage")}</span>}
        <span className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-white uppercase backdrop-blur"><SocialIcon network={p.network} className="h-3 w-3" /> {p.kind}</span>
        {p.pinned && <span className="absolute top-2 right-2 rounded-full bg-[#C6A15B] px-2 py-1 text-[10px] text-black uppercase">★</span>}
        {busy && <span className="absolute inset-0 m-auto h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />}
      </div>
      <div className="space-y-3 p-3">
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} placeholder={t("caption")} className={textareaClass} />
        <div className="flex items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={cn(inputClass, "h-9")} aria-label={t("date")} />
          {dirty && <button type="button" onClick={() => update({ caption, posted_at: new Date(`${date}T12:00:00Z`).toISOString() })} className={cn(btnPrimary, "h-9")}>{t("save")}</button>}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.visible !== false} onChange={(e) => update({ visible: e.target.checked })} /> {t("visible")}</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.pinned} onChange={(e) => update({ pinned: e.target.checked })} /> {t("pinned")}</label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          <button type="button" onClick={() => file.current?.click()} className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("cover")}</button>
          <button type="button" onClick={async () => { setBusy(true); try { await call({ action: "refresh", id: p.id }); router.refresh(); } catch (e) { toast(String((e as Error).message), "error"); } setBusy(false); }} className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("refresh")}</button>
          <a href={p.url} target="_blank" rel="noopener noreferrer" className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("open")} ↗</a>
          <button type="button" onClick={async () => { if (!confirm(t("sure"))) return; await sb.from("social_posts").delete().eq("id", p.id); router.refresh(); }} className={cn(btnDanger, "h-8 px-2.5 text-xs")}>{t("del")}</button>
        </div>
      </div>
    </li>
  );
}
