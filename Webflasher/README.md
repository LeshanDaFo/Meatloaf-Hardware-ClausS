# Meatloaf Carrier Board Web Flasher

This document is for repository maintainers and developers. Board owners do
not need to run a local server: use the
[hosted Meatloaf Carrier Webflasher](https://leshandafo.github.io/Meatloaf-Hardware-ClausS/)
and follow the [firmware installation instructions](../Firmware/README.md).

## Local development and testing

From the `Webflasher` directory, run these commands separately:

```sh
python3 prepare.py
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://localhost:8765/> in desktop Chrome or Edge. This local server is
only a preview of the Webflasher and does not publish or modify anything on
GitHub. The browser loads ESP Web Tools over the internet.

The normal board and module selectors use the pinned public releases. A local
firmware ZIP can be selected instead for an unpublished build. The ZIP must use
the Meatloaf release format and contain `release.json`, `bootloader.bin`,
`partitions.bin`, `main.bin`, `update.bin` and `storage.bin`. Before enabling
installation, the Webflasher validates the file list, flash addresses,
partition layout, image sizes and complete LittleFS image. Local files remain
in the browser and are not uploaded to a server.

`prepare.py` downloads the six pinned public release ZIPs, verifies their
SHA-256 digests and generates local manifests from the published flash offsets.
Use `--packages DIRECTORY` to reuse matching ZIPs already downloaded.

## Release maintenance

For a hardware test, back up LittleFS, install on a v1.0 and a v1.1 board,
check the serial startup log, and verify SD access and Ethernet where fitted.
Check the web interface on N16R8 and N32R16V. The same v1.1 packages cover
v1.1a, v1.1b and v1.1d. The PCB v1.0 N32R16V package is published for its
first hardware flash test and must remain documented as unverified until that
test has passed.

GitHub Pages deploys this directory through the Webflasher workflow. Update the
pinned release and checksums in `prepare.py` only after approving and publishing
a new public release.

Run the package validation tests with:

```sh
node --test tests/firmware-package.test.mjs
```
