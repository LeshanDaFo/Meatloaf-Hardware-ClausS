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
const installer = document.querySelector("esp-web-install-button");
const download = document.querySelector("#download");
const name = document.querySelector("#name");
const details = document.querySelector("#details");

let catalog = {};
let catalogAvailable = false;
let installerReady = false;
let localSelection = null;
let localUrls = [];
let zipLibraryPromise;

function releaseLocalUrls() {
  for (const url of localUrls) URL.revokeObjectURL(url);
  localUrls = [];
  localSelection = null;
}

function showSelection(selected) {
  panel.hidden = !selected;
  installer.hidden = !selected || !installerReady;
  if (!selected) {
    installer.removeAttribute("manifest");
    return;
  }

  installer.setAttribute("manifest", selected.manifest);
  name.textContent = selected.name;
  details.textContent = selected.details;
  download.hidden = !selected.download;
  if (selected.download) download.href = selected.download;
  else download.removeAttribute("href");

  status.textContent = installerReady ? "" :
    "Browser installation requires Web Serial and ESP Web Tools." +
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
    const data = await entry.async("uint8array", ({ percent }) => {
      status.textContent = `Checking ${filename} (${index + 1}/${REQUIRED_FILES.length})… ${Math.round(percent)}%`;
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
  const parts = validated.parts.map(({ offset, data }) => {
    const path = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
    localUrls.push(path);
    return { path, offset };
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

  panel.hidden = true;
  installer.hidden = true;
  status.textContent = "Checking local firmware package…";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  try {
    localSelection = await readLocalPackage(file);
    showSelection(localSelection);
  } catch (error) {
    console.error(error);
    releaseLocalUrls();
    localPackage.value = "";
    showSelection(null);
    status.textContent = `Local firmware package rejected: ${error.message}`;
  }
}

function refreshSelection() {
  if (firmwareSource.value === "local") showLocalSelection();
  else showCatalogSelection();
}

async function enableInstaller() {
  if (!window.isSecureContext || !("serial" in navigator)) return;
  try {
    await import("https://unpkg.com/esp-web-tools@10.1.1/dist/web/install-button.js?module");
    await customElements.whenDefined("esp-web-install-button");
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

init();
