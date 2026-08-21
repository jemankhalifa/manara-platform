#!/bin/bash
# Renew tenant subdomain SSL via HTTP-01 (SAN cert for active tenants).
# Use when wildcard DNS-01 renewal is unavailable (no Hostinger NS delegation yet).
set -euo pipefail

JSON_OUTPUT=false
for arg in "$@"; do
  if [ "$arg" = "--json" ]; then
    JSON_OUTPUT=true
  fi
done

LOG_FILE="/var/log/tenant-wildcard-ssl.log"
CERT_NAME="e.anmka.com"
ENV_FILE="/home/adminanmkavps/web/e.anmka.com/public_html/backend/.env"
BASE_DOMAIN="${BASE_DOMAIN:-e.anmka.com}"
WEBROOT="/var/www/html"
HESTIA_WEB_CONF="/home/adminanmkavps/conf/web/e.anmka.com"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] SAN $1" | tee -a "$LOG_FILE"; }

emit_json() {
  if [ "$JSON_OUTPUT" = true ]; then
    echo "$1"
  fi
}

fail() {
  log "ERROR: $1"
  emit_json "{\"success\":false,\"error\":\"$1\"}"
  exit 1
}

# Hestia's nginx.conf_letsencrypt stub returns the wrong ACME account thumbprint,
# and nginx.forcessl.conf redirects ACME to HTTPS — both break HTTP-01 for the apex.
# Keep webroot serving + ACME-exempt force-SSL so SAN expands keep working.
ensure_apex_acme_webroot() {
  local le_snippet="${HESTIA_WEB_CONF}/nginx.conf_letsencrypt"
  local force_ssl="${HESTIA_WEB_CONF}/nginx.forcessl.conf"
  local changed=false

  mkdir -p "${WEBROOT}/.well-known/acme-challenge"

  if [ ! -f "$le_snippet" ] || grep -q 'De4FrxBgMOHWjq46\|return 200 "\$1\.' "$le_snippet" 2>/dev/null \
    || ! grep -q 'root /var/www/html' "$le_snippet" 2>/dev/null; then
    cat > "$le_snippet" <<'EOF'
# ACME HTTP-01 via certbot webroot (/var/www/html).
# Do NOT use Hestia's stub thumbprint return — it breaks SAN expands for *.e.anmka.com.
location ^~ /.well-known/acme-challenge/ {
    default_type text/plain;
    root /var/www/html;
}
EOF
    changed=true
    log "Restored apex ACME webroot snippet (replaced Hestia stub)"
  fi

  if [ ! -f "$force_ssl" ] || ! grep -q 'acme-challenge' "$force_ssl" 2>/dev/null; then
    cat > "$force_ssl" <<'EOF'
# Force HTTPS except ACME HTTP-01 challenges.
if ($request_uri !~* "^/\.well-known/acme-challenge/") {
    return 301 https://$host$request_uri;
}
EOF
    changed=true
    log "Restored ACME-exempt force-SSL for apex"
  fi

  # Hestia globs nginx.conf_* / nginx.forcessl.conf* — bak files in the same dir get loaded.
  local bak
  for bak in "${HESTIA_WEB_CONF}"/nginx.conf_*.bak* "${HESTIA_WEB_CONF}"/nginx.forcessl.conf.bak*; do
    [ -e "$bak" ] || continue
    mkdir -p "${HESTIA_WEB_CONF}/.bak-ssl-fix"
    mv "$bak" "${HESTIA_WEB_CONF}/.bak-ssl-fix/"
    changed=true
    log "Moved glob-matching backup out of nginx include path: $(basename "$bak")"
  done

  if [ "$changed" = true ]; then
    nginx -t >> "$LOG_FILE" 2>&1 && systemctl reload nginx >> "$LOG_FILE" 2>&1 \
      || fail "nginx reload failed after ACME webroot fix"
  fi
}

