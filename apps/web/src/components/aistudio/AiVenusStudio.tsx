"use client";
import { GenProblems } from "@/components/admin/GenProblems";
import { GEN_DEFAULT } from "@/lib/gen";
/* eslint-disable @next/next/no-img-element */
/**
 * AI Venus Studio — the big AI dashboard of the team, full screen and apart from the admin (route /aistudio).
 * Sections: overview, chat, Venus AI Chat, images, ArliAI, library, private vault (owners only), prompts, models, costs, switches/Venus + AI,
 * app AI (AI Venus Mini inside), settings (with the look and the entrance password of the Studio), guide.
 * Three skins (site_settings ai.studio.skin): ivory (light, default), duo (plum side bar + light pages), night (the first dark look).
 * Line icons from ./Icon, banner made with Higgsfield (public/aistudio/*). Every model name opens its card (ModelCardHost).
 */
import { useEffect, useState } from "react";
import { AI_STUDIO_DEFAULT, STUDIO_SKINS, type AiStudioLook, type StudioSkin } from "@/lib/ai-settings";
import { useVault } from "@/lib/ai-vault";
import { setBill } from "@/lib/ai-bill";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AiCall } from "@/lib/ai-admin";
import type { AiSettings } from "@/lib/ai-settings";
import type { VisionSettings } from "@/lib/vision-settings";
import { AiChat, AiProvidersList, AiTextSettings } from "@/components/admin/AiAssistant";
import { AiManager } from "@/components/admin/AiManager";
import { AiCosts } from "./AiCosts";
import { ModelCardHost } from "./ModelCard";
import { ModelsExplorer } from "./ModelsExplorer";
import { AiSwitches, BrainSettings, ProviderSwitches, saveAi } from "./AiControl";
import { Icon, type IconName } from "./Icon";
import { StudioGate, VaultHost, VaultSection } from "./Vault";
import { VenusChat } from "./VenusChat";
import { ArliAiStudio } from "./ArliAiStudio";
import { ImageStudio } from "./ImageStudio";
import { MediaLibrary, MediaPickerHost } from "./MediaLibrary";
import { PromptPickerHost, PromptVault } from "./PromptVault";
import { StudioGuide } from "./StudioGuide";

const SECTIONS = ["home", "chat", "vchat", "images", "arliai", "library", "vault", "prompts", "models", "costs", "issues", "control", "app", "settings", "guide"] as const;
type S = (typeof SECTIONS)[number];
const ICON: Record<S, IconName> = { home: "home", chat: "chat", vchat: "sparkles", images: "image", arliai: "layers", library: "images", vault: "lock", prompts: "file", models: "cpu", costs: "chart", issues: "terminal", control: "sliders", app: "phone", settings: "settings", guide: "book" };

