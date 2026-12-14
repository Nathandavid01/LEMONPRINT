#!/usr/bin/env bash
# Sets up a Raspberry Pi (Raspberry Pi OS Bookworm) as a Lemon Print station.
# Run once, from the repo folder on the Pi:  bash station/install.sh
# Safe to run again after a git pull: it rebuilds the app and restarts the service.
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RUN_AS="${SUDO_USER:-$USER}"
STATION_NAME="${STATION_NAME:-lemon}"

echo "== Packages: camera (gphoto2), printing (CUPS), lemon.local (Avahi), Node"
sudo apt-get update
sudo apt-get install -y gphoto2 cups cups-filters avahi-daemon nodejs npm
sudo usermod -aG lpadmin,plugdev "$RUN_AS"

echo "== Name on the network: ${STATION_NAME}.local"
if [ "$(hostname)" != "$STATION_NAME" ]; then
  sudo hostnamectl set-hostname "$STATION_NAME"
  sudo sed -i "s/^127\.0\.1\.1.*/127.0.1.1\t${STATION_NAME}/" /etc/hosts
fi

echo "== Build the app"
cd "$APP_DIR"
npm ci
npm run build

echo "== Start on boot"
sudo tee /etc/systemd/system/lemon-station.service > /dev/null <<UNIT
[Unit]
Description=Lemon Print station
After=network-online.target cups.service avahi-daemon.service
Wants=network-online.target

[Service]
User=${RUN_AS}
WorkingDirectory=${APP_DIR}
Environment=PORT=80
Environment=PRINTER=lemon-printer
ExecStart=/usr/bin/node ${APP_DIR}/station/server.mjs
AmbientCapabilities=CAP_NET_BIND_SERVICE
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable lemon-station
sudo systemctl restart lemon-station

echo
echo "Station is running. Next, with the HP on the suitcase router: bash station/add-printer.sh"
echo "Then on the iPad, open http://${STATION_NAME}.local"
