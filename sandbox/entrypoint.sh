#!/bin/sh
# A ${{cryptpad.RAILWAY_PRIVATE_DOMAIN}} reference renders as the empty string
# until that service owns a deployment — which is exactly the state every
# service is in when a template is deployed. The variable is *set*, so Caddy's
# own {$VAR:default} syntax cannot rescue it: the proxy would bake ":3000" as
# its upstream and 502 until something restarted it. Default on the value's
# shape instead. The private hostname is deterministic, so there is nothing to
# discover.
set -eu

case "${CPAD_UPSTREAM:-}" in
    "" | ":"*) CPAD_UPSTREAM="cryptpad.railway.internal:3000" ;;
esac
export CPAD_UPSTREAM

echo "sandbox: proxying to ${CPAD_UPSTREAM}"
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
