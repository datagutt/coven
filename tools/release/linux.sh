#!/bin/bash
# linux.sh BUILT DIR: packs what linux.Dockerfile built. For DIR it makes a .deb and a .tar.gz of the
# app, which has the server beside it, and a .tar.gz of the server alone.
set -eu
built=$1 out=$2; cd "$(dirname "$0")/../.."
version=$(tools/release/version.sh); arch=$(dpkg --print-architecture)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT; mkdir -p "$out"
licences() { mkdir -p "$1"; cp LICENSE "$1/"; cp brand/LICENSE "$1/LICENSE-brand"; for f in LICENSE THIRD-PARTY-NOTICES.md UNICODE-LICENSE.txt; do cp "/opt/blood/$f" "$1/blood-$f"; done; }

app=$work/deb/usr/lib/coven
mkdir -p "$app" "$work/deb/usr/bin" "$work/deb/DEBIAN" "$work/deb/usr/share/applications"
install -m 755 "$built/coven" "$built/coven-server" "$app/"
ln -s ../lib/coven/coven "$work/deb/usr/bin/coven"
for size in 48 128 256 512; do
  mkdir -p "$work/deb/usr/share/icons/hicolor/${size}x$size/apps"
  rsvg-convert -w $size -h $size client/icon.svg -o "$work/deb/usr/share/icons/hicolor/${size}x$size/apps/coven.png"
done
# The window calls itself `coven`, which is how the desktop finds this file, and with it the icon.
cat > "$work/deb/usr/share/applications/coven.desktop" <<END
[Desktop Entry]
Type=Application
Name=Coven
Comment=Twitch, Kick and YouTube chat
Exec=coven
Icon=coven
Terminal=false
Categories=Network;Chat;
StartupWMClass=Coven
END
licences "$work/deb/usr/share/doc/coven"; cp tools/release/wgpu-license.txt "$work/deb/usr/share/doc/coven/wgpu-LICENSE"
cat > "$work/deb/DEBIAN/control" <<END
Package: coven
Version: $version
Architecture: $arch
Maintainer: datagutt <mail@datagutt.no>
Homepage: https://coven.im
Section: net
Priority: optional
Installed-Size: $(du -sk "$work/deb/usr" | cut -f1)
Depends: libc6 (>= 2.36), libgcc-s1, libssl3 | libssl3t64, libwayland-client0, libxkbcommon0, libxcb1, libxcb-randr0, libharfbuzz0b, libfontconfig1, libfreetype6, libdbus-1-3, libvulkan1, ca-certificates
Recommends: mesa-vulkan-drivers, xdg-utils, fonts-noto-color-emoji
Description: Twitch, Kick and YouTube chat in one app
 Coven shows the chats of Twitch, Kick and YouTube in one window, and keeps
 what was said on a server of your own.
END
dpkg-deb --root-owner-group -Zxz --build "$work/deb" "$out/coven_${version}_$arch.deb" > /dev/null

tree=coven-$version; mkdir "$work/$tree"
cp -r "$app/." "$work/$tree/"; cp "$work/deb/usr/share/applications/coven.desktop" "$work/$tree/"
cp "$work/deb/usr/share/icons/hicolor/512x512/apps/coven.png" "$work/$tree/"; cp -r "$work/deb/usr/share/doc/coven" "$work/$tree/licences"
tar -C "$work" --owner 0 --group 0 -czf "$out/coven-$version-linux-$arch.tar.gz" "$tree"

tree=coven-server-$version; mkdir "$work/$tree"
install -m 755 "$built/coven-server" "$work/$tree/"; cp config/coven.example.toml "$work/$tree/"; licences "$work/$tree/licences"
tar -C "$work" --owner 0 --group 0 -czf "$out/coven-server-$version-linux-$arch.tar.gz" "$tree"
ls -l "$out"
