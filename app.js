// The page: pick a ROM, run the builder in a worker, hand out the SD card ZIP.
const $ = (id) => document.getElementById(id);
const STEPS = ["rom", "data", "scenery", "verify"];
let file = null, worker = null, url = null;
let lang = "en";          // the default; the choice is remembered
try { if (localStorage.getItem("lang") === "it") lang = "it"; } catch (e) { /* storage off */ }
let status = "";          // the key of the line under the progress bar
let failure = null;       // [error code, detail]
let result = null;        // {bytes, followers}

const tr = (k) => TEXT[lang][k] || "";

/* Text with **bold** parts, built as DOM nodes (never as HTML). */
function setText(el, text) {
  el.textContent = "";
  text.split("**").forEach((part, i) => {
    if (!part) return;
    if (i % 2) {
      const b = document.createElement("strong");
      b.textContent = part;
      el.appendChild(b);
    } else {
      el.appendChild(document.createTextNode(part));
    }
  });
}

function render() {
  document.documentElement.lang = lang;
  document.title = tr("title");
  document.querySelectorAll("[data-t]").forEach((el) => {
    if (el.id === "dropTitle" && file) return;
    setText(el, tr(el.dataset.t));
  });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("status").textContent = tr(status);
  if (failure) $("error").textContent = (tr(failure[0]) || tr("failed")) + " " + failure[1];
  if (result) $("size").textContent = (result.bytes / 1048576).toFixed(1) + " MB" + (result.followers ? "" : tr("noFollowers"));
}

document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
  lang = b.dataset.lang;
  try { localStorage.setItem("lang", lang); } catch (e) { /* storage off */ }
  render();
}));
render();

fetch("web-manifest.json").then((r) => r.json())
  .then((m) => { $("versionPill").textContent = "v" + m.releaseVersion; })
  .catch(() => { $("versionPill").textContent = ""; });

function pick(f) {
  if (!f || worker) return;
  file = f;
  $("dropTitle").textContent = f.name;
  $("build").disabled = false;
  $("error").hidden = $("done").hidden = $("work").hidden = true;
}

$("rom").addEventListener("change", (e) => pick(e.target.files[0]));
const drop = $("drop");
drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("rom").click(); } });
["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", (e) => pick(e.dataTransfer.files[0]));

function step(name, finished) {
  const at = finished ? STEPS.length : Math.max(0, STEPS.indexOf(name));
  [...$("steps").children].forEach((li, i) => {
    li.className = i < at ? "ok" : i === at ? "now" : "";
  });
}

function stop(code, detail) {
  worker.terminate();
  worker = null;
  $("build").disabled = false;
  if (code) {
    failure = [code, detail || ""];
    render();
    $("error").hidden = false;
    $("work").hidden = true;
  }
}

$("build").addEventListener("click", () => {
  if (!file) return;
  $("build").disabled = true;
  $("error").hidden = $("done").hidden = true;
  $("work").hidden = false;
  $("progress").value = 0;
  status = "preparing";
  failure = result = null;
  render();
  step("rom");
  if (url) URL.revokeObjectURL(url);
  worker = new Worker("worker.js");
  worker.onerror = (e) => stop("stopped", e.message);
  worker.onmessage = ({data: m}) => {
    if (m.type === "progress") {
      step(m.stage);
      $("progress").value = m.fraction * 100;
      status = m.status || m.stage;
      render();
    } else if (m.type === "error") {
      stop(m.code, m.detail);
    } else {
      step(null, true);
      $("progress").value = 100;
      status = "ready";
      url = URL.createObjectURL(m.zip);
      $("download").href = url;
      result = {bytes: m.zip.size, followers: m.followers};
      render();
      $("done").hidden = false;
      stop();
    }
  };
  worker.postMessage({file});
});
