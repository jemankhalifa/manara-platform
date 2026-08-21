// PM2 - شغّل: pm2 start ecosystem.config.js
// البورتات 5002 و 3001 - تأكد أنها غير مستخدمة قبل التشغيل

const BASE = '/home/adminanmkavps/scholigo.anmka.com';

module.exports = {
  apps: [
    {
      name: 'scholigo-backend',
      cwd: BASE + '/backend',
      script: 'dist/index.js',
      env: { PORT: '5003' },
      env_file: '/home/adminanmkavps/.scholigo/backend.env',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
    {
      name: 'scholigo-frontend',
      cwd: BASE,
      script: 'node_modules/.bin/next',
      args: 'start -p 4000',
      env_file: '/home/adminanmkavps/.scholigo/frontend.env',
      env: { NODE_ENV: 'production' },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
  ],
};