/** Classes of each skin. `light` = the pages are light; `sideDark` = the side bar is dark. */
const SKIN: Record<StudioSkin, { light: boolean; sideDark: boolean; root: string; side: string; brand: string; sub: string; back: string; on: string; off: string; chipOn: string; chipOff: string; card: string; cardIcon: string; head: string; fade: string; banner: string; kicker: string; lead: string }> = {
  ivory: {
    light: true, sideDark: false, root: "bg-[#F7F3EC] text-[#17151A]", side: "border-black/10 bg-[#FBF8F3]/95", brand: "text-[#17151A]", sub: "text-black/50", back: "border-black/15 text-black/70 hover:bg-black/5",
    on: "bg-[#17151A] text-white shadow-sm", off: "text-black/70 hover:bg-black/[0.05]", chipOn: "bg-white/15 text-[#E8D4A8]", chipOff: "bg-[#F1E8D8] text-[#8a6a35]",
    card: "border-black/10 bg-white hover:border-[#B08D57] hover:shadow-md", cardIcon: "bg-[#F1E8D8] text-[#8a6a35]", head: "bg-[#F1E8D8] text-[#8a6a35]",
    fade: "from-[#FBF8F3]/95 via-[#FBF8F3]/60 to-transparent", banner: "border-black/10", kicker: "text-[#8a6a35]", lead: "text-black/65",
  },
  duo: {
    light: true, sideDark: true, root: "bg-[#F4EFE7] text-[#17151A]", side: "border-white/10 bg-[#33263A]/97 text-white", brand: "text-[#F3E3BE]", sub: "text-white/55", back: "border-white/20 text-white/80 hover:bg-white/10",
    on: "bg-[#B08D57] text-white shadow-sm", off: "text-white/75 hover:bg-white/[0.08]", chipOn: "bg-white/20 text-white", chipOff: "bg-white/10 text-[#E8D4A8]",
    card: "border-black/10 bg-white hover:border-[#5E3F52] hover:shadow-md", cardIcon: "bg-[#5E3F52] text-[#F3E3BE]", head: "bg-[#5E3F52] text-[#F3E3BE]",
    fade: "from-[#33263A]/90 via-[#33263A]/45 to-transparent", banner: "border-black/10", kicker: "text-[#E8D4A8]", lead: "text-white/80",
  },
  night: {
    light: false, sideDark: true, root: "bg-[#120d17] text-white", side: "border-white/10 bg-[#120d17]/95 text-white", brand: "text-[#E8D4A8]", sub: "text-white/50", back: "border-white/15 text-white/80 hover:bg-white/10",
    on: "bg-[#B08D57]/25 text-[#F3E3BE]", off: "text-white/70 hover:bg-white/5", chipOn: "bg-[#B08D57]/40 text-[#F3E3BE]", chipOff: "bg-white/[0.07] text-[#E8D4A8]",
    card: "border-white/10 bg-white/[0.03] hover:border-[#B08D57]/60", cardIcon: "bg-white/[0.07] text-[#E8D4A8]", head: "bg-white/[0.07] text-[#E8D4A8]",
    fade: "from-[#120d17]/90 via-[#120d17]/40 to-transparent", banner: "border-white/10", kicker: "text-[#E8D4A8]", lead: "text-white/70",
  },
};
const themeAttr = (dark: boolean) => (dark ? { "data-theme": "dark" } : { "data-hov-light": "" });

