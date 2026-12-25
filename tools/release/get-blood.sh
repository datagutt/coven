#!/bin/bash
# get-blood.sh DIR [VERSION]: puts the Blood compiler for this computer into DIR, on Windows into DIR/bin.
# Without VERSION it is the one everything but the Android app is built with. A new version needs new sums.
# On Windows this runs in Git Bash.
set -eu
version=${2:-0.0.21}
case "$version-$(uname -s)-$(uname -m)" in
  0.0.21-Linux-x86_64) what=linux-x86_64 sum=d04da5052614a835d88a8b8f8e6a49d1a0351bdb8d20b0428f71d397247ab53c;;
  0.0.21-Linux-aarch64) what=linux-arm64 sum=6b64e1616218c160e4d42788cf559bff881f454b457e60e7df96f60ffa298870;;
  0.0.21-Darwin-arm64) what=macos-arm64 sum=6e9ab48ee402bbec2d22ac5fcf414ab01d2fe5faec5a52c6204df1d299245f5a;;
  0.0.21-MINGW64_NT-*-x86_64 | 0.0.21-MSYS_NT-*-x86_64) what=windows-x86_64 sum=14a9f40f751ad9c623b910f37febeb1b6077b25432b237b0650890751e27f664;;
  0.0.22-Linux-x86_64) what=linux-x86_64 sum=f2189452575967f00d754e8a9c67dc6a915f9d8e8110b65514dcf52547e20b7b;;
  0.0.22-Darwin-arm64) what=macos-arm64 sum=c25990eff1787df0a1be04a66173f5f46c32d0c9c90766ec3b28a70d6f17d5c4;;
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
