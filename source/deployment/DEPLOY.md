# نشر AYdent على AYdent.anmka.com

## بيانات السيرفر
- **SSH:** `ssh root@77.237.232.181 -p 22`
- **المسار:** `/home/adminanmkavps/AYdent.anmka.com/public_html/`
- **الدومين:** https://AYdent.anmka.com

## المنافذ
- **Frontend (Next.js):** 3000
- **Backend (Express):** 5001

## خطوات النشر

### 1. رفع الملفات
```bash
# من جهازك المحلي
cd "path/to/AYdent"
./deployment/deploy.sh
```

أو يدوياً:
```bash
rsync -avz --exclude node_modules --exclude .git --exclude '*.db' \
  . root@77.237.232.181:/home/adminanmkavps/AYdent.anmka.com/public_html/
```

### 2. على السيرفر - التحقق من المنافذ
```bash
ssh root@77.237.232.181
netstat -tlnp | grep -E '3000|5001'
# إذا كانت مستخدمة، عدّل ecosystem.config.cjs و nginx config
```

### 3. إعداد البيئة
```bash
cd /home/adminanmkavps/AYdent.anmka.com/public_html

# Frontend
cp deployment/frontend.env.production .env.local
npm install --production
npm run build

# Backend
cd backend
cp ../deployment/backend.env.production .env
# عدّل .env: JWT_SECRET, JWT_REFRESH_SECRET, DATABASE_URL
npm install --production
npm run build
mkdir -p data uploads
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
cd ..
```

### 4. حسابات الأدمن للاختبار
- **admin@aydentvision.com** / **admin123**
- **admin@admin.com** / **admin123**

### 5. تشغيل الخدمات
```bash
pm2 start deployment/ecosystem.config.cjs
pm2 save
pm2 startup  # لتشغيل تلقائي عند إعادة التشغيل
```

### 6. إعداد Nginx
```bash
# نسخ الإعداد
sudo cp /home/adminanmkavps/AYdent.anmka.com/public_html/deployment/aydent.anmka.com.nginx.conf /etc/nginx/sites-available/aydent
sudo ln -sf /etc/nginx/sites-available/aydent /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 7. التحقق
- الموقع: https://AYdent.anmka.com
- API: https://AYdent.anmka.com/api/health
- الصور: https://AYdent.anmka.com/uploads/...
