# MeatLoaf Carrier Board ClausS V1.1 firmware — official upstream 12eb5ea0

## Source

- Official firmware repository: `idolpx/meatloaf`
- Commit: `12eb5ea0e46d5d384e1b427c6fe6c765fc81e860`
- Firmware version: `1.4.12eb5ea0`
- Environments: `clauss-v1_1-n8r8`, `clauss-v1_1-n16r8` and
  `clauss-v1_1-n32r16v`

These packages use only the official Carrier Board ClausS V1.1 board
configurations. They contain no older local firmware patches. The official
source includes the V1.1 N32R16V configuration and the root-button behavior
which targets the last used active local virtual IEC drive.

## Packages

- `clauss-v1_1-n8r8-12eb5ea0e46d5d384e1b427c6fe6c765fc81e860.zip`
- `clauss-v1_1-n16r8-12eb5ea0e46d5d384e1b427c6fe6c765fc81e860.zip`
- `clauss-v1_1-n32r16v-12eb5ea0e46d5d384e1b427c6fe6c765fc81e860.zip`

Each ZIP contains `release.json`, `bootloader.bin`, `partitions.bin`,
`main.bin`, `update.bin` and a complete `storage.bin` LittleFS image. N16R8
and N32R16V include the web interface in LittleFS; N8R8 does not.

The official source currently does not include the static 32 MB updater image
expected by its legacy ZIP packager. The N32R16V package therefore reuses the
previously hardware-tested generic 32 MB updater. Its bootloader, partition
table, main firmware and LittleFS image were freshly built from `12eb5ea0`.

## Validation status

All three firmware and LittleFS builds completed successfully with the
official configurations. ZIP integrity, SHA-256 checksums, image lists, flash
offsets, partition limits and full LittleFS sizes were verified.

The root-button implementation in this source revision was previously built,
flashed and tested on real hardware. The exact three release ZIPs in this set
have not yet been flashed as a complete hardware-test matrix. No N8R8 hardware
was available during preparation.
