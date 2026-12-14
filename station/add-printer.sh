#!/usr/bin/env bash
# Finds the HP on the suitcase router and saves it as the station printer, lemon-printer.
# Uses driverless printing (IPP Everywhere). Run again if the router or printer changes.
set -euo pipefail

echo "Looking for printers on the network..."
FOUND="$(sudo lpinfo --include-schemes dnssd -v 2>/dev/null | awk '{print $2}')"
URI="$(printf '%s\n' "$FOUND" | grep -i -m1 'smart%20tank' || true)"
[ -z "$URI" ] && URI="$(printf '%s\n' "$FOUND" | grep -i -m1 'hp' || true)"
[ -z "$URI" ] && URI="$(printf '%s\n' "$FOUND" | head -n1)"

if [ -z "$URI" ]; then
  echo "No printer found. Check that the HP is on and joined to the suitcase Wi-Fi (2.4 GHz)."
  exit 1
fi

echo "Using $URI"
sudo lpadmin -p lemon-printer -E -v "$URI" -m everywhere
sudo lpoptions -d lemon-printer > /dev/null
lpstat -p lemon-printer
echo "Saved as lemon-printer."
