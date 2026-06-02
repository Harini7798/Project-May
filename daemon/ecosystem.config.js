export default {
  apps: [
    {
      name: 'ragbot',
      script: 'src/gateway/server.js',
      cwd: './',
      interpreter: 'node',
      interpreter_args: '--experimental-vm-modules',
      watch: false,
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '5s',
      env: {
        NODE_ENV: 'production',
      },
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      merge_logs: true,
    },
  ],
};
