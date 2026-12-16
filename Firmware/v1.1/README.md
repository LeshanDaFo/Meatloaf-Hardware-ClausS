# Meatloaf PCB v1.1 firmware

## Current release

The current N8R8, N16R8 and N32R16V packages are built directly from official
Meatloaf commit
[`12eb5ea0`](https://github.com/idolpx/meatloaf/commit/12eb5ea0e46d5d384e1b427c6fe6c765fc81e860).
They use only the official Carrier Board ClausS V1.1 pin map, board settings,
PlatformIO environments and partition layouts. No older local firmware patches
are included.

Download the
[current V1.1 firmware release](https://github.com/LeshanDaFo/Meatloaf-Hardware-ClausS/releases/tag/pcb-v1.1-fw-20261216-12eb5ea0)
or select the matching V1.1 board and module in this repository's Webflasher.

| Module | Flash | PSRAM | Web interface in LittleFS |
| --- | ---: | ---: | --- |
| N8R8 | 8 MB | 8 MB | Not included |
| N16R8 | 16 MB | 8 MB | Included |
| N32R16V | 32 MB | 16 MB | Included |

The web interface can also be installed in the `.www` directory on the SD
card. Meatloaf checks the SD card first and falls back to internal LittleFS if
no `.www` directory is found.

See the [release notes](RELEASE-NOTES-20261216-UPSTREAM-12EB5EA0.md) and
[SHA-256 checksums](SHA256SUMS-20261216-UPSTREAM-12EB5EA0.txt) for package and
validation details.

## Hardware scope

The current PCB v1.1a, v1.1b and v1.1d designs use dedicated W5500 SPI3 with
SCK on GPIO39, MISO on GPIO40 and MOSI on GPIO41. The SD card uses SPI2. The
same firmware packages cover all three supported V1.1 revisions.

PCB v1.1c is an unsupported, rejected prototype and is not covered by these
packages.

## Installation warning

Installation replaces the internal LittleFS contents. Back up any files you
want to keep before flashing.
