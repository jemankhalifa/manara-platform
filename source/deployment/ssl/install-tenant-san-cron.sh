#!/bin/bash
# Install daily cron backup for tenant SAN SSL renewal.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$SCRIPT_DIR/renew-tenant-san-ssl.sh" /usr/local/bin/renew-tenant-san-ssl.sh
chmod +x /usr/local/bin/renew-tenant-san-ssl.sh
cp "$SCRIPT_DIR/tenant-san-ssl.cron" /etc/cron.d/tenant-san-ssl
chmod 644 /etc/cron.d/tenant-san-ssl
echo "Installed /usr/local/bin/renew-tenant-san-ssl.sh and /etc/cron.d/tenant-san-ssl"
