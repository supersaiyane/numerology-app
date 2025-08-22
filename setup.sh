#!/usr/bin/env bash
set -euo pipefail

SERVER_DIR="./server"
CLIENT_DIR="./client"
SERVER_PORT=4000
CLIENT_PORT=5173

# --- helpers ---
need_cmd() {
  command -v "$1" >/dev/null 2>&1 || { echo "❌ $1 not found. Please install it and retry."; exit 1; }
}

wait_for_port() {
  local port=$1
  local name=$2
  echo "⏳ Waiting for $name on port $port ..."
  for i in {1..60}; do
    if curl -fsS "http://localhost:$port" >/dev/null 2>&1; then
      echo "✅ $name is up on http://localhost:$port"
      return 0
    fi
    sleep 1
  done
  echo "❌ Timed out waiting for $name on port $port"
  exit 1
}

echo "🔎 Checking prerequisites..."
need_cmd node
need_cmd npm
need_cmd curl

echo "📦 Installing server deps..."
cd "$SERVER_DIR"
npm install

echo "🌱 Seeding SQLite rules..."
npm run seed

echo "🚀 Starting server (port $SERVER_PORT)..."
# kill if already running on that port (optional)
if command -v npx >/dev/null 2>&1; then
  npx kill-port "$SERVER_PORT" >/dev/null 2>&1 || true
fi
# Start in background
nohup npm start > server.log 2>&1 & echo $! > server.pid

cd - >/dev/null

wait_for_port "$SERVER_PORT" "Server"

echo "📦 Installing client deps..."
cd "$CLIENT_DIR"
npm install

echo "🚀 Starting client (Vite, port $CLIENT_PORT)..."
if command -v npx >/dev/null 2>&1; then
  npx kill-port "$CLIENT_PORT" >/dev/null 2>&1 || true
fi
nohup npm run dev > client.log 2>&1 & echo $! > client.pid

cd - >/dev/null

# Give Vite a moment to boot and proxy config to settle
sleep 2
echo ""
echo "✨ All set!"
echo "   Server:  http://localhost:$SERVER_PORT"
echo "   Client:  http://localhost:$CLIENT_PORT"
echo ""
echo "📄 Logs:"
echo "   $SERVER_DIR/server.log"
echo "   $CLIENT_DIR/client.log"
echo ""
echo "🛑 To stop:"
echo "   kill \$(cat $SERVER_DIR/server.pid) 2>/dev/null || true"
echo "   kill \$(cat $CLIENT_DIR/client.pid) 2>/dev/null || true"
