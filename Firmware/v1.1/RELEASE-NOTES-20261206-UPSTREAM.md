# MeatLoaf Carrier Board ClausS V1.1 firmware — 2026-12-06

## Source

- Upstream repository: `idolpx/meatloaf`
- Commit: `1afd1c35ac1b04948da6dad4a775ffa20e8a608c`
- N8R8 environment: `clauss-v1_1-n8r8`
- N16R8 environment: `clauss-v1_1-n16r8`

The build uses the board definitions, shared pin map and settings now included
in the official MeatLoaf repository. No personal Wi-Fi credentials or local
development paths are included.

## Build and validation

Both variants were built with PlatformIO Espressif32 6.13.0, ESP-IDF 5.5.3
and LittleFS. The firmware, bootloader, partition table and complete LittleFS
image were generated for each variant.

The release packaging validation confirmed:

- ESP32-S3 bootloader at offset `0x0000`
- partition table at offset `0x8000`
- application and LittleFS images fit their declared partitions
- LittleFS image size exactly matches the storage partition
- N8R8 partition layout ends at 8 MB
- N16R8 partition layout ends at 16 MB

The N8R8 package has not been tested on physical hardware because no N8R8
board was available. A device test is therefore still recommended before
treating that variant as hardware-verified.

## Packages

- `clauss-v1_1-n8r8-1afd1c35ac1b04948da6dad4a775ffa20e8a608c.zip`
- `clauss-v1_1-n16r8-1afd1c35ac1b04948da6dad4a775ffa20e8a608c.zip`

Use the package matching the installed ESP32-S3 module. The N16R8 package
includes the local WebUI; the N8R8 package does not include it because of its
smaller flash capacity.
