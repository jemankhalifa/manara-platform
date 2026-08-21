# Scholigo - دليل النشر على السيرفر

## النشر السريع
```bash
cd /Users/mac/Downloads/demolms
chmod +x deployment/upload-and-deploy.sh
./deployment/upload-and-deploy.sh
```

## المتطلبات
- Node.js 18+
- PM2 (لإدارة العمليات)
- Nginx
- PostgreSQL أو MySQL (على الهوست)

## الخطوات التفصيلية

### 1. إنشاء قاعدة البيانات على الهوست
```bash
ssh root@77.237.232.181 -p 22
sudo -u postgres psql -c "CREATE DATABASE scholigo_db;"
sudo -u postgres psql -c "CREATE USER scholigo_user WITH PASSWORD 'كلمة_مرور';"
sudo -u postgres psql -c "GRANT ALL ON DATABASE scholigo_db TO scholigo_user;"
```

### 2. رفع المشروع
```bash
rsync -avz -e "ssh -p 22" --exclude node_modules --exclude .git . root@77.237.232.181:/home/adminanmkavps/scholigo.anmka.com/
```

### 3. على السيرفر - الإعداد
راجع `DEPLOY.md` للخطوات الكاملة.

### 4. Nginx
```bash
sudo cp deployment/nginx-scholigo.conf /etc/nginx/sites-available/scholigo.anmka.com
sudo ln -sf /etc/nginx/sites-available/scholigo.anmka.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

## حسابات الأدمن للاختبار
- **admin@admin.com** / admin123
- **admin@animka.com** / admin123
