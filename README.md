# DBD Ruleta · DBD Roulette

[Español](#español) · [English](#english)

**Jugar / Play:** https://luisnajm26-creator.github.io/DBD-Roulette/
&nbsp;·&nbsp; **Descargar para usar sin internet / Offline download:** [Releases](https://github.com/luisnajm26-creator/DBD-Roulette/releases/latest)

![Supervivientes: 18 personajes elegidos y 4 perks sorteadas](docs/screenshot-survivors.webp)

![Asesinos: un asesino sorteado con sus 4 perks, tres ya bloqueados por victoria](docs/screenshot-killers.webp)

---

## Español

Ruleta no oficial para *Dead by Daylight*: sortea **perks de supervivientes**, **asesinos** y **perks de asesino** (con modalidad de perks y add-ons). Es una sola página web, sin instalación ni cuentas, y funciona sin internet.

### Qué hace

- **Supervivientes:** marca los personajes que tienes con prestigio y la ruleta sortea 4 perks de entre las suyas (y, si quieres, de 14 perks generales).
  - Salen 4 perks el 80 % de las veces, 3 el 15 % y 2 el 5 %; las ranuras sobrantes quedan vacías.
  - Las perks de escape pesan el doble, y las que menos han salido en tus estadísticas son más probables.
  - Evita repetir las perks de la tirada anterior cuando hay suficientes para elegir.
- **Asesinos:** elige entre los asesinos disponibles. Si ganas la partida, lo bloqueas hasta reiniciar; si pierdes, sigue libre.
  - Con "Evento Modalidad" se sortea cuántas perks puedes usar: 4 (45 %), 3 (25 %), 2 (15 %), 1 (10 %) o 0 (5 %). Sin el evento son 4.
  - Después sortea esa cantidad de **perks de asesino** entre las generales y las de los asesinos que tengas marcados (favorece las que menos han salido). Se puede apagar.
- **Estadísticas** de qué perks (de superviviente y de asesino) y modalidades han salido, con buscador.
- **Historial** de tiradas y botón **Copiar build**.
- **Respaldo:** exporta tu progreso a un archivo e impórtalo en otro navegador o teléfono (en Estadísticas).
- **Instalable:** desde la web puedes instalarla como app en el teléfono o la PC, y sigue funcionando sin internet.
- **Buscador** de personajes y asesinos por nombre o por perk, español e inglés, sin importar acentos.
- Botones de **silencio** y de **animación rápida**; se usa con teclado (Tab, Enter, Espacio, Esc).
- Toda la lista de personajes cabe en pantalla sin hacer scroll: la cuadrícula se ajusta sola al tamaño de tu ventana.

Incluye 55 supervivientes, 45 asesinos, 179 perks de superviviente y 154 de asesino (actualizado al capítulo Terrifier, noviembre de 2026). Si el juego añade contenido nuevo y falta, abre un issue.

### Cómo usarla

- **En línea:** abre el link de arriba.
- **Como app:** en la web usa el botón **Instalar** (si tu navegador lo ofrece) o la opción "Instalar app" / "Agregar a pantalla de inicio" del menú. La primera visita descarga las imágenes (unos 12 MB); después abre sin internet.
- **Sin internet:** descarga el `.zip` de [Releases](https://github.com/luisnajm26-creator/DBD-Roulette/releases/latest), descomprímelo y abre `index.html` con doble clic.
- **Tus datos** (personajes elegidos, estadísticas, historial, idioma) se guardan en el navegador, por dirección: lo que guardes en la web no aparece en la copia local ni en otro navegador. Si borras los datos del sitio, se pierden.

### Encima del juego (Windows)

`DBD-Ruleta.exe` muestra la ruleta como una capa translúcida sobre *Dead by Daylight*: **F8** la abre y la oculta. Al ocultarla, las perks de la última tirada quedan en una esquina para que las equipes, sin bloquear los clics del juego.

- El juego debe estar en **ventana sin bordes**; en pantalla completa exclusiva la capa no se ve.
- Es una ventana normal siempre visible: no se inyecta en el juego ni lee su memoria. Aun así, el proyecto no puede garantizar cómo la tratará el anti-cheat; úsala bajo tu criterio.
- Usa WebView2, que ya viene con Windows 11, y guarda su propio progreso (pásalo con Exportar / Importar).

Para crearla, copia en una carpeta `webview2/` las tres bibliotecas del paquete [Microsoft.Web.WebView2](https://www.nuget.org/packages/Microsoft.Web.WebView2) (`Microsoft.Web.WebView2.Core.dll` y `Microsoft.Web.WebView2.WinForms.dll` de `lib/net462`, y `WebView2Loader.dll` de `runtimes/win-x64/native`) y ejecuta `tools\overlay.cmd`. El programa queda junto a `index.html` y necesita esa carpeta.

### Para desarrollar

No hay paso de compilación: son archivos estáticos (`index.html`, `css/`, `js/`, `data/`, `img/`).

```bash
python -m http.server 8000      # sirve la carpeta en http://localhost:8000
python tools/make_thumbs.py     # regenera img/thumbs/ (requiere: pip install pillow)
python tools/stamp.py           # actualiza los ?v= de index.html y la lista sin internet (sw-assets.js)
python tools/make_icons.py      # vuelve a dibujar los iconos de la app
node tools/check.js             # revisa codificación, imágenes, ids y traducciones
```

Antes de publicar cambios (código o imágenes) ejecuta `stamp.py` y luego `check.js`: sin el sello, los navegadores pueden seguir usando copias viejas.

**Agregar un personaje o asesino:** edita `data/survivors.js` o `data/killers.js` (y `data/killerperks.js` para las perks de asesino) y añade las imágenes.

| Qué | Dónde va la imagen |
|---|---|
| Superviviente | `img/survivors/<nombre en inglés, solo a-z y 0-9>.webp` (por ejemplo `dwightfairfield.webp`) |
| Asesino | la ruta del campo `img`, por ejemplo `img/killers/trapper.webp` |
| Icono de perk de superviviente | `img/perks/<nombre de la perk en inglés, solo a-z y 0-9>.webp` |
| Icono de perk de asesino | `img/killerperks/<nombre de la perk en inglés, solo a-z y 0-9>.webp` |

Después ejecuta `make_thumbs.py`, `stamp.py` y `check.js`.

### Aviso legal

Proyecto de fans, sin fines de lucro y **no afiliado** a Behaviour Interactive. *Dead by Daylight* y sus personajes, perks e imágenes son marcas registradas y propiedad de Behaviour Interactive Inc.; esas imágenes **no** están cubiertas por la licencia de este repositorio. Si eres titular de derechos y quieres que se retire algo, abre un issue.

Los nombres de las perks de asesino y varios iconos y retratos se tomaron de la [wiki de Dead by Daylight](https://deadbydaylight.wiki.gg) (texto bajo CC BY-NC-SA). Las fuentes Oswald y Lato usan la licencia SIL OFL ([detalle](fonts/NOTICE.md)).

El código se publica bajo la [licencia MIT](LICENSE).

---

## English

An unofficial roulette for *Dead by Daylight* that picks **survivor perks**, **killers** and **killer perks** (with a perk/add-on restriction). It is a single static web page: no install, no accounts, and it works offline.

### What it does

- **Survivors:** tick the characters you have prestiged and the wheel picks 4 perks from theirs (and optionally from 14 general perks).
  - You get 4 perks 80% of the time, 3 perks 15% and 2 perks 5%; the remaining slots stay empty.
  - Escape perks count double, and perks that have come up less in your stats are more likely.
  - It avoids repeating the previous spin's perks when there are enough to choose from.
- **Killers:** pick from the available killers. Win the match to lock that killer until you reset; lose and it stays available.
  - With "Mod Event" on, it rolls how many perks you may use: 4 (45%), 3 (25%), 2 (15%), 1 (10%) or 0 (5%). Without the event you get 4.
  - It then rolls that many **killer perks** from the general ones and those of the killers you ticked (favouring the least seen). You can turn this off.
- **Stats** of which perks (survivor and killer) and modes have come up, with search.
- **History** of spins and a **Copy build** button.
- **Backup:** export your progress to a file and import it on another browser or phone (inside Stats).
- **Installable:** from the website you can install it as an app on your phone or computer, and it keeps working offline.
- **Search** characters and killers by name or by perk, in Spanish or English, accent-insensitive.
- **Mute** and **fast animation** buttons; keyboard friendly (Tab, Enter, Space, Esc).
- The whole roster fits on screen without scrolling: the grid sizes itself to your window.

It ships with 55 survivors, 45 killers, 179 survivor perks and 154 killer perks (up to the Terrifier chapter, November 2026). If the game adds content that is missing, open an issue.

### How to use it

- **Online:** open the link above.
- **As an app:** on the website use the **Install** button (when your browser offers it) or its "Install app" / "Add to home screen" menu entry. The first visit downloads the images (about 12 MB); after that it opens offline.
- **Offline:** download the `.zip` from [Releases](https://github.com/luisnajm26-creator/DBD-Roulette/releases/latest), unzip it and double-click `index.html`.
- **Your data** (selected characters, stats, history, language) is stored in your browser, per address: what you save on the website does not show up in the local copy or in another browser. Clearing site data erases it.

### On top of the game (Windows)

`DBD-Ruleta.exe` shows the roulette as a translucent layer over *Dead by Daylight*: **F8** opens and hides it. While hidden, the perks from your last spin stay in a corner so you can equip them, without blocking the game's clicks.

- The game must run in **borderless window** mode; the layer is not visible over exclusive fullscreen.
- It is a normal always-on-top window: it does not inject into the game or read its memory. Even so, this project cannot guarantee how the anti-cheat will treat it; use it at your own discretion.
- It uses WebView2, which ships with Windows 11, and keeps its own progress (move it with Export / Import).

To build it, copy the three libraries from the [Microsoft.Web.WebView2](https://www.nuget.org/packages/Microsoft.Web.WebView2) package into a `webview2/` folder (`Microsoft.Web.WebView2.Core.dll` and `Microsoft.Web.WebView2.WinForms.dll` from `lib/net462`, and `WebView2Loader.dll` from `runtimes/win-x64/native`) and run `tools\overlay.cmd`. The program is created next to `index.html` and needs that folder.

### Development

There is no build step: it is plain static files (`index.html`, `css/`, `js/`, `data/`, `img/`).

```bash
python -m http.server 8000      # serves the folder at http://localhost:8000
python tools/make_thumbs.py     # regenerates img/thumbs/ (needs: pip install pillow)
python tools/stamp.py           # refreshes the ?v= links in index.html and the offline list (sw-assets.js)
python tools/make_icons.py      # redraws the app icons
node tools/check.js             # checks encoding, images, ids and translations
```

Before publishing changes (code or images) run `stamp.py` and then `check.js`: without the stamp, browsers may keep using stale copies.

**Adding a character or killer:** edit `data/survivors.js` or `data/killers.js` (and `data/killerperks.js` for killer perks) and add the images.

| What | Where the image goes |
|---|---|
| Survivor | `img/survivors/<English name, only a-z and 0-9>.webp` (for example `dwightfairfield.webp`) |
| Killer | the path in its `img` field, for example `img/killers/trapper.webp` |
| Survivor perk icon | `img/perks/<English perk name, only a-z and 0-9>.webp` |
| Killer perk icon | `img/killerperks/<English perk name, only a-z and 0-9>.webp` |

Then run `make_thumbs.py`, `stamp.py` and `check.js`.

### Legal

A non-profit fan project, **not affiliated** with Behaviour Interactive. *Dead by Daylight* and its characters, perks and images are trademarks and property of Behaviour Interactive Inc.; those images are **not** covered by this repository's license. If you are a rights holder and want something removed, please open an issue.

Killer perk names and several icons and portraits come from the [Dead by Daylight wiki](https://deadbydaylight.wiki.gg) (text under CC BY-NC-SA). The Oswald and Lato fonts are under the SIL OFL ([details](fonts/NOTICE.md)).

The code is released under the [MIT license](LICENSE).
