#!/bin/bash
# تشغيل على السيرفر للتحقق من المنافذ المتاحة
echo "=== المنافذ المستخدمة ==="
netstat -tlnp 2>/dev/null | grep -E 'LISTEN|Proto' || ss -tlnp | head -50
echo ""
echo "المنافذ المطلوبة: 3000 (frontend), 5001 (backend)"
echo "إذا كانت مستخدمة، عدّل deployment/ecosystem.config.cjs و aydent.anmka.com.nginx.conf"
