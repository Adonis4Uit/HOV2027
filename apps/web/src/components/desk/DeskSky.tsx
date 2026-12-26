"use client";
/** The sky of today in one line, on the cover of the astrologer's panel: Moon, its phase and who is retrograde. Computed in the browser. */
import { useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

const NAMES = {
  pl: ["Baran", "Byk", "Bliźnięta", "Rak", "Lew", "Panna", "Waga", "Skorpion", "Strzelec", "Koziorożec", "Wodnik", "Ryby"],
  en: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"],
  it: ["Ariete", "Toro", "Gemelli", "Cancro", "Leone", "Vergine", "Bilancia", "Scorpione", "Sagittario", "Capricorno", "Acquario", "Pesci"],
};
const T = {
  pl: { moon: "Księżyc: {s}, {p}", retro: "Retrogradacja: {l}", none: "Żadna z siedmiu klasycznych planet nie jest w retrogradacji", ph: ["nów", "przybywa", "pierwsza kwadra", "przybywa", "pełnia", "ubywa", "ostatnia kwadra", "ubywa"], b: { Mercury: "Merkury", Venus: "Wenus", Mars: "Mars", Jupiter: "Jowisz", Saturn: "Saturn" } },
  en: { moon: "Moon in {s}, {p}", retro: "Retrograde: {l}", none: "None of the seven classical planets is retrograde", ph: ["new", "waxing", "first quarter", "waxing", "full", "waning", "last quarter", "waning"], b: { Mercury: "Mercury", Venus: "Venus", Mars: "Mars", Jupiter: "Jupiter", Saturn: "Saturn" } },
  it: { moon: "Luna in {s}, {p}", retro: "Retrogradi: {l}", none: "Nessuno dei sette pianeti classici è retrogrado", ph: ["nuova", "crescente", "primo quarto", "crescente", "piena", "calante", "ultimo quarto", "calante"], b: { Mercury: "Mercurio", Venus: "Venere", Mars: "Marte", Jupiter: "Giove", Saturn: "Saturno" } },
};
export function DeskSky({ lang }: { lang: "pl" | "en" | "it" }) {
  const t = T[lang], [line, setLine] = useState<[string, string] | null>(null);
  useEffect(() => { let off = false; void import("@/lib/sky").then(({ skyNow }) => {
    const s = skyNow(), m = s.planets.find((p) => p.body === "Moon")!, back = s.planets.filter((p) => p.retro && p.body in t.b).map((p) => t.b[p.body as keyof typeof t.b]);
    if (!off) setLine([t.moon.replace("{s}", NAMES[lang][SIGNS.indexOf(m.sign as Sign)]!).replace("{p}", t.ph[s.moon.step]!), back.length ? t.retro.replace("{l}", back.join(", ")) : t.none]);
  }); return () => { off = true; }; }, [lang, t]);
  return <p className="mt-5 min-h-12 text-[16.5px] leading-snug text-[#E8C27A]">{line && <span className="hov-two-in block">{line[0]}<br />{line[1]}</span>}</p>;
}
