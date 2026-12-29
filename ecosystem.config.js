// PM2 Ecosystem Configuration File
// This file configures how PM2 runs your Next.js application on Contabo

module.exports = {
  apps: [
    {
      name: '4dna',
      script: 'npm',
      args: 'start',
      cwd: '/var/www/4dna',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: '/var/log/pm2/4dna-error.log',
      out_file: '/var/log/pm2/4dna-out.log',
      log_file: '/var/log/pm2/4dna-combined.log',
      time: true,
      merge_logs: true,
    },
  ],
};
