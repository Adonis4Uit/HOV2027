/**
 * Pop-up notices ("toasts"): a light card that says what just happened. One catalogue for the site and the dashboard,
 * every text and switch editable in Admin › Pop-up notices (settings key "notices").
 */
export type Lang = "pl" | "en" | "it";
export type NoticeKind = "ok" | "error" | "info";
export type NoticeDef = { scope: "admin" | "site"; essential?: boolean; kind: NoticeKind; text: Record<Lang, string> };

export const NOTICES = {
  saved: { scope: "admin", essential: true, kind: "ok", text: { pl: "Zapisano", en: "Saved", it: "Salvato" } },
  error: { scope: "admin", essential: true, kind: "error", text: { pl: "Coś poszło nie tak: {detail}", en: "Something went wrong: {detail}", it: "Qualcosa è andato storto: {detail}" } },
  email_sent: { scope: "admin", kind: "ok", text: { pl: "E-mail wysłany do {to}", en: "E-mail sent to {to}", it: "Email inviata a {to}" } },
  reading_paid: { scope: "admin", kind: "ok", text: { pl: "Odczyt {n} opłacony: klient już go widzi", en: "Reading {n} paid: the client can see it now", it: "Lettura {n} pagata: il cliente la vede già" } },
  reading_cancelled: { scope: "admin", kind: "info", text: { pl: "Odczyt {n} anulowany", en: "Reading {n} cancelled", it: "Lettura {n} annullata" } },
  note_saved: { scope: "admin", kind: "ok", text: { pl: "Notatka dla klienta zapisana", en: "Note for the client saved", it: "Nota per il cliente salvata" } },
  order_status: { scope: "admin", kind: "ok", text: { pl: "Zamówienie {n}: {status}", en: "Order {n}: {status}", it: "Ordine {n}: {status}" } },
  broadcast_sent: { scope: "admin", kind: "ok", text: { pl: "Wiadomość wysłana do {n} osób", en: "Message sent to {n} people", it: "Messaggio inviato a {n} persone" } },
  bag_added: { scope: "site", kind: "ok", text: { pl: "Dodano do torby: {title}", en: "Added to your bag: {title}", it: "Aggiunto alla borsa: {title}" } },
  wishlist_added: { scope: "site", kind: "ok", text: { pl: "Zapisano na liście życzeń", en: "Saved to your wishlist", it: "Salvato nella wishlist" } },
  wishlist_removed: { scope: "site", kind: "info", text: { pl: "Usunięto z listy życzeń", en: "Removed from your wishlist", it: "Tolto dalla wishlist" } },
  hold_on: { scope: "site", kind: "ok", text: { pl: "Trzymamy tę rzecz dla ciebie przez {h} h", en: "We are holding this piece for you for {h} h", it: "Teniamo questo capo per te per {h} h" } },
  hold_released: { scope: "site", kind: "info", text: { pl: "Rzecz zwolniona", en: "Piece let go", it: "Capo lasciato libero" } },
  settings_saved: { scope: "site", essential: true, kind: "ok", text: { pl: "Ustawienia zapisane", en: "Settings saved", it: "Impostazioni salvate" } },
  copied: { scope: "site", kind: "ok", text: { pl: "Skopiowano {value}", en: "Copied {value}", it: "Copiato {value}" } },
  velvet_opened: { scope: "site", kind: "ok", text: { pl: "Sznur się otwiera", en: "The rope opens", it: "Il cordone si apre" } },
} satisfies Record<string, NoticeDef>;
export type NoticeKey = keyof typeof NOTICES;

export type NoticeStyle = "noir" | "ivory" | "gold" | "glass";
export type NoticePosition = "bottom-center" | "bottom-right" | "top-center" | "top-right";
export type NoticeConfig = {
  /** Master switch for every notice that is not essential. */
  enabled: boolean;
  position: NoticePosition;
  style: NoticeStyle;
  /** Milliseconds a notice stays (errors stay twice as long). */
  duration: number;
  icons: boolean;
  /** Per notice: off, or its own texts. */
  items: Partial<Record<string, { on?: boolean; text?: Partial<Record<Lang, string>> }>>;
};
export const NOTICE_DEFAULT: NoticeConfig = { enabled: true, position: "bottom-center", style: "noir", duration: 3500, icons: true, items: {} };

export function normalizeNotices(v: unknown): NoticeConfig {
  const o = (v ?? {}) as Partial<NoticeConfig>;
  return {
    enabled: o.enabled !== false,
    position: (["bottom-center", "bottom-right", "top-center", "top-right"] as const).find((x) => x === o.position) ?? "bottom-center",
    style: (["noir", "ivory", "gold", "glass"] as const).find((x) => x === o.style) ?? "noir",
    duration: Number.isFinite(Number(o.duration)) ? Math.min(12000, Math.max(1500, Number(o.duration))) : 3500,
    icons: o.icons !== false,
    items: o.items && typeof o.items === "object" ? o.items : {},
  };
}

/** The text of a notice in a language, with {placeholders} filled; null when it is switched off. */
export function noticeText(cfg: NoticeConfig, key: string, lang: string, vars: Record<string, string | number> = {}): string | null {
  const def = (NOTICES as Record<string, NoticeDef>)[key];
  const own = cfg.items[key];
  if (def && !def.essential && (!cfg.enabled || own?.on === false)) return null;
  if (def?.essential && own?.on === false) return null;
  const l = (["pl", "en", "it"].includes(lang) ? lang : "en") as Lang;
  const raw = own?.text?.[l] || def?.text[l] || key;
  return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
