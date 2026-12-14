import { boolean, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const productStatus = pgEnum("product_status", ["draft", "available", "held", "sold"]);

/** Users are managed by Better Auth; this table stores the astro profile shared with the mobile app. */
export const natalCharts = pgTable("natal_charts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  label: text("label").notNull().default("me"), // "me" or a gift recipient
  birthDate: text("birth_date").notNull(),
  birthTime: text("birth_time"),
  timeZone: text("time_zone").notNull(),
  latitude: numeric("latitude").notNull(),
  longitude: numeric("longitude").notNull(),
  chart: jsonb("chart").notNull(), // cached AstroChart
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  status: productStatus("status").notNull().default("draft"),
  title: jsonb("title").notNull(), // { en, pl, it }
  era: text("era"), // 70s | 80s | 90s | y2k
  size: text("size"),
  measurementsCm: jsonb("measurements_cm"),
  pricePln: integer("price_pln").notNull(), // minor units
  venusAffinity: jsonb("venus_affinity").notNull(), // { [sign]: 0..100 }
  fabrics: text("fabrics").array(),
  soldAt: timestamp("sold_at"), // sold items stay visible in The Sold Archive
  isOneOfOne: boolean("is_one_of_one").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
