import {
  REQUIRED_FILES,
  crc32,
  validateFirmwarePackage,
} from "./firmware-package.mjs?v=20261216-local-performance";

const board = document.querySelector("#board");
const module = document.querySelector("#module");
const firmwareSource = document.querySelector("#firmware-source");
const localChoice = document.querySelector("#local-choice");
const localPackage = document.querySelector("#local-package");
const status = document.querySelector("#status");
const panel = document.querySelector("#package");
const installer = document.querySelector("#install");
const download = document.querySelector("#download");
const name = document.querySelector("#name");
const details = document.querySelector("#details");

let catalog = {};
let catalogAvailable = false;
let installerReady = false;
let localSelection = null;
let localUrls = [];
let zipLibraryPromise;
let selectedFirmware = null;
let flashLibrary;
let busy = false;
let startedAt = null;
let elapsedTimer = null;
let atLineStart = true;
const $ = (id) => document.getElementById(id);

function releaseLocalUrls() {
  for (const url of localUrls) URL.revokeObjectURL(url);
  localUrls = [];
  localSelection = null;
}

function showSelection(selected) {
  selectedFirmware = selected;
  panel.hidden = !selected;
  installer.hidden = !selected || !installerReady;
  if (!selected) {

    return;
  }


  name.textContent = selected.name;
  details.textContent = selected.details;
  download.hidden = !selected.download;
  if (selected.download) download.href = selected.download;
  else download.removeAttribute("href");

  status.textContent = installerReady ? "" :
    "Browser installation requires Web Serial and esptool-js." +
    (selected.download ? " The ZIP download is available." : "");
}

function catalogSelection() {
  const selected = catalog[board.value + "-" + module.value];
  if (!selected) return null;
  return {
    manifest: selected.manifest,
    download: selected.download,
    name: selected.name,
    details: selected.version + " · " + (selected.web
      ? "Web interface included in LittleFS"
      : "Web interface not included in LittleFS"),
  };
}

function showCatalogSelection() {
  const selected = catalogSelection();
  showSelection(selected);
  if (selected) return;
  status.textContent = !catalogAvailable
    ? "Firmware catalog unavailable. Local firmware packages can still be selected."
    : board.value && module.value
      ? "No firmware package is available for this combination."
      : "Select your board and module.";
}

function selectCatalogFirmware() {
  if (firmwareSource.value === "latest") showCatalogSelection();
}

function showLocalSelection() {
  showSelection(localSelection);
  if (!localSelection) status.textContent = "Select a local firmware package.";
}

function selectFirmwareSource() {
  const useLocalPackage = firmwareSource.value === "local";
  localChoice.hidden = !useLocalPackage;
  if (useLocalPackage) {
    showLocalSelection();
    return;
  }

  releaseLocalUrls();
  localPackage.value = "";
  showCatalogSelection();
}

async function loadZipLibrary() {
  if (!zipLibraryPromise) {
    zipLibraryPromise = import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm")
      .then((library) => library.default || library.JSZip);
  }
  const JSZip = await zipLibraryPromise;
  if (!JSZip) throw new Error("ZIP reader unavailable.");
  return JSZip;
}