const T = {
  en: {
    names: { vchat: "Venus AI Chat", vault: "Private vault", home: "Overview", chat: "Chat", images: "Image studio", arliai: "ArliAI Image Studio", library: "Library", prompts: "Prompts", control: "Switches · Venus + AI", models: "All models", costs: "Costs and use", issues: "Problems and stalls", app: "App AI (Mini)", settings: "Settings", guide: "Guide" },
    help: { vchat: "The complete chatbot: every model by service, assistants, projects, commands, attachments, images.", vault: "Your private images: password protected, seen only by you.", home: "", chat: "Talk with any model: the agent reads the shop, photos, uncensored chats, image from a reply.", images: "Create and edit images with every model of NanoGPT, ArliAI and the free services.", arliai: "Unlimited ArliAI images: every SD.Next option, retouch with a mask, upscale, queue, presets.", library: "Uploaded, created and edited images by category, albums, favourites; use them anywhere.", prompts: "Prompt archive: text, model, settings, references, results, versions, tags, collections.", control: "Switch AI on or off everywhere; Venus + AI or Pure AI for every place.", models: "Every model of every service, read live, with its card.", costs: "Real cost, hypothetical cost, tokens, subscriptions.", issues: "Reports and AI jobs stuck, retrying or failed: terminal, models tried, retry, refund.", app: "The AI of the HOV APP scanners: tools, limits, lab and log.", settings: "Models of each task, house style, tools of the agent.", guide: "How it works, costs, Gemini, free keys, ideas." },
    look: "Look and entrance of the Studio", lookLead: "Choose the skin of AI Venus Studio and whether the Studio password is asked at the entrance. It is the same for the whole team.", skins: { ivory: "Ivory (light)", duo: "Plum and ivory (medium)", night: "Night (dark)" }, skinsH: { ivory: "Light and clean, like the site.", duo: "Dark side bar, light pages.", night: "The first dark look." }, gate: "Ask the Studio password at the entrance", gateH: "Asked once per browser session to every admin. The password is changed in Private vault › Vault settings.", reset: "Back to default", saved: "Saved", menu: "Sections", sub: "The AI studio of House of Venus", back: "Back to the dashboard", open: "Open", private: "Private: only for the team. Nothing here is shown on the site.",
  },
  it: {
    names: { vchat: "Venus AI Chat", vault: "Cartella privata", home: "Panoramica", chat: "Chat", images: "Studio immagini", arliai: "ArliAI Image Studio", library: "Libreria", prompts: "Prompt", control: "Interruttori · Venus + IA", models: "Tutti i modelli", costs: "Costi e consumi", issues: "Problemi e stalli", app: "IA dell'app (Mini)", settings: "Impostazioni", guide: "Guida" },
    help: { vchat: "Il chatbot completo: tutti i modelli per servizio, assistenti, progetti, comandi, allegati, immagini.", vault: "Le tue immagini private: protette da password, le vedi solo tu.", home: "", chat: "Parla con qualsiasi modello: l'agente legge il negozio, foto, chat senza filtri, immagine da una risposta.", images: "Crea e modifica immagini con tutti i modelli di NanoGPT, ArliAI e dei servizi gratuiti.", arliai: "Immagini ArliAI illimitate: tutte le opzioni SD.Next, ritocco con maschera, ingrandimento, coda, preset.", library: "Immagini caricate, create e modificate per categoria, album, preferite; usale ovunque.", prompts: "Archivio dei prompt: testo, modello, impostazioni, riferimenti, risultati, versioni, etichette, raccolte.", control: "Accendi o spegni l'IA ovunque; Venus + IA o IA pura per ogni parte.", models: "Tutti i modelli di tutti i servizi, letti dal vivo, con la loro scheda.", costs: "Costo reale, costo ipotetico, token, abbonamenti.", issues: "Report e lavori IA bloccati, in nuovo tentativo o falliti: terminale, modelli provati, rielabora, rimborso.", app: "L'IA degli scanner della HOV APP: strumenti, limiti, laboratorio e registro.", settings: "Modelli di ogni compito, stile di House of Venus, strumenti dell'agente.", guide: "Come funziona, costi, Gemini, chiavi gratuite, idee." },
    look: "Aspetto e ingresso dello Studio", lookLead: "Scegli la skin di AI Venus Studio e se chiedere la password dello Studio all'ingresso. Vale per tutto il team.", skins: { ivory: "Avorio (chiara)", duo: "Prugna e avorio (media)", night: "Notte (scura)" }, skinsH: { ivory: "Chiara e pulita, come il sito.", duo: "Barra laterale scura, pagine chiare.", night: "Il primo aspetto scuro." }, gate: "Chiedi la password dello Studio all'ingresso", gateH: "Chiesta una volta per sessione del browser a ogni admin. La password si cambia in Cartella privata › Impostazioni della cartella.", reset: "Torna al predefinito", saved: "Salvato", menu: "Sezioni", sub: "Lo studio dell'IA di House of Venus", back: "Torna alla dashboard", open: "Apri", private: "Privato: solo per il team. Niente di qui appare sul sito.",
  },
  pl: {
    names: { vchat: "Venus AI Chat", vault: "Prywatny sejf", home: "Przegląd", chat: "Czat", images: "Studio obrazów", arliai: "ArliAI Image Studio", library: "Biblioteka", prompts: "Opisy", control: "Przełączniki · Venus + AI", models: "Wszystkie modele", costs: "Koszty i zużycie", issues: "Problemy i zastoje", app: "AI aplikacji (Mini)", settings: "Ustawienia", guide: "Poradnik" },
    help: { vchat: "Pełny chatbot: wszystkie modele według usług, asystenci, projekty, komendy, załączniki, obrazy.", vault: "Twoje prywatne obrazy: chronione hasłem, widzisz je tylko Ty.", home: "", chat: "Rozmawiaj z dowolnym modelem: agent czyta sklep, zdjęcia, czaty bez cenzury, obraz z odpowiedzi.", images: "Twórz i edytuj obrazy wszystkimi modelami NanoGPT, ArliAI i darmowych usług.", arliai: "Nielimitowane obrazy ArliAI: wszystkie opcje SD.Next, retusz maską, powiększanie, kolejka, presety.", library: "Przesłane, utworzone i edytowane obrazy według kategorii, albumy, ulubione; używaj ich wszędzie.", prompts: "Archiwum opisów: tekst, model, ustawienia, odniesienia, wyniki, wersje, tagi, kolekcje.", control: "Włączaj i wyłączaj AI wszędzie; Venus + AI lub czyste AI dla każdego miejsca.", models: "Każdy model każdego dostawcy, czytany na żywo, z kartą.", costs: "Koszt rzeczywisty, hipotetyczny, tokeny, subskrypcje.", issues: "Raporty i zadania AI zatrzymane, ponawiane lub nieudane: terminal, modele, ponowienie, zwrot.", app: "AI skanerów HOV APP: narzędzia, limity, laboratorium i dziennik.", settings: "Modele każdego zadania, styl House of Venus, narzędzia agenta.", guide: "Jak to działa, koszty, Gemini, darmowe klucze, pomysły." },
    look: "Wygląd i wejście do Studia", lookLead: "Wybierz skórkę AI Venus Studio i czy przy wejściu pytać o hasło Studia. Dotyczy całego zespołu.", skins: { ivory: "Kość słoniowa (jasna)", duo: "Śliwka i kość słoniowa (średnia)", night: "Noc (ciemna)" }, skinsH: { ivory: "Jasna i czysta, jak strona.", duo: "Ciemny pasek boczny, jasne strony.", night: "Pierwszy ciemny wygląd." }, gate: "Pytaj o hasło Studia przy wejściu", gateH: "Raz na sesję przeglądarki, każdego admina. Hasło zmienisz w Prywatny sejf › Ustawienia sejfu.", reset: "Przywróć domyślne", saved: "Zapisano", menu: "Sekcje", sub: "Studio AI House of Venus", back: "Wróć do panelu", open: "Otwórz", private: "Prywatne: tylko dla zespołu. Nic stąd nie jest widoczne na stronie.",
  },
};

