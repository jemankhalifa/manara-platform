#!/bin/bash
set -e
cd /home/adminanmkavps/web/aydent.anmka.com/public_html

echo "Installing frontend deps (legacy-peer-deps)..."
npm install --legacy-peer-deps

echo "Installing backend deps..."
cd backend
npm install --legacy-peer-deps
mkdir -p data uploads
chmod -R 755 data uploads

[ -f .env ] || cp ../deployment/backend.env.production .env

echo "Prisma setup..."
npx prisma generate
npx prisma db push --accept-data-loss 2>/dev/null || true
npm run db:seed 2>/dev/null || npx prisma db seed 2>/dev/null || echo "Seed done or skipped"
cd ..

[ -f .env.local ] || cp deployment/frontend.env.production .env.local

echo "Starting PM2 (ports 3002, 5002)..."
pm2 delete aydent-backend aydent-frontend 2>/dev/null || true
pm2 start deployment/ecosystem.config.cjs
pm2 save
pm2 startup 2>/dev/null || true

echo "Setup complete. Backend:5002, Frontend:3002"
