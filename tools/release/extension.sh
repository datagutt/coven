#!/bin/bash
# extension.sh DIR: packs the browser extension into DIR as a zip, for loading it unpacked and for the
# stores. It has a version of its own, since it changes far less often than Coven.
set -eu
mkdir -p "$1"; out=$(cd "$1" && pwd); cd "$(dirname "$0")/../../extension"
zip=$out/coven-extension-$(sed -n 's/^ *"version": "\(.*\)",/\1/p' manifest.json).zip
rm -f "$zip"; zip -qrX "$zip" . -x '*.md' -x '.*'
