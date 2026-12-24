#!/bin/bash
# get-blood.sh DIR: puts the Blood compiler for this computer into DIR. A new version needs new sums.
set -eu
version=0.0.21
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) what=linux-x86_64 sum=d04da5052614a835d88a8b8f8e6a49d1a0351bdb8d20b0428f71d397247ab53c;;
  Linux-aarch64) what=linux-arm64 sum=6b64e1616218c160e4d42788cf559bff881f454b457e60e7df96f60ffa298870;;
  Darwin-arm64) what=macos-arm64 sum=6e9ab48ee402bbec2d22ac5fcf414ab01d2fe5faec5a52c6204df1d299245f5a;;
  *) echo "There is no Blood for this computer." >&2; exit 1;;
esac
file=$(mktemp); trap 'rm -f "$file"' EXIT
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-$what.tar.gz" -o "$file"
echo "$sum  $file" | shasum -a 256 -c - > /dev/null
mkdir -p "$1"; tar -xzf "$file" -C "$1"
