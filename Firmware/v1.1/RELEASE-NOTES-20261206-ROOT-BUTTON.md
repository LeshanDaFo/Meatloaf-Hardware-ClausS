# MeatLoaf Carrier Board ClausS V1.1 firmware — root-button update

## Source

- Firmware fork: `LeshanDaFo/Meatloaf-Carrier-Firmware`
- Commit: `8a4e2111687c97af659c954ff9381d63f284b297`
- Upstream base: `idolpx/meatloaf` commit `1afd1c35ac1b04948da6dad4a775ffa20e8a608c`
- N8R8 environment: `clauss-v1_1-n8r8`
- N16R8 environment: `clauss-v1_1-n16r8`

## Root-button correction

The root button previously searched only for an active IEC drive with device
number 8. A MeatLoaf configured as device 9 or another address therefore
detected the button press but performed no directory change.

This build applies `CD:^` to the first active local IEC drive, independent of
its device number. If one physical MeatLoaf exposes more than one active drive,
only the first active drive is changed.

## Build and validation

Both variants were built successfully with PlatformIO Espressif32 6.13.0,
ESP-IDF 5.5.3 and LittleFS. Package validation confirmed the flash offsets,
partition limits and complete LittleFS image for both flash sizes.

The exact release binaries have not yet been tested on physical hardware. No
N8R8 board was available for a device test.

## Packages

- `clauss-v1_1-n8r8-8a4e2111687c97af659c954ff9381d63f284b297.zip`
- `clauss-v1_1-n16r8-8a4e2111687c97af659c954ff9381d63f284b297.zip`

Use the package matching the installed ESP32-S3 module. The N16R8 package
includes the local WebUI; the N8R8 package does not include it.
