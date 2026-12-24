# Builds what is released for Linux into DIR, for the processor it runs on. From the repository root:
#
#   docker build -f tools/release/linux.Dockerfile --build-arg VERSION=0.1.0 --output DIR .
#
# Programs run on the C library they were built with and newer ones, so this uses an old Debian:
# they start on Debian 12, Ubuntu 22.10, Fedora 37 and later.
FROM debian:bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang-19 curl git libssl-dev lld-19 unzip \
    libwayland-dev libxkbcommon-dev libxkbcommon-x11-dev libxcb1-dev libxcb-randr0-dev libxcb-xkb-dev \
    libfreetype-dev libharfbuzz-dev libfontconfig-dev libdbus-1-dev librsvg2-bin \
    && ln -s clang-19 /usr/bin/clang && ln -s ld.lld-19 /usr/bin/ld.lld
ARG BLOOD=0.0.21 WGPU=29.0.1.1
RUN set -eu; cd /tmp; case "$(uname -m)" in \
      aarch64) a=linux-arm64; w=wgpu-linux-aarch64-release.zip; s=015fcdf1dbae82e614a783cc38017e5399ae0927a889fe9b69c9b664bc61b47a;; \
      x86_64) a=linux-x86_64; w=wgpu-linux-x86_64-release.zip; s=95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a;; esac; \
    u=https://github.com/anomalyco/blood/releases/download/v$BLOOD; f=blood-$BLOOD-$a.tar.gz; \
    curl -fsSLO "$u/$f"; curl -fsSLO "$u/SHA256SUMS.txt"; grep "  $f\$" SHA256SUMS.txt | sha256sum -c -; \
    mkdir /opt/blood; tar -xzf "$f" -C /opt/blood; \
    curl -fsSLO "https://github.com/gfx-rs/wgpu-native/releases/download/v$WGPU/$w"; echo "$s  $w" | sha256sum -c -; \
    # Without the shared library the linker takes the other, and nobody needs to install wgpu.
    unzip -q "$w" -d wgpu; cp -r wgpu/include/webgpu /usr/local/include/; cp wgpu/lib/libwgpu_native.a /usr/local/lib/; rm -rf /tmp/*
ENV PATH=/opt/blood:$PATH BLOOD_CC=/src/tools/release/ui-cc
WORKDIR /src
COPY . .
RUN blood pkg fetch && blood build coven.main --release -o /out/coven && blood build coven_server.main --release -o /out/coven-server && ldd /out/coven /out/coven-server
