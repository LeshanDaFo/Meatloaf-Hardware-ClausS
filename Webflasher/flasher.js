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
const progressPanel = document.querySelector("#progress-panel");
const progressLabel = document.querySelector("#progress-label");
const progressValue = document.querySelector("#progress-value");
const progressBar = document.querySelector("#progress-bar");
const progressDetail = document.querySelector("#progress-detail");
const eraseDevice = document.querySelector("#erase-device");
const installConfirmation = document.querySelector("#install-confirmation");
const installConfirmationText = document.querySelector("#install-confirmation-text");
const activateInstaller = installer.querySelector("button[slot='activate']");

let catalog = {};
let catalogAvailable = false;
let installerReady = false;
let localSelection = null;
let localUrls = [];
let zipLibraryPromise;
let trackedInstallDialog = null;
let installProgressTimer = null;
let selectedParts = [];
let selectionRequest = 0;
let confirmedErase = false;
let allowInstallerActivation = false;

const PART_LABELS = {
  "bootloader.bin": "Bootloader",
  "partitions.bin": "Partition table",
  "main.bin": "Main firmware",
  "update.bin": "Update firmware",
  "storage.bin": "LittleFS filesystem",
};

function showProgress(label, value, detail = "", state = "active") {
  progressPanel.hidden = false;
  progressPanel.dataset.state = state;
  progressLabel.textContent = label;
  progressDetail.textContent = detail;

  if (Number.isFinite(value)) {
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    progressBar.value = percent;
    progressValue.textContent = `${percent}%`;
  } else {
    progressBar.removeAttribute("value");
    progressValue.textContent = "";
  }
}

