#!/usr/bin/env python3
"""Turn art/raw/*.png into game assets in demo/assets/.

Backdrops: scaled to 544 px high and centre-cropped to 960 px wide.
Characters: magenta keyed out, split into one PNG per figure.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "art/raw", ROOT / "demo/assets"
OUT.mkdir(parents=True, exist_ok=True)

BACKDROPS = {"station": "station", "square": "square", "cafe": "test_cafe",
             "inn_old": "inn_old", "inn_new": "inn_restored",
             "bakery": "bakery", "kitchen": "kitchen"}
SHEETS = {"chars": ["hero_front", "hero_back", "hero_side", "helper", "owner"],
          "chars2": ["chief", "baker"]}

for name, src in BACKDROPS.items():
    im = Image.open(RAW / f"{src}.png").convert("RGB")
    w = round(im.width * 544 / im.height)
    im = im.resize((w, 544), Image.LANCZOS)
    x = (w - 960) // 2
    im.crop((x, 0, x + 960, 544)).save(OUT / f"{name}.jpg", quality=90)

for sheet_name, figures in SHEETS.items():
    sheet = Image.open(RAW / f"{sheet_name}.png").convert("RGBA")
    px = sheet.load()
    for y in range(sheet.height):
        for x in range(sheet.width):
            r, g, b, _ = px[x, y]
            if r > 150 and b > 150 and g < 100 and abs(r - b) < 80:
                px[x, y] = (0, 0, 0, 0)

    alpha = sheet.getchannel("A")
    filled = [alpha.crop((x, 0, x + 1, sheet.height)).getbbox() is not None for x in range(sheet.width)]
    runs, start = [], None
    for x, f in enumerate(filled + [False]):
        if f and start is None:
            start = x
        elif not f and start is not None:
            if x - start > 30:
                runs.append((start, x))
            start = None
    assert len(runs) == len(figures), f"expected {len(figures)} figures, found {len(runs)}"
    for name, (a, b) in zip(figures, runs):
        fig = sheet.crop((a, 0, b, sheet.height))
        fig = fig.crop(fig.getchannel("A").getbbox())
        h = 160
        fig.resize((round(fig.width * h / fig.height), h), Image.LANCZOS).save(OUT / f"{name}.png")
print("built", sorted(p.name for p in OUT.iterdir()))
