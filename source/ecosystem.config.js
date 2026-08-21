/**
 * e.anmka.com — PM2 reference (match running: `pm2 describe e-anmka-frontend`)
 * Frontend: next start -p 3120, cwd = this project.
 * Backend: `npx tsx src/index.ts` in /backend (process name: e-anmka-backend).
 *
 * بعد أي تعديل على الكود:
 *   cd /home/adminanmkavps/web/e.anmka.com/public_html && npm run build && pm2 restart e-anmka-frontend
 */
module.exports = {
  apps: [
    {
      name: "e-anmka-frontend",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3120",
      cwd: "/home/adminanmkavps/web/e.anmka.com/public_html",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3120,
      },
      error_file: "/home/adminanmkavps/web/e.anmka.com/public_html/logs/pm2-frontend-error.log",
      out_file: "/home/adminanmkavps/web/e.anmka.com/public_html/logs/pm2-frontend-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,
    },
  ],
}
