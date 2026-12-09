FROM php:8.3.37-apache@sha256:28e8ffe3a7265b554113c252d42f1367edcc7f2d4d925f87c31b8529e1e58fcd
ARG MEDIAWIKI_VERSION=1.43.13
ARG MEDIAWIKI_SHA256=510eb7eff58edb5f785818d2cff994bd8e0ea6a1df8c04e5848d6c1012323e38
ARG CITIZEN_VERSION=3.25.2
ARG CITIZEN_SHA256=a794d1044fc642c40e80d9b40dff052c7945a3af374576c0b4371576c79932e2
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl git diffutils libicu-dev libonig-dev libpng-dev libjpeg62-turbo-dev libzip-dev \
    && docker-php-ext-configure gd --with-jpeg \
    && docker-php-ext-install -j2 intl mbstring mysqli gd zip opcache \
    && a2enmod headers rewrite remoteip \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL "https://releases.wikimedia.org/mediawiki/1.43/mediawiki-${MEDIAWIKI_VERSION}.tar.gz" -o /tmp/mediawiki.tar.gz \
    && echo "${MEDIAWIKI_SHA256}  /tmp/mediawiki.tar.gz" | sha256sum -c - \
    && tar -xzf /tmp/mediawiki.tar.gz --strip-components=1 -C /var/www/html \
    && rm /tmp/mediawiki.tar.gz
RUN curl -fsSL "https://codeload.github.com/StarCitizenTools/mediawiki-skins-Citizen/tar.gz/refs/tags/v${CITIZEN_VERSION}" -o /tmp/citizen.tar.gz \
    && echo "${CITIZEN_SHA256}  /tmp/citizen.tar.gz" | sha256sum -c - \
    && mkdir -p /var/www/html/skins/Citizen \
    && tar -xzf /tmp/citizen.tar.gz --strip-components=1 -C /var/www/html/skins/Citizen \
    && rm /tmp/citizen.tar.gz
COPY config/php.ini /usr/local/etc/php/conf.d/guiawiki.ini
COPY config/apache.conf /etc/apache2/conf-enabled/guiawiki.conf
COPY config/LocalSettings.php /var/www/html/LocalSettings.php
COPY extensions/GuiaWiki /var/www/html/extensions/GuiaWiki
COPY scripts /opt/guiawiki/scripts
COPY data /opt/guiawiki/data
RUN mkdir -p /opt/guiawiki/.runtime /opt/guiawiki/private /opt/guiawiki/cache/l10n /var/www/html/images \
    && chown -R www-data:www-data /var/www/html/images /opt/guiawiki/.runtime /opt/guiawiki/private /opt/guiawiki/cache
ENV MW_INSTALL_PATH=/var/www/html
WORKDIR /var/www/html
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s CMD curl -fsS 'http://127.0.0.1/api.php?action=query&meta=siteinfo&format=json' >/dev/null || exit 1

