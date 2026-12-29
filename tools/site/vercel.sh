#!/bin/bash
# vercel.sh tools|build: builds the website on Vercel, whose computers run Amazon Linux 2023.
# Blood needs a newer Clang than the one that is called just `clang` there.
set -eu
cd "$(dirname "$0")/../.."
case $1 in
  tools)
    dnf install -y clang22 lld22
    tools/release/get-blood.sh target/blood
    tools/site/get-wasm-ld.sh target/site/wasi
    ;;
  build)
    export PATH=$PWD/target/blood:$PATH BLOOD_CC BLOOD_WASM_LD=$PWD/target/site/wasi/bin/wasm-ld
    BLOOD_CC=$(command -v clang-22)
    blood pkg fetch
    site/build.sh
    ;;
esac
