"""Actualiza las versiones de los archivos. Ejecutar antes de cada commit.

Uso (desde la raíz del repo):  python tools/stamp.py

1. Añade ?v=<hash> a los CSS y JS enlazados en index.html. GitHub Pages sirve los
   archivos con Cache-Control: max-age=600, así que sin esto los navegadores pueden
   seguir usando una versión vieja hasta 10 minutos después de publicar.
2. Genera sw-assets.js: la lista de archivos que el service worker (sw.js) guarda
   para usar la ruleta sin internet.

El hash cambia solo cuando cambia el contenido del archivo.
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
ASSETS = ROOT / "sw-assets.js"
LINK = re.compile(r'((?:href|src)=")((?:css|js|data)/[^"?]+)(?:\?v=[0-9a-f]+)?(")')
IMAGE_GLOBS = ("img/thumbs/*/*.webp", "img/perks/*.webp", "img/killerperks/*.webp", "img/killers/*.webp", "img/loadout/*.webp")

def short_hash(data: bytes) -> str:
    return hashlib.sha1(data).hexdigest()[:8]

def stamp(match):
    prefix, rel, suffix = match.groups()
    return f"{prefix}{rel}?v={short_hash((ROOT / rel).read_bytes())}{suffix}"

def write_if_changed(path: Path, text: str):
    if path.exists() and path.read_text(encoding="utf-8") == text:
        print(f"{path.name} ya estaba al día")
    else:
        path.write_text(text, encoding="utf-8", newline="\n")
        print(f"{path.name} actualizado")

html = LINK.sub(stamp, INDEX.read_text(encoding="utf-8"))
write_if_changed(INDEX, html)

icons = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "icons").glob("*.png"))
fonts = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "fonts").glob("*.woff2"))
core = ["./", "index.html", "manifest.webmanifest", *icons, *fonts]
core += [m.group(0).split('"')[1] for m in LINK.finditer(html)]
images = {p.relative_to(ROOT).as_posix(): short_hash(p.read_bytes())
          for pattern in IMAGE_GLOBS for p in sorted(ROOT.glob(pattern))}
fixed = b"".join((ROOT / p).read_bytes() for p in ["manifest.webmanifest", *icons, *fonts])
index_hash = short_hash(INDEX.read_bytes())
version = short_hash(index_hash.encode() + fixed + json.dumps(images, sort_keys=True).encode())

write_if_changed(ASSETS, "\n".join([
    "// Generado por tools/stamp.py — no editar a mano.",
    f'self.DBD_VERSION = "{version}";',
    f'self.DBD_INDEX_HASH = "{index_hash}";',
    f"self.DBD_CORE = {json.dumps(core, indent=1)};",
    f"self.DBD_IMAGES = {json.dumps(images, indent=0)};",
    "",
]))
