# SPDX-License-Identifier: AGPL-3.0-or-later
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY entrypoint.sh /usr/local/bin/sandbox-entrypoint.sh

RUN chmod 0755 /usr/local/bin/sandbox-entrypoint.sh \
 && sh -n /usr/local/bin/sandbox-entrypoint.sh \
 && caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

ENTRYPOINT ["/usr/local/bin/sandbox-entrypoint.sh"]
