#!/bin/bash
# get-blood.sh DIR: puts the Blood compiler for this computer into DIR, on Windows into DIR/bin.
# A new version needs new sums.
# On Windows this runs in Git Bash.
set -eu
version=0.0.26
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) what=linux-x86_64 sum=48d8559540831112ae35d5699db990eec5176566eee8e3ac29505fd34e62c1e6;;
  Linux-aarch64) what=linux-arm64 sum=5dfb7513c951b806aa32caf6c2bfedefd07e509571634624f5f27062ad219870;;
  Darwin-arm64) what=macos-arm64 sum=d057a989731a975d68da322a5cee546b72dff5a0553ae9a7df0bf3cdbe2bf028;;
  MINGW64_NT-*-x86_64 | MSYS_NT-*-x86_64) what=windows-x86_64 sum=99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb;;
  *) echo "There is no Blood $version for this computer." >&2; exit 1;;
esac
kind=tar.gz check=sha256sum
[ "$what" != windows-x86_64 ] || kind=zip
[ "$what" != macos-arm64 ] || check="shasum -a 256"
file=$(mktemp); trap 'rm -f "$file"' EXIT
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-$what.$kind" -o "$file"
echo "$sum  $file" | $check -c - > /dev/null
mkdir -p "$1"
# Git Bash has no unzip, and its tar can't read a .zip. Windows' own can.
if [ $kind = zip ]; then "$(cygpath -u "$SYSTEMROOT")/System32/tar.exe" -xf "$(cygpath -w "$file")" -C "$(cygpath -w "$1")"; else tar -xzf "$file" -C "$1"; fi
