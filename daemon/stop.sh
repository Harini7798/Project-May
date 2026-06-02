#!/bin/bash

echo "🛑 Stopping RagBot..."
npx pm2 stop ragbot
npx pm2 delete ragbot

echo "✅ Stopped."
