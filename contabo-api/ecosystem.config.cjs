/**
 * PM2 Ecosystem Configuration for contabo-api
 *
 * Auto-restarts on crash, survives server reboots, manages logs.
 *
 * Setup (one-time):
 *   npm install -g pm2
 *   pm2 start ecosystem.config.cjs
 *   pm2 save
 *   pm2 startup        # Follow the instructions to enable boot persistence
 *
 * Useful commands:
 *   pm2 status         # Show running processes
 *   pm2 logs contabo-api  # View live logs
 *   pm2 restart contabo-api  # Manual restart
 *   pm2 stop contabo-api     # Stop
 *   pm2 monit                # Real-time monitoring
 */

module.exports = {
  apps: [{
    name:               'contabo-api',
    script:             './dist/server.js',
    cwd:                __dirname,
    instances:          1,          // Single instance — ClickHouse/PG handle parallelism
    exec_mode:          'fork',
    autorestart:        true,
    watch:              false,        // Don't watch files in production
    max_memory_restart: '2G',        // Restart if memory exceeds 2GB
    env: {
      NODE_ENV:         'production',
      PORT:             3002,
    },
    env_development: {
      NODE_ENV:         'development',
      PORT:             3002,
    },
    // Log configuration
    error_file:         './logs/error.log',
    out_file:           './logs/output.log',
    merge_logs:         true,
    log_date_format:    'YYYY-MM-DD HH:mm:ss',
    // Restart policy
    min_uptime:         '10s',        // Must run 10s before considered "started"
    max_restarts:       10,           // Max restarts within restart_window
    restart_delay:      3000,         // Wait 3s between restarts
    // Graceful shutdown
    kill_timeout:       10000,        // Give 10s to finish pending requests
    listen_timeout:     10000,        // Wait 10s for app to listen
  }],
};
