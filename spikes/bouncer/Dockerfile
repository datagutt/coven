# Build from the repository root: docker build -f spikes/bouncer/Dockerfile -t coven-bouncer .
FROM debian:trixie-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang curl git libssl-dev lld
ARG BLOOD=0.0.20
RUN set -eu; case "$(uname -m)" in aarch64) a=linux-arm64;; x86_64) a=linux-x86_64;; esac; \
    cd /tmp; u=https://github.com/anomalyco/blood/releases/download/v$BLOOD; f=blood-$BLOOD-$a.tar.gz; \
    curl -fsSLO "$u/$f"; curl -fsSLO "$u/SHA256SUMS.txt"; grep "  $f\$" SHA256SUMS.txt | sha256sum -c -; \
    mkdir /opt/blood; tar -xzf "$f" -C /opt/blood; rm "$f"
ENV PATH=/opt/blood:$PATH
WORKDIR /src
# package.lock covers the whole workspace, so the build needs every package's manifest.
COPY . .
RUN blood pkg fetch && blood test spikes/bouncer && blood build bouncer.main -o /bouncer

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3t64 && rm -rf /var/lib/apt/lists/* \
    && useradd --system coven && install -d -o coven /data
COPY --from=build /bouncer /usr/local/bin/bouncer
USER coven
VOLUME /data
ENTRYPOINT ["bouncer", "/data/chat.db"]
