"""Generate per-character advance widths (em fractions) used by build-assets.mjs.

Run once on Windows (or edit FONT_FILES for another OS):

    python scripts/build-font-metrics.py

The generated scripts/font-metrics.json lets the SVG generator size pills,
chips and wrapped text without a browser.
"""
from __future__ import annotations

import json
import os
import sys

from PIL import ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS_DIR = os.path.join(os.environ.get("WINDIR", "C:\\Windows"), "Fonts")

FONT_FILES = {
    "serif": "georgia.ttf",
    "serifBold": "georgiab.ttf",
    "serifItalic": "georgiai.ttf",
    "sans": "segoeui.ttf",
    "sansSemi": "seguisb.ttf",
    "sansBold": "segoeuib.ttf",
    "mono": "consola.ttf",
    "monoBold": "consolab.ttf",
}

CHARSET = (
    "".join(chr(c) for c in range(32, 127))
    + "ÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿ"
    + "·—–…’‘“”«»°€→↗←↑↓×•≈"
)


def main() -> None:
    metrics: dict[str, dict[str, float]] = {}
    for key, filename in FONT_FILES.items():
        path = os.path.join(FONTS_DIR, filename)
        if not os.path.exists(path):
            sys.exit(f"Font not found: {path}")
        font = ImageFont.truetype(path, 1000)
        advances = {}
        for ch in CHARSET:
            advances[ch] = round(font.getlength(ch) / 1000.0, 4)
        metrics[key] = advances
    out = os.path.join(HERE, "font-metrics.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(metrics, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {out} ({os.path.getsize(out)} bytes)")


if __name__ == "__main__":
    main()
