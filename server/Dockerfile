# Build from the repository root:  docker build -f server/Dockerfile .

# ── build ────────────────────────────────────────────────────
FROM --platform=$BUILDPLATFORM golang:1.26-alpine AS build
WORKDIR /src
COPY server/go.mod server/go.sum ./
RUN go mod download
COPY server/*.go ./
COPY desktop /desktop
COPY LICENSE /LICENSE
ARG VERSION=dev
ARG TARGETOS=linux
ARG TARGETARCH

# The desktop widget this server hands out (see desktop.go), then the binary itself
RUN sh /desktop/packaging/pack.sh "${VERSION}" desktopdist \
 && CGO_ENABLED=0 GOOS="${TARGETOS}" GOARCH="${TARGETARCH}" go build -trimpath -ldflags "-s -w -X main.version=${VERSION}" -o /checkthat .

# ── run: nothing but the one binary (and root certificates) ──
FROM scratch
COPY --from=build /checkthat /usr/local/bin/checkthat
# root certificates, so background calendars can be downloaded over https
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt

ENV PATH=/usr/local/bin \
    CHECKTHAT_DB=/data/checkthat.db \
    CHECKTHAT_MIRRORS_DIR=/mirrors \
    PUID=1000 \
    PGID=1000 \
    GOMEMLIMIT=24MiB \
    GOGC=50

VOLUME /data
EXPOSE 16384

HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD ["checkthat", "health"]

ENTRYPOINT ["checkthat"]
CMD ["serve"]
