# MeatLoaf Carrier Board ClausS V1.0 firmware — N32R16V test build

## Source and configuration

- Firmware source: `LeshanDaFo/Meatloaf-Carrier-Firmware`
- Source commit: [`08992ce8`](https://github.com/LeshanDaFo/Meatloaf-Carrier-Firmware/commit/08992ce8c36766c2a1e37dc8cccde5b22e1a60b0)
- PlatformIO environment: `meatloaf-claus-s3-pcb-v1_0-n32r16v`
- Module: ESP32-S3-WROOM-2 N32R16V
- Flash: 32 MB OPI, DTR, 80 MHz
- PSRAM: 16 MB octal, 80 MHz
- LittleFS storage partition: 15,936 KiB

## Package

- `meatloaf.meatloaf-claus-s3-pcb-v1_0-n32r16v.20261207.20.zip`
- Firmware version: `1.4.08992ce8`
- Includes bootloader, partition table, application, updater and complete
  LittleFS image with the local WebUI

| Image | Offset |
| --- | ---: |
| `bootloader.bin` | `0x0000` |
| `partitions.bin` | `0x8000` |
| `main.bin` | `0x10000` |
| `update.bin` | `0x1010000` |
| `storage.bin` | `0x1070000` |

## Verification status

- PlatformIO build completed successfully with ESP-IDF 5.5.3
- firmware ZIP contents and compressed data verified
- partition table decoded and verified with ESP-IDF `gen_esp32part.py`
- partitions are contiguous and end exactly at the 32 MB boundary
- complete 15,936 KiB LittleFS image included
- PCB v1.0 GPIO profile selected; no PCB v1.1 Ethernet, RGB or card-detect
  assignments are enabled

The package has not yet been flashed or tested on PCB v1.0 hardware. Its
hardware status must remain unverified until that test has passed.
