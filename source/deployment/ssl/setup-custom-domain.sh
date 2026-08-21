#!/bin/bash
# Automated custom domain setup: nginx config + SSL certificate
# Usage: setup-custom-domain.sh <domain>
# Called by the backend after domain DNS verification succeeds

set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo '{"success":false,"error":"Domain argument required"}'; exit 1
fi

CONF_DIR="/etc/nginx/conf.d/custom-domains"
CONF_FILE="$CONF_DIR/${DOMAIN}.conf"
FRONTEND_PORT=3120
BACKEND_PORT=3121
UPLOADS_DIR="/home/adminanmkavps/web/e.anmka.com/public_html/backend/uploads"
STATIC_DIR="/home/adminanmkavps/web/e.anmka.com/public_html/.next/static"
LISTEN_IP="77.237.232.181"
LOG_FILE="/var/log/custom-domain-setup.log"
CERT_PATH="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"; }

mkdir -p "$CONF_DIR"

log "Setting up domain: $DOMAIN"

# Step 1: Create HTTP-only config first (for certbot validation)
cat > "$CONF_FILE" <<NGINX_HTTP
server {
    listen      ${LISTEN_IP}:80;
    server_name ${DOMAIN} www.${DOMAIN};
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / {
        proxy_pass http://127.0.0.1:${FRONTEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX_HTTP

nginx -t >> "$LOG_FILE" 2>&1 && systemctl reload nginx >> "$LOG_FILE" 2>&1
log "HTTP config created and nginx reloaded"

# Step 2: Get or renew SSL certificate
log "Requesting SSL certificate for $DOMAIN"
CERTBOT_ARGS=(certonly --nginx -d "$DOMAIN" --non-interactive --agree-tos --email admin@anmka.com
  --deploy-hook "systemctl reload nginx")

if [ -f "$CERT_PATH" ]; then
  if openssl x509 -checkend 86400 -noout -in "$CERT_PATH" 2>/dev/null; then
    CERTBOT_ARGS+=(--keep-until-expiring)
    log "Existing certificate is valid, using --keep-until-expiring"
  else
    CERTBOT_ARGS+=(--force-renewal)
    log "Existing certificate expired or expiring soon, using --force-renewal"
  fi
fi

if certbot "${CERTBOT_ARGS[@]}" >> "$LOG_FILE" 2>&1; then
  log "SSL certificate obtained successfully"
else
  log "SSL certificate failed, keeping HTTP-only config"
  echo '{"success":true,"ssl":false,"message":"Domain configured on HTTP only, SSL failed"}'
  exit 0
fi

# Step 3: Write full config with HTTPS
cat > "$CONF_FILE" <<NGINX_FULL
# ${DOMAIN} - Auto-managed custom domain
server {
    listen      ${LISTEN_IP}:80;
    server_name ${DOMAIN} www.${DOMAIN};
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 301 https://${DOMAIN}\$request_uri; }
}

server {
    listen      ${LISTEN_IP}:443 ssl;
    server_name ${DOMAIN} www.${DOMAIN};

    access_log  /var/log/nginx/domains/${DOMAIN}.log combined;
    error_log   /var/log/nginx/domains/${DOMAIN}.error.log error;

    ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;

    client_max_body_size 100M;

    location ~ /\.(?!well-known\/) { deny all; return 404; }

    location /api/v1/ {
        proxy_pass http://127.0.0.1:${FRONTEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:${BACKEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Authorization \$http_authorization;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    location /uploads/ {
        alias ${UPLOADS_DIR}/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location /_next/static/ {
        alias ${STATIC_DIR}/;
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
        try_files \$uri @nextjs_cd;
    }

    location @nextjs_cd {
        proxy_pass http://127.0.0.1:${FRONTEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
    }

    location / {
        proxy_pass http://127.0.0.1:${FRONTEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}
NGINX_FULL

# Step 4: Test and reload nginx
if nginx -t >> "$LOG_FILE" 2>&1; then
  systemctl reload nginx >> "$LOG_FILE" 2>&1
  log "Full HTTPS config applied for $DOMAIN"
  echo '{"success":true,"ssl":true}'
else
  log "ERROR: nginx config test failed for $DOMAIN"
  echo '{"success":false,"error":"Nginx config test failed"}'
  exit 1
fi
