#!/bin/bash
# bundle.sh [DIR]: builds Coven.app into DIR, by default this repository's folder. Its icon is made
# from client/icon.svg or, without that, client/icon.png, 1024 by 1024.
#
# It is signed only so that this Mac runs it. SIGN names a "Developer ID Application" certificate in the
# keychain, from a paid Apple developer account, to sign it for others; tools/release/mac.sh does the rest.
set -eu
# macOS remembers permissions by this name, so changing it makes it ask for them again.
id=im.coven.desktop
root=$(cd "$(dirname "$0")/.." && pwd); out=$(cd "${1:-$root}" && pwd)
icon=$root/client/icon.svg; [ -f "$icon" ] || icon=$root/client/icon.png
version=$(sed -n 's/^ *version: "\(.*\)"/\1/p' "$root/client/package.blood")
build=$(git -C "$root" rev-list --count HEAD)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
app=$work/Coven.app; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$work/icon.iconset"

"$root/tools/translate.sh" check
(cd "$root" && PATH=/usr/bin:$PATH blood build coven.main --release -o "$app/Contents/MacOS/Coven")
# The app runs this one for people who have no server.
(cd "$root" && PATH=/usr/bin:$PATH blood build coven_server.main --release -o "$app/Contents/MacOS/coven-server")
least=$(vtool -show-build "$app/Contents/MacOS/Coven" | awk '$1 == "minos" { print $2 }')
for size in 16 32 128 256 512; do
  sips -s format png -z $size $size "$icon" --out "$work/icon.iconset/icon_${size}x$size.png" > /dev/null
  sips -s format png -z $((size * 2)) $((size * 2)) "$icon" --out "$work/icon.iconset/icon_${size}x$size@2x.png" > /dev/null
done
iconutil -c icns "$work/icon.iconset" -o "$app/Contents/Resources/Coven.icns"

# App Nap would hold back a covered app's timers, and with them its notifications.
cat > "$app/Contents/Info.plist" <<END
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleIdentifier</key><string>$id</string>
	<key>CFBundleName</key><string>Coven</string>
	<key>CFBundleExecutable</key><string>Coven</string>
	<key>CFBundleIconFile</key><string>Coven</string>
	<key>CFBundlePackageType</key><string>APPL</string>
	<key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
	<key>CFBundleDevelopmentRegion</key><string>en</string>
	<key>CFBundleLocalizations</key><array><string>en</string><string>nb</string></array>
	<key>CFBundleShortVersionString</key><string>$version</string>
	<key>CFBundleVersion</key><string>$build</string>
	<key>LSMinimumSystemVersion</key><string>$least</string>
	<key>LSApplicationCategoryType</key><string>public.app-category.social-networking</string>
	<key>LSAppNapIsDisabled</key><true/>
	<key>NSPrincipalClass</key><string>NSApplication</string>
	<key>NSHighResolutionCapable</key><true/>
	<key>NSRequiresAquaSystemAppearance</key><false/>
	<key>NSLocalNetworkUsageDescription</key><string>Coven connects to your chat server, which may be on this network.</string>
</dict>
</plist>
END
plutil -lint -s "$app/Contents/Info.plist"
# "-" is no identity: nothing from the keychain is used, and Apple gives no time stamp.
sign() { if [ -n "${SIGN:-}" ]; then codesign --force --options runtime --timestamp --sign "$SIGN" "$@"; else codesign --force --sign - "$@"; fi; }
sign --identifier im.coven.server "$app/Contents/MacOS/coven-server"
sign "$app"
codesign --verify --strict "$app"
rm -rf "$out/Coven.app"; mv "$app" "$out/Coven.app"
echo "Coven $version ($build) is in $out/Coven.app"
