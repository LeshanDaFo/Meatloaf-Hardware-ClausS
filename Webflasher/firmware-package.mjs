const KIB = 1024;
const MIB = 1024 * KIB;

export const REQUIRED_FILES = [
  "bootloader.bin",
  "partitions.bin",
  "main.bin",
  "update.bin",
  "storage.bin",
];

const VALID_FLASH_SIZES = new Set([8 * MIB, 16 * MIB, 32 * MIB]);

const CRC32_TABLE = new Uint32Array(256);
for (let index = 0; index < CRC32_TABLE.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  CRC32_TABLE[index] = value >>> 0;
}

export function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = CRC32_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function parseOffset(value, filename) {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value !== "string" || !/^(?:0x[0-9a-f]+|[0-9]+)$/i.test(value)) {
    throw new Error(`Invalid flash address for ${filename}.`);
  }
  return Number.parseInt(value, value.toLowerCase().startsWith("0x") ? 16 : 10);
}

function partitionEntries(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 32) {
    throw new Error("partitions.bin is missing or invalid.");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const partitions = new Map();

  for (let position = 0; position + 32 <= bytes.byteLength; position += 32) {
    if (view.getUint16(position, true) !== 0x50aa) continue;
    const labelBytes = bytes.slice(position + 12, position + 28);
    const terminator = labelBytes.indexOf(0);
    const label = decoder.decode(terminator < 0 ? labelBytes : labelBytes.slice(0, terminator));
    if (!label || partitions.has(label)) throw new Error("Invalid partition table labels.");
    partitions.set(label, {
      offset: view.getUint32(position + 4, true),
      size: view.getUint32(position + 8, true),
    });
  }

  for (const label of ["main", "update", "storage"]) {
    if (!partitions.has(label)) throw new Error(`Partition table is missing ${label}.`);
  }
  return partitions;
}

function validatePartitionLayout(partitions) {
  const entries = ["main", "update", "storage"]
    .map((label) => ({ label, ...partitions.get(label) }))
    .sort((left, right) => left.offset - right.offset);

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (entry.offset < 0x10000 || entry.offset % 0x1000 || entry.size <= 0 || entry.size % 0x1000) {
      throw new Error(`Invalid ${entry.label} partition range.`);
    }
    if (index && entries[index - 1].offset + entries[index - 1].size > entry.offset) {
      throw new Error("Partition ranges overlap.");
    }
  }

  const flashSize = partitions.get("storage").offset + partitions.get("storage").size;
  if (!VALID_FLASH_SIZES.has(flashSize)) {
    throw new Error("Partition table does not describe an 8, 16 or 32 MB flash layout.");
  }
  return flashSize;
}

export function validateFirmwarePackage(release, files) {
  if (!release || typeof release !== "object" || Array.isArray(release)) {
    throw new Error("release.json is invalid.");
  }
  if (!Array.isArray(release.files)) throw new Error("release.json has no file list.");
  if (!(files instanceof Map)) throw new Error("Firmware package files are unavailable.");

  const listed = new Map();
  for (const entry of release.files) {
    if (!entry || typeof entry.filename !== "string" || !REQUIRED_FILES.includes(entry.filename)) {
      throw new Error("release.json contains an unsupported filename.");
    }
    if (listed.has(entry.filename)) throw new Error(`Duplicate entry for ${entry.filename}.`);
    const offset = parseOffset(entry.offset, entry.filename);
    if (offset < 0 || offset > 32 * MIB || offset % 0x1000) {
      throw new Error(`Invalid flash address for ${entry.filename}.`);
    }
    listed.set(entry.filename, offset);
  }

  for (const filename of REQUIRED_FILES) {
    const data = files.get(filename);
    if (!listed.has(filename)) throw new Error(`release.json is missing ${filename}.`);
    if (!(data instanceof Uint8Array) || data.byteLength === 0) {
      throw new Error(`Firmware package is missing ${filename}.`);
    }
  }

  const expectedFixed = new Map([
    ["bootloader.bin", 0],
    ["partitions.bin", 0x8000],
  ]);
  for (const [filename, offset] of expectedFixed) {
    if (listed.get(filename) !== offset) throw new Error(`Invalid flash address for ${filename}.`);
  }

  const partitions = partitionEntries(files.get("partitions.bin"));
  const flashSize = validatePartitionLayout(partitions);
  for (const label of ["main", "update", "storage"]) {
    const filename = `${label}.bin`;
    const partition = partitions.get(label);
    if (listed.get(filename) !== partition.offset) {
      throw new Error(`${filename} does not match the partition table.`);
    }
    if (files.get(filename).byteLength > partition.size) {
      throw new Error(`${filename} exceeds its partition.`);
    }
  }
  if (files.get("bootloader.bin").byteLength > 0x8000) {
    throw new Error("bootloader.bin exceeds its flash region.");
  }
  if (files.get("partitions.bin").byteLength > 0x1000) {
    throw new Error("partitions.bin exceeds its flash region.");
  }
  if (files.get("storage.bin").byteLength !== partitions.get("storage").size) {
    throw new Error("storage.bin is not a complete LittleFS image.");
  }

  const parts = REQUIRED_FILES
    .map((filename) => ({ filename, offset: listed.get(filename), data: files.get(filename) }))
    .sort((left, right) => left.offset - right.offset);

  return {
    version: typeof release.version === "string" && release.version ? release.version : "Unknown version",
    description: typeof release.description === "string" ? release.description : "Local firmware package",
    flashSize,
    parts,
  };
}
