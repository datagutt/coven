# Builds and packs Coven for Linux, for the processor it runs on. From the repository root:
#
#   docker build -f tools/release/linux.Dockerfile --output DIR .
#
# Programs need the C library they were built with or a newer one, so this uses an old Debian. They
# start on Debian 12, Ubuntu 24.04, Fedora 37 and later. On Debian 12 the app needs a graphics card:
# the software driver there is too old to draw its window.
FROM debian:bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang-19 curl git libssl-dev lld-19 perl unzip \
    libwayland-dev libxkbcommon-dev libxkbcommon-x11-dev libxcb1-dev libxcb-randr0-dev libxcb-xkb-dev \
    libfreetype-dev libharfbuzz-dev libfontconfig-dev libdbus-1-dev librsvg2-bin \
    && ln -s clang-19 /usr/bin/clang && ln -s ld.lld-19 /usr/bin/ld.lld
COPY tools/release/get-blood.sh /tmp/
RUN /tmp/get-blood.sh /opt/blood
ARG WGPU=29.0.1.1
RUN set -eu; cd /tmp; case "$(uname -m)" in \
      aarch64) sum=015fcdf1dbae82e614a783cc38017e5399ae0927a889fe9b69c9b664bc61b47a;; \
      x86_64) sum=95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a;; esac; \
    file=wgpu-linux-$(uname -m)-release.zip; \
    curl -fsSLO "https://github.com/gfx-rs/wgpu-native/releases/download/v$WGPU/$file"; echo "$sum  $file" | sha256sum -c -; \
    # Without the shared library the linker takes the other one, and nobody has to install wgpu.
    unzip -q "$file" -d wgpu; cp -r wgpu/include/webgpu /usr/local/include/; cp wgpu/lib/libwgpu_native.a /usr/local/lib/; rm -rf wgpu "$file"
ENV PATH=/opt/blood:$PATH BLOOD_CC=/src/tools/release/ui-cc
WORKDIR /src
COPY . .
RUN blood pkg fetch && blood build coven.main --release -o /out/coven && blood build coven_server.main --release -o /out/coven-server

FROM build AS test
# Some tests measure text, which takes a font and a graphics driver.
RUN apt-get install -y --no-install-recommends fonts-dejavu-core mesa-vulkan-drivers
RUN blood check && blood test

FROM build AS pack
RUN tools/release/linux.sh /out /packed

# A system with nothing but what the package asks for must have all its libraries.
FROM debian:bookworm-slim AS bare
COPY --from=pack /packed /packed
RUN apt-get update && apt-get install -y --no-install-recommends /packed/*.deb \
    && ldd /usr/lib/coven/coven /usr/lib/coven/coven-server > /tmp/needs && ! grep "not found" /tmp/needs

FROM scratch
COPY --from=bare /packed /
