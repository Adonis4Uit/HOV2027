import type { T3 } from "./venus-five";
const t = (pl: string, en: string, it: string): T3 => ({ pl, en, it });
/** H30: faces, necklines, earrings and glasses, drawn by us on a 200 × 260 sheet, and what suits what. */
export const FACES = ["oval", "round", "square", "heart", "long", "diamond"] as const;
export type Face = (typeof FACES)[number];
export const NECKS = ["v", "round", "boat", "square", "roll", "halter", "sweet", "shirt", "cowl", "off"] as const;
export type Neck = (typeof NECKS)[number];
export const EARS = ["stud", "hoop", "drop", "long"] as const;
export type Ear = (typeof EARS)[number];
export const GLASSES = ["round", "square", "cat", "pilot"] as const;
export type Glass = (typeof GLASSES)[number];
/** Outline of the head and where the ears are (half width at the height of the lobe). */
export const HEAD: Record<Face, { d: string; ear: number; lobe: number }> = {
  oval: { d: "M100 22C126 22 140 44 140 74C140 106 120 134 100 134C80 134 60 106 60 74C60 44 74 22 100 22Z", ear: 39, lobe: 92 },
  round: { d: "M100 26C132 26 147 50 147 79C147 110 126 130 100 130C74 130 53 110 53 79C53 50 68 26 100 26Z", ear: 46, lobe: 92 },
  square: { d: "M100 24C128 24 142 38 142 66C142 82 142 96 139 108C134 124 118 132 100 132C82 132 66 124 61 108C58 96 58 82 58 66C58 38 72 24 100 24Z", ear: 41, lobe: 92 },
  heart: { d: "M100 24C132 24 147 42 145 68C143 92 122 120 106 133C102 136 98 136 94 133C78 120 57 92 55 68C53 42 68 24 100 24Z", ear: 41, lobe: 88 },
  long: { d: "M100 14C123 14 135 36 135 72C135 112 118 142 100 142C82 142 65 112 65 72C65 36 77 14 100 14Z", ear: 34, lobe: 92 },
  diamond: { d: "M100 20C113 20 124 34 134 58C140 70 143 74 143 80C141 96 118 126 106 134C102 137 98 137 94 134C82 126 59 96 57 80C57 74 60 70 66 58C76 34 87 20 100 20Z", ear: 41, lobe: 90 },
};
const L = "M10 260C12 210 32 186 70 171", R = "C168 186 188 210 190 260Z";
/** `d` the garment, `l` lines on top of it. */
export const CUT: Record<Neck, { d: string; l?: string }> = {
  v: { d: `${L}L100 228L130 171${R}`, l: "M70 171L100 228L130 171" },
  round: { d: `${L}C76 214 124 214 130 171${R}`, l: "M70 171C76 214 124 214 130 171" },
  boat: { d: "M10 260C12 210 26 192 48 182Q100 196 152 182C174 192 188 210 190 260Z", l: "M48 182Q100 196 152 182" },
  square: { d: `${L}L72 214L128 214L130 171${R}`, l: "M70 171L72 214L128 214L130 171" },
  roll: { d: `${L}L80 138Q100 148 120 138L130 171${R}`, l: "M80 146Q100 156 120 146M78 158Q100 170 122 158" },
  halter: { d: "M40 260C42 236 52 220 62 206L85 150Q100 158 115 150L138 206C148 220 158 236 160 260Z", l: "M62 206L85 150M138 206L115 150" },
  sweet: { d: "M30 260C32 236 40 222 50 212Q80 186 100 216Q120 186 150 212C160 222 168 236 170 260Z", l: "M50 212Q80 186 100 216Q120 186 150 212" },
  shirt: { d: `${L}L100 214L130 171${R}`, l: "M70 171L62 190L88 204L100 214L112 204L138 190L130 171M100 214L100 260" },
  cowl: { d: `${L}C80 200 120 200 130 171${R}`, l: "M66 178C78 216 122 216 134 178M60 188C76 234 124 234 140 188" },
  off: { d: "M12 260C13 228 18 214 28 206Q100 232 172 206C182 214 187 228 188 260Z", l: "M28 206Q100 232 172 206M27 218Q100 244 173 218" },
};
export const FIT: Record<Face, { best: Neck[]; also: Neck[]; less: Neck[]; ears: Ear[]; glass: Glass[]; why: T3; ear: T3; eye: T3 }> = {
  oval: { best: ["boat", "sweet", "roll"], also: ["v", "square", "halter"], less: [], ears: ["drop", "hoop"], glass: ["square", "cat"],
    why: t("Proporcje są zrównoważone, więc dekolt może opowiadać o Tobie, a nie poprawiać. Łódka i golf podkreślą linię szyi.", "The proportions are balanced, so the neckline can speak of you instead of correcting. A boat neck and a roll neck bring out the line of the neck.", "Le proporzioni sono equilibrate, quindi lo scollo può parlare di te invece di correggere. Barca e collo alto mettono in risalto la linea del collo."),
    ear: t("Prawie wszystkie pasują. Kropla przy żuchwie wygląda najlepiej, gdy włosy są upięte.", "Almost all of them work. A drop at the jaw looks best with the hair up.", "Vanno bene quasi tutti. Una goccia vicino alla mandibola sta meglio con i capelli raccolti."),
    eye: t("Oprawki szerokości twarzy, z wyraźnym rogiem.", "Frames as wide as your face, with a clear corner.", "Montature larghe quanto il viso, con un angolo netto.") },
  round: { best: ["v", "shirt", "sweet"], also: ["square", "cowl"], less: ["roll", "round"], ears: ["long", "drop"], glass: ["square", "cat"],
    why: t("Pionowa linia wydłuża: dekolt w serek i rozpięta koszula prowadzą wzrok w dół i robią miejsce wokół szyi.", "A vertical line lengthens: a V and an open shirt lead the eye down and make room around the neck.", "Una linea verticale allunga: scollo a V e camicia aperta portano lo sguardo in basso e fanno spazio intorno al collo."),
    ear: t("Długie i wąskie. Duże koła powtarzają kształt policzków.", "Long and narrow. Large hoops repeat the shape of the cheeks.", "Lunghi e stretti. I cerchi grandi ripetono la forma delle guance."),
    eye: t("Proste krawędzie i rogi, które idą lekko w górę.", "Straight edges and corners that rise a little.", "Bordi dritti e angoli che salgono un po'.") },
  square: { best: ["round", "cowl", "off"], also: ["v", "sweet"], less: ["square", "boat"], ears: ["hoop", "drop"], glass: ["round", "pilot"],
    why: t("Mocna żuchwa lubi łuk: miękki, okrągły dekolt i układana woda odpowiadają jej, zamiast się z nią spierać.", "A strong jaw likes a curve: a soft round neckline or a cowl answers it instead of arguing.", "Una mandibola forte ama le curve: uno scollo tondo morbido o ad acqua le risponde, invece di litigarci."),
    ear: t("Koła i krople łagodzą kąty.", "Hoops and drops soften the angles.", "Cerchi e gocce addolciscono gli angoli."),
    eye: t("Okrągłe albo lotnicze, cienka oprawka.", "Round or aviator, with a thin frame.", "Tondi o da aviatore, con la montatura sottile.") },
  heart: { best: ["cowl", "round", "sweet"], also: ["boat", "square"], less: ["halter"], ears: ["drop", "stud"], glass: ["pilot", "round"],
    why: t("Czoło jest szersze niż broda, więc dekolt, który daje trochę objętości na dole, przywraca równowagę.", "The forehead is wider than the chin, so a neckline with some volume below brings back the balance.", "La fronte è più larga del mento: uno scollo con un po' di volume in basso riporta l'equilibrio."),
    ear: t("Krople szersze na dole niż na górze.", "Drops that are wider at the bottom than at the top.", "Gocce più larghe in basso che in alto."),
    eye: t("Lekkie, szersze na dole, bez ciężkiej górnej linii.", "Light, wider at the bottom, without a heavy top line.", "Leggeri, più larghi in basso, senza una linea pesante in alto.") },
  long: { best: ["boat", "roll", "square"], also: ["round", "off", "shirt"], less: ["v"], ears: ["stud", "hoop"], glass: ["pilot", "square"],
    why: t("Tu pomaga szerokość: łódka, karo i golf skracają odległość między brodą a ramionami.", "Width helps here: a boat neck, a square or a roll neck shorten the distance between chin and shoulders.", "Qui aiuta la larghezza: barca, quadrato e collo alto accorciano la distanza tra mento e spalle."),
    ear: t("Sztyfty i koła. Długie nitki dodają długości, której już masz dość.", "Studs and hoops. Long threads add length you already have.", "Bottoni e cerchi. I fili lunghi aggiungono lunghezza, e quella c'è già."),
    eye: t("Wysokie szkła, wyraźna górna linia.", "Tall lenses, a clear top line.", "Lenti alte, linea superiore evidente.") },
  diamond: { best: ["off", "boat", "cowl"], also: ["v", "sweet", "round"], less: ["halter"], ears: ["stud", "drop"], glass: ["cat", "round"],
    why: t("Najszersze są kości policzkowe. Odkryte ramiona i łódka dają im towarzystwo i robi się spokojniej.", "The cheekbones are the widest point. Bare shoulders and a boat neck keep them company, and everything calms down.", "Il punto più largo sono gli zigomi. Spalle scoperte e scollo a barca fanno loro compagnia, e tutto si calma."),
    ear: t("Drobne przy płatku albo kropla poniżej policzka, nigdy na jego wysokości.", "Small at the lobe, or a drop below the cheekbone, never level with it.", "Piccoli al lobo, o una goccia sotto lo zigomo, mai alla sua altezza."),
    eye: t("Kocie oko: otwiera czoło.", "A cat eye: it opens the forehead.", "Occhio di gatto: apre la fronte.") },
};
