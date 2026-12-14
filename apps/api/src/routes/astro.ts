import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { computeChart, nextIngress } from "@hov/astro";

const BirthInput = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).openapi({ example: "1990-06-15" }),
    time: z.string().regex(/^\d{2}:\d{2}$/).optional().openapi({ example: "08:30" }),
    timeZone: z.string().openapi({ example: "Europe/Warsaw" }),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  })
  .openapi("BirthInput");

const Position = z.object({
  longitude: z.number(),
  sign: z.string(),
  degree: z.number(),
  decan: z.number(),
});

const Chart = z
  .object({
    utc: z.string(),
    timeKnown: z.boolean(),
    sun: Position,
    moon: Position,
    venus: Position,
    ascendant: Position.nullable(),
    dominantElement: z.enum(["fire", "earth", "air", "water"]),
    elementScores: z.record(z.string(), z.number()),
    moonUncertain: z.boolean(),
  })
  .openapi("AstroChart");

export const astro = new OpenAPIHono();

astro.openapi(
  createRoute({
    method: "post",
    path: "/chart",
    tags: ["astro"],
    summary: "Compute Sun, Moon, Venus, Ascendant and dominant element",
    request: { body: { content: { "application/json": { schema: BirthInput } } } },
    responses: { 200: { description: "Natal style chart", content: { "application/json": { schema: Chart } } } },
  }),
  (c) => c.json(computeChart(c.req.valid("json")), 200),
);

astro.openapi(
  createRoute({
    method: "get",
    path: "/transits/venus/next",
    tags: ["astro"],
    summary: "Next Venus sign ingress (drives Venus Transit Drops)",
    responses: {
      200: {
        description: "Next ingress",
        content: { "application/json": { schema: z.object({ date: z.string(), longitude: z.number() }).nullable() } },
      },
    },
  }),
  (c) => {
    const r = nextIngress("Venus", new Date());
    return c.json(r ? { date: r.date.toISOString(), longitude: r.longitude } : null, 200);
  },
);
