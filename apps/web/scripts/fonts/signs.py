"""House signs and planets as a tiny web font (N74): wherever a page, an SVG or a canvas writes a sign or a planet, it shows
our own line drawing and never the phone's coloured emoji. Run: python3 scripts/fonts/signs.py  -> public/fonts/hov-signs.woff2
Needs: fonttools, brotli, skia-pathops. The drawings are those of components/icons/Icon.tsx and GlossGlyph.tsx."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
import pathops, os
C = lambda x, y, r: f"M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0"
D = {
 "♈": "M4 9c0-3 2-5 4.5-5S12 6 12 9v11M20 9c0-3-2-5-4.5-5S12 6 12 9",
 "♉": C(12, 15, 5) + "M4.5 4c1 4 4 6 7.5 6s6.5-2 7.5-6",
 "♊": "M5 4c4 1.5 10 1.5 14 0M5 20c4-1.5 10-1.5 14 0M9 5v14M15 5v14",
 "♋": C(7, 9.5, 2.5) + C(17, 14.5, 2.5) + "M7 7c3.5-2.5 10.5-2.5 13 2M17 17C13.5 19.5 6.5 19.5 4 15",
 "♌": C(7, 14.5, 3) + "M9.6 13C9 8.5 10.5 4 14 4c3.5 0 4.5 3.5 3 7s-3 6-1.5 8.5c1 1.5 3 1.5 4.5 .5",
 "♍": "M4 6c1.5 0 2 1 2 2v11M6 8c0-1.4 1-2 2-2s2 .6 2 2v11M10 8c0-1.4 1-2 2-2s2 .6 2 2v8.5c0 2 1.5 3.5 3.5 3.5M14 13c1.6-2 4.6-2.2 5.6-.2S19 18 15.5 20",
 "♎": "M4 20h16M4 16h5.3a4.5 4.5 0 1 1 5.4 0H20",
 "♏": "M4 6c1.5 0 2 1 2 2v11M6 8c0-1.4 1-2 2-2s2 .6 2 2v11M10 8c0-1.4 1-2 2-2s2 .6 2 2v9c0 2 1 3 3 3h4M17.5 17.5 20 20l-2.5 2.5",
 "♐": "M5 19 19 5M12.5 5H19v6.5M8 12l4 4",
 "♑": "M4 6c1.6 0 2.6 1 2.6 2.6V17M6.6 9c1-2.600 4.3-3.2 5.6-.8v9.2c0 2 1.5 3.3 3.2 3.3a3 3 0 1 0-3.2-3",
 "♒": "m3 10 3-2 3 2 3-2 3 2 3-2 3 2M3 16l3-2 3 2 3-2 3 2 3-2 3 2",
 "♓": "M6 4c3 4 3 12 0 16M18 4c-3 4-3 12 0 16M5 12h14",
 "☉": C(12, 12, 7.5) + C(12, 12, .5), "☽": "M10.5 3.5a8.5 8.5 0 1 1-5.5 13.5a7.2 7.2 0 0 0 5.5-13.5Z", "☾": "M13.5 3.5a8.5 8.5 0 1 0 5.5 13.5a7.2 7.2 0 0 1-5.5-13.500Z",
 "♀": C(12, 8.5, 5) + "M12 13.5v7.5M8.5 17.5h7", "♂": C(10, 14, 5.5) + "M14 10l6-6M15 4h5v5",
 "☿": C(12, 11, 4.2) + "M12 15.2V21M9 18.2h6M8 3.5a4 4 0 0 0 8 0",
 "♃": "M6 6.5C8 3 13 4 12 8.5 11.2 12 8 14 5.5 15.5H18M15.5 5v15", "♄": "M9 3.5V16M6 7h7M9 11.5c2-3 7-2.5 7 1.5 0 3-3 3.5-3 6 0 1.5 1.5 2 3 1.2",
 "♅": "M7 4v9M17 4v9M7 8.500h10M12 4v11.500" + C(12, 18, 2.5), "♆": "M6 5v4a6 6 0 0 0 12 0V5M12 4v17M9 17.500h6M4.500 6.500 6 5l1.500 1.500M16.500 6.500 18 5l1.500 1.500M10.500 5.500 12 4l1.500 1.500",
 "♇": C(12, 6, 2.6) + "M6.500 6a5.500 5.500 0 0 0 11 0M12 11.500V21M8.500 16.500h7",
 "☊": "M7.5 17C2.5 11 6 4 12 4s9.5 7 4.5 13" + C(6.3, 18.6, 1.9) + C(17.7, 18.6, 1.9), "☋": "M7.5 7C2.5 13 6 20 12 20s9.5-7 4.5-13" + C(6.3, 5.4, 1.9) + C(17.7, 5.4, 1.9),
}
S, W = 41, 1.55
order, cmap, glyphs, mets = [".notdef", "space"], {32: "space"}, {}, {".notdef": (500, 0), "space": (300, 0)}
for n in order: glyphs[n] = TTGlyphPen(None).glyph()
for ch, d in D.items():
    n = "u%04X" % ord(ch); p = pathops.Path(); parse_path(d, p.getPen()); p.stroke(W, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4); p.convertConicsToQuads(); p.simplify(fix_winding=True, keep_starting_points=False)
    pen = TTGlyphPen(None); p.draw(TransformPen(Cu2QuPen(pen, 1.0, reverse_direction=False), (S, 0, 0, -S, 8, 850)))
    g = pen.glyph(); order.append(n); cmap[ord(ch)] = n; glyphs[n] = g; mets[n] = (1000, 0)
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap, uvs=[(ord(c), 0xFE0E, None) for c in D]); fb.setupGlyf(glyphs)
gt = fb.font["glyf"]; fb.setupHorizontalMetrics({n: (mets[n][0], getattr(gt[n], "xMin", 0)) for n in order})
fb.setupHorizontalHeader(ascent=880, descent=-120); fb.setupNameTable({"familyName": "HOV Signs", "styleName": "Regular"}); fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=900, usWinDescent=150); fb.setupPost()
fb.font.flavor = "woff2"; o = os.path.join(os.path.dirname(__file__), "../../public/fonts/hov-signs.woff2"); fb.save(o); print(o, os.path.getsize(o))
