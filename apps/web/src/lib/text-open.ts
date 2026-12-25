/** An address that opens, for the pages written with a variable part (null = no example known). */
const SAMPLE: Record<string, string> = { "[sign]": "taurus", "[planet]": "venus", "[n]": "3", "[kind]": "complete" };
export function openable(r: string): string | null {
  const x = r.split("/").map((s) => SAMPLE[s] ?? s).join("/");
  return x.includes("[") ? null : x;
}
