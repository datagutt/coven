#!/bin/bash
# test.sh: runs the phone's own tests, which need nothing of Android. They are of files that use only `std`.
set -eu
cd "$(dirname "$0")/../../phone"; export BLOOD_TOOLCHAIN=0.0.22 PATH=$HOME/.blood/toolchains/v0.0.22:/usr/bin:$PATH
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cp finger.blood finger_tests.blood "$work/"
echo 'Package { name: "coven", version: "0.0.0" }' > "$work/package.blood"
cd "$work" && blood test
