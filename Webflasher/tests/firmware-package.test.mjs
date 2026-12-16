import test from "node:test";
import assert from "node:assert/strict";
import { REQUIRED_FILES, crc32, validateFirmwarePackage } from "../firmware-package.mjs";

test("calculates the ZIP CRC-32 value used for package integrity checks", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

function partitionTable(flashSize = 8 * 1024 * 1024) {
  const bytes = new Uint8Array(0x1000);
  const view = new DataView(bytes.buffer);
  const entries = [
    ["main", 0x10000, 0x400000],
    ["update", 0x410000, 0x60000],
    ["storage", 0x470000, flashSize - 0x470000],
  ];
  const encoder = new TextEncoder();
  entries.forEach(([label, offset, size], index) => {
    const position = index * 32;
    view.setUint16(position, 0x50aa, true);
    view.setUint32(position + 4, offset, true);
    view.setUint32(position + 8, size, true);
    bytes.set(encoder.encode(label), position + 12);
  });
  return bytes;
}

function validPackage() {
  const partitions = partitionTable();
  const storageSize = 8 * 1024 * 1024 - 0x470000;
  const files = new Map([
    ["bootloader.bin", new Uint8Array(1024)],
    ["partitions.bin", partitions],
    ["main.bin", new Uint8Array(4096)],
    ["update.bin", new Uint8Array(4096)],
    ["storage.bin", new Uint8Array(storageSize)],
  ]);
  const offsets = {
    "bootloader.bin": "0x0000",
    "partitions.bin": "0x8000",
    "main.bin": "0x10000",
    "update.bin": "0x410000",
    "storage.bin": "0x470000",
  };
  const release = {
    version: "1.4.test",
    description: "Test package",
    files: REQUIRED_FILES.map((filename) => ({ filename, offset: offsets[filename] })),
  };
  return { release, files };
}

test("accepts a complete package matching its partition table", () => {
  const { release, files } = validPackage();
  const result = validateFirmwarePackage(release, files);
  assert.equal(result.version, "1.4.test");
  assert.equal(result.flashSize, 8 * 1024 * 1024);
  assert.deepEqual(result.parts.map(({ filename }) => filename), REQUIRED_FILES);
});

test("rejects a package with a missing binary", () => {
  const { release, files } = validPackage();
  files.delete("main.bin");
  assert.throws(() => validateFirmwarePackage(release, files), /missing main\.bin/);
});

test("rejects a flash address that differs from the partition table", () => {
  const { release, files } = validPackage();
  release.files.find(({ filename }) => filename === "storage.bin").offset = "0x480000";
  assert.throws(() => validateFirmwarePackage(release, files), /does not match the partition table/);
});

test("rejects an incomplete LittleFS image", () => {
  const { release, files } = validPackage();
  files.set("storage.bin", new Uint8Array(4096));
  assert.throws(() => validateFirmwarePackage(release, files), /not a complete LittleFS image/);
});

test("rejects a partition table outside supported flash sizes", () => {
  const { release, files } = validPackage();
  files.set("partitions.bin", partitionTable(12 * 1024 * 1024));
  assert.throws(() => validateFirmwarePackage(release, files), /8, 16 or 32 MB/);
});
