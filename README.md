<img src="docs/images/meatloaf-logo.svg" alt="Meatloaf" width="220">

# Meatloaf ESP32-S3 Carrier Board

Hardware designs and ready-to-flash firmware packages for the [Meatloaf](https://github.com/idolpx/meatloaf) project.

Meatloaf is an ESP32-based interface for Commodore computers. It connects to the IEC serial bus and can provide access to disk images, SD-card files, network services, and other Meatloaf firmware features.

This repository contains an independent hardware implementation designed and maintained by Claus Schlereth. The original Meatloaf firmware is developed separately in the upstream Meatloaf repository.

## Available hardware revisions

| Revision | Status | Hardware documentation | Firmware |
| --- | --- | --- | --- |
| PCB v1.0 | Published | [Documentation](Hardware/PCB-v1.0/README.md) · [KiCad files](Hardware/PCB-v1.0/KiCad/) · [Production files](Hardware/PCB-v1.0/Production/) | [Firmware packages](Firmware/v1.0/) · [Installation instructions](Firmware/README.md) |
| PCB v1.1a | Discrete IEC input stages | [Hardware package](Hardware/PCB-v1.1a/README.md) | [SPI3 firmware compatibility](Firmware/v1.1/README.md#spi3-hardware) |
| PCB v1.1b | 74LVC541A IEC input buffer | [Hardware package](Hardware/PCB-v1.1b/README.md) | [SPI3 firmware compatibility](Firmware/v1.1/README.md#spi3-hardware) |
| PCB v1.1d | USB-C power input and plug-in W5500 module | [Hardware package](Hardware/PCB-v1.1d/README.md) | [SPI3 firmware compatibility](Firmware/v1.1/README.md#spi3-hardware) |

Each hardware revision has its own design, documentation, images, and manufacturing files. Files from different revisions must not be mixed.

The table above is the starting point for revision-specific compatibility,
placement, GPIO assignments, schematics, PCB images, KiCad sources, 3D data,
and manufacturing files. The [hardware overview](Hardware/README.md) provides a
revision-independent index of the available design material.

### PCB v1.1a

PCB v1.1a uses discrete BC847BS stages for the IEC inputs.

![Complete top view of PCB v1.1a](Hardware/PCB-v1.1a/Images/PCB-v1.1a-KiCad-3D-top.png)

![PCB v1.1a with two Commodore IEC DIN sockets in the foreground](Hardware/PCB-v1.1a/Images/PCB-v1.1a-IEC-perspective.png)

### PCB v1.1b

PCB v1.1b replaces the discrete IEC input stages of v1.1a with a 74LVC541A
buffer and retains the BC847BS output stages.

![Complete top view of PCB v1.1b](Hardware/PCB-v1.1b/Images/PCB-v1.1b-KiCad-3D-top.png)

![PCB v1.1b with two Commodore IEC DIN sockets in the foreground](Hardware/PCB-v1.1b/Images/PCB-v1.1b-IEC-perspective.png)

### PCB v1.1d

PCB v1.1d provides USB-C power, a plug-in W5500 Mini module and two RGB headers
with a 74AHCT1G125 data buffer.

![Complete top view of PCB v1.1d](Hardware/PCB-v1.1d/Images/PCB-v1.1d-KiCad-3D-top.png)

![PCB v1.1d with two Commodore IEC DIN sockets in the foreground](Hardware/PCB-v1.1d/Images/PCB-v1.1d-IEC-perspective.png)

Rejected prototype: [PCB v1.1c has incorrect LED GPIO routing and a non-functional RGB output stage; it must not be built](Hardware/Archive/PCB-v1.1c/README.md).

## Getting started

### Using an assembled board

1. Identify the carrier-board revision: PCB v1.0 or PCB v1.1a, v1.1b or v1.1d.
2. Read the ESP32-S3 module marking and identify N8R8, N16R8 or N32R16V. Do
   not infer the flash capacity from the carrier-board silkscreen. N32R16V is
   supported only for the PCB v1.1 family.
3. Connect the ESP32-S3 programming port with a USB data cable and close any
   serial monitor using that port.
4. Open the [Meatloaf Carrier Webflasher](https://leshandafo.github.io/Meatloaf-Hardware-ClausS/)
   in desktop Chrome or Edge.
5. Select the carrier-board family and ESP32-S3 module, then choose
   **Connect and install** and select the board's serial port.
6. Follow the browser instructions and restart the board when installation is
   complete.

Installation replaces the internal LittleFS contents. Back up any files or
configuration you want to keep before flashing. See the
[detailed firmware instructions](Firmware/README.md) for module identification,
USB troubleshooting and advanced PlatformIO installation.

### Building the hardware

Before ordering or assembling a PCB:

1. Open the documentation for the required hardware revision.
2. Review its schematic and PCB layout.
3. Make sure all manufacturing files belong to the same revision.
4. Check component availability, footprints, connector orientation, and ESP32-S3 module compatibility.
5. Review the applicable license and third-party notices.

The files under `Production/` are intended for PCB manufacturing and assembly. The editable KiCad project remains the authoritative design source.

## Firmware

[Open the Meatloaf Carrier Webflasher](https://leshandafo.github.io/Meatloaf-Hardware-ClausS/)
to select and install the matching firmware directly from desktop Chrome or
Edge. The hosted flasher downloads the selected package automatically; no
manual ZIP download or local server is required.

Firmware packages are hardware-specific and may also differ by flash capacity,
PSRAM capacity, GPIO assignments, and other board configuration details. A
development-board name or matching connector position alone does not determine
the correct package.

Use the firmware link for the selected hardware revision and follow the
[`Firmware/README.md`](Firmware/README.md) instructions to identify the module
and choose a compatible package. Do not assume that firmware for one revision
or memory configuration is suitable for another.

## Repository structure

```text
.
├── Hardware/
│   ├── README.md
│   ├── PCB-v1.0/
│   │   ├── README.md
│   │   ├── 3D/
│   │   ├── Images/
│   │   ├── KiCad/
│   │   ├── PDF/
│   │   └── Production/
│   ├── PCB-v1.1a/
│   ├── PCB-v1.1b/
│   └── PCB-v1.1d/
│       ├── README.md
│       ├── 3D/
│       ├── Images/
│       ├── KiCad/
│       ├── PDF/
│       └── Production/
├── Firmware/
│   ├── README.md
│   ├── v1.0/
│   └── v1.1/
├── LICENSE.md
└── LIZENZ.md
```

Future published hardware revisions will continue to use separate directories.

## Revision history

| Date | Revision | Summary |
| --- | --- | --- |
| 2026-10-21 | PCB v1.0 | Initial published hardware revision with KiCad sources, schematic PDF, PCB images, 3D assembly, production files, and N8R8/N16R8 firmware packages |
| 2026-11-11 | PCB v1.1a and v1.1b; rejected PCB v1.1c prototype | Dedicated W5500 SPI3 bus and updated hardware designs; v1.1c was rejected because its LEDs use incorrect GPIO connections and its RGB output stage is not functional |
| 2026-11-21 | PCB v1.1d | Updated RGB data buffer and hardware files |

Each hardware revision has its own technical documentation.

## Project status

This is a hobby hardware project under active development.

Features, test status, component choices, and firmware compatibility may differ between hardware revisions. Always consult the documentation for the exact PCB revision instead of assuming that information for another revision also applies.

## License and third-party materials

The original hardware design materials are provided under the project's custom non-commercial hardware license:

- [English translation](LICENSE.md)
- [Verbindliche deutsche Fassung](LIZENZ.md)

Private builds and non-profit group orders at documented actual cost are permitted under the conditions of that license. Commercial use requires separate written permission.

Firmware, KiCad libraries, component models, trademarks, and other third-party materials may be governed by separate licenses or usage conditions. The project license does not grant additional rights to those materials.

## Safety notice

The project is provided for experimentation and hobby use without a guarantee of functionality, electrical safety, regulatory compliance, or fitness for a particular purpose.

Check wiring, connector orientation, supply voltage, component ratings, and the selected hardware revision before powering the board.