export function AiVenusStudio({ ai, vision, calls, start }: { ai: AiSettings; vision: VisionSettings; calls: AiCall[]; start?: string }) {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  useEffect(() => { setBill({ off: ai.off, subs: ai.subs }); }, [ai.off, ai.subs]);
  const [look, setLook] = useState<AiStudioLook>(ai.studio ?? AI_STUDIO_DEFAULT);
  const [s, setS] = useState<S>((SECTIONS as readonly string[]).includes(start ?? "") ? (start as S) : "home");
  const [seed, setSeed] = useState<string | undefined>();
  const [chatSeed, setChatSeed] = useState<string | undefined>();
  const [refUrl, setRefUrl] = useState<string | undefined>();
  const vault = useVault();
  const go = (x: S) => { setS(x); window.scrollTo({ top: 0 }); const u = new URL(window.location.href); u.searchParams.set("s", x); window.history.replaceState(null, "", u); };
  const k = SKIN[look.skin] ?? SKIN.ivory;
  // The private vault is listed only for its owners.
  const list = SECTIONS.filter((x) => x !== "vault" || vault.owner);
  const banner = k.light && !k.sideDark ? "banner-light" : "banner";
  const wide = s === "vchat";

  return (
    <StudioGate on={look.gate}>
      <div className={`min-h-dvh ${k.root}`} style={{ colorScheme: k.light ? "light" : "dark" }}>
        <div {...themeAttr(!k.light)} className="contents">
          <ModelCardHost />
          <MediaPickerHost />
          <PromptPickerHost />
          <VaultHost />
        </div>
        <div className="lg:flex">
          <aside {...themeAttr(k.sideDark)} className={`sticky top-0 z-40 border-b backdrop-blur lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0 ${k.side}`}>
            <div className="flex items-center justify-between gap-2 px-4 py-3 lg:block lg:px-5 lg:pt-6 lg:pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${k.chipOff}`}><Icon name="venus" size={20} /></span>
                <div className="min-w-0">
                  <p className={`truncate font-display text-xl leading-tight ${k.brand}`}>AI Venus Studio</p>
                  <p className={`hidden truncate text-[11px] lg:block ${k.sub}`}>{t.sub}</p>
                </div>
              </div>
              <Link href="/admin" className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] whitespace-nowrap lg:mt-4 ${k.back}`}><Icon name="back" size={14} />{t.back}</Link>
            </div>
            <nav aria-label={t.menu} className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
              {list.map((x) => (
                <button key={x} type="button" onClick={() => go(x)} aria-current={s === x ? "page" : undefined} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13px] whitespace-nowrap transition lg:w-full ${s === x ? k.on : k.off}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${s === x ? k.chipOn : k.chipOff}`}><Icon name={ICON[x]} size={17} /></span>
                  <span className="min-w-0 truncate">{t.names[x]}</span>
                </button>
              ))}
            </nav>
          </aside>

          <main {...themeAttr(!k.light)} className={`hov-ticks min-w-0 flex-1 px-4 py-5 sm:px-6 lg:py-8 ${wide ? "lg:px-6" : "lg:px-10"}`}>
            {s === "home" ? (
              <>
                <div className={`relative overflow-hidden rounded-2xl border ${k.banner}`}>
                  <img src={`/aistudio/${banner}.webp`} srcSet={`/aistudio/${banner}-sm.webp 792w, /aistudio/${banner}.webp 1584w`} sizes="(max-width: 900px) 100vw, 1100px" alt="" className="h-48 w-full object-cover sm:h-64 lg:h-72" />
                  <div className={`absolute inset-0 bg-gradient-to-r ${k.fade}`} />
                  <div className={`absolute inset-0 flex flex-col justify-end p-5 sm:p-8 ${k.light && !k.sideDark ? "text-[#17151A]" : "text-white"}`}>
                    <p className={`text-[10px] tracking-[0.22em] uppercase ${k.kicker}`}>House of Venus</p>
                    <h1 className="mt-1 font-display text-3xl leading-tight sm:text-5xl">AI Venus Studio</h1>
                    <p className={`mt-2 flex max-w-md items-start gap-1.5 text-xs sm:text-sm ${k.lead}`}><Icon name="shield" size={15} className="mt-0.5" />{t.private}</p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                  {list.filter((x) => x !== "home").map((x) => (
                    <button key={x} type="button" onClick={() => go(x)} className={`group flex min-w-0 flex-col items-start gap-2 rounded-2xl border p-3 text-left transition sm:p-4 ${k.card}`}>
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl transition group-hover:scale-105 ${k.cardIcon}`}><Icon name={ICON[x]} size={22} /></span>
                      <span className="text-sm font-medium break-words">{t.names[x]}</span>
                      <span className="text-[11px] leading-snug break-words opacity-60">{t.help[x]}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-8"><AiSwitches ai={ai} vision={vision} /></div>
                <div className="mt-8 rounded-2xl border border-black/10 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]"><AiProvidersList /></div>
              </>
            ) : (
              <>
                <header className="mb-5 flex items-center gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${k.head}`}><Icon name={ICON[s]} size={22} /></span>
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl leading-tight sm:text-3xl">{t.names[s]}</h1>
                    <p className="text-xs opacity-60">{t.help[s]}</p>
                  </div>
                </header>
                <div className="min-w-0">
                  {s === "chat" && <AiChat settings={ai} seed={chatSeed} onMakeImage={(p) => { setSeed(p); go("images"); }} />}
                  {s === "vchat" && <VenusChat ai={ai} onMakeImage={(p) => { setSeed(p); go("images"); }} />}
                  {s === "images" && <ImageStudio ai={ai} seed={seed} refUrl={refUrl} />}
                  {s === "arliai" && <ArliAiStudio ai={ai} seed={seed} />}
                  {s === "library" && <MediaLibrary source="studio" onReuse={(p) => { setSeed(p); go("images"); }} onRef={(img) => { setRefUrl(img.url); go("images"); }} />}
                  {s === "vault" && <VaultSection />}
                  {s === "prompts" && <PromptVault onUse={(p) => { if (p.kind === "image" || p.kind === "video") { setSeed(p.prompt); if (p.refs?.[0]) setRefUrl(p.refs[0].url); go("images"); } else { setChatSeed(p.prompt); go("chat"); } }} />}
                  {s === "control" && <div className="space-y-5"><AiSwitches ai={ai} vision={vision} /><ProviderSwitches ai={ai} /><BrainSettings ai={ai} /></div>}
                  {s === "models" && <ModelsExplorer />}
                  {s === "costs" && <AiCosts ai={ai} />}
                  {s === "issues" && <GenProblems g={GEN_DEFAULT} />}
                  {s === "app" && <AiManager initial={vision} aiInitial={ai} calls={calls} />}
                  {s === "settings" && <div className="space-y-5"><StudioLook ai={ai} look={look} onChange={setLook} t={t} /><AiTextSettings initial={ai} /></div>}
                  {s === "guide" && <StudioGuide />}
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </StudioGate>
  );
}

/** Skin of the Studio and the entrance password switch (saved in site_settings ai.studio, for the whole team). */
function StudioLook({ ai, look, onChange, t }: { ai: AiSettings; look: AiStudioLook; onChange: (l: AiStudioLook) => void; t: (typeof T)["en"] }) {
  const [msg, setMsg] = useState("");
  const save = async (next: AiStudioLook) => {
    onChange(next);
    const r = await saveAi({ studio: next }, ai);
    setMsg(r.ok ? t.saved : "✗");
    window.setTimeout(() => setMsg(""), 2500);
  };
  const SW: Record<StudioSkin, [string, string, string]> = { ivory: ["#FBF8F3", "#F7F3EC", "#B08D57"], duo: ["#33263A", "#F4EFE7", "#B08D57"], night: ["#120d17", "#1c1424", "#E8D4A8"] };
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <h3 className="flex items-center gap-2 font-display text-xl"><Icon name="sun" className="text-[#B08D57]" />{t.look}</h3>
      <p className="mt-1 text-xs leading-relaxed opacity-65">{t.lookLead}</p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STUDIO_SKINS.map((x) => (
          <button key={x} type="button" aria-pressed={look.skin === x} onClick={() => void save({ ...look, skin: x })} className={`min-w-0 rounded-xl border p-3 text-left transition ${look.skin === x ? "border-[#B08D57] ring-2 ring-[#B08D57]/30" : "border-black/10 hover:border-black/30 dark:border-white/15 dark:hover:border-white/40"}`}>
            <span className="flex h-16 overflow-hidden rounded-lg border border-black/10 dark:border-white/15" aria-hidden>
              <span className="flex w-1/4 flex-col gap-1 p-1.5" style={{ background: SW[x][0] }}><i className="h-1.5 rounded-full" style={{ background: SW[x][2] }} /><i className="h-1.5 rounded-full opacity-40" style={{ background: SW[x][2] }} /><i className="h-1.5 rounded-full opacity-40" style={{ background: SW[x][2] }} /></span>
              <span className="flex flex-1 flex-col gap-1 p-1.5" style={{ background: SW[x][1] }}><i className="h-4 rounded" style={{ background: SW[x][2], opacity: 0.55 }} /><i className="h-1.5 w-2/3 rounded-full bg-gray-400/50" /><i className="h-1.5 w-1/2 rounded-full bg-gray-400/50" /></span>
            </span>
            <span className="mt-2 flex items-center gap-1.5 text-sm font-medium break-words">{look.skin === x && <Icon name="check" size={15} className="text-[#B08D57]" />}{t.skins[x]}</span>
            <span className="block text-[11px] leading-snug break-words opacity-60">{t.skinsH[x]}</span>
          </button>
        ))}
      </div>
      <button type="button" role="switch" aria-checked={look.gate} onClick={() => void save({ ...look, gate: !look.gate })} className={`mt-4 flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition ${look.gate ? "border-emerald-500/40 bg-emerald-500/[0.06]" : "border-black/10 dark:border-white/15"}`}>
        <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${look.gate ? "bg-emerald-600" : "bg-black/20 dark:bg-white/20"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${look.gate ? "left-[22px]" : "left-0.5"}`} /></span>
        <span className="min-w-0"><span className="flex items-center gap-1.5 text-sm font-medium break-words"><Icon name="shield" size={15} />{t.gate}</span><span className="block text-[11px] leading-snug break-words opacity-60">{t.gateH}</span></span>
      </button>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
        <button type="button" onClick={() => void save(AI_STUDIO_DEFAULT)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 px-4 dark:border-white/20"><Icon name="refresh" size={14} />{t.reset}</button>
        {msg && <span className="text-emerald-600 dark:text-emerald-300">{msg}</span>}
      </div>
    </section>
  );
}
