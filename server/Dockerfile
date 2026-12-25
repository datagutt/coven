# Build from the repository root: docker build -f server/Dockerfile -t coven-server .
FROM debian:trixie-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang curl git libssl-dev lld
ARG BLOOD=0.0.21
RUN set -eu; case "$(uname -m)" in aarch64) a=linux-arm64;; x86_64) a=linux-x86_64;; esac; \
    cd /tmp; u=https://github.com/anomalyco/blood/releases/download/v$BLOOD; f=blood-$BLOOD-$a.tar.gz; \
    curl -fsSLO "$u/$f"; curl -fsSLO "$u/SHA256SUMS.txt"; grep "  $f\$" SHA256SUMS.txt | sha256sum -c -; \
    mkdir /opt/blood; tar -xzf "$f" -C /opt/blood; rm "$f"
ENV PATH=/opt/blood:$PATH
WORKDIR /src
# package.lock covers the whole workspace, so the build needs every package's manifest.
COPY . .
RUN blood pkg fetch && blood test server libs && blood build coven_server.main --release -o /coven-server

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3t64 && rm -rf /var/lib/apt/lists/* \
    && useradd --system coven && install -d -o coven /data
COPY --from=build /coven-server /usr/local/bin/coven-server
USER coven
VOLUME /data
# Blood sizes its thread pool by CPU count, and a one-core server still runs twenty-seven tasks at once.
ENV COVEN_DB=/data/coven.db COVEN_BIND=any BLOOD_THREADS=28
EXPOSE 8080
CMD ["coven-server"]
