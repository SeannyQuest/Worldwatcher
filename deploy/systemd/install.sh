#!/usr/bin/env bash
# Install + enable the Orrery always-on user services (ingester + server).
# No sudo: user systemd units + linger. The local Redis runs as a Docker
# container (orrery-redis) managed separately (see README / .env.example).
set -euo pipefail

cd "$(dirname "$0")/../.."   # repo root
export PATH="$HOME/.bun/bin:$PATH"

echo "[orrery] checking local Redis (docker container orrery-redis)..."
if ! docker ps --format '{{.Names}}' | grep -q '^orrery-redis$'; then
  echo "[orrery] starting orrery-redis..."
  docker run -d --name orrery-redis --restart unless-stopped \
    -p 127.0.0.1:6379:6379 -v orrery-redis-data:/data \
    redis:7-alpine redis-server --appendonly yes
fi

echo "[orrery] ensuring linger (units survive logout/reboot)..."
loginctl enable-linger "$USER" 2>/dev/null || echo "  (linger already on or unavailable; assuming on)"

echo "[orrery] freeing port 3000 from any dev/prod transient units..."
systemctl --user stop orrery-dev orrery-prod 2>/dev/null || true

echo "[orrery] building production bundle (webpack, minify off — research R10)..."
bun run build

UNIT_DIR="$HOME/.config/systemd/user"
mkdir -p "$UNIT_DIR"
cp deploy/systemd/orrery-ingester.service "$UNIT_DIR/"
cp deploy/systemd/orrery-server.service "$UNIT_DIR/"

systemctl --user daemon-reload
systemctl --user enable --now orrery-ingester.service orrery-server.service

echo "[orrery] enabled. status:"
systemctl --user --no-pager status orrery-ingester orrery-server | grep -E 'Loaded|Active' || true
echo "[orrery] logs: journalctl --user -u orrery-ingester -f"