function hideProgress() {
  progressPanel.hidden = true;
  progressPanel.removeAttribute("data-state");
  progressBar.removeAttribute("value");
  progressValue.textContent = "";
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function partFilename(path) {
  try {
    const pathname = new URL(path, window.location.href).pathname;
    return pathname.slice(pathname.lastIndexOf("/") + 1);
  } catch {
    return path;
  }
}

function partDescription(filename) {
  return PART_LABELS[filename] || "Firmware image";
}

async function loadSelectionParts(selected) {
  const request = ++selectionRequest;
  if (!selected) {
    selectedParts = [];
    return;
  }
  if (selected.parts) {
    selectedParts = selected.parts;
    return;
  }

  try {
    const manifestUrl = new URL(selected.manifest, window.location.href);
    const manifestResponse = await fetch(manifestUrl, { cache: "no-store" });
    if (!manifestResponse.ok) throw new Error("Firmware manifest unavailable.");
    const manifest = await manifestResponse.json();
    const build = manifest.builds?.find(({ chipFamily }) => chipFamily === "ESP32-S3");
    if (!build) throw new Error("ESP32-S3 build missing from manifest.");

    const parts = await Promise.all(build.parts.map(async ({ path, offset }) => {
      const url = new URL(path, manifestUrl);
      const response = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (!response.ok) throw new Error(`Firmware image unavailable: ${path}`);
      const size = Number(response.headers.get("content-length"));
      if (!Number.isFinite(size) || size <= 0) {
        throw new Error(`Firmware image size unavailable: ${path}`);
      }
      return { filename: partFilename(path), offset, size };
    }));
    if (request === selectionRequest) selectedParts = parts;
  } catch (error) {
    console.warn("Detailed firmware part progress unavailable.", error);
    if (request === selectionRequest) selectedParts = [];
  }
}

function currentPart(percentage) {
  if (!selectedParts.length || selectedParts.some(({ size }) => !Number.isFinite(size))) return null;
  const total = selectedParts.reduce((sum, { size }) => sum + size, 0);
  const written = Math.min(total, Math.max(0, percentage / 100 * total));
  let start = 0;

  for (const [index, part] of selectedParts.entries()) {
    const end = start + part.size;
    if (written < end || index === selectedParts.length - 1) {
      const partPercentage = part.size
        ? Math.min(100, Math.max(0, (written - start) / part.size * 100))
        : 0;
      return { ...part, partPercentage };
    }
    start = end;
  }
  return null;
}

function detachEspWebToolsDialog(dialog) {
  if (dialog.dataset.detached === "true") return;
  const webToolsDialog = dialog.shadowRoot?.querySelector("ew-dialog");
  if (!webToolsDialog) return;

  // Keep the ESP Web Tools controller alive, but prevent its Lit view from
  // reopening the modal dialog on every progress update.
  dialog.requestUpdate = () => {};
  webToolsDialog.close();
  document.body.style.overflow = dialog._bodyOverflow || "";
  dialog.dataset.detached = "true";
}

function finishEspWebToolsDialog(dialog, delay = 0) {
  if (dialog.dataset.finishScheduled === "true") return;
  dialog.dataset.finishScheduled = "true";
  window.setTimeout(() => {
    document.body.style.overflow = dialog._bodyOverflow || "";
    dialog.dispatchEvent(new Event("closed"));
    dialog.remove();
  }, delay);
}

async function startConfirmedInstallation(dialog) {
  // Closing the ESP Web Tools modal normally closes its controller as well.
  // Replace that handler before rendering the INSTALL state so only the
  // presentation is closed; finishEspWebToolsDialog() performs the real
  // controller cleanup after success or failure.
  dialog._handleClose = () => {};
  dialog._startInstall(confirmedErase);

  // Match ESP Web Tools' normal two-step flow: first render the INSTALL
  // state, which resets its confirmation fields, and only then confirm it.
  // Calling both methods in the same render cycle leaves the controller in an
  // inconsistent state and can stall while connecting to the ESP32.
  await dialog.updateComplete;
  const start = dialog._confirmInstall();
  await Promise.all([dialog.updateComplete, start]);
  detachEspWebToolsDialog(dialog);
}

function updateInstallProgress(dialog) {
  // ESP Web Tools 10.1.1 keeps the flash state on its dialog but does not
  // expose it as an event on esp-web-install-button. The dependency is pinned,
  // so mirror that state here while its own installation dialog remains open.
  const flashState = dialog._installState;
  if (!flashState) {
    if (dialog._state === "DASHBOARD" && dialog.dataset.autoStarted !== "true") {
      dialog.dataset.autoStarted = "true";
      if (typeof dialog._startInstall !== "function" ||
          typeof dialog._confirmInstall !== "function") {
        showProgress(
          "Installation failed",
          undefined,
          "The installed ESP Web Tools version does not support the configured installation flow.",
          "error",
        );
        return;
      }

      startConfirmedInstallation(dialog).catch((error) => {
        console.error(error);
        showProgress("Installation failed", undefined, error.message, "error");
        finishEspWebToolsDialog(dialog);
      });
      showProgress(
        "Starting installation",
        undefined,
        confirmedErase
          ? "The complete device will be erased before writing."
          : "Only the required flash areas will be overwritten.",
      );
      return;
    }

    const detail = dialog._state === "INSTALL"
      ? "Confirm the installation in the ESP Web Tools dialog."
      : "Connecting to the selected serial device.";
    showProgress("Connecting to device", undefined, detail);
    return;
  }

  switch (flashState.state) {
    case "initializing":
      showProgress(
        "Connecting to ESP32",
        undefined,
        "Opening the serial connection and identifying the chip.",
      );
      break;
    case "preparing":
      showProgress(
        "Loading firmware images",
        undefined,
        firmwareSource.value === "local"
          ? "The ZIP has already been unpacked and checked. Preparing the five binary images for flashing."
          : "Downloading bootloader.bin, partitions.bin, main.bin, update.bin and storage.bin. No ZIP is unpacked.",
      );
      break;
    case "erasing":
      showProgress(
        "Erasing flash",
        undefined,
        "Erasing the ESP32 flash before writing the selected firmware.",
      );
      break;
    case "writing": {
      const { bytesTotal, percentage } = flashState.details;
      const part = currentPart(percentage);
      const bytesWritten = bytesTotal * percentage / 100;
      const partDetail = part
        ? `${partDescription(part.filename)} (${part.filename}) at 0x${part.offset.toString(16).padStart(8, "0")} · ${Math.round(part.partPercentage)}% of this image`
        : "Writing the selected firmware image";
      showProgress(
        part ? `Writing ${partDescription(part.filename)}` : "Writing firmware",
        percentage,
        `${partDetail} · ${formatBytes(bytesWritten)} of ${formatBytes(bytesTotal)} total`,
      );
      break;
    }
    case "finished": {
      showProgress("Installation complete", 100, "The ESP32 has been restarted.", "complete");
      if (dialog._client !== undefined) finishEspWebToolsDialog(dialog);
      break;
    }
    case "error":
      showProgress("Installation failed", undefined, flashState.message, "error");
      finishEspWebToolsDialog(dialog, 1000);
      break;
  }
}

function trackInstallDialog(dialog) {
  if (dialog === trackedInstallDialog) return;
  trackedInstallDialog = dialog;
  clearInterval(installProgressTimer);
  updateInstallProgress(dialog);
  installProgressTimer = setInterval(() => updateInstallProgress(dialog), 100);
  dialog.addEventListener("closed", () => {
    clearInterval(installProgressTimer);
    installProgressTimer = null;
    if (dialog._installState) {
      updateInstallProgress(dialog);
    } else {
      showProgress("Installation cancelled", undefined, "No firmware was written.");
    }
    trackedInstallDialog = null;
  }, { once: true });
}

const installDialogObserver = new MutationObserver(() => {
  const dialog = document.querySelector("ewt-install-dialog");
  if (dialog) trackInstallDialog(dialog);
});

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
    void loadSelectionParts(null);
    return;
  }

  installer.setAttribute("manifest", selected.manifest);
  void loadSelectionParts(selected);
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
  if (firmwareSource.value === "latest") {
    if (!trackedInstallDialog) hideProgress();
    showCatalogSelection();
  }
}

