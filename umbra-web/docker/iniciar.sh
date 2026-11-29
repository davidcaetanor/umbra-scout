#!/bin/sh
set -eu

/usr/local/bin/gerar-configuracao.sh /srv /run/umbra

UMBRA_WEB_CSP_SCRIPTS=$(cat /etc/caddy/csp-scripts.txt)
export UMBRA_WEB_CSP_SCRIPTS

exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
