#!/bin/bash
# build.sh DIR: builds Coven for Android into DIR/coven.apk, without Gradle. phone/README.md says what it is.
#
# It needs, from the environment:
#   JAVA_HOME         a JDK, 17 or newer
#   ANDROID_SDK       an SDK with build-tools and a platform, 35 or newer; by default ~/Library/Android/sdk
#   ANDROID_NDK_HOME  an NDK, 27 or newer; by default the newest in that SDK
# and Blood 0.0.22 (`blood toolchain install 0.0.22`), which only this uses.
#
# DIR/src is a copy of the workspace in which phone/ and client/ are one package, so the phone can use the
# desktop app's code as it is. RELEASE=1 leaves out what is for testing: a computer looking into the app, and
#   adb shell am start -n im.coven.android.dev/im.coven.android.MainActivity --es link http://...
# The key it is signed with is made in DIR and is worth nothing.
set -eu
[ $# -eq 1 ] || { sed -n '2,14p' "$0"; exit 1; }
root=$(cd "$(dirname "$0")/../.." && pwd); mkdir -p "$1"; dir=$(cd "$1" && pwd)
say() { echo "build.sh: $*" >&2; exit 1; }
newest() { ls -d "$1"/* 2> /dev/null | sort -V | tail -1; }
version=0.0.22

sdk=${ANDROID_SDK:-$HOME/Library/Android/sdk}
[ -d "$sdk" ] || say "no Android SDK in $sdk; set ANDROID_SDK"
tools=$(newest "$sdk/build-tools"); [ -x "$tools/aapt2" ] || say "no build-tools in $sdk"
platform=$(newest "$sdk/platforms")/android.jar; [ -f "$platform" ] || say "no platform in $sdk"
export ANDROID_NDK_HOME=${ANDROID_NDK_HOME:-$(newest "$sdk/ndk")}
[ -d "$ANDROID_NDK_HOME/toolchains/llvm" ] || say "no Android NDK in $sdk; set ANDROID_NDK_HOME"
[ -x "${JAVA_HOME:-}/bin/javac" ] || say "no JDK; set JAVA_HOME"
[ -x "$HOME/.blood/toolchains/v$version/blood" ] || say "no Blood $version: blood toolchain install $version"
# Apple's tools go first: another clang may look for an SDK that isn't there.
export PATH=$JAVA_HOME/bin:/usr/bin:$PATH BLOOD_TOOLCHAIN=$version

echo "== the workspace"
src=$dir/src; mkdir -p "$src"
rsync -a --delete --exclude .git --exclude .blood --exclude /spikes --exclude /server --exclude /vendor --exclude /phone --exclude /package.lock --exclude /client/android --exclude '/client/ui_*' --exclude /client/mac "$root/" "$src/"
rsync -a "$root"/phone/*.blood "$src/client/"; rsync -a "$root/phone/native/" "$src/client/native/"
/usr/bin/python3 -I - "$src" "$version" <<'PY'
import pathlib, re, sys
src, version = pathlib.Path(sys.argv[1]), sys.argv[2]
git = re.search(r'\.Git \{[^}]*', (src / 'client/package.blood').read_text()).group(0).split(', path:')[0]
def change(name, *pairs):
    p = src / name; s = p.read_text()
    for a, b in pairs:
        if a not in s: sys.exit(f'build.sh: {name} no longer has: {a}')
        s = s.replace(a, b)
    p.write_text(s)
change('workspace.blood', (', "spikes/*"', ''), ('"server", ', ''), (', "vendor/*"', ''), ('        Grant { via: ["sql.sqlite", "bsqlite"], caps: [.Clock, .Fs, .Stdio] }\n', ''), ('toolchain: "0.0.21"', f'toolchain: "{version}"'))
# 0.0.22 hides what a GIF's frame is read from, and gave it back later as a function.
change('libs/pictures/package.blood', ('name: "image", source: .Blood', f'name: "image", source: {git}, path: "pkg/image" }}'))
change('libs/pictures/pictures.blood', ('r.frame.', 'r.frame().'))
PY

echo "== Blood's part for Android"
url=$(sed -n 's/.*url: "\([^"]*\)".*/\1/p' "$root/phone/package.blood" | head -1); rev=$(sed -n 's/.*rev: "\([^"]*\)".*/\1/p' "$root/phone/package.blood" | head -1)
blood=$dir/blood
if [ "$(git -C "$blood" rev-parse HEAD 2> /dev/null)" != "$rev" ]; then
  rm -rf "$blood"; git init -q "$blood"; git -C "$blood" sparse-checkout set pkg/ui
  git -C "$blood" fetch -q --depth 1 --filter=blob:none "$url" "$rev"; git -C "$blood" checkout -q FETCH_HEAD
