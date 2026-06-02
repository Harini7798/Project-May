#!/bin/bash
set -e

cd "$(dirname "$0")/.."

echo "📦 Installing dependencies..."
npm install

echo "🚀 Starting RagBot with PM2..."
npx pm2 start daemon/ecosystem.config.js

echo "✅ Done. Run 'npx pm2 logs ragbot' to tail logs."
