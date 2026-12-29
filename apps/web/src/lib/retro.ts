export const RETRO = ["mercury", "venus", "mars"] as const;
export type RetroKey = (typeof RETRO)[number];
export const isRetro = (k: string): k is RetroKey => (RETRO as readonly string[]).includes(k);
