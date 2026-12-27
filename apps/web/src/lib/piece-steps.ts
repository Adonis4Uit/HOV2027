// G13 · A garment comes in: five steps from the bag to the shop window (table piece_steps). «Published» is read from the piece itself.
type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export const PIECE_STEPS = ["washed", "checked", "measured", "photographed"] as const;
export type PieceStep = (typeof PIECE_STEPS)[number];
export type StepsRow = { product_id: string; steps: Partial<Record<PieceStep, { at: string; by?: string }>>; note?: string | null; updated_at?: string };
export const STEP_TEXT: Record<PieceStep | "published", { n: L3; d: L3 }> = {
  washed: { n: l("Wyprana", "Washed", "Lavato"), d: l("Pralnia, para albo tylko wietrzenie, zależnie od metki.", "Dry cleaner, steam or just airing, as the label says.", "Lavanderia, vapore o solo aria, secondo l'etichetta.") },
  checked: { n: l("Sprawdzona", "Checked", "Controllato"), d: l("Szwy, guziki, suwak, podszewka, plamy pod światło.", "Seams, buttons, zip, lining, stains against the light.", "Cuciture, bottoni, cerniera, fodera, macchie in controluce.") },
  measured: { n: l("Zmierzona", "Measured", "Misurato"), d: l("Na płasko: biust, talia, biodra, długość, rękaw.", "Laid flat: bust, waist, hips, length, sleeve.", "In piano: busto, vita, fianchi, lunghezza, manica.") },
  photographed: { n: l("Sfotografowana", "Photographed", "Fotografato"), d: l("Przód, tył, metka, detal i każda wada.", "Front, back, label, a detail and every flaw.", "Davanti, dietro, etichetta, un dettaglio e ogni difetto.") },
  published: { n: l("Opublikowana", "Published", "Pubblicato"), d: l("Cena, opis w trzech językach, status «Dostępna».", "Price, description in three languages, state «Available».", "Prezzo, descrizione in tre lingue, stato «Disponibile».") },
};
export type StepPiece = { id: string; title: string; image: string | null; status: string; created_at: string; measurements?: string | null; photos: number };
/** The first step that is missing, or null when it is in the shop. */
export function nextStep(p: Pick<StepPiece, "status">, s: StepsRow["steps"] | undefined): PieceStep | "published" | null { if (p.status !== "draft") return null; return PIECE_STEPS.find((k) => !s?.[k]) ?? "published"; }
/** What the card of the piece already says: measures written, at least three photos. */
export const hintOf = (p: Pick<StepPiece, "measurements" | "photos">, k: PieceStep) => (k === "measured" ? !!p.measurements?.trim() : k === "photographed" ? p.photos >= 3 : false);