fi
# Its C can't be named from another package, so the build gets it as Blood's own guide says.
mkdir -p "$src/client/android" "$src/client/mac"
rsync -a "$blood/pkg/ui/android/AndroidApp.h" "$blood/pkg/ui/android/host" "$src/client/android/"
cp "$blood"/pkg/ui/{ui_host_abi.h,ui_host_abi_gen.h,ui_clips.h,ui_icons.h} "$src/client/"; cp "$blood/pkg/ui/mac/ui_types.h" "$src/client/mac/"

echo "== the app's code"
apk=$dir/apk; rm -rf "$apk"; mkdir -p "$apk/lib/arm64-v8a" "$apk/java" "$apk/dex"
cd "$src"
blood pkg lock > "$dir/lock.log" 2>&1 || { cat "$dir/lock.log"; exit 1; }
blood build coven.phone_open --release --emit cdylib --target android-arm64 -o "$apk/lib/arm64-v8a/libcoven.so"
cp "$apk/lib/arm64-v8a/libcoven.so" "$dir/libcoven.so"
"$ANDROID_NDK_HOME"/toolchains/llvm/prebuilt/*/bin/llvm-strip "$apk/lib/arm64-v8a/libcoven.so"

echo "== the shell around it"
javac -nowarn --release 17 -cp "$platform" -d "$apk/java" "$blood"/pkg/ui/android/java/org/bloodlang/ui/*.java "$root"/phone/java/im/coven/android/*.java 2>&1 | grep -v "^Note:\|^warning: \[options\]" || true
[ -f "$apk/java/im/coven/android/MainActivity.class" ] || say "the Java didn't build"
find "$apk/java" -name '*.class' > "$dir/classes"
"$tools/d8" --release --min-api 28 --lib "$platform" --output "$apk/dex" @"$dir/classes"
rsync -a "$root/phone/res" "$apk/"; mkdir -p "$apk/res/mipmap-xxxhdpi"
sips -s format png -z 192 192 "$root/client/icon.svg" --out "$apk/res/mipmap-xxxhdpi/icon.png" > /dev/null
"$tools/aapt2" compile --dir "$apk/res" -o "$apk/res.zip"
flags=--debug-mode; [ -z "${RELEASE:-}" ] || flags=
code=$(git -C "$root" rev-list --count HEAD); name=$(sed -n 's/^ *version: "\(.*\)"/\1/p' "$root/phone/package.blood")
"$tools/aapt2" link $flags -o "$apk/bare.apk" -I "$platform" --manifest "$root/phone/AndroidManifest.xml" --min-sdk-version 28 --target-sdk-version 36 --version-code "$code" --version-name "$name" "$apk/res.zip"
# The library stays uncompressed, so Android runs it from the package.
(cd "$apk" && cp dex/classes.dex . && zip -q -X bare.apk classes.dex && zip -q -X -0 bare.apk lib/arm64-v8a/libcoven.so)
"$tools/zipalign" -f -P 16 4 "$apk/bare.apk" "$apk/aligned.apk"
key=$dir/key.jks
[ -f "$key" ] || keytool -genkeypair -keystore "$key" -storepass coven-dev -alias dev -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Coven dev" 2> /dev/null
"$tools/apksigner" sign --ks "$key" --ks-pass pass:coven-dev --out "$dir/coven.apk" "$apk/aligned.apk"
rm -f "$dir/coven.apk.idsig"
echo "$dir/coven.apk, $(($(stat -f %z "$dir/coven.apk") / 1024)) KiB"
