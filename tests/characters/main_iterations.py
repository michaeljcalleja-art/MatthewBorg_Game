"""Lay out ordered in-engine fittings. Never reads an input photograph."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("rounds", nargs="+", type=Path, help="Directories of game portraits in chronological order")
parser.add_argument("--out", type=Path, default=Path("docs/characters/main/after/iterations.jpg"))
args = parser.parse_args()
n = len(args.rounds)
assert n >= 4
cell = 414
gap = 8
header = 94
margin = 16
height = 2 * (gap + cell + 36) + header + margin
canvas = Image.new("RGB", (n * (cell + gap) - gap + 2 * margin, height), "#0d192b")
draw = ImageDraw.Draw(canvas)
h = ImageFont.truetype("DejaVuSans-Bold.ttf", 28)
small = ImageFont.truetype("DejaVuSans.ttf", 19)
draw.text((margin, margin), "Matthew    /    Portrait fittings", font=h, fill="#ff9140")
draw.text((margin, 56), "Render sequence, left to right. The upper row uses the long portrait lens. The lower row uses the raised camera.", font=small, fill="#ffffff")
for r, (key, caption) in enumerate([("A", "With glasses"), ("B", "Without glasses")]):
    for i, folder in enumerate(args.rounds):
        frame = folder / f"portrait-{key}.png"
        with Image.open(frame) as source:
            assert source.height == source.width
            tile = source.convert("RGB").resize((cell, cell), Image.Resampling.LANCZOS)
        x, y = margin + i * (cell + gap), header + r * (cell + 36 + gap)
        canvas.paste(tile, (x, y))
        label = f"{i+1:02d}    {caption}"
        draw.text((x+4, y+cell+5), label, font=small, fill="white")
args.out.parent.mkdir(parents=True, exist_ok=True)
canvas.save(args.out, quality=94, subsampling=0)
print(args.out)
