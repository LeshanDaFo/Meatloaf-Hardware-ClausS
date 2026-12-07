# Meatloaf-Hardware-ClausS — Firmware

This directory documents the **prebuilt firmware packages** corresponding to
the project's hardware revisions and ESP32-S3 memory variants. The packages
themselves are published in GitHub Releases and are selected automatically by
the hosted Webflasher.

The underlying Meatloaf firmware project is maintained at [idolpx/meatloaf](https://github.com/idolpx/meatloaf). These packages are project-specific builds; consult the upstream firmware license before redistribution.

## Install with the hosted Webflasher

Use the [Meatloaf Carrier Webflasher](https://leshandafo.github.io/Meatloaf-Hardware-ClausS/)
in desktop Chrome or Edge. Safari and Firefox do not currently provide the Web
Serial support required for browser installation.

1. Identify the carrier-board revision: PCB v1.0 or PCB v1.1a, v1.1b or v1.1d.
2. Read the memory variant printed on the removable ESP32-S3 module: N8R8,
   N16R8 or N32R16V. Do not infer it from the carrier-board silkscreen; see
   [Identifying the memory variant](#identifying-the-memory-variant).
3. Back up any files or configuration stored in internal LittleFS that you
   want to keep. Installation replaces its contents.
4. Connect the ESP32-S3 programming port with a data-capable USB cable and
   close any serial monitor using that port.
5. Open the hosted Webflasher and select the carrier-board family and module.
   The matching published firmware package is selected automatically.
6. Choose **Connect and install**, select the board's serial port and follow
   the browser instructions.
7. Restart the board when installation is complete, if the browser does not
   restart it automatically.

USB-UART drivers may be needed depending on the adapter and operating system
(for example CP2102 or FT232RQ). On Linux, access permissions for serial
devices may also need configuration.

**Warning:** Select only the exact carrier family and memory variant. N8R8,
N16R8 and N32R16V use different partition layouts, and PCB v1.0 and PCB v1.1
use different hardware configurations.

## Firmware variants

| Hardware | PlatformIO environment | Flash | PSRAM |
| --- | --- | --- | --- |
| PCB v1.0, N8R8 | `meatloaf-claus-s3-pcb-v1_0-n8r8` | 8 MB | 8 MB |
| PCB v1.0, N16R8 | `meatloaf-claus-s3-pcb-v1_0-n16r8` | 16 MB | 8 MB |
| PCB v1.0, N32R16V | `meatloaf-claus-s3-pcb-v1_0-n32r16v` | 32 MB | 16 MB |
| PCB v1.1a / v1.1b / v1.1d, N8R8 | `clauss-v1_1-n8r8` | 8 MB | 8 MB |
| PCB v1.1a / v1.1b / v1.1d, N16R8 | `clauss-v1_1-n16r8` | 16 MB | 8 MB |
| PCB v1.1a / v1.1b / v1.1d, N32R16V | `clauss-v1_1-n32r16v` | 32 MB | 16 MB |

These are the **intended environment names**. Publish binaries only after their configuration and partition layout have been verified for the target hardware.

## PCB v1.1 firmware packages

The current v1.1 packages are built from fork commit `8a4e2111`, based on
official MeatLoaf commit `1afd1c35`, with the upstream board environments. The
fork commit makes the root button act on the first active IEC drive instead of
being hard-coded to device 8. Both package layouts were statically validated;
N8R8 hardware was not available for a device test.

| Package set | N8R8 | N16R8 | Status |
| --- | --- | --- | --- |
| 2026-12-06 root-button update | `clauss-v1_1-n8r8-8a4e2111687c97af659c954ff9381d63f284b297.zip` | `clauss-v1_1-n16r8-8a4e2111687c97af659c954ff9381d63f284b297.zip` | Built and statically verified |

See the [v1.1 release notes](v1.1/RELEASE-NOTES-20261206-ROOT-BUTTON.md)
and [SHA-256 checksums](v1.1/SHA256SUMS-20261206-ROOT-BUTTON.txt).

The N32R16V package was added on 2026-12-07. Firmware and LittleFS were
flashed successfully, and the module was then tested on the carrier board with
microSD, W5500 Ethernet, all five external RGB LEDs and the ROOT button. See
the [N32R16V release notes](v1.1/RELEASE-NOTES-20261207-N32R16V.md) and
[SHA-256 checksum](v1.1/SHA256SUMS-20261207-N32R16V.txt).

## PCB v1.0 firmware packages

The N32R16V package dated 2026-12-07 is built from source commit `08992ce8`
with the PCB v1.0 pin map and the corrected 32 MB partition layout. Its build,
ZIP structure, flash offsets and complete LittleFS image were verified. The
first PCB v1.0 hardware flash test is still pending.

| Package set | N32R16V | Status |
| --- | --- | --- |
| 2026-12-07 N32R16V test build | `meatloaf.meatloaf-claus-s3-pcb-v1_0-n32r16v.20261207.20.zip` | Built and statically verified; hardware test pending |

See the [N32R16V release notes](v1.0/RELEASE-NOTES-20261207-N32R16V.md) and
[SHA-256 checksum](v1.0/SHA256SUMS-20261207-N32R16V.txt).

The packages dated `20261029.06` are the current PCB v1.0 firmware update. They
include the upstream SD-card SPI CRC initialization compatibility fix from
[Meatloaf pull request #69](https://github.com/idolpx/meatloaf/pull/69).
The packages dated `20261020.18` remain available as the historical initial
release.

| Package set | N8R8 | N16R8 | Status |
| --- | --- | --- | --- |
| 2026-10-29 SD CRC update | `meatloaf.meatloaf-claus-s3-pcb-v1_0-n8r8.20261029.06.zip` | `meatloaf.meatloaf-claus-s3-pcb-v1_0-n16r8.20261029.06.zip` | Built and statically verified; PCB v1.0 SDXC compatibility test passed |
| 2026-10-20 initial release | `meatloaf.meatloaf-claus-s3-pcb-v1_0-n8r8.20261020.18.zip` | `meatloaf.meatloaf-claus-s3-pcb-v1_0-n16r8.20261020.18.zip` | Historical release |

The updated packages report firmware version `1.4.8311ea72` and build commit
`c5835474`. They were built with PlatformIO Espressif32 `6.13.0`, ESP-IDF
`5.5.3`, and LittleFS. See
[`RELEASE-NOTES-20261029-SD-CRC.md`](v1.0/RELEASE-NOTES-20261029-SD-CRC.md)
for the exact scope and test status, and
[`SHA256SUMS-20261029-SD-CRC.txt`](v1.0/SHA256SUMS-20261029-SD-CRC.txt) for
download verification.

## Identifying the memory variant

The memory suffix describes the module configuration, not the carrier-board
layout. In [Espressif's DevKitC-1 ordering table](https://docs.espressif.com/projects/esp-idf/en/v5.3.1/esp32s3/hw-reference/esp32s3/user-guide-devkitc-1.html),
`N` is the flash capacity and `R` is the PSRAM capacity, both in megabytes.
`R` does not describe the ESP32-S3's internal SRAM. For example:

| Module suffix | Flash | PSRAM |
| --- | ---: | ---: |
| `N8` | 8 MB | None |
| `N8R2` | 8 MB | 2 MB |
| `N8R8` | 8 MB | 8 MB |
| `N16R8V` | 16 MB | 8 MB |
| `N32R8V` | 32 MB | 8 MB |
| `N32R16V` | 32 MB | 16 MB |

The additional `V` used by Espressif identifies a 1.8 V flash/PSRAM
configuration. Third-party board names may use similar suffixes without
following every detail of Espressif's naming scheme.

The module marking is a useful first indication. Before selecting a package,
verify it against the following mapping whenever possible:

| Carrier revision | Detected module | Firmware variant |
| --- | --- | --- |
| PCB v1.0 | ESP32-S3 with 8 MB flash and 8 MB PSRAM | `meatloaf-claus-s3-pcb-v1_0-n8r8` |
| PCB v1.0 | ESP32-S3 with 16 MB flash and 8 MB PSRAM | `meatloaf-claus-s3-pcb-v1_0-n16r8` |
| PCB v1.0 | ESP32-S3-WROOM-2 with 32 MB flash and 16 MB PSRAM | `meatloaf-claus-s3-pcb-v1_0-n32r16v` |
| PCB v1.1a / v1.1b / v1.1d | ESP32-S3 with 8 MB flash and 8 MB PSRAM | `clauss-v1_1-n8r8` |
| PCB v1.1a / v1.1b / v1.1d | ESP32-S3 with 16 MB flash and 8 MB PSRAM | `clauss-v1_1-n16r8` |
| PCB v1.1a / v1.1b / v1.1d | ESP32-S3-WROOM-2 with 32 MB flash and 16 MB PSRAM | `clauss-v1_1-n32r16v` |

Check [v1.1 SPI compatibility](v1.1/README.md#spi3-hardware) before selecting
a package. The current v1.1 hardware designs use dedicated W5500 SPI3.

PCB v1.0 and the v1.1 family have different GPIO and interface configurations and
their packages are not interchangeable.

If either memory size is unknown, or if the detected configuration differs
from the documented rows, do not select a firmware variant without further
verification.

### Check the module marking or installed firmware

Use these methods first:

1. **Read the metal module shield.** Look for the complete module name, for
   example `ESP32-S3-WROOM-1-N8R8`. A label on the carrier PCB identifies a
   compatible board outline; it cannot identify the memory fitted to the
   removable module.
2. **Use Meatloaf `sysinfo`.** If working Meatloaf firmware is already
   installed, connect to its serial console and enter `sysinfo`. The output
   includes `Flash size` and `PSRAM size`.

### Check with esptool 5.3.1

The `flash-id` command reads chip and memory information without erasing or
overwriting the installed firmware.

#### Requirements

- Python 3.10 or newer
- esptool 5.3.1
- a data-capable USB cable
- the USB programming port of the ESP32-S3 development board
- a USB-UART driver if required by the board's interface chip

Install the documented esptool version from a terminal or command prompt:

**Windows**

```powershell
py -m pip install --upgrade "esptool==5.3.1"
```

**macOS and Linux**

```bash
python3 -m pip install --upgrade "esptool==5.3.1"
```

After installation, the `esptool` command should be available. If the command
is not found, restart the terminal or use `py -m esptool` on Windows and
`python3 -m esptool` on macOS or Linux in place of `esptool` below.

#### Find the serial port

Disconnect other serial devices if the port is difficult to identify. Compare
the port list before and after connecting the ESP32-S3 board.

**Windows**

Open **Device Manager > Ports (COM & LPT)** and note the new port, for example
`COM5`. It can also be listed from PowerShell or Command Prompt:

```powershell
py -m serial.tools.list_ports
```

**macOS**

```bash
ls /dev/cu.usb*
```

A typical result is `/dev/cu.usbserial-0001` or `/dev/cu.usbmodem*`.

**Linux**

```bash
python3 -m serial.tools.list_ports
```

Typical ports are `/dev/ttyUSB0` and `/dev/ttyACM0`. The user may need
permission to access the serial device, depending on the Linux distribution.

CP210x, CH34x, and FTDI USB-UART interfaces may require a vendor driver if the
operating system does not create a serial port. Native USB connections may not
require an additional driver. Close serial monitors and other programs using
the selected port before running esptool.

#### Read and interpret the result

Use the command for the detected port:

**Windows**

```powershell
esptool --port COM5 flash-id
```

**macOS**

```bash
esptool --port /dev/cu.usbserial-0001 flash-id
```

**Linux**

```bash
esptool --port /dev/ttyUSB0 flash-id
```

All port names above are examples and must be replaced when the detected name
is different. A successfully tested esptool 5.3.1 query on an N16R8 module
included the following lines:

```text
Chip type: ESP32-S3 (QFN56) (revision v0.2)
Features: Wi-Fi, BT 5 (LE), Dual Core + LP Core, 240MHz, Embedded PSRAM 8MB (AP_3v3)

Flash Memory Information:
Detected flash size: 16MB
```

This output identifies an ESP32-S3 with 16 MB flash and 8 MB PSRAM, so the
correct package is `meatloaf-claus-s3-pcb-v1_0-n16r8`. Correspondingly, an
ESP32-S3 with 8 MB flash and 8 MB PSRAM requires
`meatloaf-claus-s3-pcb-v1_0-n8r8`.

The amount of information reported by `flash-id` depends on the chip, board,
connection, and esptool support. If the `Features` line does not state the
PSRAM size, do not infer it from the flash size. Check the module marking,
vendor documentation, or `sysinfo` from correctly configured firmware.

The command and behavior are described in the
[official esptool v5 documentation](https://docs.espressif.com/projects/esptool/en/latest/esp32s3/index.html).

#### If esptool cannot connect

Most development boards enter download mode automatically. If automatic reset
fails, use the buttons on the removable ESP32-S3 development board:

1. Hold **BOOT** (`GPIO0`).
2. Press and release **EN** or **RESET** while continuing to hold **BOOT**.
3. Start the `flash-id` command and release **BOOT** when esptool begins to
   connect.

On PCB v1.0, the carrier's ROOT button `SW1` pulls `GPIO0` low but is not
connected to the module's `EN` pin. Use the module's EN/RESET control for the
reset step. See
Espressif's [download-mode instructions](https://docs.espressif.com/projects/esptool/en/latest/esp32s3/advanced-topics/boot-mode-selection.html)
for additional troubleshooting.

For custom diagnostic firmware, ESP-IDF can report PSRAM with
[`esp_psram_get_size()`](https://docs.espressif.com/projects/esp-faq/en/latest/software-framework/storage/psram.html).
A result of zero from firmware built without the correct PSRAM support does not
prove that the physical module has no PSRAM; check the module marking or vendor
documentation as well.

Select a firmware package only after identifying both the carrier revision and
the module's memory variant. The packages provided here target N8R8, N16R8
and N32R16V configurations on PCB v1.0, and N8R8, N16R8 and N32R16V on the
PCB v1.1 family. Another physically compatible module is not automatically
supported.

## Advanced: Flashing with PlatformIO

If you have the matching Meatloaf source tree and the named PlatformIO environments configured, use the commands below. Replace the port with the one detected on your computer.

**PCB v1.0 — N16R8**

```bash
pio run -e meatloaf-claus-s3-pcb-v1_0-n16r8 -t upload --upload-port /dev/cu.usbserial-0001
pio run -e meatloaf-claus-s3-pcb-v1_0-n16r8 -t uploadfs --upload-port /dev/cu.usbserial-0001
```

**PCB v1.0 — N8R8**

```bash
pio run -e meatloaf-claus-s3-pcb-v1_0-n8r8 -t upload --upload-port /dev/cu.usbserial-0001
pio run -e meatloaf-claus-s3-pcb-v1_0-n8r8 -t uploadfs --upload-port /dev/cu.usbserial-0001
```

**PCB v1.0 — N32R16V**

```bash
pio run -e meatloaf-claus-s3-pcb-v1_0-n32r16v -t upload --upload-port /dev/cu.usbserial-0001
pio run -e meatloaf-claus-s3-pcb-v1_0-n32r16v -t uploadfs --upload-port /dev/cu.usbserial-0001
```

**PCB v1.1 family — N16R8**

```bash
pio run -e clauss-v1_1-n16r8 -t upload --upload-port /dev/cu.usbserial-0001
pio run -e clauss-v1_1-n16r8 -t uploadfs --upload-port /dev/cu.usbserial-0001
```

**PCB v1.1 family — N8R8**

```bash
pio run -e clauss-v1_1-n8r8 -t upload --upload-port /dev/cu.usbserial-0001
pio run -e clauss-v1_1-n8r8 -t uploadfs --upload-port /dev/cu.usbserial-0001
```

**PCB v1.1 family — N32R16V**

```bash
pio run -e clauss-v1_1-n32r16v -t upload --upload-port /dev/cu.usbserial-0001
pio run -e clauss-v1_1-n32r16v -t uploadfs --upload-port /dev/cu.usbserial-0001
```

`upload` writes the firmware; `uploadfs` writes the filesystem image, including web-interface assets where provided by the build. A complete installation may require both.

The example serial port is macOS-specific and **not guaranteed to be the same on another computer**.

## Release checklist

Before publishing a package, verify:

- [ ] Exact PCB revision and ESP32-S3 variant
- [ ] Flash size, PSRAM settings, and partition layout
- [ ] Firmware and filesystem images fit within the physical flash
- [ ] Web interface and persistent configuration storage work after reboot
- [ ] Package flashes successfully on the target hardware
- [ ] Firmware version/commit and upstream licensing are documented

## Licensing

Firmware licensing is separate from the custom hardware license. Preserve all applicable upstream license notices and fulfill source-code distribution obligations where required. Do not assume the hardware license applies to firmware binaries.
