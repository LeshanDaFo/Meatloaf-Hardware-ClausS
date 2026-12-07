# MeatLoaf Carrier Board ClausS V1.1 firmware — N32R16V

## Source and configuration

- Firmware source: `LeshanDaFo/Meatloaf-Carrier-Firmware`
- Board-support source commit:
  [`fbca98f7`](https://github.com/LeshanDaFo/Meatloaf-Carrier-Firmware/commit/fbca98f7941f6b77325f4768e5d5baf85ab56ae1)
  (`Add ESP32-S3-WROOM-2 N32R16V support`)
- Upstream base and embedded build commit: `idolpx/meatloaf` commit
  `1afd1c35ac1b04948da6dad4a775ffa20e8a608c`
- PlatformIO environment: `clauss-v1_1-n32r16v`
- Module: ESP32-S3-WROOM-2 N32R16V
- Flash: 32 MB OPI, DTR, 80 MHz
- PSRAM: 16 MB octal, 80 MHz
- LittleFS storage partition: 15,936 KiB

The board-support source commit and the release asset are published before
this repository revision is deployed to the hosted Webflasher.

## Package

- `meatloaf.clauss-v1_1-n32r16v.20261207.17.zip`
- Firmware version: `1.4.1afd1c35`
- Build date: 2026-12-07
- Includes bootloader, partition table, application, updater and complete
  LittleFS image with the local WebUI

The package uses the following flash offsets:

| Image | Offset |
| --- | ---: |
| `bootloader.bin` | `0x0000` |
| `partitions.bin` | `0x8000` |
| `main.bin` | `0x10000` |
| `update.bin` | `0x1010000` |
| `storage.bin` | `0x1070000` |

## Hardware validation

The exact firmware and LittleFS images were flashed successfully to the
N32R16V module. The initial flash was performed without the carrier board.
After the module was fitted to a MeatLoaf Carrier Board ClausS V1.1, the
following functions were confirmed working:

- firmware startup and LittleFS mount
- microSD access
- W5500 Ethernet
- all five external addressable RGB LEDs
- ROOT button

No N8R8 or N16R8 package was changed by this addition. PCB v1.1c remains an
unsupported, rejected prototype and is not covered by this package.
