# Meatloaf PCB v1.1 firmware

## SPI3 hardware

The current PCB v1.1a, v1.1b and v1.1d designs use dedicated W5500 SPI3
with SCK on GPIO39, MISO on GPIO40 and MOSI on GPIO41. The SD card uses SPI2.
These boards require a v1.1 build with this pin map for Ethernet. The current
packages are built from
[`8a4e2111`](https://github.com/LeshanDaFo/Meatloaf-Carrier-Firmware/commit/8a4e2111687c97af659c954ff9381d63f284b297),
based on official MeatLoaf commit
[`1afd1c35`](https://github.com/idolpx/meatloaf/commit/1afd1c35ac1b04948da6dad4a775ffa20e8a608c),
with the `clauss-v1_1-n8r8` and `clauss-v1_1-n16r8` environments. The local
fix makes the root button act on the first active IEC drive instead of being
hard-coded to device 8.
Download the [current v1.1 firmware release](https://github.com/LeshanDaFo/Meatloaf-Hardware-ClausS/releases/tag/pcb-v1.1-fw-20261206-root-button)
or select the matching board in this repository's Web Flasher.

| Module | Flash | PSRAM | Web interface |
| --- | ---: | ---: | --- |
| N8R8 | 8 MB | 8 MB | Not included |
| N16R8 | 16 MB | 8 MB | Included |

Both packages use the standard MeatLoaf LittleFS image. The packages and their
partition layouts were built and statically validated. The N8R8 package has
not been tested on hardware because no N8R8 board was available. See the
[release notes](RELEASE-NOTES-20261206-ROOT-BUTTON.md) and
[SHA-256 checksums](SHA256SUMS-20261206-ROOT-BUTTON.txt) for details.
