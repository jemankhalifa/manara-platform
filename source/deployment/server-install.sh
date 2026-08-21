#!/bin/bash
# تشغيل على السيرفر بعد رفع الملفات
# المسار المتوقع: /home/adminanmkavps/scholigo.anmka.com/

set -e
BASE="/home/adminanmkavps/scholigo.anmka.com"
cd $BASE

# إيجاد بورتات متاحة
find_free_port() {
    for p in $(seq $1 6999); do
        ! lsof -i :$p >/dev/null 2>&1 && echo $p && return
    done
    echo $1
}

BACKEND_PORT=$(find_free_port 5002)
FRONTEND_PORT=$(find_free_port 3001)
echo "Backend: $BACKEND_PORT | Frontend: $FRONTEND_PORT"

# إنشاء env
mkdir -p /home/adminanmkavps/.scholigo
[ ! -f /home/adminanmkavps/.scholigo/backend.env ] && cat > /home/adminanmkavps/.scholigo/backend.env << 'ENV'
NODE_ENV=production
PORT=5002
DATABASE_URL="postgresql://USER:PASS@localhost:5432/scholigo_db"
JWT_SECRET=change-this-to-strong-secret-32-chars
JWT_REFRESH_SECRET=change-this-refresh-secret-32-chars
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
FRONTEND_URL="https://scholigo.anmka.com"
UPLOAD_DIR="/home/adminanmkavps/scholigo.anmka.com/backend/uploads"
MAX_FILE_SIZE=104857600
ENV

# تحديث البورت
sed -i "s/PORT=5002/PORT=$BACKEND_PORT/" /home/adminanmkavps/.scholigo/backend.env

[ ! -f /home/adminanmkavps/.scholigo/frontend.env ] && echo "NEXT_PUBLIC_API_URL=https://scholigo.anmka.com/api" > /home/adminanmkavps/.scholigo/frontend.env

# Backend
cd $BASE/backend
npm install --production=false
npx prisma generate
npm run build 2>/dev/null || npx tsc 2>/dev/null || true
mkdir -p uploads

# Frontend - إذا كان .next موجود
cd $BASE
if [ -d .next ]; then
    mkdir -p frontend
    cp -r .next app components lib hooks public package.json package-lock.json next.config.mjs frontend/ 2>/dev/null || true
    cd frontend
    npm install --production
fi

echo "عدّل backend.env بـ DATABASE_URL الصحيح ثم:"
echo "  cd $BASE/backend && npx prisma db push && npm run db:seed"
echo "  pm2 start deployment/ecosystem.config.js"