function showLocalSelection() {
  showSelection(localSelection);
  if (!localSelection) status.textContent = "Select a local firmware package.";
}

function selectFirmwareSource() {
  const useLocalPackage = firmwareSource.value === "local";
  localChoice.hidden = !useLocalPackage;
  if (useLocalPackage) {
    hideProgress();
    showLocalSelection();
    return;
  }

  releaseLocalUrls();
  localPackage.value = "";
  hideProgress();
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
      status.textContent = `Unpacking and checking ${filename} (${index + 1}/${REQUIRED_FILES.length})… ${Math.round(percent)}%`;
      const overall = ((index + percent / 100) / REQUIRED_FILES.length) * 100;
      showProgress(
        "Unpacking and checking local firmware package",
        overall,
        `${partDescription(filename)} (${filename}) · file ${index + 1} of ${REQUIRED_FILES.length}`,
      );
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
    parts: validated.parts.map(({ filename, offset, data }) => ({
      filename,
      offset,
      size: data.byteLength,
    })),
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
  showProgress("Opening local firmware package", undefined, file.name);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  try {
    localSelection = await readLocalPackage(file);
    showSelection(localSelection);
    showProgress("Firmware package ready", 100, file.name, "complete");
  } catch (error) {
    console.error(error);
    releaseLocalUrls();
    localPackage.value = "";
    showSelection(null);
    status.textContent = `Local firmware package rejected: ${error.message}`;
    showProgress("Firmware package rejected", undefined, error.message, "error");
  }
}

function refreshSelection() {
  if (firmwareSource.value === "local") showLocalSelection();
  else showCatalogSelection();
}

function requestInstallation(event) {
  if (allowInstallerActivation) {
    allowInstallerActivation = false;
    showProgress(
      "Waiting for device selection",
      undefined,
      "Select the ESP32 serial port in the browser dialog.",
    );
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  confirmedErase = eraseDevice.checked;
  installConfirmationText.textContent = confirmedErase
    ? `Install ${name.textContent}? The entire device will be erased first and all existing data will be lost.`
    : `Install ${name.textContent}? Only the required flash areas will be overwritten. The included LittleFS image will still replace the internal filesystem.`;
  installConfirmation.returnValue = "";
  installConfirmation.showModal();
}

function continueConfirmedInstallation() {
  if (installConfirmation.returnValue !== "install") return;
  allowInstallerActivation = true;
  activateInstaller.click();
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
  activateInstaller.addEventListener("click", requestInstallation);
  installConfirmation.addEventListener("close", continueConfirmedInstallation);
  window.addEventListener("beforeunload", releaseLocalUrls);
  installDialogObserver.observe(document.body, { childList: true });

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
