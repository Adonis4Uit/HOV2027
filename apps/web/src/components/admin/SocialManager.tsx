"use client";
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { SourceBadge } from "@/components/admin/SourceBadge";
import { NumInput } from "@/components/ui/NumInput";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { NetworkMark, networkName, SocialIcon, SOCIAL_NAMES, type SocialNetwork } from "@/components/icons/SocialIcons";
import { setMailSecret } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import type { Contact } from "@/lib/settings";
import type { SocialBlock, SocialMedia, SocialPost, SocialSettings } from "@/lib/social";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

type Status = { instagram_token: boolean; posts: number; last_sync: string | null } | null;
type L3 = { pl: string; en: string; it: string };

const T = {
  links: { pl: "Profile i linki", en: "Profiles and links", it: "Profili e link" },
  linksHelp: { pl: "Pojawiają się w stopce, na stronie /social, w pasie na stronie głównej i w e-mailach.", en: "Shown in the footer, on /social, in the home band and in e-mails.", it: "Compaiono nel footer, nella pagina /social, nella fascia della home e nelle email." },
  fbHint: { pl: "Brak strony na Facebooku? Wklej link do Instagrama: ikona prowadzi tam.", en: "No Facebook page yet? Paste the Instagram link: the icon will lead there.", it: "Nessuna pagina Facebook? Incolla il link di Instagram: l'icona porterà lì." },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisane", en: "Saved", it: "Salvato" },
  create: { pl: "Nowy post House of Venus", en: "New house post", it: "Nuovo post di House of Venus" },
  createHelp: { pl: "Twój własny post: zdjęcia, filmy lub GIF-y wgrane na stronę. Opcjonalnie link do oryginału na Instagramie lub TikToku.", en: "Your own post: pictures, videos or GIFs uploaded to the site. Optionally a link to the original on Instagram or TikTok.", it: "Un post vostro: foto, video o GIF caricati sul sito. Facoltativo il link all'originale su Instagram o TikTok." },
  title: { pl: "Tytuł (opcjonalnie)", en: "Title (optional)", it: "Titolo (facoltativo)" },
  caption: { pl: "Opis", en: "Caption", it: "Testo" },
  files: { pl: "Zdjęcia, filmy, GIF-y", en: "Pictures, videos, GIFs", it: "Foto, video, GIF" },
  pick: { pl: "Wybierz pliki", en: "Choose files", it: "Scegli i file" },
  link: { pl: "Link do oryginału (opcjonalnie)", en: "Link to the original (optional)", it: "Link all'originale (facoltativo)" },
  publish: { pl: "Opublikuj", en: "Publish", it: "Pubblica" },
  uploading: { pl: "Wysyłanie", en: "Uploading", it: "Caricamento" },
  add: { pl: "Dodaj post z linku", en: "Add a post from its link", it: "Aggiungi un post dal link" },
  addHelp: { pl: "Wklej link do posta, rolki lub filmu z Instagrama albo TikToka. Podgląd i opis z TikToka pobierają się same; z Instagrama, gdy to możliwe — inaczej dodaj okładkę.", en: "Paste the link of an Instagram post, reel or a TikTok video. TikTok previews and captions are fetched automatically; Instagram when possible, otherwise upload a cover.", it: "Incolla il link di un post, reel di Instagram o video TikTok. Anteprima e testo di TikTok arrivano da soli; da Instagram quando possibile, altrimenti carica una copertina." },
  addBtn: { pl: "Dodaj", en: "Add", it: "Aggiungi" },
  needImage: { pl: "Dodano. Instagram pokaże go w swoim oficjalnym oknie na /social; okładka jest opcjonalna (dla siatki postów).", en: "Added. Instagram shows it in its official frame on /social; a cover is optional (for the posts grid).", it: "Aggiunto. Instagram lo mostra nel suo riquadro ufficiale su /social; la copertina è facoltativa (per la griglia dei post)." },
  posts: { pl: "Posty", en: "Posts", it: "Post" },
  orderHelp: { pl: "Przytrzymaj uchwyt ⠿ i przesuń (palcem lub myszą), żeby zmienić kolejność; potem „Zapisz kolejność”. Przypięte są zawsze pierwsze.", en: "Hold the ⠿ handle and move it (finger or mouse) to reorder, then “Save order”. Pinned posts always come first.", it: "Tieni premuta la maniglia ⠿ e spostala (dito o mouse) per cambiare l'ordine, poi “Salva l'ordine”. Quelli in evidenza vengono sempre prima." },
  viewGrid: { pl: "Duże", en: "Large", it: "Grandi" },
  viewList: { pl: "Lista", en: "List", it: "Lista" },
  viewDetails: { pl: "Szczegóły", en: "Details", it: "Dettagli" },
  edit: { pl: "Edytuj", en: "Edit", it: "Modifica" },
  hiddenTag: { pl: "ukryty", en: "hidden", it: "nascosto" },
  pinnedTag: { pl: "przypięty", en: "pinned", it: "in evidenza" },
  orderAll: { pl: "Kolejność zmienisz w widoku „Wszystkie”.", en: "Switch to “All” to change the order.", it: "Per cambiare l'ordine passa a “Tutti”." },
  saveOrder: { pl: "Zapisz kolejność", en: "Save the order", it: "Salva l'ordine" },
  none: { pl: "Brak postów.", en: "No posts yet.", it: "Ancora nessun post." },
  date: { pl: "Data", en: "Date", it: "Data" },
  visible: { pl: "Widoczny", en: "Visible", it: "Visibile" },
  pinned: { pl: "Przypięty", en: "Pinned", it: "In evidenza" },
  cover: { pl: "Okładka", en: "Cover", it: "Copertina" },
  refresh: { pl: "Odśwież podgląd", en: "Refresh preview", it: "Aggiorna anteprima" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Usunąć ten post ze strony?", en: "Remove this post from the site?", it: "Togliere questo post dal sito?" },
  noImage: { pl: "Bez okładki: Instagram pokazuje go w swoim oknie, inne posty nie są widoczne", en: "No cover: Instagram shows it in its own frame, other posts stay hidden", it: "Senza copertina: Instagram lo mostra nel suo riquadro, gli altri post non appaiono" },
  display: { pl: "Co i jak pokazywać", en: "What to show, and how", it: "Cosa mostrare e come" },
  srcHouse: { pl: "Posty House of Venus (wgrane tutaj)", en: "House posts (uploaded here)", it: "Post di House of Venus (caricati qui)" },
  srcIg: { pl: "Posty z Instagrama", en: "Instagram posts", it: "Post di Instagram" },
  srcTt: { pl: "Filmy z TikToka", en: "TikTok videos", it: "Video di TikTok" },
  live: { pl: "TikTok na żywo na /social (oficjalny widżet, zawsze ostatnie filmy)", en: "Live TikTok on /social (official widget, always the latest videos)", it: "TikTok dal vivo su /social (widget ufficiale, sempre gli ultimi video)" },
  homeCount: { pl: "Ile podglądów na stronie głównej", en: "How many previews on the home page", it: "Quante anteprime in home" },
  blocks: { pl: "Kolejność sekcji strony /social", en: "Order of the /social sections", it: "Ordine delle sezioni di /social" },
  bProfiles: { pl: "Profile", en: "Profiles", it: "Profili" },
  bLive: { pl: "TikTok na żywo", en: "Live TikTok", it: "TikTok dal vivo" },
  bLiveIg: { pl: "Instagram", en: "Instagram", it: "Instagram" },
  igMode: { pl: "Blok Instagram na /social (tylko jeden naraz)", en: "Instagram block on /social (one at a time)", it: "Blocco Instagram su /social (uno alla volta)" },
  igModeHouse: { pl: "Posty dodane tutaj linkiem (okładka + opis), jako przesuwany pasek", en: "Posts added here by link (cover + caption), as a sliding strip", it: "Post aggiunti qui con il link (copertina + descrizione), come striscia scorrevole" },
  igModeLive: { pl: "Instagram na żywo, automatyczny (beta: oficjalne okna Instagrama)", en: "Live Instagram, automatic (beta: Instagram's official frames)", it: "Instagram live automatico (beta: riquadri ufficiali di Instagram)" },
  ttMode: { pl: "Blok TikTok na /social (tylko jeden naraz)", en: "TikTok block on /social (one at a time)", it: "Blocco TikTok su /social (uno alla volta)" },
  ttModeHouse: { pl: "Filmy dodane tutaj linkiem (okładka + opis), jako przesuwany pasek; odtwarzane na pełnym ekranie", en: "Videos added here by link (cover + caption), as a sliding strip; they play full screen", it: "Video aggiunti qui con il link (copertina + descrizione), come striscia scorrevole; si riproducono a schermo intero" },
  igModeOff: { pl: "Ukryty", en: "Hidden", it: "Nascosto" },
  liveIg: { pl: "Instagram na /social: posty dodane linkiem, pokazane oficjalnym oknem Instagrama (bez konta Creator)", en: "Instagram on /social: posts added by link, shown in Instagram's official frame (no Creator account needed)", it: "Instagram su /social: i post aggiunti con il link, mostrati nel riquadro ufficiale di Instagram (senza account Creator)" },
  bFeed: { pl: "Ostatnie posty", en: "Latest posts", it: "Ultimi post" },
  bTag: { pl: "Oznacz nas", en: "Tag us", it: "Taggaci" },
  sync: { pl: "Automatyczny Instagram", en: "Automatic Instagram", it: "Instagram automatico" },
  syncHelp: {
    pl: "Instagram pozwala pobierać posty automatycznie tylko z konta Twórcy lub Firmy. Zmiana jest darmowa: w aplikacji Instagram › Ustawienia › Typ konta i narzędzia › Przełącz na konto profesjonalne › Twórca. Potem w Meta for Developers utwórz aplikację z „Instagram API with Instagram Login”, wygeneruj długoterminowy token i wklej go tutaj: posty pobierają się codziennie, a token odnawia się sam.",
    en: "Instagram only lets posts be fetched automatically from a Creator or Business account. Switching is free: in the Instagram app › Settings › Account type and tools › Switch to professional account › Creator. Then in Meta for Developers create an app with “Instagram API with Instagram Login”, generate a long-lived token and paste it here: posts are fetched every day and the token renews itself.",
    it: "Instagram permette di prendere i post in automatico solo da un account Creator o Business. Il passaggio è gratuito: nell'app Instagram › Impostazioni › Tipo di account e strumenti › Passa a un account professionale › Creator. Poi su Meta for Developers crea un'app con “Instagram API with Instagram Login”, genera un token di lunga durata e incollalo qui: i post arrivano ogni giorno e il token si rinnova da solo.",
  },
  tiktokNote: { pl: "TikTok: widżet na żywo pokazuje ostatnie filmy bez konfiguracji. Aby filmy były też w siatce i na stronie głównej, dodawaj je linkiem.", en: "TikTok: the live widget shows the latest videos with no setup. To have them in the grid and on the home page too, add them by link.", it: "TikTok: il widget dal vivo mostra gli ultimi video senza configurare nulla. Per averli anche nella griglia e in home, aggiungili col link." },
  token: { pl: "Token Instagrama", en: "Instagram token", it: "Token Instagram" },
  connected: { pl: "Połączono", en: "Connected", it: "Collegato" },
  notConnected: { pl: "Nie połączono", en: "Not connected", it: "Non collegato" },
  syncNow: { pl: "Synchronizuj teraz", en: "Sync now", it: "Sincronizza ora" },
  lastSync: { pl: "Ostatnia synchronizacja", en: "Last sync", it: "Ultima sincronizzazione" },
  open: { pl: "Otwórz", en: "Open", it: "Apri" },
  all: { pl: "Wszystkie", en: "All", it: "Tutti" },
  guide: { pl: "Jak przygotować media", en: "How to prepare media", it: "Come preparare i media" },
  guideList: {
    pl: "Zdjęcia: JPG/WEBP, pion 4:5 (1080×1350) · Filmy: MP4 (H.264) lub WEBM, pion 9:16 (1080×1920), do 50 MB i najlepiej do 60 s; okładkę tworzymy sami z pierwszej sekundy · GIF: do 50 MB, lepiej krótki · Kilka plików = galeria do przesuwania · Filmy odtwarzają się bez dźwięku, z przyciskiem dźwięku · Za duży film? Skompresuj go np. w aplikacji CapCut lub HandBrake (1080p, 4–6 Mb/s).",
    en: "Pictures: JPG/WEBP, portrait 4:5 (1080×1350) · Videos: MP4 (H.264) or WEBM, portrait 9:16 (1080×1920), up to 50 MB, ideally under 60 s; the cover is taken from the first second for you · GIF: up to 50 MB, short is better · Several files = a swipeable gallery · Videos start muted, with sound controls · Video too big? Compress it, e.g. with CapCut or HandBrake (1080p, 4–6 Mb/s).",
    it: "Foto: JPG/WEBP, verticale 4:5 (1080×1350) · Video: MP4 (H.264) o WEBM, verticale 9:16 (1080×1920), fino a 50 MB, meglio sotto i 60 s; la copertina la prendiamo noi dal primo secondo · GIF: fino a 50 MB, meglio brevi · Più file = una galleria da scorrere · I video partono senza audio, con i comandi del suono · Video troppo pesante? Comprimilo per esempio con CapCut o HandBrake (1080p, 4–6 Mb/s).",
  },
} satisfies Record<string, L3>;
type K = keyof typeof T;

/** A video's first frame as a JPEG, for its cover. */
async function posterOf(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = URL.createObjectURL(file);
    v.onloadeddata = () => (v.currentTime = Math.min(1, (v.duration || 2) / 3));
    v.onseeked = () => {
      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      c.getContext("2d")?.drawImage(v, 0, 0);
      c.toBlob((b) => {
        URL.revokeObjectURL(v.src);
        resolve(b);
      }, "image/jpeg", 0.86);
    };
    v.onerror = () => resolve(null);
  });
}

