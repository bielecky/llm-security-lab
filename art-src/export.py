"""Converte os renders para a página. Uso: python art-src/export.py <pasta do render> (requer Pillow)

Aceita back, mid e front (capítulo 01, com scene.json), board (02), receipt (03), keys (04), wall e felt (05), switches (06), clock (07), day e clay (08): converte o que encontrar.
"""
import shutil
import sys
from pathlib import Path

from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "app/assets/scene"
BG = (16, 13, 22, 255)


def save(im, name, quality=86):
    im.save(out / f"{name}.webp", quality=quality, method=6)


if all((src / f"{n}.png").exists() for n in ("back", "mid", "front")):
    layers = {n: Image.open(src / f"{n}.png").convert("RGBA") for n in ("back", "mid", "front")}
    size = layers["back"].size
    layers = {n: im.resize(size) for n, im in layers.items()}
    for n, im in layers.items():
        save(im.convert("RGB") if n == "back" else im, n)
    flat = Image.alpha_composite(Image.alpha_composite(layers["back"], layers["mid"]), layers["front"])
    save(flat.convert("RGB").resize((1200, 675)), "thumb", 84)
    shutil.copy(src / "scene.json", out / "scene.json")
for n in ("board", "receipt", "keys", "wall", "felt", "switches", "clock", "day", "clay"):
    if (src / f"{n}.png").exists():
        im = Image.open(src / f"{n}.png").convert("RGBA")
        im = Image.alpha_composite(Image.new("RGBA", im.size, BG), im).convert("RGB")
        save(im, n)
        if n not in ("felt", "clay"):
            save(im.resize((1200, 675)), f"{n}-thumb", 84)
