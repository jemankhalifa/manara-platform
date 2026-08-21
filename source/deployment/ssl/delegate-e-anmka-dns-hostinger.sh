#!/bin/bash
# Delegate e.anmka.com DNS from Hostinger to this server (HestiaCP/BIND)
# Requires HOSTINGER_API_TOKEN in /etc/letsencrypt/hostinger.env
set -euo pipefail

ENV_FILE="/etc/letsencrypt/hostinger.env"
LOG_FILE="/var/log/tenant-wildcard-ssl.log"
PARENT_DOMAIN="anmka.com"
SERVER_IP="77.237.232.181"
API_BASE="https://developers.hostinger.com/api/dns/v1/zones"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] DELEGATE $1" | tee -a "$LOG_FILE"; }

if [ -f "$ENV_FILE" ]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

if [ -z "${HOSTINGER_API_TOKEN:-}" ]; then
  log "ERROR: HOSTINGER_API_TOKEN not set. Create ${ENV_FILE} with:"
  log "  HOSTINGER_API_TOKEN=your_token"
  log "Manual Hostinger DNS changes for ${PARENT_DOMAIN}:"
  log "  A    ns1.e -> ${SERVER_IP}"
  log "  A    ns2.e -> ${SERVER_IP}"
  log "  NS   e    -> ns1.e.anmka.com"
  log "  NS   e    -> ns2.e.anmka.com"
  log "  Remove conflicting A/CNAME records for e / *.e"
  exit 1
fi

api_call() {
  local method="$1"
  local url="$2"
  local data="${3:-}"
  if [ -n "$data" ]; then
    curl -sS -X "$method" "$url" \
      -H "Authorization: Bearer ${HOSTINGER_API_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "$data"
  else
    curl -sS -X "$method" "$url" \
      -H "Authorization: Bearer ${HOSTINGER_API_TOKEN}" \
      -H "Content-Type: application/json"
  fi
}

PAYLOAD=$(cat <<EOF
{
  "overwrite": false,
  "zone": [
    {
      "name": "ns1.e",
      "type": "A",
      "ttl": 3600,
      "records": [{ "content": "${SERVER_IP}" }]
    },
    {
      "name": "ns2.e",
      "type": "A",
      "ttl": 3600,
      "records": [{ "content": "${SERVER_IP}" }]
    },
    {
      "name": "e",
      "type": "NS",
      "ttl": 3600,
      "records": [
        { "content": "ns1.e.anmka.com." },
        { "content": "ns2.e.anmka.com." }
      ]
    }
  ]
}
EOF
)

log "Validating DNS delegation records at Hostinger for ${PARENT_DOMAIN}"
VALIDATE=$(api_call POST "${API_BASE}/${PARENT_DOMAIN}/validate" "$PAYLOAD")
if echo "$VALIDATE" | grep -qiE '"error"|"message".*valid'; then
  log "Validation response: ${VALIDATE}"
fi

log "Applying NS delegation for e.${PARENT_DOMAIN}"
RESULT=$(api_call PUT "${API_BASE}/${PARENT_DOMAIN}" "$PAYLOAD")
log "Hostinger API response: ${RESULT}"

if echo "$RESULT" | grep -qiE '"error"|"errors"'; then
  log "ERROR: Hostinger API returned an error"
  exit 1
fi

log "Delegation submitted. Waiting for propagation..."
for i in $(seq 1 36); do
  NS=$(dig NS e.anmka.com @8.8.8.8 +short 2>/dev/null | tr '\n' ' ')
  if echo "$NS" | grep -q "ns1.e.anmka.com"; then
    log "DNS delegation active: ${NS}"
    exit 0
  fi
  sleep 10
done

log "WARNING: Delegation submitted but NS not yet visible publicly. Retry renewal in 15-30 minutes."
exit 0
