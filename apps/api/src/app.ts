import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { astro } from "./routes/astro.js";

/** API-first: every feature the web uses is exposed here, versioned, for the future mobile app. */
export const app = new OpenAPIHono();

app.use("*", cors());
app.get("/health", (c) => c.json({ ok: true }));
app.route("/v1/astro", astro);

app.doc("/openapi.json", {
  openapi: "3.1.0",
  info: { title: "House of Venus API", version: "0.1.0" },
});
