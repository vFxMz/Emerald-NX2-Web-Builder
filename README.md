<p align="center">
  <img src="logo.png" alt="Emerald NX2" width="360">
</p>

# Emerald NX2: web builder

The web builder of [Emerald NX2](https://github.com/vFxMz/Emerald-NX2), the
Nintendo Switch 2 port of Emerald 3DS. It makes the SD card folder from your own
Pokémon Emerald ROM, English, Italian, Spanish, French or German, entirely inside
your browser: the ROM is
never uploaded.

## Use it

1. Choose your ROM. The language is detected automatically.
2. Press **Build the folder** and download the ZIP.
3. Extract it to the root of the SD card. You get `switch/emerald-nx2/`.

## Run it on your PC

```sh
python -m http.server 8000 --bind 127.0.0.1
```

then open http://localhost:8000 (the first run downloads the tools, which needs a
connection).

## What is in this repository

| File | What it is |
| :--- | :--- |
| `index.html`, `style.css`, `app.js`, `i18n.js` | The page, in English and Italian. |
| `worker.js` | Runs the builder in the browser and makes the ZIP. |
| `Emerald3DS-WebPayload.zip`, `web-manifest.json` | The pieces the page downloads: the game programs, the recipe that rebuilds the data pack from your ROM, and the builder. They contain no ROM data. |

The sources and the tools that make the payload are in the
[main repository](https://github.com/vFxMz/Emerald-NX2), in `switch_port/web`.
The payload must be regenerated every time the game changes.

## Credits and licence

Based on the [Emerald 3DS builder](https://github.com/ZallaxDev/emerald-3ds) and
[Pyodide](https://pyodide.org). Design inspired by
[emerald-3ds.com](https://emerald-3ds.com) and the
[nfsmw-nx installer](https://stevensnd.github.io/nfsmw-nx-installer/) by StevensND.
Switch 2 port by [vFxMz](https://github.com/vFxMz).

[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Unofficial fan
project, not affiliated with Nintendo, Game Freak, Creatures or The Pokémon Company.
Provided as is: you take full responsibility for its use.
