#!/bin/bash
# android.sh DIR: builds and packs Coven for Android into DIR, as Coven-VERSION-android.apk. It needs what
# tools/phone/build.sh says. Without ANDROID_KEY the file is unsigned, says so in its name, and can only show
# that the build works.
set -eu
mkdir -p "$1"; out=$(cd "$1" && pwd); cd "$(dirname "$0")/../.."
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
RELEASE=1 tools/phone/build.sh "$work"
[ -n "${ANDROID_KEY:-}" ] && end= || end=-unsigned
cp "$work/coven.apk" "$out/Coven-$(tools/release/version.sh)-android$end.apk"
ls -l "$out"
