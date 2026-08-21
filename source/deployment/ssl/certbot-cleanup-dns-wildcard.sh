#!/bin/bash
# Certbot manual-cleanup-hook: remove _acme-challenge TXT from HestiaCP and Hostinger
set -euo pipefail

HESTIA_USER="${HESTIA_USER:-adminanmkavps}"
DNS_DOMAIN="${DNS_DOMAIN:-e.anmka.com}"
PARENT_DOMAIN="${PARENT_DOMAIN:-anmka.com}"
HOSTINGER_ENV="/etc/letsencrypt/hostinger.env"
LOG_FILE="/var/log/tenant-wildcard-ssl.log"
RECORD="_acme-challenge"
HOSTINGER_API_BASE="https://developers.hostinger.com/api/dns/v1/zones"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] CLEANUP $1" >> "$LOG_FILE"; }

if [ -f "$HOSTINGER_ENV" ]; then
  # shellcheck disable=SC1090
  source "$HOSTINGER_ENV"
fi

ids=$(v-list-dns-records "$HESTIA_USER" "$DNS_DOMAIN" plain 2>/dev/null \
  | awk -F'\t' -v rec="$RECORD" '$2 == rec && $3 == "TXT" { print $1 }' || true)

for id in $ids; do
  log "Removing Hestia TXT record id=${id}"
  v-delete-dns-record "$HESTIA_USER" "$DNS_DOMAIN" "$id" yes >/dev/null 2>&1 || true
done

if [ -n "${HOSTINGER_API_TOKEN:-}" ]; then
  log "Removing Hostinger TXT ${RECORD}.e"
  curl -sS -X DELETE "${HOSTINGER_API_BASE}/${PARENT_DOMAIN}?name=${RECORD}.e&type=TXT" \
    -H "Authorization: Bearer ${HOSTINGER_API_TOKEN}" \
    -H "Content-Type: application/json" >/dev/null 2>&1 || true
fi

log "Cleanup complete"
exit 0
