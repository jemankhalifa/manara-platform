/** PM2 ecosystem - run: pm2 start ecosystem.config.cjs */
module.exports = {
  apps: [
    {
      name: 'aydent-backend',
      cwd: '/home/adminanmkavps/web/aydent.anmka.com/public_html/backend',
      script: 'node',
        args: 'dist/index.js',
      env: { NODE_ENV: 'production', PORT: 5071 },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
    {
      name: 'aydent-frontend',
      cwd: '/home/adminanmkavps/web/aydent.anmka.com/public_html',
      script: 'node_modules/.bin/next',
      args: 'start -p 3071',
      env: { NODE_ENV: 'production' },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
  ],
};
