#!/bin/bash
# تشغيل من جهازك المحلي - يبني المشروع ويجهز أرشيف للنشر
# استخدم: ./deploy-from-local.sh

set -e
cd "$(dirname "$0")/.."

echo "=== بناء المشروع ==="

# تبديل schema لـ PostgreSQL للنشر
cp backend/prisma/schema.prisma backend/prisma/schema.sqlite.backup
sed -i.bak 's/provider = "sqlite"/provider = "postgresql"/' backend/prisma/schema.prisma

# بناء الباك اند
cd backend
npm install
npx prisma generate
npm run build 2>/dev/null || echo "Build قد يفشل - شغّل tsc يدوياً على السيرفر"
cd ..

# بناء الفرونت اند
npm install
npm run build

# استرجاع schema الأصلي
mv backend/prisma/schema.sqlite.backup backend/prisma/schema.prisma

# إنشاء أرشيف
DEPLOY_DIR="/tmp/scholigo-deploy-$(date +%s)"
mkdir -p $DEPLOY_DIR
cp -r deployment $DEPLOY_DIR/
cp -r backend $DEPLOY_DIR/
cp -r app components lib hooks public $DEPLOY_DIR/ 2>/dev/null || true
cp package.json package-lock.json next.config.mjs $DEPLOY_DIR/ 2>/dev/null || true
cp -r .next $DEPLOY_DIR/ 2>/dev/null || true

# استبدال schema بـ postgres للباك اند في الأرشيف
sed -i.bak 's/provider = "sqlite"/provider = "postgresql"/' $DEPLOY_DIR/backend/prisma/schema.prisma

echo "تم إنشاء: $DEPLOY_DIR"
echo "لرفع: scp -P 22 -r $DEPLOY_DIR root@77.237.232.181:/tmp/scholigo-deploy"
