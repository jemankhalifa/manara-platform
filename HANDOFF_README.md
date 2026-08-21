# Client Handoff Package — Manara Institute

This archive contains the full LMS source code (sanitized) and a complete export of **Manara Institute** platform data.

## Package contents

- `source/` — Next.js frontend + Express backend (no node_modules, no secrets)
- `tenant-data/` — Database export (JSON) + payment settings
- `uploads/` — Media files for this tenant only
- `HANDOFF_README.md` — This file

## Server requirements

- Node.js 20+
- MySQL 8+
- PM2 (recommended) or systemd
- Nginx (recommended for SSL + reverse proxy)

## Quick start

### 1. Install dependencies

```bash
cd source
npm install
cd backend && npm install && cd ..
```

### 2. Configure environment

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Edit both files:
- Set `DATABASE_URL` to your MySQL database
- Generate new `JWT_SECRET` and `JWT_REFRESH_SECRET` (required — not included for security)
- Set `BASE_DOMAIN` and `FRONTEND_URL` to your domain: **manara-institute.e.anmka.com**

Fawaterak payment keys are included in `tenant-data/payment-settings.json` and will be restored by the import script.

### 3. Database setup

```bash
cd source/backend
npx prisma migrate deploy
npx tsx ../tenant-data/scripts/import-tenant-data.ts
```

### 4. Build and run

```bash
cd source
npm run build:backend
npm run build
# Production (example)
cd backend && npx tsx src/index.ts   # port 3121
cd .. && npm run start               # port 3120 (or use PM2)
```

Point your domain **manara-institute.e.anmka.com** to this server. Configure Nginx to proxy:
- `/` → frontend (:3120)
- `/api` and `/uploads` → backend (:3121)

### 5. Admin login

Use the existing admin credentials from the exported platform. Passwords are exported as secure bcrypt hashes — users keep their current passwords.

Default platform URL after setup: https://manara-institute.e.anmka.com

## Support contact

Platform contact email on export: (not set)

---
Exported: 2026-08-02T09:43:53.221Z
Export version: 1.0.0
Tenant slug: manara-institute
