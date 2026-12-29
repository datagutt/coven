#!/bin/bash
# build.sh: writes coven.im to site/out. Needs Blood, and LLD 23 for WebAssembly:
# BLOOD_WASM_LD, or `brew install lld`, or the copy tools/site/get-wasm-ld.sh fetches.
set -eu
cd "$(dirname "$0")/.."
work=target/site
mkdir -p $work
if [ -z "${BLOOD_WASM_LD:-}" ] && ! wasm-ld --version 2>/dev/null | grep -q '^LLD 2[3-9]'; then
  [ -x $work/wasi/bin/wasm-ld ] || tools/site/get-wasm-ld.sh $work/wasi
  export BLOOD_WASM_LD=$PWD/$work/wasi/bin/wasm-ld
fi
blood build page.root -o $work/page.wasm --emit cdylib --target wasm32-unknown-unknown --opt z
blood build coven_site.main -o $work/build --dev
rm -rf site/out
$work/build $work/page.wasm site/out
