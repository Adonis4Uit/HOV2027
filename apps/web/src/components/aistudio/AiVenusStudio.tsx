"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * AI Venus Studio — the big AI dashboard of the team, full screen and apart from the admin (route /aistudio).
 * Sections: overview, chat, images, library, prompts, models, switches/Venus + AI,, costs, app AI (AI Venus Mini inside), settings, guide.
 * Icons and banner made with Higgsfield (public/aistudio/*). Every model name opens its card (ModelCardHost).
 */
import { useEffect, useState } from "react";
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
import { AiSwitches, BrainSettings, ProviderSwitches } from "./AiControl";
import { ArliAiStudio } from "./ArliAiStudio";
import { ImageStudio } from "./ImageStudio";
import { MediaLibrary, MediaPickerHost } from "./MediaLibrary";
import { PromptPickerHost, PromptVault } from "./PromptVault";
import { StudioGuide } from "./StudioGuide";

const SECTIONS = ["home", "chat", "images", "arliai", "library", "prompts", "models", "costs", "control", "app", "settings", "guide"] as const;
type S = (typeof SECTIONS)[number];
const ICON: Record<S, string> = { home: "magic", chat: "chat", images: "imgstudio", arliai: "arliai", library: "library", prompts: "prompts", models: "models", costs: "costs", control: "keys", app: "gallery", settings: "settings", guide: "guide" };

const T = {
  en: {
    names: { home: "Overview", chat: "Chat", images: "Image studio", arliai: "ArliAI Image Studio", library: "Library", prompts: "Prompts", control: "Switches · Venus + AI", models: "All models", costs: "Costs and use", app: "App AI (Mini)", settings: "Settings", guide: "Guide" },
    help: { home: "", chat: "Talk with any model: the agent reads the shop, photos, uncensored chats, image from a reply.", images: "Create and edit images with every model of NanoGPT, ArliAI and the free services.", arliai: "Unlimited ArliAI images: every SD.Next option, retouch with a mask, upscale, queue, presets.", library: "Uploaded, created and edited images by category, albums, favourites; use them anywhere.", prompts: "Prompt archive: text, model, settings, references, results, versions, tags, collections.", control: "Switch AI on or off everywhere; Venus + AI or Pure AI for every place.", models: "Every model of every service, read live, with its card.", costs: "Real cost, hypothetical cost, tokens, subscriptions.", app: "The AI of the HOV APP scanners: tools, limits, lab and log.", settings: "Models of each task, house style, tools of the agent.", guide: "How it works, costs, Gemini, free keys, ideas." },
    sub: "The AI studio of House of Venus", back: "Back to the dashboard", open: "Open", private: "Private: only for the team. Nothing here is shown on the site.",
  },
  it: {
    names: { home: "Panoramica", chat: "Chat", images: "Studio immagini", arliai: "ArliAI Image Studio", library: "Libreria", prompts: "Prompt", control: "Interruttori · Venus + IA", models: "Tutti i modelli", costs: "Costi e consumi", app: "IA dell'app (Mini)", settings: "Impostazioni", guide: "Guida" },
    help: { home: "", chat: "Parla con qualsiasi modello: l'agente legge il negozio, foto, chat senza filtri, immagine da una risposta.", images: "Crea e modifica immagini con tutti i modelli di NanoGPT, ArliAI e dei servizi gratuiti.", arliai: "Immagini ArliAI illimitate: tutte le opzioni SD.Next, ritocco con maschera, ingrandimento, coda, preset.", library: "Immagini caricate, create e modificate per categoria, album, preferite; usale ovunque.", prompts: "Archivio dei prompt: testo, modello, impostazioni, riferimenti, risultati, versioni, etichette, raccolte.", control: "Accendi o spegni l'IA ovunque; Venus + IA o IA pura per ogni parte.", models: "Tutti i modelli di tutti i servizi, letti dal vivo, con la loro scheda.", costs: "Costo reale, costo ipotetico, token, abbonamenti.", app: "L'IA degli scanner della HOV APP: strumenti, limiti, laboratorio e registro.", settings: "Modelli di ogni compito, stile della casa, strumenti dell'agente.", guide: "Come funziona, costi, Gemini, chiavi gratuite, idee." },
    sub: "Lo studio dell'IA di House of Venus", back: "Torna alla dashboard", open: "Apri", private: "Privato: solo per il team. Niente di qui appare sul sito.",
  },
  pl: {
    names: { home: "Przegląd", chat: "Czat", images: "Studio obrazów", arliai: "ArliAI Image Studio", library: "Biblioteka", prompts: "Opisy", control: "Przełączniki · Venus + AI", models: "Wszystkie modele", costs: "Koszty i zużycie", app: "AI aplikacji (Mini)", settings: "Ustawienia", guide: "Poradnik" },
    help: { home: "", chat: "Rozmawiaj z dowolnym modelem: agent czyta sklep, zdjęcia, czaty bez cenzury, obraz z odpowiedzi.", images: "Twórz i edytuj obrazy wszystkimi modelami NanoGPT, ArliAI i darmowych usług.", arliai: "Nielimitowane obrazy ArliAI: wszystkie opcje SD.Next, retusz maską, powiększanie, kolejka, presety.", library: "Przesłane, utworzone i edytowane obrazy według kategorii, albumy, ulubione; używaj ich wszędzie.", prompts: "Archiwum opisów: tekst, model, ustawienia, odniesienia, wyniki, wersje, tagi, kolekcje.", control: "Włączaj i wyłączaj AI wszędzie; Venus + AI lub czyste AI dla każdego miejsca.", models: "Każdy model każdego dostawcy, czytany na żywo, z kartą.", costs: "Koszt rzeczywisty, hipotetyczny, tokeny, subskrypcje.", app: "AI skanerów HOV APP: narzędzia, limity, laboratorium i dziennik.", settings: "Modele każdego zadania, styl domu, narzędzia agenta.", guide: "Jak to działa, koszty, Gemini, darmowe klucze, pomysły." },
    sub: "Studio AI House of Venus", back: "Wróć do panelu", open: "Otwórz", private: "Prywatne: tylko dla zespołu. Nic stąd nie jest widoczne na stronie.",
  },
};

export function AiVenusStudio({ ai, vision, calls, start }: { ai: AiSettings; vision: VisionSettings; calls: AiCall[]; start?: string }) {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  useEffect(() => { setBill({ off: ai.off, subs: ai.subs }); }, [ai.off, ai.subs]);
  const [s, setS] = useState<S>((SECTIONS as readonly string[]).includes(start ?? "") ? (start as S) : "home");
  const [seed, setSeed] = useState<string | undefined>();
  const [chatSeed, setChatSeed] = useState<string | undefined>();
  const [refUrl, setRefUrl] = useState<string | undefined>();
  const go = (x: S) => { setS(x); window.scrollTo({ top: 0 }); const u = new URL(window.location.href); u.searchParams.set("s", x); window.history.replaceState(null, "", u); };

  return (
    <div data-theme="dark" className="min-h-dvh bg-[#120d17] text-white [color-scheme:dark]">
      <ModelCardHost />
      <MediaPickerHost />
      <PromptPickerHost />
      <div className="lg:flex">
        <aside className="sticky top-0 z-40 border-b border-white/10 bg-[#120d17]/95 backdrop-blur lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between gap-2 px-4 py-3 lg:block lg:px-5 lg:py-6">
            <div className="min-w-0">
              <p className="font-display text-xl leading-tight text-[#E8D4A8]">AI Venus Studio</p>
              <p className="hidden text-[11px] text-white/50 lg:block">{t.sub}</p>
            </div>
            <Link href="/admin" className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-[11px] whitespace-nowrap lg:mt-4 lg:inline-block">← {t.back}</Link>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3">
            {SECTIONS.map((x) => (
              <button key={x} type="button" onClick={() => go(x)} className={`flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm whitespace-nowrap transition lg:w-full ${s === x ? "bg-[#B08D57]/25 text-[#F3E3BE]" : "text-white/70 hover:bg-white/5"}`}>
                <img src={`/aistudio/${ICON[x]}.webp`} alt="" className="h-7 w-7 shrink-0 rounded-md" />
                <span>{t.names[x]}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
          {s === "home" ? (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-white/10">
                <img src="/aistudio/banner.webp" srcSet="/aistudio/banner-sm.webp 792w, /aistudio/banner.webp 1584w" sizes="(max-width: 900px) 100vw, 1100px" alt="" className="h-48 w-full object-cover sm:h-64 lg:h-72" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#120d17]/90 via-[#120d17]/40 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8">
                  <p className="text-[10px] tracking-[0.22em] text-[#E8D4A8] uppercase">House of Venus</p>
                  <h1 className="mt-1 font-display text-3xl leading-tight sm:text-5xl">AI Venus Studio</h1>
                  <p className="mt-2 max-w-md text-xs text-white/70 sm:text-sm">{t.private}</p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {SECTIONS.filter((x) => x !== "home").map((x) => (
                  <button key={x} type="button" onClick={() => go(x)} className="group flex min-w-0 flex-col items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-[#B08D57]/60 sm:p-4">
                    <img src={`/aistudio/${ICON[x]}.webp`} alt="" className="h-11 w-11 rounded-lg transition group-hover:scale-105 sm:h-14 sm:w-14" />
                    <span className="text-sm font-medium break-words">{t.names[x]}</span>
                    <span className="text-[11px] leading-snug break-words text-white/55">{t.help[x]}</span>
                  </button>
                ))}
              </div>
              <div className="mt-8"><AiSwitches ai={ai} vision={vision} /></div>
              <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"><AiProvidersList /></div>
            </>
          ) : (
            <>
              <header className="mb-5 flex items-center gap-3">
                <img src={`/aistudio/${ICON[s]}.webp`} alt="" className="h-11 w-11 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <h1 className="font-display text-2xl leading-tight sm:text-3xl">{t.names[s]}</h1>
                  <p className="text-xs text-white/55">{t.help[s]}</p>
                </div>
              </header>
              <div className="min-w-0">
                {s === "chat" && <AiChat settings={ai} seed={chatSeed} onMakeImage={(p) => { setSeed(p); go("images"); }} />}
                {s === "images" && <ImageStudio ai={ai} seed={seed} refUrl={refUrl} />}
                {s === "arliai" && <ArliAiStudio ai={ai} seed={seed} />}
                {s === "library" && <MediaLibrary source="studio" onReuse={(p) => { setSeed(p); go("images"); }} onRef={(img) => { setRefUrl(img.url); go("images"); }} />}
                {s === "prompts" && <PromptVault onUse={(p) => { if (p.kind === "image" || p.kind === "video") { setSeed(p.prompt); if (p.refs?.[0]) setRefUrl(p.refs[0].url); go("images"); } else { setChatSeed(p.prompt); go("chat"); } }} />}
                {s === "control" && <div className="space-y-5"><AiSwitches ai={ai} vision={vision} /><ProviderSwitches ai={ai} /><BrainSettings ai={ai} /></div>}
                {s === "models" && <ModelsExplorer />}
                {s === "costs" && <AiCosts ai={ai} />}
                {s === "app" && <AiManager initial={vision} aiInitial={ai} calls={calls} />}
                {s === "settings" && <AiTextSettings initial={ai} />}
                {s === "guide" && <StudioGuide />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
