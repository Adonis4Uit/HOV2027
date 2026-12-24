/**
 * Texts of the reminders (Account › Reminders), as they reach the bell and the phone. The house can write its own in Admin › Notifications
 * (`site_settings.reminder_texts` = { card: {pl,en,it}, … }); an empty field = these ones. Same words in the database: function
 * reminder_text() in supabase/sql/2026-12-24_phone_notifications.sql, and `show` in supabase/functions/hov-push/index.ts.
 */
type T3 = Record<"pl" | "en" | "it", string>;
export const REMINDER_KEYS = ["show", "card", "outfit", "venus", "diary", "care"] as const;
export type ReminderKey = (typeof REMINDER_KEYS)[number];
export type ReminderTexts = Partial<Record<ReminderKey, Partial<T3>>>;
export const REMINDER_TEXTS: Record<ReminderKey, T3> = {
  // {card} = the name of the card.
  show: { pl: "Twoja karta dnia: {card}", en: "Your card of the day: {card}", it: "La tua carta del giorno: {card}" },
  card: { pl: "Twoja karta dnia czeka", en: "Your card of the day is waiting", it: "La tua carta del giorno ti aspetta" },
  outfit: { pl: "Co dziś założysz?", en: "What will you wear today?", it: "Che cosa ti metti oggi?" },
  venus: { pl: "Gdzie jest dziś Wenus", en: "Where Venus is today", it: "Dov'è Venere oggi" },
  diary: { pl: "Dwie linijki do dziennika", en: "Two lines for your diary", it: "Due righe per il tuo diario" },
  care: { pl: "Chwila dla Twoich ubrań", en: "A moment for your clothes", it: "Un momento per i tuoi vestiti" },
};
export const reminderText = (own: ReminderTexts | null | undefined, k: ReminderKey, l: "pl" | "en" | "it", card = "") => (own?.[k]?.[l]?.trim() || REMINDER_TEXTS[k][l]).replace("{card}", card);
/** Where each reminder leads (the same as run_member_reminders). */
export const reminderHref = (kind: string, show: boolean) => (kind === "card" ? (show ? "/hovapp?card=open" : "/hovapp?card=1") : kind === "outfit" ? "/account/closet" : kind === "diary" ? "/hovapp/diary" : kind === "care" ? "/account/closet?tab=care" : "/today");
