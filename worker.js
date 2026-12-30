// The upstream builder under Pyodide (web.run_web_build), then the SD card ZIP.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";

async function bytes(url) {
  const r = await fetch(url, {cache: "no-cache"});
  if (!r.ok) throw new Error(url + ": HTTP " + r.status);
  return new Uint8Array(await r.arrayBuffer());
}

async function build(file) {
  importScripts(PYODIDE + "pyodide.js");
  const py = await loadPyodide({indexURL: PYODIDE});
  await py.loadPackage(["pillow", "lzma"]);  // the manifest's pythonRuntime
  for (const d of ["/work/payload", "/rom", "/out"]) py.FS.mkdirTree(d);
  py.unpackArchive(await bytes("Emerald3DS-WebPayload.zip"), "zip", {extractDir: "/work/payload"});
  const rom = "/rom/rom" + (file.name.toLowerCase().endsWith(".zip") ? ".zip" : ".gba");
  py.FS.writeFile(rom, new Uint8Array(await file.arrayBuffer()));
  py.globals.set("rom_path", rom);
  py.globals.set("js_progress", (stage, fraction) =>
    postMessage({type: "progress", stage, fraction}));
  const res = JSON.parse(py.runPython(`
import sys
sys.path.insert(0, "/work/payload/python")
from emerald3ds_builder.web import run_web_build
run_web_build(rom_path, "/work/payload/payload", "/out/emerald3ds.pak", js_progress,
              "/work/payload/web-manifest.json", None)
`));
  if (!res.ok) {
    const e = res.error;
    postMessage({type: "error", code: e.code, detail: e.message + " " + (e.hint || "")});
    return;
  }
  postMessage({type: "progress", stage: "verify", fraction: 0.99, status: "zipping"});
  // The SD card layout: the executables, the pack, the default settings and licences.
  py.runPython(`
import json, zipfile
from pathlib import Path
from emerald3ds_builder.rom import load_rom
from emerald3ds_builder.web import supported_sha1s
from emerald3ds_builder.webmanifest import variant_for
root = Path("/work/payload")
manifest = json.loads((root / "web-manifest.json").read_text(encoding="utf-8"))
base = manifest["install"]["directory"] + "/"
# the game executable of the language of this ROM
assets = variant_for(manifest, load_rom(Path(rom_path), supported_sha1s(manifest)).sha1)["assets"]
with zipfile.ZipFile("/out/sd.zip", "w", zipfile.ZIP_STORED) as z:
    for key, name in (("smdh", "emerald-nx2.nro"), ("threeDsx", "emerald-game.nro")):
        z.write(root / assets[key]["path"], base + name)
    z.write("/out/emerald3ds.pak", base + "emerald3ds.pak")
    # the engine files of this language, next to its game executable
    data = (root / assets["threeDsx"]["path"]).parent / "data"
    for p in sorted(data.rglob("*")):
        if p.is_file():
            z.write(p, base + "data/" + p.relative_to(data).as_posix())
    for p in sorted((root / "payload/defaults").glob("*")):
        z.write(p, base + p.name)
    # Every licence and notice, whole, in one file (the voxel renderer's MIT
    # notice must travel with the game).
    rule = "=" * 72
    z.writestr(base + "LICENSES.txt", "".join(
        f"{rule}\\n{p.name}\\n{rule}\\n\\n{p.read_text(encoding='utf-8').strip()}\\n\\n"
        for p in sorted((root / "licenses").glob("*"))))
`);
  const zip = new Blob([py.FS.readFile("/out/sd.zip")], {type: "application/zip"});
  const followers = res.result.followers;
  postMessage({type: "done", zip, followers: !!followers && followers.sprites > 0});
}

onmessage = ({data}) => build(data.file).catch((e) =>
  postMessage({type: "error", code: "stopped", detail: String(e).slice(-400)}));
