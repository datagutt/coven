# Releasing

What a release has:

| File | For |
|---|---|
| `Coven-VERSION-mac.dmg` | The app, for Macs with Apple silicon and macOS 15 or later |
| `coven_VERSION_amd64.deb`, `coven_VERSION_arm64.deb` | The app, for Debian, Ubuntu and others like them |
| `coven-VERSION-linux-ARCH.tar.gz` | The app, for other Linux distributions |
| `coven-server-VERSION-….tar.gz` | The server alone, for Linux and Macs |
| `ghcr.io/datagutt/coven-server` | The server's Docker image |

Blood has no compiler for Macs with Intel processors, so there is nothing for them. Windows is at the end.

## Making one

1. Give `client/package.blood` and `server/package.blood` the new version, and push that.
2. `git tag v0.2.0 && git push origin v0.2.0`. GitHub tests, builds and packs everything, and puts it in a draft release that only people with access to the repository see.
3. Download from the draft and try it. Then write what is new, and publish. That makes the Docker image.

To try the build without a release, start *Release* by hand under Actions. The same files can be made on one's own computer: `tools/release/mac.sh DIR` on a Mac, and `docker build -f tools/release/linux.Dockerfile --output DIR .`.

## Signing the Mac app

Coven has no Apple developer account, which costs 99 dollars a year. The app works without one, but macOS says it can't check it, and the user has to allow it: System Settings, Privacy & Security, *Open Anyway*. The steps are in `tools/release/notes.md`, which every release starts with.

With an account it would open like any other app. Then these secrets go in an environment called `release`, under the repository's Settings, Environments:

- `MAC_CERTIFICATE`: a *Developer ID Application* certificate with its key, exported as `.p12`, in base64 (`base64 -i certificate.p12 | pbcopy`), and `MAC_CERTIFICATE_PASSWORD`.
- `NOTARY_KEY`: the text of an App Store Connect API key (`.p8`, role Developer), with its `NOTARY_KEY_ID` and `NOTARY_ISSUER`.

## A new Blood

`tools/release/get-blood.sh` and `server/Dockerfile` name the version. The first also has the checksums.

## Windows

Not yet. The UI library supports Windows, as an experiment, and Blood 0.0.21 has a compiler for it. What Coven lacks:

- `libs/wire`, its connections, for Windows. The one for Linux uses OpenSSL and Unix sockets.
- A way for the connection to wake the window: it uses a pair of Unix sockets.
- What `client/native/other.c` leaves out, such as right-clicks and notifications.
- A place to keep its files, and an installer. Signing that costs money as well, and without it Windows warns.
