"""Generate Webflasher manifests from the latest public Carrier releases."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import struct
import tempfile
from urllib.request import Request, urlopen
from zipfile import ZipFile


REPOSITORY = "LeshanDaFo/Meatloaf-Hardware-ClausS"
API_RELEASES = f"https://api.github.com/repos/{REPOSITORY}/releases?per_page=100"
SOURCE_REPOSITORY = "LeshanDaFo/meatloaf"
DEFAULT_OUTPUT = Path(__file__).resolve().parent / "firmware"
REQUIRED_IMAGES = {
    "bootloader.bin",
    "partitions.bin",
    "main.bin",
    "update.bin",
    "storage.bin",
}
BOARDS = {
    "v1.0": {
        "tag_prefix": "carrier-pcb-1_0-",
        "source_refs": ("carrier/v1.0",),
        "modules": {
            "n8r8": "meatloaf-claus-s3-pcb-v1_0-n8r8",
            "n16r8": "meatloaf-claus-s3-pcb-v1_0-n16r8",
        },
        "environments": {
            "n8r8": "meatloaf-claus-s3-pcb-v1_0-n8r8",
            "n16r8": "meatloaf-claus-s3-pcb-v1_0-n16r8",
        },
    },
    "v1.1": {
        "tag_prefix": "carrier-pcb-1_1-",
        "source_refs": ("main", "fix/mbedtls-psram-allocation"),
        "modules": {
            "n8r8": "meatloaf-claus-s3-pcb-v1_1-n8r8",
            "n16r8": "meatloaf-claus-s3-pcb-v1_1-n16r8",
            "n32r16v": "meatloaf-claus-s3-pcb-v1_1-n32r16v",
        },
        "environments": {
            "n8r8": "clauss-v1_1-n8r8",
            "n16r8": "clauss-v1_1-n16r8",
            "n32r16v": "clauss-v1_1-n32r16v",
        },
    },
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def request(url):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Meatloaf-Carrier-Webflasher",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return Request(url, headers=headers)


def download(url):
    with urlopen(request(url), timeout=60) as response:
        return response.read()


def published_releases():
    releases = []
    url = API_RELEASES
    while url:
        with urlopen(request(url), timeout=60) as response:
            releases.extend(json.load(response))
            links = {item["rel"]: item["url"] for item in parse_links(response.headers.get("Link", ""))}
            url = links.get("next")
    return [release for release in releases if not release["draft"] and not release["prerelease"]]


def parse_links(header):
    for part in header.split(","):
        match = re.fullmatch(r'\s*<([^>]+)>; rel="([^"]+)"\s*', part)
        if match:
            yield {"url": match.group(1), "rel": match.group(2)}


def latest_release(releases, prefix):
    matches = [release for release in releases if release["tag_name"].startswith(prefix)]
    require(matches, f"No published release found with tag prefix {prefix}")
    return max(matches, key=lambda release: release["published_at"])


def asset_map(release):
    assets = {asset["name"]: asset["browser_download_url"] for asset in release["assets"]}
    require(len(assets) == len(release["assets"]), f"Duplicate assets in {release['tag_name']}")
    return assets


def parse_checksums(payload):
    checksums = {}
    for line in payload.decode("ascii").splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  (?:\./)?([^/]+)", line)
        require(match, "Invalid SHA256SUMS entry")
        filename = match.group(2)
        require(filename not in checksums, f"Duplicate checksum for {filename}")
        checksums[filename] = match.group(1)
    require(checksums, "SHA256SUMS is empty")
    return checksums


def release_packages(config, release):
    assets = asset_map(release)
    require("SHA256SUMS" in assets, f"SHA256SUMS missing from {release['tag_name']}")
    checksums = parse_checksums(download(assets["SHA256SUMS"]))
    packages = {}
    commits = set()

    for module, profile in config["modules"].items():
        pattern = re.compile(rf"{re.escape(profile)}-([0-9a-f]{{40}})\.zip")
        matches = [(name, pattern.fullmatch(name)) for name in assets]
        matches = [(name, match) for name, match in matches if match]
        require(len(matches) == 1, f"Expected one {profile} package in {release['tag_name']}")
        filename, match = matches[0]
        commit = match.group(1)
        commits.add(commit)
        packages[module] = {
            "filename": filename,
            "url": assets[filename],
            "checksum": checksums.get(filename),
            "commit": commit,
        }

    expected = {package["filename"] for package in packages.values()}
    require(set(checksums) == expected, f"Unexpected files in {release['tag_name']} SHA256SUMS")
    require(len(commits) == 1, f"Mixed firmware commits in {release['tag_name']}")
    commit = commits.pop()
    require(release["tag_name"] == f"{config['tag_prefix']}{commit[:12]}",
            f"Release tag does not match firmware commit: {release['tag_name']}")
    return packages


def package_payload(package, packages_dir):
    local = packages_dir / package["filename"] if packages_dir else None
    payload = local.read_bytes() if local and local.is_file() else download(package["url"])
    require(package["checksum"], f"Checksum missing for {package['filename']}")
    require(hashlib.sha256(payload).hexdigest() == package["checksum"],
            f"SHA-256 mismatch: {package['filename']}")
    return payload


def validate_package(module, config, package, payload):
    with ZipFile(io.BytesIO(payload)) as archive:
        names = archive.namelist()
        require(len(names) == 6 and set(names) == REQUIRED_IMAGES | {"release.json"},
                f"Unexpected ZIP contents: {package['filename']}")
        metadata = json.loads(archive.read("release.json"))
        profile = config["modules"][module]
        require(metadata.get("git_commit") == package["commit"], "Incorrect firmware commit")
        require(metadata.get("description") == profile, "Incorrect package profile")
        require(metadata.get("source_repository") == SOURCE_REPOSITORY, "Incorrect source repository")
        require(metadata.get("source_ref") in config["source_refs"], "Incorrect source ref")
        require(metadata.get("build_environment") == config["environments"][module],
                "Incorrect build environment")

        files = metadata.get("files")
        require(isinstance(files, list) and len(files) == len(REQUIRED_IMAGES),
                "release.json has an invalid file list")
        offsets = {entry["filename"]: int(entry["offset"], 16) for entry in files}
        require(set(offsets) == REQUIRED_IMAGES, "Unexpected flash manifest")

        partitions = {}
        partition_data = archive.read("partitions.bin")
        require(len(partition_data) % 32 == 0, "Invalid partition table size")
        for magic, _, _, address, size, label, _ in struct.iter_unpack("<HBBII16sI", partition_data):
            if magic != 0x50AA:
                break
            partitions[label.rstrip(b"\0").decode()] = (address, size)

        flash_size = {"n8r8": 8, "n16r8": 16, "n32r16v": 32}[module] * 1024 * 1024
        require(partitions and max(address + size for address, size in partitions.values()) == flash_size,
                f"Incorrect flash size: {package['filename']}")
        expected = {"bootloader.bin": 0, "partitions.bin": 0x8000}
        expected.update({f"{label}.bin": partitions[label][0]
                         for label in ("main", "update", "storage")})
        require(offsets == expected, f"Unexpected flash offsets: {package['filename']}")
        limits = {"bootloader.bin": 0x8000, "partitions.bin": 0x1000}
        limits.update({f"{label}.bin": partitions[label][1]
                       for label in ("main", "update", "storage")})
        images = {name: archive.read(name) for name in REQUIRED_IMAGES}
        require(all(0 < len(image) <= limits[name] for name, image in images.items()),
                f"An image exceeds its partition: {package['filename']}")
        require(len(images["storage.bin"]) == limits["storage.bin"],
                f"Incomplete LittleFS image: {package['filename']}")
    return metadata, offsets, images


def write_package(output, board, module, package, metadata, offsets, images):
    key = f"{board}-{module}"
    version_dir = f"{metadata['git_commit'][:12]}"
    directory = output / key / version_dir
    directory.mkdir(parents=True)
    for filename, image in images.items():
        (directory / filename).write_bytes(image)
    name = f"Meatloaf Carrier {board} {module.upper()}"
    manifest = {
        "name": name,
        "version": metadata["version"],
        "new_install_prompt_erase": True,
        "new_install_improv_wait_time": 0,
        "builds": [{
            "chipFamily": "ESP32-S3",
            "improv": False,
            "parts": [{"path": filename, "offset": offset}
                      for filename, offset in sorted(offsets.items(), key=lambda part: part[1])],
        }],
    }
    (directory / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Verified {package['filename']}")
    return key, {
        "name": name,
        "version": metadata["version"],
        "web": module != "n8r8",
        "manifest": f"./firmware/{key}/{version_dir}/manifest.json",
        "download": package["url"],
    }


def generate(output, packages_dir):
    releases = published_releases()
    catalog = {}
    with tempfile.TemporaryDirectory(prefix="webflasher-", dir=output.parent) as temp:
        staging = Path(temp) / "firmware"
        staging.mkdir()
        for board, config in BOARDS.items():
            release = latest_release(releases, config["tag_prefix"])
            packages = release_packages(config, release)
            for module, package in packages.items():
                payload = package_payload(package, packages_dir)
                metadata, offsets, images = validate_package(module, config, package, payload)
                key, entry = write_package(
                    staging, board, module, package, metadata, offsets, images
                )
                catalog[key] = entry
        require(len(catalog) == 5, "Expected exactly five Carrier firmware variants")
        (staging / "catalog.json").write_text(json.dumps(catalog, indent=2) + "\n")
        if output.exists():
            shutil.rmtree(output)
        staging.rename(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packages", type=Path, help="Directory with downloaded release ZIPs")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    generate(args.output.resolve(), args.packages.resolve() if args.packages else None)


if __name__ == "__main__":
    main()
