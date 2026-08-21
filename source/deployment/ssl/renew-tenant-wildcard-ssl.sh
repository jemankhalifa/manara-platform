#!/bin/bash
# Renew the wildcard SSL certificate for tenant subdomains (*.e.anmka.com)
# Requires DNS delegation to HestiaCP — use renew-tenant-san-ssl.sh if not delegated.
set -euo pipefail

LOG_FILE="/var/log/tenant-wildcard-ssl.log"
CERT_NAME="e.anmka.com"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] RENEW $1" | tee -a "$LOG_FILE"; }

log "Renewing certificate: ${CERT_NAME}"
if certbot renew --cert-name "$CERT_NAME" --force-renewal; then
  log "Certificate renewed successfully"
else
  log "ERROR: Certificate renewal failed"
  exit 1
fi

if nginx -t >> "$LOG_FILE" 2>&1; then
  systemctl reload nginx >> "$LOG_FILE" 2>&1
  log "Nginx reloaded"
else
  log "ERROR: nginx config test failed after renewal"
  exit 1
fi

log "Done"
exit 0
