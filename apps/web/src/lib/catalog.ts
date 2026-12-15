import type { Sign } from "@hov/astro/zodiac";

/**
 * Sample catalogue until the database and admin are live. Every piece is a 1 of 1.
 * Photos: stock imagery (see PRODUCT_IMAGES); pieces without photos show a tonal placeholder.
 */
export type Category = "dresses" | "coats" | "tailoring" | "tops" | "knitwear" | "accessories";
export type Era = "50s" | "60s" | "70s" | "80s" | "90s" | "Y2K";
export type Tone = "plum" | "ink" | "gold" | "celeste";

export interface Product {
  slug: string;
  title: string;
  maker: string;
  origin: string;
  year: number;
  era: Era;
  category: Category;
  size: "XS" | "S" | "M" | "L";
  price: number; // PLN
  priceEur: number;
  fabric: string;
  color: string;
  condition: "Excellent" | "Very good" | "Good";
  measurements: string;
  venus: Sign[]; // the Venus signs it resonates with, best first
  tone: Tone;
  note: string;
  sold?: boolean;
  isNew?: boolean;
}

export const CATALOG: Product[] = [
  { slug: "1987-silk-corset-gown", title: "Silk Corset Gown", maker: "Atelier Paris", origin: "Paris", year: 1987, era: "80s", category: "dresses", size: "S", price: 4200, priceEur: 985, fabric: "Silk satin, internal boning", color: "Plum", condition: "Excellent", measurements: "Bust 84 · Waist 64 · Length 142 cm", venus: ["scorpio", "libra"], tone: "plum", note: "Boned silk for a Scorpio Venus: control on the outside, heat underneath.", isNew: true },
  { slug: "1996-leather-trench", title: "Lacquered Leather Trench", maker: "Milano", origin: "Milan", year: 1996, era: "90s", category: "coats", size: "M", price: 3100, priceEur: 725, fabric: "Lacquered lambskin, viscose lining", color: "Black", condition: "Very good", measurements: "Shoulders 42 · Length 118 cm", venus: ["capricorn", "scorpio"], tone: "ink", note: "Lacquered leather holds a line the way Capricorn Venus likes its boundaries.", isNew: true },
  { slug: "1974-faux-fur-coat", title: "Champagne Faux Fur", maker: "London", origin: "London", year: 1974, era: "70s", category: "coats", size: "M", price: 2650, priceEur: 620, fabric: "Modacrylic pile, satin lining", color: "Champagne", condition: "Very good", measurements: "Shoulders 41 · Length 96 cm", venus: ["leo", "taurus"], tone: "gold", note: "Champagne pile and a swing hem: pure Leo Venus theatre.", isNew: true },
  { slug: "2003-satin-slip", title: "Bias-cut Satin Slip", maker: "New York", origin: "New York", year: 2003, era: "Y2K", category: "dresses", size: "XS", price: 980, priceEur: 230, fabric: "Silk-blend satin", color: "Midnight blue", condition: "Excellent", measurements: "Bust 80 · Length 128 cm", venus: ["pisces", "cancer"], tone: "celeste", note: "Cut on the bias, it moves like water. Made for Pisces Venus.", isNew: true },
  { slug: "1969-space-age-shift", title: "Silver Space-Age Shift", maker: "Paris", origin: "Paris", year: 1969, era: "60s", category: "dresses", size: "S", price: 2300, priceEur: 540, fabric: "Metallic jersey, vinyl trim", color: "Silver", condition: "Very good", measurements: "Bust 84 · Length 86 cm", venus: ["aquarius", "gemini"], tone: "celeste", note: "Yesterday's idea of tomorrow: an Aquarius Venus wears it without explaining." },
  { slug: "1985-tuxedo-blazer", title: "Wool Tuxedo Blazer", maker: "Paris", origin: "Paris", year: 1985, era: "80s", category: "tailoring", size: "M", price: 1850, priceEur: 435, fabric: "Wool barathea, silk satin lapels", color: "Black", condition: "Excellent", measurements: "Shoulders 43 · Length 74 cm", venus: ["aries", "capricorn"], tone: "ink", note: "Strong shoulders, nothing in the way: an Aries Venus arrives first." },
  { slug: "1978-camel-cashmere-coat", title: "Camel Cashmere Coat", maker: "Biella", origin: "Biella", year: 1978, era: "70s", category: "coats", size: "L", price: 3400, priceEur: 795, fabric: "Double-face cashmere", color: "Camel", condition: "Very good", measurements: "Shoulders 46 · Length 122 cm", venus: ["taurus", "virgo"], tone: "gold", note: "Weight you can feel in the hand. Taurus Venus chooses by touch." },
  { slug: "1992-chantilly-lace-blouse", title: "Chantilly Lace Blouse", maker: "Calais", origin: "Calais", year: 1992, era: "90s", category: "tops", size: "S", price: 890, priceEur: 210, fabric: "Chantilly lace, silk crêpe", color: "Black", condition: "Excellent", measurements: "Bust 88 · Length 62 cm", venus: ["scorpio", "cancer"], tone: "plum", note: "Black lace reveals slowly. Scorpio Venus understands the pause." },
  { slug: "1965-graphic-silk-scarf", title: "Graphic Silk Carré", maker: "Como", origin: "Como", year: 1965, era: "60s", category: "accessories", size: "M", price: 640, priceEur: 150, fabric: "Silk twill, hand-rolled edges", color: "Violet, ivory, gold", condition: "Very good", measurements: "88 × 88 cm", venus: ["gemini", "sagittarius"], tone: "gold", note: "Two moods in one square. Gemini Venus will tie it four ways." },
  { slug: "1976-suede-safari-jacket", title: "Suede Safari Jacket", maker: "Florence", origin: "Florence", year: 1976, era: "70s", category: "tailoring", size: "M", price: 1950, priceEur: 455, fabric: "Goat suede, horn buttons", color: "Cognac", condition: "Good", measurements: "Shoulders 42 · Length 72 cm", venus: ["sagittarius", "aries"], tone: "gold", note: "Pockets for a passport. Sagittarius Venus is already elsewhere." },
  { slug: "1958-taffeta-cocktail-dress", title: "Rose Taffeta Cocktail Dress", maker: "Rome", origin: "Rome", year: 1958, era: "50s", category: "dresses", size: "XS", price: 2750, priceEur: 645, fabric: "Silk taffeta, tulle underskirt", color: "Dusty rose", condition: "Very good", measurements: "Bust 82 · Waist 60 · Length 104 cm", venus: ["libra", "leo"], tone: "plum", note: "Couture proportions and one perfect bow: Libra Venus in balance." },
  { slug: "1999-linen-shirt-dress", title: "Ivory Linen Shirt-Dress", maker: "Antwerp", origin: "Antwerp", year: 1999, era: "90s", category: "dresses", size: "M", price: 1150, priceEur: 270, fabric: "Heavy Belgian linen", color: "Ivory", condition: "Excellent", measurements: "Bust 92 · Length 118 cm", venus: ["virgo", "taurus"], tone: "celeste", note: "Pressed seams, honest linen. Virgo Venus asks for nothing extra." },
  { slug: "1983-gold-lame-gown", title: "Gold Lamé Gown", maker: "Paris", origin: "Paris", year: 1983, era: "80s", category: "dresses", size: "S", price: 3900, priceEur: 915, fabric: "Lamé, silk lining", color: "Gold", condition: "Very good", measurements: "Bust 84 · Length 150 cm", venus: ["leo"], tone: "gold", note: "Found a Leo Venus in Warsaw within a day.", sold: true },
  { slug: "1990-cashmere-turtleneck", title: "Cashmere Turtleneck", maker: "Scotland", origin: "Hawick", year: 1990, era: "90s", category: "knitwear", size: "M", price: 720, priceEur: 170, fabric: "Two-ply cashmere", color: "Cream", condition: "Excellent", measurements: "Bust 96 · Length 64 cm", venus: ["taurus", "capricorn"], tone: "gold", note: "Gone to a Taurus Venus in Kraków.", sold: true },
  { slug: "2001-chiffon-maxi", title: "Lilac Chiffon Maxi", maker: "London", origin: "London", year: 2001, era: "Y2K", category: "dresses", size: "S", price: 1300, priceEur: 305, fabric: "Layered silk chiffon", color: "Lilac", condition: "Very good", measurements: "Bust 84 · Length 140 cm", venus: ["pisces", "libra"], tone: "celeste", note: "Floated off to a Pisces Venus in Milan.", sold: true },
];

export const CATEGORIES: Category[] = ["dresses", "coats", "tailoring", "tops", "knitwear", "accessories"];
export const ERAS: Era[] = ["50s", "60s", "70s", "80s", "90s", "Y2K"];
export const SIZES = ["XS", "S", "M", "L"] as const;

export const productBySlug = (slug: string) => CATALOG.find((p) => p.slug === slug) ?? null;
export const available = () => CATALOG.filter((p) => !p.sold);
export const forSign = (sign: Sign) => available().filter((p) => p.venus.includes(sign));
