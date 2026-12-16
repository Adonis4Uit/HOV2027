/** Looks of the fan menu (Admin › Menus › Fan menu): ten sphere sets and ten trigger buttons, all overridable. */
export type SphereSet = { id: string; name: string; bg: string; ring: string; icon: string; shadow: string; shape: "circle" | "square" | "diamond"; /** A picture (Higgsfield charm) instead of a drawn body. */ img?: string };
export const SPHERE_SETS: SphereSet[] = [
  { id: "gold", name: "Gold orb", bg: "radial-gradient(circle at 32% 28%,#F3E3BC,#C9A46A 40%,#6E2340 100%)", ring: "rgba(255,255,255,.25)", icon: "#0C0B0D", shadow: "0 10px 24px -8px rgba(110,35,64,.7)", shape: "circle" },
  { id: "noir", name: "Noir", bg: "radial-gradient(circle at 30% 25%,#3A3540,#0C0B0D 70%)", ring: "rgba(201,164,106,.5)", icon: "#C9A46A", shadow: "0 10px 24px -8px rgba(0,0,0,.8)", shape: "circle" },
  { id: "ivory", name: "Ivory", bg: "radial-gradient(circle at 30% 25%,#FFFFFF,#EDE4D3 70%)", ring: "rgba(168,131,79,.45)", icon: "#17151A", shadow: "0 10px 24px -10px rgba(0,0,0,.35)", shape: "circle" },
  { id: "plum", name: "Plum velvet", bg: "radial-gradient(circle at 30% 25%,#B56A8B,#5E2340 60%,#2A0E1C)", ring: "rgba(243,227,188,.35)", icon: "#F3E3BC", shadow: "0 10px 24px -8px rgba(94,35,64,.8)", shape: "circle" },
  { id: "glass", name: "Glass", bg: "linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.15))", ring: "rgba(255,255,255,.6)", icon: "#17151A", shadow: "0 10px 30px -10px rgba(0,0,0,.35)", shape: "circle" },
  { id: "outline", name: "Outline", bg: "rgba(12,11,13,.55)", ring: "#C9A46A", icon: "#F3E3BC", shadow: "0 8px 20px -10px rgba(0,0,0,.6)", shape: "circle" },
  { id: "rosegold", name: "Rose gold", bg: "radial-gradient(circle at 32% 28%,#FFE2D8,#E3A999 45%,#8C3F4E)", ring: "rgba(255,255,255,.3)", icon: "#2A1418", shadow: "0 10px 24px -8px rgba(140,63,78,.7)", shape: "circle" },
  { id: "emerald", name: "Emerald", bg: "radial-gradient(circle at 30% 25%,#9EE2B8,#1F6B4A 55%,#062014)", ring: "rgba(212,178,106,.45)", icon: "#F1E6C8", shadow: "0 10px 24px -8px rgba(31,107,74,.7)", shape: "circle" },
  { id: "tile", name: "Gold tiles", bg: "linear-gradient(135deg,#F3E3BC,#C9A46A)", ring: "rgba(255,255,255,.4)", icon: "#1E140A", shadow: "0 10px 24px -10px rgba(0,0,0,.45)", shape: "square" },
  { id: "jewel", name: "Jewels", bg: "linear-gradient(135deg,#F3E3BC,#C9A46A 50%,#6E2340)", ring: "rgba(255,255,255,.35)", icon: "#0C0B0D", shadow: "0 10px 24px -8px rgba(110,35,64,.6)", shape: "diamond" },
];