async function readLocalPackage(file) {
  if (file.size > 64 * 1024 * 1024) throw new Error("Firmware ZIP is larger than 64 MB.");
  logLine("Opening local ZIP package...");
  const JSZip = await loadZipLibrary();
  const archive = await JSZip.loadAsync(file);
  const releaseEntry = archive.file("release.json");
  if (!releaseEntry) throw new Error("Firmware package is missing release.json.");

  let release;
  try {
    release = JSON.parse(await releaseEntry.async("string"));
  } catch {
    throw new Error("release.json is not valid JSON.");
  }

  const files = new Map();
  for (const [index, filename] of REQUIRED_FILES.entries()) {
    const entry = archive.file(filename);
    if (!entry || entry.dir) throw new Error(`Firmware package is missing ${filename}.`);
    logLine(`Unpacking and checking ${filename}...`);
    const data = await entry.async("uint8array", ({ percent }) => {
      status.textContent = `Checking ${filename} (${index + 1}/${REQUIRED_FILES.length})… ${Math.round(percent)}%`;
      setProgress("file", percent, filename);
      setProgress("overall", (index + percent / 100) / REQUIRED_FILES.length * 100, "Checking ZIP");
    });
    if (!entry._data || !Number.isInteger(entry._data.crc32) ||
        crc32(data) !== (entry._data.crc32 >>> 0)) {
      throw new Error(`Firmware package contains corrupted data in ${filename}.`);
    }
    files.set(filename, data);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  const validated = validateFirmwarePackage(release, files);
  releaseLocalUrls();
  const parts = validated.parts.map(({ offset, data, filename }) => {
    const path = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
    localUrls.push(path);
    return { path, offset, filename };
  });
  const manifest = {
    name: validated.description || file.name,
    version: validated.version,
    new_install_prompt_erase: true,
    new_install_improv_wait_time: 0,
    builds: [{ chipFamily: "ESP32-S3", improv: false, parts }],
  };
  const manifestUrl = URL.createObjectURL(new Blob(
    [JSON.stringify(manifest)],
    { type: "application/json" },
  ));
  localUrls.push(manifestUrl);

  return {
    manifest: manifestUrl,
    download: null,
    name: validated.description || file.name,
    details: `${validated.version} · Local firmware package · ${validated.flashSize / 1024 / 1024} MB flash`,
  };
}

async function selectLocalFirmware() {
  const file = localPackage.files[0];
  if (!file) {
    releaseLocalUrls();
    showLocalSelection();
    return;
  }

  setBusy(true);
  startLog("Checking local firmware package");
  panel.hidden = true;
  installer.hidden = true;
  status.textContent = "Checking local firmware package…";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  try {
    localSelection = await readLocalPackage(file);
    showSelection(localSelection);
    logLine("ZIP validation successful.");
    setProgress("overall", 100, "ZIP validation complete");
  } catch (error) {
    console.error(error);
    releaseLocalUrls();
    localPackage.value = "";
    showSelection(null);
    status.textContent = `Local firmware package rejected: ${error.message}`;
    logLine(status.textContent);
    $("phase").textContent = "ZIP validation failed";
  } finally { setBusy(false); }
}

function refreshSelection() {
  if (firmwareSource.value === "local") showLocalSelection();
  else showCatalogSelection();
}

async function enableInstaller() {
  if (!window.isSecureContext || !("serial" in navigator)) return;
  try {
    flashLibrary = await import("https://cdn.jsdelivr.net/npm/esptool-js@0.7.1/+esm");
    installerReady = true;
    refreshSelection();
  } catch (error) {
    console.error(error);
    status.textContent = "Browser installer unavailable." +
      (firmwareSource.value === "latest" && catalogSelection()
        ? " The ZIP download is available."
        : "");
  }
}

async function init() {
  installer.addEventListener("click", installFirmware);
  $("install-log").addEventListener("scroll", () => {
    const el = $("install-log");
    $("follow-log").checked = el.scrollHeight - el.scrollTop - el.clientHeight < 12;
  });
  $("follow-log").addEventListener("change", () => { if ($("follow-log").checked) $("install-log").scrollTop = $("install-log").scrollHeight; });
  board.addEventListener("change", selectCatalogFirmware);
  module.addEventListener("change", selectCatalogFirmware);
  firmwareSource.addEventListener("change", selectFirmwareSource);
  localPackage.addEventListener("change", selectLocalFirmware);
  window.addEventListener("beforeunload", releaseLocalUrls);

  try {
    const response = await fetch("./firmware/catalog.json?v=20261216-firmware-12eb5ea0", {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Firmware catalog missing");
    catalog = await response.json();
    catalogAvailable = true;
  } catch (error) {
    console.error(error);
  }

  showCatalogSelection();
  await enableInstaller();
}

function setBusy(value) {
  busy = value;
  if (!value && elapsedTimer !== null) {
    clearInterval(elapsedTimer);
    elapsedTimer = null;
    updateElapsed();
  }
  for (const el of [board, module, firmwareSource, localPackage, installer, $("erase"), $("compress")]) el.disabled = value;
  installer.textContent = value ? "Working..." : "Connect and install";
  download.classList.toggle("disabled", value);
}
function formatElapsed() {
  const seconds = Math.floor(Math.max(0, performance.now() - startedAt) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, "0")).join(":");
}
function updateElapsed() { $("elapsed-time").textContent = formatElapsed(); }
function logText(text) {
  const el = $("install-log");
  const follow = $("follow-log").checked;
  let output = "";
  for (const chunk of String(text).split(/(\r\n|\n|\r)/)) {
    if (!chunk) continue;
    if (/^[\r\n]+$/.test(chunk)) {
      output += chunk;
      atLineStart = true;
    } else {
      if (atLineStart && $("timestamps").checked) output += `[${formatElapsed()}] `;
      output += chunk;
      atLineStart = false;
    }
  }
  el.append(document.createTextNode(output));
  if (follow) el.scrollTop = el.scrollHeight;
}
function logLine(text) { logText(text + "\n"); }
function setProgress(which, percent, label) {
  const bar = $(which === "overall" ? "overall" : "file-progress");
  const value = $(which + "-value");
  $(which === "overall" ? "phase" : "file-phase").textContent = label;
  if (percent === null) { bar.removeAttribute("value"); value.textContent = ""; }
  else { bar.value = Math.max(0, Math.min(100, percent)); value.textContent = `${Math.floor(bar.value)}%`; }
}
function startLog(label) {
  if (elapsedTimer !== null) clearInterval(elapsedTimer);
  startedAt = performance.now();
  atLineStart = true;
  updateElapsed();
  elapsedTimer = setInterval(updateElapsed, 250);
  $("progress-panel").hidden = false;
  $("install-log").textContent = "";
  $("follow-log").checked = true;
  setProgress("overall", null, label);
  setProgress("file", 0, "");
}
async function loadImages(selection) {
  const manifestUrl = new URL(selection.manifest, document.baseURI);
  const response = await fetch(manifestUrl);
  if (!response.ok) throw new Error("Cannot load firmware manifest.");
  const manifest = await response.json();
  const build = manifest.builds?.find(b => b.chipFamily === "ESP32-S3");
  if (!build || build.parts?.length !== REQUIRED_FILES.length) throw new Error("Invalid ESP32-S3 manifest.");
  const files = new Map();
  const entries = [];
  for (const part of build.parts) {
    const url = new URL(part.path, manifestUrl);
    const filename = part.filename || url.pathname.split("/").pop();
    if (!REQUIRED_FILES.includes(filename) || files.has(filename)) throw new Error("Unexpected firmware filename.");
    logLine(`Loading ${filename}...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Cannot load ${filename}.`);
    files.set(filename, new Uint8Array(await res.arrayBuffer()));
    entries.push({filename, offset: part.offset});
  }
  return validateFirmwarePackage({version: manifest.version, description: manifest.name, files: entries}, files);
}
async function installFirmware() {
  if (busy || !selectedFirmware || !flashLibrary) return;
  const selection = selectedFirmware;
  const erase = $("erase").checked;
  const compress = $("compress").checked;
  setBusy(true);
  startLog("Select serial port");
  let transport;
  let port;
  let completed = false;
  try {
    port = await navigator.serial.requestPort();
    if (!window.confirm(`Install ${selection.name}?\nInternal LittleFS will be replaced.${erase ? "\nALL flash contents will be erased." : ""}`)) {
      logLine("Installation cancelled by user.");
      $("phase").textContent = "Installation cancelled";
      return;
    }

    setProgress("overall", null, "Loading firmware images");
    const firmware = await loadImages(selection);
    logLine("Firmware layout validated.");
    const { ESPLoader, Transport } = flashLibrary;
    transport = new Transport(port, false);
    const loader = new ESPLoader({transport, baudrate: 460800, terminal: {
      clean() {}, write: logText, writeLine: logLine,
    }});
    setProgress("overall", null, "Connecting to ESP32-S3");
    const chip = await loader.main();
    if (!/^ESP32-S3(?:\b|$)/i.test(chip)) throw new Error(`Unsupported chip: ${chip}`);
    const expectedSize = `${firmware.flashSize / 1048576}MB`;
    const detectedSize = await loader.detectFlashSize();
    if (detectedSize !== expectedSize) throw new Error(`Flash size mismatch: expected ${expectedSize}, detected ${detectedSize || "unknown"}.`);
    logLine(`Flash size verified: ${detectedSize}`);
    if (erase) {
      setProgress("overall", null, "Erasing entire flash");
      await loader.eraseFlash();
      logLine("Full flash erase complete.");
    } else logLine("Full chip erase disabled.");
    logLine(`Data transfer: ${compress ? "compressed" : "uncompressed"}.`);
    const total = firmware.parts.reduce((n, p) => n + p.data.length, 0);
    let done = 0;
    for (const part of firmware.parts) {
      const label = `Writing ${part.filename}`;
      logLine(`${label} @ 0x${part.offset.toString(16).toUpperCase()}`);
      setProgress("file", 0, label);
      await loader.writeFlash({fileArray: [{data: part.data, address: part.offset}],
        flashMode: "keep", flashFreq: "keep", flashSize: "keep", eraseAll: false, compress,
        reportProgress: (_index, written, length) => {
          if (!(length > 0)) return;
          const fraction = Math.max(0, Math.min(1, written / length));
          setProgress("file", fraction * 100, label);
          setProgress("overall", Math.min(99, (done + part.data.length * fraction) / total * 100), "Writing firmware");
        }});
      done += part.data.length;
      logLine(`${part.filename} complete.`);
      setProgress("file", 100, `${part.filename} complete`);
    }
    setProgress("overall", 99, "Restarting device");
    await loader.after("hard_reset");
    completed = true;
  } catch (error) {
    console.error(error);
    logLine(`Installation stopped: ${error.message}`);
    $("phase").textContent = error.name === "NotFoundError" && !port ? "No serial port selected" : "Installation failed";
    if (!$("overall").hasAttribute("value")) $("overall").value = 0;
  } finally {
    if (transport) {
      try { await transport.disconnect(); }
      catch (error) { logLine(`Serial disconnect: ${error.message}`); if (completed) { completed = false; $("phase").textContent = "Written; disconnect failed"; } }
    }
    if (completed) { setProgress("overall", 100, "Installation complete"); logLine("Installation complete. Device restarted."); }
    setBusy(false);
  }
}
init();
