#!/bin/bash
# get-wasm-ld.sh DIR: puts the WebAssembly linker from wasi-sdk into DIR/bin. Blood 0.0.26 needs LLD 23 or newer.
# A new version needs new sums.
set -eu
version=35
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) what=x86_64-linux sum=92848e3c1e3ba924d88489232ab916af7e7ff143ae9dd5f0e437ee0ba4e88d72;;
  Linux-aarch64) what=arm64-linux sum=9f80f1cf1a9fcbcd205a9ac1f0a73b3e979b1f21a91838969429a4fd6401c76d;;
  Darwin-arm64) what=arm64-macos sum=257b6c4cf1fa06006418c59e7c53a5ccf7d7020a8f18698ddef5550c17db3109;;
  *) echo "Install LLD 23 or newer and set BLOOD_WASM_LD to its wasm-ld." >&2; exit 1;;
esac
name=wasi-sdk-$version.0-$what
file=$(mktemp); trap 'rm -f "$file"' EXIT
curl -fsSL "https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-$version/$name.tar.gz" -o "$file"
if command -v sha256sum > /dev/null; then check=sha256sum; else check="shasum -a 256"; fi
echo "$sum  $file" | $check -c - > /dev/null
mkdir -p "$1"
tar -xzf "$file" -C "$1" --strip-components 1 "$name/bin" "$name/lib"