export function SocialManager({ contact, posts, status, isAdmin, config }: { contact: Contact; posts: SocialPost[]; status: Status; isAdmin: boolean; config: SocialSettings }) {
  const lang = (useLocale() as keyof L3) ?? "en";
  const t = (k: K) => T[k][lang] ?? T[k].en;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [links, setLinks] = useState({ instagram: contact.instagram ?? "", tiktok: contact.tiktok ?? "", facebook: contact.facebook ?? "", pinterest: contact.pinterest ?? "" });
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [token, setToken] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [cfg, setCfg] = useState<SocialSettings>(config);
  const [order, setOrder] = useState<SocialPost[]>(posts);
  const [orderDirty, setOrderDirty] = useState(false);
  // New posts (added, synced, deleted) arrive with the refreshed page: show them at once.
  useEffect(() => {
    if (!orderDirty) setOrder(posts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts]);
  const drag = useRef<number | null>(null);
  // Three ways to see the posts (remembered in this browser) and reordering by a handle, with finger or mouse.
  const [view, setView] = useState<"grid" | "list" | "details">("grid");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  useEffect(() => {
    const v = localStorage.getItem("hov.admin.socialView");
    if (v === "list" || v === "details" || v === "grid") setView(v);
  }, []);
  const pickView = (v: "grid" | "list" | "details") => {
    setView(v);
    try {
      localStorage.setItem("hov.admin.socialView", v);
    } catch { /* storage blocked */ }
  };
  const handle = (idx: number, id: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (filter !== "all") return;
      e.preventDefault();
      drag.current = idx;
      setDragging(id);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (drag.current === null) return;
      if (e.clientY < 90) window.scrollBy(0, -14);
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-post-idx]");
      const to = el ? Number(el.dataset.postIdx) : NaN;
      if (Number.isFinite(to) && to !== drag.current) {
        move(drag.current, to);
        drag.current = to;
      }
    },
    onPointerUp: () => {
      drag.current = null;
      setDragging(null);
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(null);
    },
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
      toast(r.needImage ? t("needImage") : t("saved"));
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
  const saveCfg = (next: SocialSettings) => {
    setCfg(next);
    start(async () => {
      const r = await setSetting("social", next);
      toast(r.ok ? t("saved") : r.error ?? "error", r.ok ? undefined : "error");
    });
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x!);
    setOrder(next);
    setOrderDirty(true);
  };
  const saveOrder = async () => {
    const sb = supabaseBrowser();
    await Promise.all(order.map((p, i) => sb.from("social_posts").update({ sort: i }).eq("id", p.id)));
    setOrderDirty(false);
    toast(t("saved"));
    router.refresh();
  };
  const shown = filter === "all" ? order : order.filter((p) => p.network === filter);
  const blockName: Record<SocialBlock, K> = { profiles: "bProfiles", live: "bLive", liveIg: "bLiveIg", feed: "bFeed", tag: "bTag" };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        <CreatePost t={t} onDone={() => router.refresh()} />

        <Card title={t("add")}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t("addHelp")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="https://www.instagram.com/p/… · https://www.tiktok.com/@houseofvenus.pl/video/…" className={cn(inputClass, "flex-1")} />
            <button type="button" onClick={add} disabled={adding || !url.trim()} className={btnPrimary}>{adding ? "…" : t("addBtn")}</button>
          </div>
        </Card>

        <Card title={`${t("posts")} (${posts.length})`} action={
          <div className="flex flex-wrap gap-1">
            {["all", "house", "instagram", "tiktok"].map((n) => (
              <button key={n} type="button" onClick={() => setFilter(n)} className={cn("rounded-full px-3 py-1 text-xs", filter === n ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 dark:text-white/55")}>{n === "all" ? t("all") : networkName(n as "house")}</button>
            ))}
          </div>
        }>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-black/10 p-0.5 dark:border-white/15" role="group">
              {(["grid", "list", "details"] as const).map((v) => (
                <button key={v} type="button" onClick={() => pickView(v)} aria-pressed={view === v} className={cn("rounded-full px-3 py-1.5 text-xs", view === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 dark:text-white/60")}>
                  {t(v === "grid" ? "viewGrid" : v === "list" ? "viewList" : "viewDetails")}
                </button>
              ))}
            </div>
            {orderDirty && <button type="button" onClick={saveOrder} className={cn(btnPrimary, "h-9")}>{t("saveOrder")}</button>}
          </div>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{filter === "all" ? t("orderHelp") : t("orderAll")}</p>
          {shown.length === 0 ? (
            <p className="py-10 text-center text-sm text-black/45 dark:text-white/45">{t("none")}</p>
          ) : (
            <ul className={cn(view === "grid" ? "grid gap-4 sm:grid-cols-2 2xl:grid-cols-3" : "space-y-2")}>
              {shown.map((p) => {
                const idx = order.findIndex((o) => o.id === p.id);
                const grip = filter === "all" && (
                  <span {...handle(idx, p.id)} title="⠿" className="flex h-10 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-lg text-black/40 select-none active:cursor-grabbing dark:text-white/40">⠿</span>
                );
                const thumb = (size: string) => (
                  <span className={cn("relative shrink-0 overflow-hidden rounded-lg bg-black/5 dark:bg-white/5", size)}>
                    {p.image && <Image src={p.image} alt="" fill sizes="96px" className="object-cover" />}
                    <span className="absolute bottom-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"><NetworkMark network={p.network as SocialNetwork | "house"} className="h-3 w-3" /></span>
                  </span>
                );
                return (
                  <li key={p.id} data-post-idx={idx} className={cn("transition-[transform,opacity,box-shadow] duration-200", dragging === p.id && "relative z-10 scale-[1.02] opacity-90 shadow-xl")}>
                    {view === "grid" || expanded === p.id ? (
                      <div className="relative">
                        {grip && <div className="absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/90 shadow dark:bg-black/70">{grip}</div>}
                        <PostCard p={p} t={t} call={call} onUp={() => move(idx, idx - 1)} onDown={() => move(idx, idx + 1)} />
                        {expanded === p.id && <button type="button" onClick={() => setExpanded(null)} className="mt-2 w-full rounded-md border border-black/10 py-2 text-xs dark:border-white/15">↑</button>}
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-2 dark:border-white/10 dark:bg-white/[0.03]">
                        {grip}
                        {thumb(view === "list" ? "h-14 w-14" : "h-20 w-20")}
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-sm", view === "list" ? "truncate" : "line-clamp-2")}>{p.title || p.caption || p.url || "—"}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-black/50 dark:text-white/50">
                            <span>{p.posted_at.slice(0, 10)}</span>
                            {view === "details" && <span className="uppercase">{p.kind}</span>}
                            {p.pinned && <span className="rounded-full bg-[#C6A15B]/20 px-2 text-[#8a6a2e] dark:text-[#E3C27E]">{t("pinnedTag")}</span>}
                            {p.visible === false && <span className="rounded-full bg-red-500/10 px-2 text-red-700 dark:text-red-300">{t("hiddenTag")}</span>}
                          </p>
                        </div>
                        <button type="button" onClick={() => setExpanded(p.id)} className="h-9 shrink-0 rounded-md border border-black/10 px-3 text-xs dark:border-white/15">{t("edit")}</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card title={t("display")}>
          <div className="space-y-2.5 text-sm">
            {(["house", "instagram", "tiktok"] as const).map((k) => (
              <label key={k} className="flex items-center gap-3">
                <input type="checkbox" checked={cfg.sources[k]} onChange={(e) => saveCfg({ ...cfg, sources: { ...cfg.sources, [k]: e.target.checked } })} />
                <NetworkMark network={k} className="h-4 w-4" /> {t(k === "house" ? "srcHouse" : k === "instagram" ? "srcIg" : "srcTt")}
              </label>
            ))}
            <fieldset className="mt-2 rounded-lg border border-black/10 p-3 dark:border-white/15">
              <legend className="px-1 text-xs text-black/55 dark:text-white/55">{t("ttMode")}</legend>
              {(["live", "house", "off"] as const).map((m) => (
                <label key={m} className="flex items-start gap-3 py-1">
                  <input type="radio" name="ttmode" className="mt-1" checked={cfg.tiktokMode === m} onChange={() => saveCfg({ ...cfg, tiktokMode: m })} />
                  <span>{t(m === "house" ? "ttModeHouse" : m === "live" ? "live" : "igModeOff")}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="mt-2 rounded-lg border border-black/10 p-3 dark:border-white/15">
              <legend className="px-1 text-xs text-black/55 dark:text-white/55">{t("igMode")}</legend>
              {(["house", "live", "off"] as const).map((m) => (
                <label key={m} className="flex items-start gap-3 py-1">
                  <input type="radio" name="igmode" className="mt-1" checked={cfg.instagramMode === m} onChange={() => saveCfg({ ...cfg, instagramMode: m })} />
                  <span>{t(m === "house" ? "igModeHouse" : m === "live" ? "igModeLive" : "igModeOff")}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <label className="mt-5 block">
            <span className={labelClass}>{t("homeCount")}: {cfg.homeCount}</span>
            <NumInput type="range" min={3} max={24} value={cfg.homeCount} onChange={(e) => setCfg({ ...cfg, homeCount: Number(e.target.value) })} onPointerUp={() => saveCfg(cfg)} onKeyUp={() => saveCfg(cfg)} className="w-full accent-[#B08D57]" />
          </label>
          <p className={cn(labelClass, "mt-5")}>{t("blocks")}</p>
          <ul className="space-y-1.5">
            {cfg.blocks.map((b, i) => (
              <li key={b.key} className="flex items-center gap-2 rounded-md border border-black/10 px-3 py-2 text-sm dark:border-white/15">
                <input type="checkbox" checked={b.visible} onChange={(e) => saveCfg({ ...cfg, blocks: cfg.blocks.map((x) => (x.key === b.key ? { ...x, visible: e.target.checked } : x)) })} />
                <span className="flex-1">{t(blockName[b.key])}</span>
                <button type="button" disabled={i === 0} onClick={() => { const n = [...cfg.blocks]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; saveCfg({ ...cfg, blocks: n }); }} className="px-1.5 disabled:opacity-25">↑</button>
                <button type="button" disabled={i === cfg.blocks.length - 1} onClick={() => { const n = [...cfg.blocks]; [n[i + 1], n[i]] = [n[i]!, n[i + 1]!]; saveCfg({ ...cfg, blocks: n }); }} className="px-1.5 disabled:opacity-25">↓</button>
              </li>
            ))}
          </ul>
          {pending && <p className="mt-2 text-xs text-black/45">…</p>}
        </Card>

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
          <button type="button" onClick={() => start(async () => { const r = await setSetting("contact", { ...contact, ...links }); toast(r.ok ? t("saved") : r.error ?? "error", r.ok ? undefined : "error"); router.refresh(); })} disabled={pending} className={cn(btnPrimary, "mt-4 w-full")}>{t("save")}</button>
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
          {status?.instagram_token && <button type="button" onClick={sync} disabled={syncing} className={cn(btnPrimary, "mt-4 w-full")}>{syncing ? "…" : t("syncNow")}</button>}
          {status?.last_sync && <p className="mt-2 text-xs text-black/45 dark:text-white/45">{t("lastSync")}: {new Date(status.last_sync).toLocaleString()}</p>}
          <p className="mt-4 border-t border-black/5 pt-4 text-xs leading-relaxed text-black/45 dark:border-white/10 dark:text-white/45">{t("tiktokNote")}</p>
        </Card>

        <Card title={t("guide")}>
          <ul className="space-y-2 text-sm leading-relaxed text-black/65 dark:text-white/65">
            {t("guideList").split(" · ").map((x) => <li key={x} className="flex gap-2"><span className="text-[#B08D57]">✦</span>{x}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function CreatePost({ t, onDone }: { t: (k: K) => string; onDone: () => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const publish = async () => {
    if (!files.length) return;
    const sb = supabaseBrowser();
    const id = crypto.randomUUID();
    const media: SocialMedia[] = [];
    try {
      for (const [i, f] of files.entries()) {
        setBusy(`${t("uploading")} ${i + 1}/${files.length}`);
        if (f.size > 50 * 1024 * 1024) throw new Error(`${f.name}: > 50 MB`);
        const ext = (f.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `house/${id}/${i}.${ext}`;
        const up = await sb.storage.from("social").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
        if (up.error) throw up.error;
        const url = sb.storage.from("social").getPublicUrl(path).data.publicUrl;
        const type: SocialMedia["type"] = f.type.startsWith("video/") ? "video" : f.type === "image/gif" ? "gif" : "image";
        let poster: string | undefined;
        if (type === "video") {
          const b = await posterOf(f);
          if (b) {
            const pp = `house/${id}/${i}-poster.jpg`;
            const r = await sb.storage.from("social").upload(pp, b, { contentType: "image/jpeg", cacheControl: "31536000" });
            if (!r.error) poster = sb.storage.from("social").getPublicUrl(pp).data.publicUrl;
          }
        }
        media.push({ url, type, ...(poster ? { poster } : {}) });
      }
      const first = media[0]!;
      const kind = media.length > 1 ? "gallery" : first.type === "video" ? "video" : first.type === "gif" ? "gif" : "post";
      const { error } = await sb.from("social_posts").insert({
        network: "house",
        kind,
        media,
        image: first.poster ?? first.url,
        title: title || null,
        caption: caption || null,
        link: link || null,
        pinned,
        posted_at: new Date(`${date}T12:00:00Z`).toISOString(),
        source: "manual",
        sort: -1,
      });
      if (error) throw error;
      toast(t("saved"));
      setFiles([]);
      setTitle("");
      setCaption("");
      setLink("");
      onDone();
    } catch (e) {
      toast(String((e as Error).message), "error");
    }
    setBusy(null);
  };
  return (
    <Card title={t("create")}>
      <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t("createHelp")}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("title")} className={inputClass} />
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={4} placeholder={t("caption")} className={textareaClass} />
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t("link")} className={inputClass} />
          <div className="flex items-center gap-3">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={cn(inputClass, "w-auto")} />
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> {t("pinned")}</label>
          </div>
        </div>
        <div>
          <span className={labelClass}>{t("files")}</span>
          <input ref={input} type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" hidden onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setFiles([...files, ...Array.from(e.dataTransfer.files)]); }} className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-black/15 p-4 text-sm text-black/55 transition hover:border-[#B08D57] dark:border-white/20 dark:text-white/55">
            <span className="text-2xl text-[#B08D57]">＋</span>{t("pick")}
          </button>
          <TakePhoto cls={cn(btnGhost, "mt-2 inline-flex items-center gap-2")} onFiles={(f) => setFiles([...files, ...f])} />
          {files.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {files.map((f, i) => (
                <li key={i} className="relative aspect-square overflow-hidden rounded-md bg-black/80">
                  {f.type.startsWith("video/") ? (
                    // eslint-disable-next-line jsx-a11y/media-has-caption
                    <video src={URL.createObjectURL(f)} muted className="h-full w-full object-cover" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] text-white uppercase">{f.type.split("/")[1]}</span>
                  <button type="button" onClick={() => setFiles(files.filter((_, k) => k !== i))} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-xs text-white">×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <button type="button" onClick={publish} disabled={!files.length || !!busy} className={cn(btnPrimary, "mt-4")}>{busy ?? t("publish")}</button>
    </Card>
  );
}

function PostCard({ p, t, call, onUp, onDown }: { p: SocialPost; t: (k: K) => string; call: (b: Record<string, unknown>) => Promise<{ needImage?: boolean }>; onUp: () => void; onDown: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState(p.caption ?? "");
  const [title, setTitle] = useState(p.title ?? "");
  const [link, setLink] = useState(p.link ?? "");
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
    const path = `covers/${p.id.slice(0, 8)}-${Date.now().toString(36)}.${ext}`;
    const { error } = await sb.storage.from("social").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
    if (error) {
      setBusy(false);
      toast(error.message, "error");
      return;
    }
    await update({ image: sb.storage.from("social").getPublicUrl(path).data.publicUrl });
  };
  const dirty = caption !== (p.caption ?? "") || title !== (p.title ?? "") || link !== (p.link ?? "") || date !== p.posted_at.slice(0, 10);
  const href = p.link || p.url;
  return (
    <div className={cn("overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]", p.visible === false && "opacity-60")}>
      <div className="relative aspect-[4/5] bg-[#0C0B0D]">
        {p.image ? <><Image src={p.image} alt="" fill sizes="320px" unoptimized={p.image.endsWith(".gif")} className="object-cover" /><SourceBadge src={p.image} /></> : <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-white/60">{t("noImage")}</span>}
        <span className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-white uppercase backdrop-blur"><NetworkMark network={p.network as SocialNetwork | "house"} className="h-3 w-3" /> {p.kind}{(p.media?.length ?? 0) > 1 ? ` · ${p.media!.length}` : ""}</span>
        <span className="absolute top-2 right-2 flex flex-col gap-1">
          <button type="button" onClick={onUp} className="h-7 w-7 rounded-full bg-black/60 text-white">↑</button>
          <button type="button" onClick={onDown} className="h-7 w-7 rounded-full bg-black/60 text-white">↓</button>
        </span>
        {p.pinned && <span className="absolute bottom-2 left-2 rounded-full bg-[#C6A15B] px-2 py-1 text-[10px] text-black uppercase">★ {t("pinned")}</span>}
        {busy && <span className="absolute inset-0 m-auto h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />}
      </div>
      <div className="space-y-2.5 p-3">
        {p.network === "house" && <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("title")} className={cn(inputClass, "h-9")} />}
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} placeholder={t("caption")} className={textareaClass} />
        {p.network === "house" && <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t("link")} className={cn(inputClass, "h-9")} />}
        <div className="flex items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={cn(inputClass, "h-9")} aria-label={t("date")} />
          {dirty && <button type="button" onClick={() => update({ caption: caption || null, title: title || null, link: link || null, posted_at: new Date(`${date}T12:00:00Z`).toISOString() })} className={cn(btnPrimary, "h-9")}>{t("save")}</button>}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.visible !== false} onChange={(e) => update({ visible: e.target.checked })} /> {t("visible")}</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.pinned} onChange={(e) => update({ pinned: e.target.checked })} /> {t("pinned")}</label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          <TakePhoto icon cls={cn(btnGhost, "inline-flex h-8 items-center px-2.5")} onFiles={(f) => upload(f[0])} />
          <button type="button" onClick={() => file.current?.click()} className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("cover")}</button>
          {p.network !== "house" && <button type="button" onClick={async () => { setBusy(true); try { await call({ action: "refresh", id: p.id }); router.refresh(); } catch (e) { toast(String((e as Error).message), "error"); } setBusy(false); }} className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("refresh")}</button>}
          {href && <a href={href} target="_blank" rel="noopener noreferrer" className={cn(btnGhost, "h-8 px-2.5 text-xs")}>{t("open")} ↗</a>}
          <button type="button" onClick={async () => { if (!confirm(t("sure"))) return; await sb.from("social_posts").delete().eq("id", p.id); router.refresh(); }} className={cn(btnDanger, "h-8 px-2.5 text-xs")}>{t("del")}</button>
        </div>
      </div>
    </div>
  );
}
