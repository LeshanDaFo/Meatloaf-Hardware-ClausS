"""Package a Carrier PlatformIO build for the Meatloaf Webflasher."""

import argparse
import json
import re
import struct
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


FLASH_LAYOUTS = {
    "n8r8": "8m",
    "n16r8": "16m",
    "n32r16v": "32m",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--build-environment", required=True)
    parser.add_argument("--package-profile", required=True)
    parser.add_argument("--source-repository", required=True)
    parser.add_argument("--source-ref", required=True)
    parser.add_argument("--commit", required=True)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.commit):
        raise SystemExit("Source commit must be a full lowercase Git SHA-1")

    module = args.package_profile.rsplit("-", 1)[-1]
    try:
        flash = FLASH_LAYOUTS[module]
    except KeyError as error:
        raise SystemExit(f"Unsupported Carrier module: {module}") from error

    source = args.source_dir.resolve()
    build = source / ".pio" / "build" / args.build_environment
    templates = source / "firmware" / "bin"
    layout = json.loads((templates / f"release.{flash}.json").read_text())
    images = {
        "bootloader.bin": build / "bootloader.bin",
        "partitions.bin": build / "partitions.bin",
        "main.bin": build / "firmware.bin",
        "update.bin": templates / f"update.esp32s3.{flash}.bin",
        "storage.bin": build / "littlefs.bin",
    }
    offsets = {entry["filename"]: int(entry["offset"], 16) for entry in layout}
    if (
        offsets.keys() != images.keys()
        or offsets["bootloader.bin"] != 0
        or offsets["partitions.bin"] != 0x8000
    ):
        raise SystemExit("Unexpected ESP32-S3 flash manifest")

    partitions = {}
    partition_data = images["partitions.bin"].read_bytes()
    for magic, _, _, offset, size, label, _ in struct.iter_unpack(
        "<HBBII16sI", partition_data
    ):
        if magic != 0x50AA:
            break
        partitions[label.rstrip(b"\0").decode()] = (offset, size)

    for label, name in (
        ("main", "main.bin"),
        ("update", "update.bin"),
        ("storage", "storage.bin"),
    ):
        try:
            offset, size = partitions[label]
        except KeyError as error:
            raise SystemExit(f"Partition table is missing {label}") from error
        if offsets[name] != offset or not 0 < images[name].stat().st_size <= size:
            raise SystemExit(f"{name} does not fit the {label} partition")
    if images["storage.bin"].stat().st_size != partitions["storage"][1]:
        raise SystemExit("LittleFS size does not match the storage partition")

    now = datetime.now(timezone.utc)
    manifest = {
        "version": args.commit[:12],
        "version_date": now.date().isoformat(),
        "build_date": now.strftime("%Y-%m-%d %H:%M:%S"),
        "description": args.package_profile,
        "git_commit": args.commit,
        "source_repository": args.source_repository,
        "source_ref": args.source_ref,
        "build_environment": args.build_environment,
        "files": layout,
    }

    args.output_dir.mkdir(parents=True, exist_ok=True)
    output = args.output_dir / f"{args.package_profile}-{args.commit}.zip"
    with ZipFile(output, "x", ZIP_DEFLATED) as archive:
        archive.writestr("release.json", json.dumps(manifest, indent=2))
        for name, image in images.items():
            if image.stat().st_size == 0:
                raise SystemExit(f"Empty image: {image}")
            archive.write(image, name)


if __name__ == "__main__":
    main()
