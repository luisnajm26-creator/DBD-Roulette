"""Dibuja los iconos de la app (una ruleta), sin usar imágenes del juego.

Uso (desde la raíz del repo):  python tools/make_icons.py      (requiere Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
BG, RED, DARK, CREAM, ORANGE = "#0a0a0a", "#8B1A1A", "#1c1c1c", "#E8DCC8", "#C4622D"
BIG = 2048  # se dibuja grande y se reduce para suavizar los bordes

def wheel(scale: float) -> Image.Image:
    """scale = diámetro de la ruleta respecto al lado del icono."""
    im = Image.new("RGB", (BIG, BIG), BG)
    d = ImageDraw.Draw(im)
    c, r = BIG / 2, BIG * scale / 2
    box = [c - r, c - r, c + r, c + r]
    for i in range(8):
        d.pieslice(box, i * 45 - 90, i * 45 - 45, fill=RED if i % 2 == 0 else DARK)
    d.ellipse(box, outline=CREAM, width=int(r * 0.07))
    hub = r * 0.24
    d.ellipse([c - hub, c - hub, c + hub, c + hub], fill=BG, outline=CREAM, width=int(r * 0.06))
    w = r * 0.20
    d.polygon([(c - w, c - r - w * 0.55), (c + w, c - r - w * 0.55), (c, c - r + w * 1.25)], fill=ORANGE)
    return im

OUT.mkdir(exist_ok=True)
for name, size, scale in (("icon-192.png", 192, 0.84), ("icon-512.png", 512, 0.84),
                          ("icon-maskable-512.png", 512, 0.62), ("apple-touch-icon.png", 180, 0.76)):
    wheel(scale).resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)
    print(name, (OUT / name).stat().st_size // 1024, "KB")
