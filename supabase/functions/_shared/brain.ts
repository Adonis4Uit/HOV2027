// The notes of the knowledge base about these placements (N71), written by the site (/api/brain): the AI works on what House of Venus says.
// Never in the way: no answer in four seconds = the text is written without them.
export async function brainNotes(facts: unknown, lang: string, style = false, max = 4200): Promise<string> {
  try {
    const r = await fetch("https://houseofvenus.pl/api/brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facts, lang, style, max }).slice(0, 39_000), signal: AbortSignal.timeout(4000) });
    const t = r.ok ? (await r.text()).trim() : "";
    return t.startsWith("Notes from the library") ? `\n${t.slice(0, max + 400)}\n` : "";
  } catch { return ""; }
}
