# cryptpad-railway

Deployment image for [CryptPad](https://github.com/cryptpad/cryptpad) on
[Railway](https://railway.com). One layer on top of the published
`cryptpad/cryptpad` image — this is not a fork, and it tracks upstream `latest`.

## What this adds

| Gap in the published image | What happens here |
|---|---|
| `config/config.js` is a hand-edited JS file | shipped as a module that reads the environment, so every setting is a Railway variable with a working default |
| five separate bind mounts (`blob`, `block`, `data`, `datastore`, `customize`) | Railway volumes are strictly one-per-service, so every writable path is repointed under a single mount |
| ONLYOFFICE downloaded on every container start | baked into the image at build time, so Sheet / Doc / Presentation work on first boot |
| worker count taken from `OS.cpus()` | pinned, because Railway hosts report 48 cores against an 8 GB quota |
| runs as uid 4001 against a root-owned volume | the entrypoint prepares the mount as root and drops back with `su-exec` |
| login salt only settable by editing a file | pinned to the volume on first boot and never silently replaced |

## Topology

CryptPad requires **two distinct origins**: the main one and a "sandbox" origin
that loads user content under a restrictive CSP. Railway exposes one
referenceable generated domain per service, so the sandbox origin is a second
service. `sandbox/` in this repo builds that second service: a `caddy:2-alpine`
layer holding a four-line Caddyfile that proxies to this one over the private
network. Point a Railway service at it with `rootDirectory: sandbox`.

## Variables

Everything is optional. `CPAD_MAIN_DOMAIN` and `CPAD_SANDBOX_DOMAIN` are the two
that matter; the rest exist so an operator can tune an instance without editing
files.

| Variable | Default | Notes |
|---|---|---|
| `CPAD_MAIN_DOMAIN` | `http://localhost:3000` | full URL or bare host |
| `CPAD_SANDBOX_DOMAIN` | unset | the sandbox origin; must differ from the main one |
| `CPAD_LOGIN_SALT` | unset | set once, before the first account exists |
| `CPAD_ADMIN_KEYS` | empty | comma-separated public signing keys |
| `CPAD_ADMIN_EMAIL` | unset | shown on the support page |
| `CPAD_MAX_WORKERS` | `2` | HTTP workers *and* database workers, each |
| `CPAD_MAX_UPLOAD_MB` | `20` | |
| `CPAD_DEFAULT_STORAGE_MB` | `50` | per registered account |
| `CPAD_INACTIVE_DAYS` | `90` | unpinned document retention |
| `CPAD_ARCHIVE_RETENTION_DAYS` | `15` | |
| `CPAD_ACCOUNT_RETENTION_DAYS` | unset | inactive accounts are kept forever unless set |
| `CPAD_PREMIUM_UPLOAD_MB` | unset | must exceed `CPAD_MAX_UPLOAD_MB` |
| `CPAD_MIN_PASSWORD_LENGTH` | `8` | |
| `CPAD_LOG_LEVEL` | `info` | |
| `CPAD_DATA_DIR` | `/cryptpad/persistent` | must match the volume mount path |

## Licence

CryptPad and ONLYOFFICE web-apps are both AGPL-3.0. The files in this repository
are published under the same terms.
