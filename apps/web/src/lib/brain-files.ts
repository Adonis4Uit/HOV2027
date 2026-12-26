import "server-only";
// E17: the texts of the brain as a file to correct at home and bring back. Excel, Word, CSV, Markdown, plain text and JSON can be read again; PDF is for reading.
// Every text carries its mark [sheet|field]: whatever happens to the lines around it, the mark says where it belongs.
import { inflateRawSync } from "node:zlib";
import { zip } from "./files/zip";
import type { Lang } from "./tarot";
import type { LabCell } from "./workshop";

export const FILE_KINDS = ["xlsx", "csv", "docx", "md", "txt", "json"] as const;
export type FileKind = (typeof FILE_KINDS)[number];
export const MIME: Record<FileKind, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv; charset=utf-8", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  md: "text/markdown; charset=utf-8", txt: "text/plain; charset=utf-8", json: "application/json; charset=utf-8",
};
export type Read = Map<string, Partial<Record<Lang, string>>>;
const LANGS: Lang[] = ["pl", "en", "it"], utf = new TextEncoder(), dec = new TextDecoder(), one = (s: string) => s.replace(/\s*\r?\n\s*/g, " ⏎ "), back = (s: string) => s.replace(/\s*⏎\s*/g, "\n").trim();
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unxml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d))).replace(/&amp;/g, "&");
const mark = (c: LabCell) => `${c.id}|${c.k}`, MARK = /^([a-z]+\.[a-z0-9_-]+)\|([A-Za-z0-9_-]+)$/;
const HEAD = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n";

