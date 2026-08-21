#!/bin/bash
# Certbot manual-auth-hook: automated DNS-01 via HestiaCP for *.e.anmka.com
# Falls back to Hostinger API TXT when HOSTINGER_API_TOKEN is configured.
set -euo pipefail

HESTIA_USER="${HESTIA_USER:-adminanmkavps}"
DNS_DOMAIN="${DNS_DOMAIN:-e.anmka.com}"
PARENT_DOMAIN="${PARENT_DOMAIN:-anmka.com}"
HOSTINGER_ENV="/etc/letsencrypt/hostinger.env"
LOG_FILE="/var/log/tenant-wildcard-ssl.log"
RECORD="_acme-challenge"
VALIDATION="${CERTBOT_VALIDATION:?CERTBOT_VALIDATION is required}"
HOSTINGER_API_BASE="https://developers.hostinger.com/api/dns/v1/zones"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] AUTH $1" | tee -a "$LOG_FILE"; }

if [ -f "$HOSTINGER_ENV" ]; then
  # shellcheck disable=SC1090
  source "$HOSTINGER_ENV"
fi

delete_existing_acme_txt_hestia() {
  local ids id
  ids=$(v-list-dns-records "$HESTIA_USER" "$DNS_DOMAIN" plain 2>/dev/null \
    | awk -F'\t' -v rec="$RECORD" '$2 == rec && $3 == "TXT" { print $1 }' || true)
  for id in $ids; do
    log "Removing stale Hestia TXT record id=${id}"
    v-delete-dns-record "$HESTIA_USER" "$DNS_DOMAIN" "$id" yes >/dev/null 2>&1 || true
  done
}

add_hostinger_txt() {
  [ -n "${HOSTINGER_API_TOKEN:-}" ] || return 1

  local payload
  payload=$(cat <<EOF
{
  "overwrite": false,
  "zone": [
    {
      "name": "${RECORD}.e",
      "type": "TXT",
      "ttl": 300,
      "records": [{ "content": "${VALIDATION}" }]
    }
  ]
}
EOF
)

  log "Adding Hostinger TXT ${RECORD}.e.${PARENT_DOMAIN} = ${VALIDATION}"
  local result
  result=$(curl -sS -X PUT "${HOSTINGER_API_BASE}/${PARENT_DOMAIN}" \
    -H "Authorization: Bearer ${HOSTINGER_API_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$payload")

  if echo "$result" | grep -qiE '"error"|"errors"'; then
    log "Hostinger API error: ${result}"
    return 1
  fi
  log "Hostinger TXT record added"
  return 0
}

delete_hostinger_txt() {
  [ -n "${HOSTINGER_API_TOKEN:-}" ] || return 0
  curl -sS -X DELETE "${HOSTINGER_API_BASE}/${PARENT_DOMAIN}?name=${RECORD}.e&type=TXT" \
    -H "Authorization: Bearer ${HOSTINGER_API_TOKEN}" \
    -H "Content-Type: application/json" >/dev/null 2>&1 || true
}

wait_for_dns() {
  local ns val line bad lines
  val="${VALIDATION}"
  local servers=("127.0.0.1" "77.237.232.181" "8.8.8.8" "1.1.1.1")
  local fqdn="${RECORD}.${DNS_DOMAIN}"

  dns_has_only_correct_txt() {
    local server="$1"
    lines=$(dig +short TXT "$fqdn" @"$server" 2>/dev/null | tr -d '"')
    [ -z "$lines" ] && return 1
    bad=0
    while IFS= read -r line; do
      [ -z "$line" ] && continue
      if [ "$line" != "$val" ]; then
        bad=1
      fi
    done <<< "$lines"
    [ "$bad" -eq 0 ] && echo "$lines" | grep -qF "$val"
  }

  local max=$((5 * 60 / 5))
  local i
  local public_ok=0
  for i in $(seq 1 "$max"); do
    for ns in "${servers[@]}"; do
      if dns_has_only_correct_txt "$ns"; then
        log "DNS OK on ${ns} (attempt ${i})"
        if [ "$ns" = "8.8.8.8" ] || [ "$ns" = "1.1.1.1" ]; then
          public_ok=1
        fi
      fi
    done
    if [ "$public_ok" -eq 1 ]; then
      return 0
    fi
    if (( i % 6 == 0 )); then
      log "Waiting for DNS propagation (attempt ${i}/${max})..."
    fi
    sleep 5
  done
  return 1
}

log "Starting auth for ${DNS_DOMAIN} validation=${VALIDATION}"

# Remove stale records before adding new challenge
delete_existing_acme_txt_hestia
delete_hostinger_txt

# Prefer Hestia when delegated; also try Hostinger API for parent-zone TXT
v-add-dns-record "$HESTIA_USER" "$DNS_DOMAIN" "$RECORD" TXT "$VALIDATION" '' '' yes >/dev/null 2>&1 \
  && log "Added Hestia TXT ${RECORD}" || log "Hestia TXT add skipped or failed"
add_hostinger_txt || true

if wait_for_dns; then
  log "DNS challenge ready"
  exit 0
fi

log "ERROR: TXT record not visible in DNS after timeout"
exit 1
