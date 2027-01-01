FROM debian:trixie-slim AS builder
RUN apt-get update && apt-get install -y --no-install-recommends clang libc6-dev git curl ca-certificates make
ARG TARGETARCH
RUN case "$TARGETARCH" in amd64) a=x86_64 ;; arm64) a=arm64 ;; *) echo "unsupported: $TARGETARCH" >&2; exit 1 ;; esac && curl -fsSL --retry 3 https://github.com/anomalyco/blood/releases/download/v0.0.30/blood-0.0.30-linux-$a.tar.gz -o /tmp/b.tgz && tar xzf /tmp/b.tgz -C /opt && find /opt -name blood -type f -exec ln -s {} /usr/local/bin/blood \; && blood --version
ENV BLOOD_CC=clang
RUN git clone --depth 1 -b vida/windows https://github.com/pomazanbohdan/biroh.git /build && cd /build && test "$(git rev-parse HEAD)" = 089e114a11075da48460914a72ba29804d3d76b4
WORKDIR /build

RUN sed -i 's/members: \[/members: ["vida", /' workspace.blood
COPY src vida
RUN --mount=type=cache,id=blood-$TARGETARCH,target=/root blood build vida.main -o /relay

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends socat && rm -rf /var/lib/apt/lists/*
COPY --from=builder /relay /relay
USER 65532:65532
CMD ["bash","-c","/relay & unset VIDA_TOKEN; socat TCP4-LISTEN:3340,reuseaddr,fork,max-children=384 TCP4:127.0.0.1:3000 & wait -n; exit 1"]
