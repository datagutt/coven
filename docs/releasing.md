# Releasing

What a release has:

| File | For |
|---|---|
| `Coven-VERSION-mac.dmg` | The app, for Macs with Apple silicon and macOS 15 or later |
| `coven_VERSION_amd64.deb`, `coven_VERSION_arm64.deb` | The app, for Debian, Ubuntu and others like them |
| `coven-VERSION-linux-ARCH.tar.gz` | The app, for other Linux distributions |
| `Coven-VERSION-windows-setup.exe` | The app, for 64-bit Windows 10 and 11. It needs no administrator |
| `coven-VERSION-windows-x64.zip` | The app, for those who don't want an installer |
| `Coven-VERSION-android.apk` | The app, for phones with Android 9 or later and a 64-bit ARM processor |
| `coven-server-VERSION-….tar.gz`, `….zip` | The server alone, for Linux, Macs and Windows |
| `coven-extension-VERSION.zip` | The browser extension, with a version of its own in `extension/manifest.json` |
| `ghcr.io/datagutt/coven-server` | The server's Docker image |

Blood has no compiler for Macs with Intel processors, so there is nothing for them.

## Making one

1. `tools/words.py --release` must find no text without a translation. Then give `client/package.blood`, `server/package.blood` and `phone/package.blood` the new version, and commit that without pushing `main`: the website takes its download links from there, and they lead nowhere until the release is public.
2. `git tag v0.2.0 && git push origin v0.2.0`. GitHub tests, builds and packs everything, and puts it in a draft release that only people with access to the repository see.
3. Download from the draft and try it, also over the version before. Then write what is new, and publish. That makes the Docker image.
4. Push `main`, and see that the website's downloads work.

To try the build without a release, start *Release* by hand under Actions. The same files can be made on one's own computer: `tools/release/mac.sh DIR` on a Mac, `tools/release/android.sh DIR` there or on Linux, `docker build -f tools/release/linux.Dockerfile --output DIR .`, and `tools\release\windows.ps1 DIR` on Windows.

## Signing the Mac app

Coven has no Apple developer account, which costs 99 dollars a year. The app works without one, but macOS says it can't check it, and the user has to allow it: System Settings, Privacy & Security, *Open Anyway*. The steps are in `tools/release/notes.md`, which every release starts with.

With an account it would open like any other app. Then these secrets go in an environment called `release`, under the repository's Settings, Environments:

- `MAC_CERTIFICATE`: a *Developer ID Application* certificate with its key, exported as `.p12`, in base64 (`base64 -i certificate.p12 | pbcopy`), and `MAC_CERTIFICATE_PASSWORD`.
- `NOTARY_KEY`: the text of an App Store Connect API key (`.p8`, role Developer), with its `NOTARY_KEY_ID` and `NOTARY_ISSUER`.

## The Android app

A phone takes an update only when it is signed with the same key as the version before. If the key is lost, everybody has to remove Coven and sign in again to go on. If somebody else gets it, they can make an update that phones take for ours. So there is one key, for good. It isn't in the repository. Its SHA-256 fingerprint is

    0e805a73474ddfaccd724bb8f3fd6c2943755ec26cf3de25818d3e62c0ca325e

which `apksigner verify --print-certs FILE` shows for a file that was signed with it.

For GitHub to sign, the environment `release` needs two secrets: `ANDROID_KEY`, the key file in base64, and `ANDROID_KEY_PASSWORD`. Without them a release gets no Android app. To sign on one's own computer instead, put the path of the key file and its password in the environment under the same names, and run `tools/release/android.sh DIR`.

The number Android compares versions by is the number of commits. So build a release from a commit that has more behind it than the last one had.

## The browser extension

`tools/release/mac.sh` packs it with the rest, and `tools/release/extension.sh DIR` alone. Give `extension/manifest.json` a higher version when something in `extension/` changed. `extension/store.md` has what the stores ask for, and `extension/README.md` how its key was made.

## A new Blood

`workspace.blood`, `tools/release/get-blood.sh`, `server/Dockerfile`, `tools/phone/build.sh`, `tools/phone/test.sh` and the two workflows name the version. `get-blood.sh` also has the checksums. Run `blood pkg lock` afterwards, and name the version in the READMEs and `docs/decisions.md`. Then sign in and write a message in the Android app, on an emulator or a phone: no test runs it, and it depends on how Blood talks to Android.

## Windows

`docs/tests.md` says what has been tried and how.

`tools/release/windows.ps1` runs in PowerShell 7 and needs Blood, LLVM, Visual Studio's tools for C++ with a Windows SDK, and Inno Setup 6. `tools/release/get-blood.sh DIR`, in Git Bash, puts Blood into `DIR/bin`. GitHub's computers have the rest.

- Blood makes programs that open a console. `tools/release/stamp.c` turns that off in the app, and puts the icon and the names in both programs. Windows starts the server through `Coven.exe at-login`, so that opens no console either.
- The installer closes the app, stops the server and ends the programs that browsers started before it replaces or removes them. Removing Coven also takes away its login entry and what tells browsers of it. What the user had stays in `%LOCALAPPDATA%\Coven`.
- `tools/release/try-windows.ps1` installs, starts, updates and removes what was packed. It runs only on GitHub, where its pictures of the screen are in the artifact `windows-seen`.
- The programs need a processor from about 2013 or later (x86-64-v3), which is what Blood builds for unless `BLOOD_CPU` says otherwise.
- After a change to `client/icon.svg`, make `client/icon.ico` again on a Mac with ImageMagick: `for s in 16 20 24 32 40 48 64 256; do sips -s format png -z $s $s client/icon.svg --out $s.png; done; magick {16,20,24,32,40,48,64,256}.png client/icon.ico`.

Nothing is signed. A certificate costs money each year, and without one Windows warns whoever opens the installer. `tools/release/notes.md` says what to press.