if [ -f "$ENV_FILE" ]; then
  DATABASE_URL=$(grep '^DATABASE_URL=' "$ENV_FILE" | cut -d= -f2- | tr -d '"')
  DB_USER=$(echo "$DATABASE_URL" | sed -n 's|mysql://\([^:]*\):.*|\1|p')
  DB_PASS=$(echo "$DATABASE_URL" | sed -n 's|mysql://[^:]*:\([^@]*\)@.*|\1|p')
  DB_NAME=$(echo "$DATABASE_URL" | sed -n 's|.*/\([^?]*\).*|\1|p')
fi

if [ -z "${DB_USER:-}" ] || [ -z "${DB_PASS:-}" ] || [ -z "${DB_NAME:-}" ]; then
  fail "Could not parse DATABASE_URL from ${ENV_FILE}"
fi

# Include every tenant subdomain, plus the public slug host when the default
# tenant is branded (subdomain=default but public URL uses slug, e.g. dne-sat-academy).
mapfile -t TENANT_DOMAINS < <(
  mysql -N -u "$DB_USER" -p"$DB_PASS" "$DB_NAME" \
    -e "
      SELECT DISTINCT host FROM (
        SELECT CONCAT(subdomain, '.${BASE_DOMAIN}') AS host
        FROM Tenant WHERE status='ACTIVE'
        UNION
        SELECT CONCAT(slug, '.${BASE_DOMAIN}') AS host
        FROM Tenant
        WHERE status='ACTIVE'
          AND subdomain='default'
          AND slug IS NOT NULL
          AND slug <> ''
          AND slug <> 'default'
          AND slug <> subdomain
      ) AS hosts
      ORDER BY host;
    " 2>/dev/null
)

if [ "${#TENANT_DOMAINS[@]}" -eq 0 ]; then
  fail "No active tenant subdomains found"
fi

REQUIRED_DOMAINS=("e.anmka.com" "${TENANT_DOMAINS[@]}")
CURRENT_CERT_DOMAINS=""
if certbot certificates -d "$CERT_NAME" >/dev/null 2>&1; then
  CURRENT_CERT_DOMAINS=$(
    certbot certificates -d "$CERT_NAME" 2>/dev/null \
      | sed -n 's/^[[:space:]]*Domains:[[:space:]]*//p' \
      | head -1
  )
fi

NEED_ISSUE=false
MISSING=()
for d in "${REQUIRED_DOMAINS[@]}"; do
  if [ -z "$CURRENT_CERT_DOMAINS" ] || ! echo " $CURRENT_CERT_DOMAINS " | grep -qF " $d "; then
    NEED_ISSUE=true
    MISSING+=("$d")
  fi
done

if [ "$NEED_ISSUE" = false ]; then
  log "All ${#TENANT_DOMAINS[@]} tenant subdomains already covered by certificate; skipping"
  emit_json '{"success":true,"skipped":true,"reason":"already_covered","tenantCount":'"${#TENANT_DOMAINS[@]}"'}'
  exit 0
fi

DOMAINS=(-d "e.anmka.com")
for d in "${TENANT_DOMAINS[@]}"; do
  DOMAINS+=(-d "$d")
done

log "Expanding SAN certificate (${#MISSING[@]} new/missing domains, ${#TENANT_DOMAINS[@]} active tenants)"

ensure_apex_acme_webroot
nginx -t >> "$LOG_FILE" 2>&1 && systemctl reload nginx >> "$LOG_FILE" 2>&1

if certbot certonly --webroot -w "$WEBROOT" --cert-name "$CERT_NAME" --expand \
  --preferred-challenges http \
  --non-interactive --agree-tos --email admin@anmka.com \
  --deploy-hook "systemctl reload nginx" \
  "${DOMAINS[@]}" >> "$LOG_FILE" 2>&1; then
  log "SAN certificate expanded successfully"
else
  fail "SAN certificate issuance failed"
fi

nginx -t >> "$LOG_FILE" 2>&1 && systemctl restart nginx >> "$LOG_FILE" 2>&1
log "Done"
emit_json '{"success":true,"skipped":false,"tenantCount":'"${#TENANT_DOMAINS[@]}"',"addedDomains":'"${#MISSING[@]}"'}'
exit 0
