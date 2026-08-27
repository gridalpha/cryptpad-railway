# CryptPad for Railway.
#
# One layer on top of the published image. Everything here is a gap between what
# cryptpad/cryptpad ships and what a Railway service needs; nothing is a fork.
#
# SPDX-License-Identifier: AGPL-3.0-or-later
FROM cryptpad/cryptpad:latest

# The base image ends on `USER cryptpad`, and RUN/COPY inherit it — restate root
# or every step below fails with a bare exit code.
USER root

# su-exec is the Alpine privilege dropper the entrypoint uses. BusyBox provides
# setpriv as a capabilities-only applet that cannot change uid, so it is not an
# option here even though `command -v setpriv` succeeds.
RUN apk add --no-cache su-exec

# Bake the ONLYOFFICE editor bundle in.
#
# The published image ships without it, which leaves CryptPad's Sheet, Doc and
# Presentation apps non-functional — three of the suite's headline applications.
# Upstream's docker-compose.yml installs it at *container start* into a bind
# mount, which Railway cannot provide and which would re-download 600 MB inside
# the health-check window on any container whose volume was not preserved.
#
# A fresh instance needs only v9 and x2t (the older editor builds exist to open
# documents authored by older CryptPad servers), and both of those are release
# zips fetched over HTTPS with a sha512 check — no git clone is involved, so
# this is two downloads rather than a multi-GB history. rdfind only deduplicates
# *between* editor versions, so with a single version installed it is pure
# build time and is switched off.
#
# ONLYOFFICE web-apps is AGPL-3.0, the same licence as CryptPad itself:
# https://github.com/ONLYOFFICE/web-apps/blob/master/LICENSE.txt
RUN ./install-onlyoffice.sh --accept-license --trust-repository --no-rdfind \
 && rm -rf /cryptpad/onlyoffice-conf/onlyoffice-builds.git \
 && chown -R cryptpad:cryptpad \
      /cryptpad/www/common/onlyoffice/dist \
      /cryptpad/onlyoffice-conf

COPY config/config.js /cryptpad/config/config.js
COPY docker-entrypoint.sh /cryptpad/docker-entrypoint.sh

# Syntax-check both committed files in the build. A typo in either one otherwise
# surfaces as a container that crash-loops with nothing useful in its log.
RUN chown cryptpad:cryptpad /cryptpad/config/config.js \
 && chmod 0755 /cryptpad/docker-entrypoint.sh \
 && bash -n /cryptpad/docker-entrypoint.sh \
 && node --check /cryptpad/config/config.js

# Deliberately left as root: the Railway volume arrives root-owned and the
# entrypoint chowns it before dropping back to uid 4001 with su-exec.
USER root
