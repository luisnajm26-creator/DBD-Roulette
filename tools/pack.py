"""Crea DBD-Ruleta.zip para publicarlo en Releases: la ruleta sin internet y el programa de Windows.

Uso (en Windows, desde la raíz del repo, con los cambios ya en un commit):  python tools/pack.py
Necesita la carpeta webview2/ (ver "Encima del juego" en README.md).
"""
import io
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "DBD-Ruleta.zip"
# img/survivors son los originales de las miniaturas: la página no los muestra
SKIP = [":!tools", ":!.github", ":!.gitignore", ":!.gitattributes", ":!img/survivors"]
LIBS = ["Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll", "LICENSE.txt"]

subprocess.run(["cmd", "/c", str(ROOT / "tools" / "overlay.cmd")], check=True)
page = subprocess.run(["git", "-C", str(ROOT), "archive", "--format=zip", "HEAD", "--", ".", *SKIP], check=True, capture_output=True).stdout
with zipfile.ZipFile(io.BytesIO(page)) as src, zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as out:
    for item in src.infolist():
        if not item.is_dir():
            out.writestr("DBD-Ruleta/" + item.filename, src.read(item))
    for name in ["DBD-Ruleta.exe", *(f"webview2/{lib}" for lib in LIBS)]:
        out.write(ROOT / name, "DBD-Ruleta/" + name)
print(OUT.name, round(OUT.stat().st_size / 1e6, 1), "MB")
