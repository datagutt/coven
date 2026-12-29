# Writes site/page/glyphs.blood: the outlines that the page draws in its pictures, taken from its fonts.
# The pictures need the shapes themselves, to know how far every point is from a letter.
# Run it after changing the words, with: uv run --with fonttools --with brotli tools/site/glyphs.py
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.svgLib.path import parse_path
from fontTools.varLib.instancer import instantiateVariableFont

site = Path(__file__).resolve().parents[2] / "site"
LETTERS = "COVENThreechats,onecat "
MARKS = {
    "twitch": "M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z",
    "kick": "M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z",
    "youtube": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
}

class Data(BasePen):
    """Absolute M, L, Q, C and Z, with the y axis pointing down."""
    def __init__(self, flip, places):
        super().__init__(None); self.out = []; self.flip = -1 if flip else 1; self.places = places
    def add(self, op, *points):
        text = " ".join(f"{round(v, self.places):g}" for x, y in points for v in (x, y * self.flip))
        self.out.append(op + text)
    def _moveTo(self, p): self.add("M", p)
    def _lineTo(self, p): self.add("L", p)
    def _qCurveToOne(self, a, b): self.add("Q", a, b)
    def _curveToOne(self, a, b, c): self.add("C", a, b, c)
    def _closePath(self): self.out.append("Z")

def contours(record):
    some = []
    for op, points in record:
        if op == "moveTo": some.append([])
        some[-1].append((op, points))
    return some

def replay(contour, pen):
    for op, points in contour: getattr(pen, op)(*points)

def box(contour):
    points = [p for _, ps in contour for p in ps if p]
    return min(x for x, _ in points), min(y for _, y in points), max(x for x, _ in points), max(y for _, y in points)

def mark(d):
    """A mark whose holes run the other way round, so that filling it without a rule leaves them open."""
    record = RecordingPen(); parse_path(d, record)
    all_, pen = contours(record.value), Data(False, 2)
    for one in all_:
        a = box(one)
        deep = sum(1 for other in all_ if other is not one and (b := box(other)) and b[0] < a[0] and b[1] < a[1] and b[2] > a[2] and b[3] > a[3])
        area = AreaPen(); replay(one, area)
        replay(one, pen if (area.value > 0) == (deep % 2 == 0) else ReverseContourPen(pen))
    return "".join(pen.out)

chango = TTFont(site / "fonts/chango.woff2")
glyphs, names = chango.getGlyphSet(), chango.getBestCmap()
said = TTFont(site / "fonts/familjen-grotesk.woff2")
bold = instantiateVariableFont(said, {"wght": 700}) if "fvar" in said else said
wide, called = bold["hmtx"], bold.getBestCmap()
em = bold["head"].unitsPerEm

out = ["// Made by tools/site/glyphs.py. Don't edit it by hand.", "namespace page", "", "/// How wide a letter of Chango is, and its outline, 1000 to the em with the baseline at 0.", "fn letter(c: u32) -> (f64, str) {", "    match c {"]
for c in sorted(set(LETTERS)):
    record, pen = DecomposingRecordingPen(glyphs), Data(True, 0)
    glyphs[names[ord(c)]].draw(record); replay(record.value, pen)
    out.append(f'        {ord(c)}u32 => ({glyphs[names[ord(c)]].width}.0, "{"".join(pen.out)}"),')
out += ["        _ => (0.0, \"\"),", "    }", "}", ""]
for name, d in MARKS.items(): out.append(f'const {name.upper()}_SHAPE: str = "{mark(d)}"')
widths = ",".join(str(round(wide[called[c]][0] * 1000 / em)) if c in called else "560" for c in range(32, 127))
out += ["", "/// How wide a letter of bold Familjen Grotesk is, for a size of 1.", "fn letter_width(c: u32) -> f64 {", f"    let all: [u16; 95] = [{widths}]", "    if c < 32u32 || c > 126u32 { return 0.56 }", "    all[(c - 32u32).to_u64()].to_f64() / 1000.0", "}", ""]
(site / "page/glyphs.blood").write_text("\n".join(out))
