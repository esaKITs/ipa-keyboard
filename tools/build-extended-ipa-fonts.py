#!/usr/bin/env python3
"""Add seven Unicode 17 IPA marks to renamed OFL font derivatives.

Requires fonttools[woff] and brotli. Existing glyphs and positioning remain
intact. Source fonts and their OFL notices are retained beside the derivatives.
"""
import copy
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
PAIRS = {
    0x1ADB: 0x031E,
    0x1AE0: 0x0318,
    0x1AE1: 0x0319,
    0x1AE2: 0x0320,
    0x1AE3: 0x033A,
    0x1AE4: 0x033B,
    0x1AE5: 0x033C,
}
FONTS = [
    ("doulos", "DoulosSIL-Regular.woff2", "esaKITs IPA Serif", "esaKITsIPASerif"),
    ("andika", "Andika-Regular.woff2", "esaKITs IPA Sans", "esaKITsIPASans"),
]


def duplicate_coverage(font, coverage, records, template, additions, adjust=None):
    if template not in coverage.glyphs:
        return
    source = records[coverage.glyphs.index(template)]
    entries = dict(zip(coverage.glyphs, records))
    for glyph in additions:
        record = copy.deepcopy(source)
        if adjust:
            adjust(glyph, record)
        entries[glyph] = record
    coverage.glyphs = sorted(entries, key=font.getGlyphID)
    records[:] = [entries[glyph] for glyph in coverage.glyphs]


def add_marks(font):
    cmap = font.getBestCmap()
    template = cmap[0x1AC8]  # Existing above mark with full mark/mkmk support.
    source_set = font.getGlyphSet()
    target_bottom = font["glyf"][template].yMin
    template_top = font["glyf"][template].yMax
    original_order = list(font.getGlyphOrder())
    additions = []
    for target, source in PAIRS.items():
        source_name = cmap[source]
        glyph_name = f"uni{target:04X}"
        if target in cmap:
            raise ValueError(f"Source font already has U+{target:04X}")
        bounds = BoundsPen(source_set)
        source_set[source_name].draw(bounds)
        delta_y = target_bottom - bounds.bounds[1]
        pen = TTGlyphPen(None)
        source_set[source_name].draw(TransformPen(pen, (1, 0, 0, 1, 0, delta_y)))
        glyph = pen.glyph()
        font["glyf"][glyph_name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][glyph_name] = (0, glyph.xMin)
        additions.append(glyph_name)
    font.setGlyphOrder(original_order + additions)
    for table in font["cmap"].tables:
        if table.isUnicode() and table.format in (4, 12):
            table.cmap.update({code: f"uni{code:04X}" for code in PAIRS})
    gdef = font["GDEF"].table
    for glyph in additions:
        gdef.GlyphClassDef.classDefs[glyph] = 3
    if gdef.MarkAttachClassDef and template in gdef.MarkAttachClassDef.classDefs:
        for glyph in additions:
            gdef.MarkAttachClassDef.classDefs[glyph] = gdef.MarkAttachClassDef.classDefs[template]
    if gdef.MarkGlyphSetsDef:
        for coverage in gdef.MarkGlyphSetsDef.Coverage:
            if template in coverage.glyphs:
                coverage.glyphs = sorted(coverage.glyphs + additions, key=font.getGlyphID)

    def adjust_stack(glyph_name, record):
        delta = font["glyf"][glyph_name].yMax - template_top
        for anchor in record.Mark2Anchor:
            if anchor:
                anchor.YCoordinate += delta

    attached = 0
    stacked = 0
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            if lookup.LookupType == 4 and template in table.MarkCoverage.glyphs:
                duplicate_coverage(font, table.MarkCoverage, table.MarkArray.MarkRecord, template, additions)
                table.MarkArray.MarkCount = len(table.MarkCoverage.glyphs)
                attached += 1
            if lookup.LookupType == 6:
                duplicate_coverage(font, table.Mark1Coverage, table.Mark1Array.MarkRecord, template, additions)
                table.Mark1Array.MarkCount = len(table.Mark1Coverage.glyphs)
                if template in table.Mark2Coverage.glyphs:
                    duplicate_coverage(font, table.Mark2Coverage, table.Mark2Array.Mark2Record,
                                       template, additions, adjust_stack)
                    stacked += 1
                table.Mark2Array.Mark2Count = len(table.Mark2Coverage.glyphs)
    if not attached or not stacked:
        raise ValueError("Above-mark attachment or stacking lookup missing")


def rename(font, family, postscript):
    names = {
        1: family, 2: "Regular", 3: f"1.001;esaKITs;{postscript}-Regular",
        4: family + " Regular", 5: "Version 1.001", 6: postscript + "-Regular",
        16: family, 17: "Regular", 18: family + " Regular",
        21: family, 22: "Regular", 25: postscript,
    }
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
        if record.nameID == 0:
            value = record.toUnicode() + "; Unicode 17 IPA additions copyright (c) 2026 Tetsuya Esaki / esaKITs"
            record.string = value.encode(record.getEncoding(), errors="replace")
    font["head"].fontRevision = 1.001
    if "DSIG" in font:
        del font["DSIG"]


def ranges(values):
    result = []
    for value in sorted(values):
        if result and value == result[-1][1] + 1:
            result[-1][1] = value
        else:
            result.append([value, value])
    return result


def main():
    coverage = {}
    for key, source, family, postscript in FONTS:
        font = TTFont(ROOT / "fonts" / source, recalcTimestamp=False)
        add_marks(font)
        rename(font, family, postscript)
        font.flavor = None
        font.save(ROOT / "fonts" / f"{postscript}-Regular.ttf")
        font.flavor = "woff2"
        font.save(ROOT / "fonts" / f"{postscript}-Regular.woff2")
        coverage[key] = ranges(font.getBestCmap())
        print(f"{family}: seven marks, zero advance, base attachment and stacking")
    (ROOT / "fonts" / "ipa-font-coverage.json").write_text(
        json.dumps(coverage, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
