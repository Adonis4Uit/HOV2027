/** H53 (switch «labelBook»): what the label sewn inside a garment says. The words live in messages › LabelBook, so they can be changed in Admin › Texts like all the others. */
export type LabelEntry = { /** What is written on the label. */ n: string; /** Other names, languages, trade names. */ a?: string; /** What it means. */ x: string };
export const LABEL_PARTS = ["fibres", "clues", "marks"] as const;
export type LabelPart = (typeof LABEL_PARTS)[number];
export type LabelData = Record<LabelPart, LabelEntry[]>;
