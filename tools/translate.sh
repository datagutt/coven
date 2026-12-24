#!/bin/bash
# translate.sh          makes client/native/translate_mac.S from translate_mac.swift. Blood can't build
#                       Swift, but it can build what Swift's compiler makes of it, so that is kept in
#                       the repository and only who changes the Swift file needs this.
# translate.sh check    fails when that was forgotten.
set -eu
cd "$(dirname "$0")/../client/native"
sum=$(shasum -a 256 translate_mac.swift | cut -d' ' -f1)
if [ "${1:-}" = check ]; then
  grep -q "$sum" translate_mac.S || { echo "translate_mac.S is older than translate_mac.swift. Run tools/translate.sh."; exit 1; }
  exit 0
fi
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
# For macOS 14, so that everything newer is looked for when the app runs, not needed to start it.
/usr/bin/xcrun swiftc -parse-as-library -Osize -wmo -S -module-name CovenTranslate -Xfrontend -disable-all-autolinking -target arm64-apple-macos14.0 translate_mac.swift -o "$work/out.s"
{
  echo "// Made by tools/translate.sh from translate_mac.swift, $sum."
  echo "// Not for reading or changing."
  echo "#ifdef __arm64__"
  # Without comments, which the preprocessor would try to read, and without what makes the app load
  # every library Swift has heard of. The few it needs are in package.blood.
  sed -E '/_FORCE_LOAD_/d; s/[[:space:]]*;.*$//; /^[[:space:]]*$/d' "$work/out.s"
  echo "#endif"
} > translate_mac.S
