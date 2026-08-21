#!/bin/bash
# تشغيل من جهازك المحلي - يرفع المشروع ويجهز السيرفر
# استخدم: ./upload-and-deploy.sh

set -e
cd "$(dirname "$0")/.."

SERVER="root@77.237.232.181"
REMOTE_PATH="/home/adminanmkavps/scholigo.anmka.com"

echo "=== 1. بناء المشروع محلياً ==="
# تبديل schema لـ PostgreSQL (للبناء)
cp backend/prisma/schema.prisma backend/prisma/schema.prisma.bak
sed 's/provider = "sqlite"/provider = "postgresql"/' backend/prisma/schema.prisma.bak > backend/prisma/schema.prisma

# بناء الباك اند
cd backend
npm install --silent
npx prisma generate
npm run build 2>/dev/null || echo "تحذير: build الباك اند فشل - سيتم البناء على السيرفر"
cd ..

# بناء الفرونت اند
NEXT_PUBLIC_API_URL=https://scholigo.anmka.com/api npm run build

# استرجاع schema للتطوير المحلي
mv backend/prisma/schema.prisma.bak backend/prisma/schema.prisma 2>/dev/null || true

echo ""
echo "=== 2. رفع الملفات (ستُطلب كلمة المرور) ==="
rsync -avz -e "ssh -p 22" \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'backend/node_modules' \
  --exclude 'backend/dev.db' \
  --exclude 'backend/uploads/*' \
  --exclude '.next/cache' \
  . ${SERVER}:${REMOTE_PATH}/

echo ""
echo "=== 3. تشغيل الإعداد على السيرفر ==="
ssh -p 22 $SERVER "cd $REMOTE_PATH && chmod +x deployment/server-install.sh && bash deployment/server-install.sh"

echo ""
echo "=== انتهى ==="
echo "الخطوات المتبقية على السيرفر:"
echo "1. عدّل /home/adminanmkavps/.scholigo/backend.env بـ DATABASE_URL و JWT_SECRET"
echo "2. cd $REMOTE_PATH/backend && npx prisma db push && npm run db:seed"
echo "3. ضبط Nginx: sudo cp $REMOTE_PATH/deployment/nginx-scholigo.conf /etc/nginx/sites-available/"
echo "4. pm2 start $REMOTE_PATH/deployment/ecosystem.config.js"
