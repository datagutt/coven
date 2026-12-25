#!/bin/bash
# mac.sh DIR: builds and packs Coven for Macs with Apple silicon into DIR: a disk image with the app,
# and a .tar.gz of the server alone. The browser extension goes there too, which is the same everywhere.
#
# With SIGN (see tools/bundle.sh) both are signed for others. With NOTARY_KEY too, a file with an App
# Store Connect API key, and its NOTARY_KEY_ID and NOTARY_ISSUER, Apple checks them, and then macOS
# opens them without a warning. Without these the user has to allow Coven in System Settings.
set -eu
mkdir -p "$1"; out=$(cd "$1" && pwd); cd "$(dirname "$0")/../.."
version=$(tools/release/version.sh); blood=$(dirname "$(readlink -f "$(command -v blood)")")
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
licences() {
  mkdir -p "$1"; cp LICENSE "$1/"; cp brand/LICENSE "$1/LICENSE-brand"
  for f in LICENSE THIRD-PARTY-NOTICES.md UNICODE-LICENSE.txt; do cp "$blood/$f" "$1/blood-$f"; done
}
notarize() { [ -z "${NOTARY_KEY:-}" ] || xcrun notarytool submit "$1" --wait --key "$NOTARY_KEY" --key-id "$NOTARY_KEY_ID" --issuer "$NOTARY_ISSUER"; }

mkdir "$work/image"; tools/bundle.sh "$work/image"
ln -s /Applications "$work/image/Applications"; licences "$work/image/Licences"
image=$out/Coven-$version-mac.dmg; rm -f "$image"
hdiutil create -quiet -volname Coven -srcfolder "$work/image" -fs HFS+ -format ULFO "$image"
[ -z "${SIGN:-}" ] || codesign --timestamp --sign "$SIGN" "$image"
notarize "$image"
[ -z "${NOTARY_KEY:-}" ] || xcrun stapler staple "$image"

tree=coven-server-$version; mkdir "$work/$tree"
PATH=/usr/bin:$PATH blood build coven_server.main --release -o "$work/$tree/coven-server"
if [ -n "${SIGN:-}" ]; then
  codesign --force --options runtime --timestamp --sign "$SIGN" "$work/$tree/coven-server"
  ditto -c -k "$work/$tree/coven-server" "$work/server.zip"; notarize "$work/server.zip"
fi
cp config/coven.example.toml "$work/$tree/"; licences "$work/$tree/licences"
tar -C "$work" -czf "$out/coven-server-$version-mac-arm64.tar.gz" "$tree"
tools/release/extension.sh "$out"
ls -l "$out"
