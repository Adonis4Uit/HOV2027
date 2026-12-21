import { eclipticLongitude, toZodiac } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

/** One of the 24 style icons (idea 21, 22/12): texts in messages Icons.list, Sun and Venus computed from the birth date. */
export type StyleIcon = { k: string; name: string; date: string; role: string; style: string; sun: Sign; venus: Sign };

export function styleIcons(list: Record<string, { name: string; date: string; role: string; style: string }>): StyleIcon[] {
  return Object.entries(list)
    .map(([k, v]) => {
      const d = new Date(`${v.date}T12:00:00Z`);
      return { k, ...v, sun: toZodiac(eclipticLongitude("Sun", d)).sign as Sign, venus: toZodiac(eclipticLongitude("Venus", d)).sign as Sign };
    })
    .sort((a, b) => SIGNS.indexOf(a.venus) - SIGNS.indexOf(b.venus) || a.date.localeCompare(b.date));
}