/* Writing ---------------------------------------------------------------------------------------------------------------- */
const COLS = ["mark", "sheet", "field", "pl", "en", "it"], row = (c: LabCell, langs: Lang[]) => [mark(c), c.sheet, c.label, ...LANGS.map((g) => (langs.includes(g) ? c.now[g] : ""))];
function lines(cells: LabCell[], langs: Lang[], groups: Record<string, string>, md: boolean) {
  const out: string[] = []; let g = "", s = "";
  for (const c of cells) {
    if (c.group !== g) { g = c.group; out.push("", md ? `# ${groups[g] ?? g}` : `=== ${groups[g] ?? g} ===`); }
    if (c.id !== s) { s = c.id; out.push("", md ? `## ${c.sheet}` : `--- ${c.sheet} ---`); }
    out.push("", md ? `### ${c.label} [${mark(c)}]` : `${c.label} [${mark(c)}]`, ...langs.map((x) => `${x.toUpperCase()}: ${one(c.now[x])}`));
  }
  return out.join("\n").trim() + "\n";
}
const HOW = { pl: "Poprawiaj tylko teksty. Znaczniki w nawiasach kwadratowych i pola typu {a} zostaw bez zmian.", en: "Correct only the texts. Leave the marks in square brackets and the gaps such as {a} as they are.", it: "Correggi solo i testi. Lascia come sono i segni tra parentesi quadre e gli spazi come {a}." };
export function writeFile(kind: FileKind, cells: LabCell[], langs: Lang[], groups: Record<string, string>, L: Lang): Uint8Array {
  if (kind === "json") return utf.encode(JSON.stringify({ made: new Date().toISOString(), texts: Object.fromEntries(cells.map((c) => [mark(c), { sheet: c.sheet, field: c.label, ...Object.fromEntries(langs.map((g) => [g, c.now[g]])) }])) }, null, 1));
  if (kind === "md") return utf.encode(`> ${HOW[L]}\n\n${lines(cells, langs, groups, true)}`);
  if (kind === "txt") return utf.encode(`${HOW[L]}\n\n${lines(cells, langs, groups, false)}`);
  if (kind === "csv") { const q = (s: string) => (/[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s); return utf.encode(`\ufeff${[COLS, ...cells.map((c) => row(c, langs))].map((r) => r.map(q).join(";")).join("\r\n")}\r\n`); }
  if (kind === "xlsx") {
    const cell = (v: string, r: number, i: number, st: number) => `<c r="${"ABCDEF"[i]}${r}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    const rows = [COLS, ...cells.map((c) => row(c, langs))].map((r, n) => `<row r="${n + 1}">${r.map((v, i) => cell(v, n + 1, i, n === 0 ? 1 : i < 3 ? 2 : 3)).join("")}</row>`).join("");
    const f = (name: string, s: string) => ({ name, data: utf.encode(HEAD + s) }), M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006";
    return zip([
      f("[Content_Types].xml", `<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`),
      f("_rels/.rels", `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
      f("xl/workbook.xml", `<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="House of Venus" sheetId="1" r:id="rId1"/></sheets></workbook>`),
      f("xl/_rels/workbook.xml.rels", `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`),
      f("xl/styles.xml", `<styleSheet xmlns="${M}"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF8A7A6A"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1E4CF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`),
      f("xl/worksheets/sheet1.xml", `<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="20" customWidth="1"/><col min="2" max="3" width="26" customWidth="1"/><col min="4" max="6" width="62" customWidth="1"/></cols><sheetData>${rows}</sheetData><autoFilter ref="A1:F${cells.length + 1}"/></worksheet>`),
    ]);
  }
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", P = "http://schemas.openxmlformats.org/package/2006", p = (s: string, st = "") => `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/></w:pPr>` : ""}<w:r><w:t xml:space="preserve">${xml(s)}</w:t></w:r></w:p>`;
  const style = (id: string, name: string, size: number, before: number, extra = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="60"/></w:pPr><w:rPr>${extra}<w:sz w:val="${size}"/></w:rPr></w:style>`;
  const body = lines(cells, langs, groups, false).split("\n").filter(Boolean).map((x) => p(x, x.startsWith("=== ") ? "H1" : x.startsWith("--- ") ? "H2" : / \[[a-z]+\.[a-z0-9_-]+\|[A-Za-z0-9_-]+\]$/.test(x) ? "H3" : "")).join("");
  const f = (name: string, s: string) => ({ name, data: utf.encode(HEAD + s) });
  return zip([
    f("[Content_Types].xml", `<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`),
    f("_rels/.rels", `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
    f("word/_rels/document.xml.rels", `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    f("word/styles.xml", `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${style("H1", "heading 1", 40, 480, "<w:b/>")}${style("H2", "heading 2", 30, 360, "<w:b/>")}${style("H3", "heading 3", 20, 200, '<w:color w:val="8A6A33"/>')}</w:styles>`),
    f("word/document.xml", `<w:document xmlns:w="${W}"><w:body>${p(HOW[L])}${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`),
  ]);
}

/* Reading ---------------------------------------------------------------------------------------------------------------- */
const LIMIT = 40_000_000;
/** The files inside a ZIP (stored or deflated). */
export function unzip(b: Uint8Array): Map<string, Uint8Array> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map<string, Uint8Array>(); let e = -1, sum = 0;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66_000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("zip");
  let at = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0 && at + 46 <= b.length && v.getUint32(at, true) === 0x02014b50; n--) {
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), nl = v.getUint16(at + 28, true), xl = v.getUint16(at + 30, true), cl = v.getUint16(at + 32, true), off = v.getUint32(at + 42, true), name = dec.decode(b.subarray(at + 46, at + 46 + nl));
    at += 46 + nl + xl + cl;
    if (name.endsWith("/")) continue;
    if ((sum += full) > LIMIT) throw new Error("big");
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = b.subarray(start, start + size);
    if (how === 0) out.set(name, raw); else if (how === 8) out.set(name, inflateRawSync(raw, { maxOutputLength: Math.min(LIMIT, full + 1) }));
  }
  return out;
}
function csvRows(s: string): string[][] {
  const first = s.slice(0, s.search(/\r?\n/) + 1 || undefined), sep = [";", ",", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0]!, out: string[][] = []; let r: string[] = [], c = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i]!;
    if (q) { if (x === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"' && !c) q = true; else if (x === sep) { r.push(c); c = ""; } else if (x === "\n") { r.push(c.replace(/\r$/, "")); out.push(r); r = []; c = ""; } else c += x;
  }
  if (c || r.length) { r.push(c); out.push(r); }
  return out;
}
function table(rows: string[][]): Read {
  const out: Read = new Map(), h = (rows.find((r) => r.some((x) => /^(mark|pl|en|it)$/i.test(x.trim()))) ?? COLS).map((x) => x.trim().toLowerCase()), m = Math.max(0, h.indexOf("mark"));
  for (const r of rows) { const k = (r[m] ?? "").trim(); if (!MARK.test(k)) continue; out.set(k, Object.fromEntries(LANGS.flatMap((g) => { const i = h.indexOf(g), x = i < 0 ? "" : back(r[i] ?? ""); return x ? [[g, x]] : []; }))); }
  return out;
}
function prose(s: string): Read {
  const out: Read = new Map(); let k = "", g: Lang | "" = "";
  for (const line of s.replace(/\\([_|[\]{}*#])/g, "$1").split(/\r?\n/)) {
    const m = /\[([a-z]+\.[a-z0-9_-]+\|[A-Za-z0-9_-]+)\]\**\s*$/.exec(line.trim());
    if (m) { k = m[1]!; g = ""; if (!out.has(k)) out.set(k, {}); continue; }
    if (/^(#{1,3} |=== |--- )/.test(line)) { k = ""; g = ""; continue; }
    if (!k) continue;
    const t = /^\s*\**(PL|EN|IT)\**\s*:\**\s*(.*)$/.exec(line), o = out.get(k)!;
    if (t) { g = t[1]!.toLowerCase() as Lang; o[g] = back(t[2]!); } else if (g && line.trim()) o[g] = `${o[g] ?? ""}\n${back(line)}`.trim();
  }
  for (const o of out.values()) for (const x of LANGS) if (!o[x]) delete o[x];
  return out;
}
const LAST = /\.(xlsx|csv|docx|md|markdown|txt|json)$/i;
export function readFile(name: string, b: Uint8Array): Read {
  const ext = LAST.exec(name)?.[1]?.toLowerCase();
  if (ext === "xlsx") {
    const z = unzip(b), part = (n: string) => (z.has(n) ? dec.decode(z.get(n)) : ""), text = (s: string) => [...s.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1]!)).join(""), shared = [...part("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => text(m[1]!));
    const sheets = [...z.keys()].filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort(), col = (r: string) => [...r].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, out: Read = new Map();
    for (const s of sheets) {
      const rows = [...part(s).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => { const line: string[] = []; for (const c of r[1]!.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const ref = /r="([A-Z]+)\d+"/.exec(c[1]!), t = /t="(\w+)"/.exec(c[1]!)?.[1], v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? "")?.[1] ?? "", i = ref ? col(ref[1]!) : line.length; if (i < 60) line[i] = t === "s" ? (shared[Number(v)] ?? "") : t === "inlineStr" ? text(c[2] ?? "") : unxml(v); } return Array.from(line, (x) => x ?? ""); });
      for (const [k, v] of table(rows)) out.set(k, v);
    }
    return out;
  }
  if (ext === "docx") {
    const x = dec.decode(unzip(b).get("word/document.xml") ?? new Uint8Array()).replace(/<w:del\b[\s\S]*?<\/w:del>/g, "");
    return prose([...x.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((p) => [...p[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:(br|tab)\b[^>]*\/>/g)].map((m) => (m[2] ? (m[2] === "br" ? "\n" : " ") : unxml(m[1] ?? ""))).join("")).join("\n"));
  }
  const s = dec.decode(b).replace(/^\ufeff/, "");
  if (ext === "csv") return table(csvRows(s));
  if (ext === "json") { const o = (JSON.parse(s) as { texts?: Record<string, Partial<Record<Lang, unknown>>> }).texts ?? {}; return new Map(Object.entries(o).filter(([k]) => MARK.test(k)).map(([k, v]) => [k, Object.fromEntries(LANGS.flatMap((g) => (typeof v?.[g] === "string" && v[g].trim() ? [[g, v[g].trim()]] : [])))])); }
  if (ext) return prose(s);
  throw new Error("kind");
}

export type Change = { key: string; sheet: string; label: string; lang: Lang; from: string; to: string; /** Why it cannot go in as it is. */ bad?: "gap" | "long" };
/** What the file would change, before anything is saved. */
export function compare(cells: LabCell[], file: Read): { changes: Change[]; unknown: string[]; same: number } {
  const by = new Map(cells.map((c) => [mark(c), c])), changes: Change[] = [], unknown: string[] = []; let same = 0;
  for (const [k, v] of file) {
    const c = by.get(k);
    if (!c) { unknown.push(k); continue; }
    for (const g of LANGS) {
      const to = v[g]; if (to === undefined) continue;
      if (to.replace(/\s+/g, " ").trim() === c.now[g].replace(/\s+/g, " ").trim()) { same++; continue; }
      const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
      changes.push({ key: k, sheet: c.sheet, label: c.label, lang: g, from: c.now[g], to, ...(holes(c.base[g]) !== holes(to) ? { bad: "gap" as const } : to.length > 900 && to.length > c.base[g].length * 1.5 ? { bad: "long" as const } : {}) });
    }
  }
  return { changes, unknown, same };
}
