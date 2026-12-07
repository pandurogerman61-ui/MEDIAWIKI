FROM debian:trixie-slim@sha256:8aa5a7bf5a1955bddbe7d74fcdd0b91ab30e74362a8b73af672b0481b35b44a0
ARG CLAMAV_VERSION=1.4.6+dfsg-1~deb13u1
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    clamav-daemon=${CLAMAV_VERSION} clamav-freshclam=${CLAMAV_VERSION} clamdscan=${CLAMAV_VERSION} ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY clamd.conf /etc/clamav/clamd.conf
COPY freshclam.conf /etc/clamav/freshclam.conf
COPY start.sh /usr/local/bin/guiawiki-antivirus
RUN chmod +x /usr/local/bin/guiawiki-antivirus && mkdir -p /var/lib/clamav /run/clamav && chown -R clamav:clamav /var/lib/clamav /run/clamav
USER clamav
EXPOSE 3310
HEALTHCHECK --interval=30s --timeout=5s --start-period=180s CMD clamdscan --config-file=/etc/clamav/clamd.conf --ping=1 || exit 1
ENTRYPOINT ["/usr/local/bin/guiawiki-antivirus"]