export type TriggerAnim = "pulse" | "spin" | "breathe" | "orbit" | "glow" | "none";
export type Trigger = { id: string; name: string; bg: string; fg: string; ring: string; shape: "circle" | "square" | "diamond" | "hex"; anim: TriggerAnim; icon: string; img?: string };
export const TRIGGERS: Trigger[] = [
  { id: "venus", name: "Venus noir", bg: "#0C0B0D", fg: "#C9A46A", ring: "rgba(201,164,106,.4)", shape: "circle", anim: "pulse", icon: "♀" },
  { id: "sun", name: "Gold sun", bg: "radial-gradient(circle at 32% 28%,#FFF1C9,#C9A46A 55%,#8A6A33)", fg: "#1E140A", ring: "rgba(255,241,201,.6)", shape: "circle", anim: "glow", icon: "star" },
  { id: "moon", name: "Moon", bg: "radial-gradient(circle at 30% 30%,#F4F1EA,#BDB7AB 70%)", fg: "#17151A", ring: "rgba(255,255,255,.5)", shape: "circle", anim: "breathe", icon: "moon" },
  { id: "plum", name: "Plum", bg: "radial-gradient(circle at 30% 25%,#B56A8B,#5E2340 70%)", fg: "#F3E3BC", ring: "rgba(243,227,188,.35)", shape: "circle", anim: "spin", icon: "♀" },
  { id: "ivory", name: "Ivory", bg: "#F4EFE6", fg: "#17151A", ring: "rgba(23,21,26,.25)", shape: "circle", anim: "pulse", icon: "menu" },
  { id: "deco", name: "Art déco", bg: "linear-gradient(135deg,#17151A,#3A3540)", fg: "#E3C98F", ring: "rgba(227,201,143,.55)", shape: "diamond", anim: "spin", icon: "star" },
  { id: "hex", name: "Hexagon", bg: "linear-gradient(135deg,#C9A46A,#6E2340)", fg: "#FFF6E3", ring: "rgba(255,255,255,.35)", shape: "hex", anim: "breathe", icon: "♀" },
  { id: "tile", name: "Gold tile", bg: "linear-gradient(135deg,#F3E3BC,#C9A46A)", fg: "#1E140A", ring: "rgba(255,255,255,.4)", shape: "square", anim: "glow", icon: "plus" },
  { id: "orbit", name: "Orbit", bg: "#0C0B0D", fg: "#F3E3BC", ring: "rgba(201,164,106,.5)", shape: "circle", anim: "orbit", icon: "venus" },
  { id: "emerald", name: "Emerald", bg: "radial-gradient(circle at 30% 25%,#9EE2B8,#1F6B4A 60%)", fg: "#F1E6C8", ring: "rgba(212,178,106,.45)", shape: "circle", anim: "pulse", icon: "♀" },
];

export const SHAPE_CLIP: Record<string, string | undefined> = {
  circle: undefined,
  square: "inset(0 round 28%)",
  diamond: "polygon(50% 0,100% 50%,50% 100%,0 50%)",
  hex: "polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)",
};
export const SPEED: Record<string, number> = { slow: 1.8, normal: 1, fast: 0.55 };

/** The charm set made with Higgsfield (Storage media/gen/charms/): pictures, not only spheres. */
const CH = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/charms/";
export const CHARMS: { id: string; name: string; icon: string }[] = [
  { id: "medallion", name: "Deco medallion", icon: "#1E140A" },
  { id: "seal", name: "Wax seal", icon: "#F3E3BC" },
  { id: "emerald", name: "Emerald", icon: "#F7F1E0" },
  { id: "pearl", name: "Pearl", icon: "#5E3F52" },
  { id: "cameo", name: "Cameo", icon: "#5E3F52" },
  { id: "velvet", name: "Velvet button", icon: "#F3E3BC" },
  { id: "moon", name: "Gold moon", icon: "#1E140A" },
  { id: "star", name: "Gold star", icon: "#1E140A" },
  { id: "onyx", name: "Onyx tile", icon: "#E3C98F" },
  { id: "crystal", name: "Crystal", icon: "#5E3F52" },
];
for (const c of CHARMS) {
  SPHERE_SETS.push({ id: `charm-${c.id}`, name: `✦ ${c.name}`, bg: "transparent", ring: "transparent", icon: c.icon, shadow: "none", shape: "circle", img: `${CH}${c.id}.png` });
  TRIGGERS.push({ id: `charm-${c.id}`, name: `✦ ${c.name}`, bg: "transparent", fg: c.icon, ring: "rgba(201,164,106,.4)", shape: "circle", anim: "breathe", icon: "♀", img: `${CH}${c.id}.png` });
}
