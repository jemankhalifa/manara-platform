#!/bin/bash
# سكربت إعداد Scholigo على السيرفر
# شغّله كـ root بعد رفع الملفات

set -e

DOMAIN_PATH="/home/adminanmkavps/scholigo.anmka.com"
BACKEND_PORT=5002
FRONTEND_PORT=3001

echo "=== Scholigo Setup ==="

# التحقق من البورتات المتاحة
check_port() {
    ! lsof -i :$1 >/dev/null 2>&1
}

if ! check_port $BACKEND_PORT; then
    echo "البورت $BACKEND_PORT مستخدم! جرب بورت آخر (مثلاً 5003)"
    read -p "أدخل بورت الباك اند [5002]: " p
    BACKEND_PORT=${p:-5002}
fi

if ! check_port $FRONTEND_PORT; then
    echo "البورت $FRONTEND_PORT مستخدم! جرب بورت آخر (مثلاً 3002)"
    read -p "أدخل بورت الفرونت اند [3001]: " p
    FRONTEND_PORT=${p:-3001}
fi

echo "Backend port: $BACKEND_PORT, Frontend port: $FRONTEND_PORT"

# إنشاء المجلدات
mkdir -p $DOMAIN_PATH/backend
mkdir -p $DOMAIN_PATH/frontend
mkdir -p $DOMAIN_PATH/backend/uploads
mkdir -p /home/adminanmkavps/.scholigo

# إذا المشروع في /tmp/scholigo-deploy
if [ -d /tmp/scholigo-deploy ]; then
    SRC=/tmp/scholigo-deploy
    # نسخ الباك اند
    if [ -d "$SRC/backend" ]; then
        cp -r "$SRC/backend"/* $DOMAIN_PATH/backend/ 2>/dev/null || true
    fi
    # نسخ الفرونت اند
    if [ -d "$SRC/app" ]; then
        cp -r "$SRC/app"/* $DOMAIN_PATH/frontend/ 2>/dev/null || true
    fi
fi

# تثبيت Node إذا لم يكن موجوداً
if ! command -v node &>/dev/null; then
    echo "تثبيت Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

# تثبيت PM2
npm install -g pm2 2>/dev/null || true

# إنشاء ملفات env إذا لم تكن موجودة
if [ ! -f /home/adminanmkavps/.scholigo/backend.env ]; then
    echo "أنشئ ملف /home/adminanmkavps/.scholigo/backend.env"
    echo "راجع deployment/backend.env.example"
fi

if [ ! -f /home/adminanmkavps/.scholigo/frontend.env ]; then
    echo "NEXT_PUBLIC_API_URL=https://scholigo.anmka.com/api" > /home/adminanmkavps/.scholigo/frontend.env
fi

# تحديث البورت في backend.env
if [ -f /home/adminanmkavps/.scholigo/backend.env ]; then
    sed -i "s/PORT=.*/PORT=$BACKEND_PORT/" /home/adminanmkavps/.scholigo/backend.env 2>/dev/null || true
fi

# تحديث ecosystem.config.js
sed -i "s/5002/$BACKEND_PORT/g" $DOMAIN_PATH/deployment/ecosystem.config.js 2>/dev/null || true
sed -i "s/3001/$FRONTEND_PORT/g" $DOMAIN_PATH/deployment/ecosystem.config.js 2>/dev/null || true

echo "=== انتهى الإعداد ==="
echo "الخطوات التالية:"
echo "1. عدّل backend.env بـ DATABASE_URL و JWT_SECRET"
echo "2. في backend: npm install && npx prisma generate && npm run build"
echo "3. في backend: npx prisma db push (أو migrate)"
echo "4. في backend: npm run db:seed"
echo "5. في frontend: npm install && npm run build"
echo "6. pm2 start ecosystem.config.js"
echo "7. ضبط Nginx و SSL"
