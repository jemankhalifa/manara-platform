#!/bin/bash
# AYdent - سكربت النشر على السيرفر
# الاستخدام: ./deploy.sh

set -e
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REMOTE_USER="root"
REMOTE_HOST="77.237.232.181"
REMOTE_PATH="/home/adminanmkavps/web/aydent.anmka.com/public_html"

echo "=== AYdent Deployment ==="
echo "Project: $PROJECT_DIR"
echo "Target: $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH"
echo ""

# 1. Build locally
echo "[1/4] Building frontend..."
cd "$PROJECT_DIR"
# .env.production used by next build for NEXT_PUBLIC_* vars
cp deployment/frontend.env.production .env.production
npm run build

echo "[2/4] Building backend..."
cd "$PROJECT_DIR/backend"
npm run build

# 2. Create remote dir if missing
echo "[3/5] Creating remote directory..."
ssh "$REMOTE_USER@$REMOTE_HOST" "mkdir -p $REMOTE_PATH"

# 3. Upload
echo "[4/5] Uploading to server..."
cd "$PROJECT_DIR"
rsync -avz \
  --exclude 'node_modules' \
  --exclude 'backend/node_modules' \
  --exclude '.env' \
  --exclude 'backend/.env' \
  --exclude '.env.local' \
  --exclude '*.db' \
  --exclude 'backend/*.db' \
  --exclude 'backend/data' \
  --exclude '.git' \
  --exclude '.next/cache' \
  . "$REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH/"

# 4. Remote setup
echo "[5/5] Running remote setup..."
ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_PATH && bash -s" << 'REMOTE'
set -e
echo "Checking ports..."
! netstat -tlnp 2>/dev/null | grep -E ':3000|:5001' || true

echo "Installing dependencies..."
npm ci --omit=dev 2>/dev/null || npm install --production
cd backend
npm ci --omit=dev 2>/dev/null || npm install --production

# Create dirs
mkdir -p data uploads
chmod -R 755 data uploads

# Env
[ -f .env ] || cp ../deployment/backend.env.production .env
echo "Edit backend/.env with your JWT secrets and DB path"

# Prisma
npx prisma generate
npx prisma db push --accept-data-loss 2>/dev/null || true
npm run db:seed 2>/dev/null || npx prisma db seed 2>/dev/null || echo "Seed skipped - run: cd backend && npm run db:seed"
cd ..

[ -f .env.local ] || cp deployment/frontend.env.production .env.local

echo ""
echo "=== Setup done. Start services: ==="
echo "  pm2 start deployment/ecosystem.config.cjs"
echo "  pm2 save && pm2 startup"
REMOTE

echo ""
echo "=== Deployment complete ==="
echo ""
echo "لتفعيل Nginx على السيرفر:"
echo "  sudo cp $REMOTE_PATH/deployment/aydent.anmka.com.nginx.conf /etc/nginx/sites-available/aydent"
echo "  sudo ln -sf /etc/nginx/sites-available/scholigo /etc/nginx/sites-enabled/"
echo "  sudo nginx -t && sudo systemctl reload nginx"
