/** Keeps the server awake: the host stops an app that gets no request for 5 minutes (cold starts are slow). */
export function GET() {
  return new Response("ok", { headers: { "Cache-Control": "no-store" } });
}
