#!/usr/bin/env sh
# Downloads the pinned OpenLore server for macOS or Linux (x64/arm64), verifies its SHA-256
# against openlore/openlore.lock.json, and installs `openlore` and `lore` into .workshop/bin.
# Same result as `npm run lore:install`, without Node.js. Usage:
#   sh scripts/install-openlore.sh            # download
#   sh scripts/install-openlore.sh FILE       # install from an already downloaded archive (USB stick)
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
LOCK="$ROOT/openlore/openlore.lock.json"
BIN="$ROOT/.workshop/bin"

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) echo "Unsupported OS $(uname -s). On Windows use scripts/install-openlore.ps1" >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64|amd64) arch=x64 ;;
  arm64|aarch64) arch=arm64 ;;
  *) echo "Unsupported CPU $(uname -m)" >&2; exit 1 ;;
esac
key="$os-$arch"
line=$(grep "\"$key\"" "$LOCK") || { echo "No pinned build for $key" >&2; exit 1; }
file=$(printf '%s' "$line" | sed 's/.*"file": *"\([^"]*\)".*/\1/')
sha=$(printf '%s' "$line" | sed 's/.*"sha256": *"\([^"]*\)".*/\1/')
base=$(grep '"downloadBase"' "$LOCK" | sed 's/.*"downloadBase": *"\([^"]*\)".*/\1/')
version=$(grep '"version"' "$LOCK" | head -n1 | sed 's/.*"version": *"\([^"]*\)".*/\1/')

mkdir -p "$BIN"
archive="$BIN/$file"
if [ "${1:-}" != "" ]; then
  cp "$1" "$archive"
else
  echo "Downloading $base/$file"
  if command -v curl >/dev/null 2>&1; then curl -fL --retry 3 -o "$archive" "$base/$file"
  else wget -O "$archive" "$base/$file"; fi
fi

if command -v sha256sum >/dev/null 2>&1; then actual=$(sha256sum "$archive" | cut -d' ' -f1)
else actual=$(shasum -a 256 "$archive" | cut -d' ' -f1); fi
if [ "$actual" != "$sha" ]; then
  rm -f "$archive"
  echo "Checksum mismatch for $file: expected $sha, got $actual" >&2
  exit 1
fi
echo "SHA-256 verified ($sha)"
(cd "$BIN" && tar -xzf "$file" openlore lore && rm -f "$file" && chmod +x openlore lore)
"$BIN/openlore" version
echo "Installed OpenLore $version to $BIN. Next: npm run lore:start"
