#!/bin/bash
# get-blood.sh DIR: puts the Blood compiler for this computer into DIR, on Windows into DIR/bin.
# A new version needs new sums.
# On Windows this runs in Git Bash.
set -eu
version=0.0.23
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) what=linux-x86_64 sum=22bc7b4896607dfc0d69dab91db54416b94367b81646e77d12054f682866ec9a;;
  Linux-aarch64) what=linux-arm64 sum=d91624e00ac7560d213b17b6e0e44bd147710971a15a4fbd6985bf6efb506d7e;;
  Darwin-arm64) what=macos-arm64 sum=f211878a859e2c230a952092a10b07979783afc18d68ab321f4ea927c3e34355;;
  MINGW64_NT-*-x86_64 | MSYS_NT-*-x86_64) what=windows-x86_64 sum=5db3eb5c56217271f373b0000e5e6f8943a2eb22bf043af9d9da8aa95a2869dc;;
  *) echo "There is no Blood $version for this computer." >&2; exit 1;;
esac
kind=tar.gz check="shasum -a 256"
[ "$what" != windows-x86_64 ] || kind=zip check=sha256sum
file=$(mktemp); trap 'rm -f "$file"' EXIT
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-$what.$kind" -o "$file"
echo "$sum  $file" | $check -c - > /dev/null
mkdir -p "$1"
# Git Bash has no unzip, and its tar can't read a .zip. Windows' own can.
if [ $kind = zip ]; then "$(cygpath -u "$SYSTEMROOT")/System32/tar.exe" -xf "$(cygpath -w "$file")" -C "$(cygpath -w "$1")"; else tar -xzf "$file" -C "$1"; fi
