import { fabricOf } from "./fabrics";

/** Words that find a garment in the three languages also when nobody has translated it: its fabric and its kind. */
const FABRIC: Record<string, string> = { silk: "seta jedwab silk", wool: "lana wełna wool", cashmere: "cashmere kaszmir", linen: "lino len linen", cotton: "cotone bawełna cotton", velvet: "velluto aksamit velvet", leather: "pelle cuoio skóra leather", fur: "pelliccia futro fur", lace: "pizzo koronka lace", beads: "paillettes perline cekiny koraliki sequins beads", denim: "denim jeans", synthetic: "metallico metalik metallic" };
const KIND: Record<string, string> = {
  dresses: "abito abiti vestito vestiti sukienka sukienki suknia suknie dress dresses gown", coats: "cappotto cappotti giaccone soprabito płaszcz płaszcze coat coats outerwear", tailoring: "giacca giacche blazer completo tailleur marynarka żakiet garnitur jacket suit tailoring",
  tops: "top camicia camicie blusa bluse maglia bluzka bluzki koszula koszule shirt blouse", knitwear: "maglione maglioni maglieria cardigan sweter swetry dzianina sweater knitwear jumper", accessories: "accessorio accessori akcesorium akcesoria dodatki accessory accessories",
  skirts: "gonna gonne spódnica spódnice skirt skirts", trousers: "pantalone pantaloni spodnie trousers pants", shoes: "scarpa scarpe buty shoes", bags: "borsa borse torebka torebki torba bag bags handbag", jewellery: "gioiello gioielli biżuteria jewellery jewelry",
};
type P = { title: string; maker: string; origin: string; fabric: string; color: string; category: string; era?: string | null; size?: string | null; year?: number | null; venus: readonly string[]; words?: string };

/** Everything a garment is found by. `category` and `signs` = the names in the language of the page. */
export const pieceKeys = (p: P, category?: string, signs?: Partial<Record<string, string>>) =>
  [p.title, p.words, p.maker, p.origin, p.era, p.year, p.category, category, KIND[p.category], p.fabric, p.color, p.size, FABRIC[fabricOf(p.fabric) ?? ""], ...p.venus.flatMap((s) => [s, signs?.[s]])].filter(Boolean).join(" ");
