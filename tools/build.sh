#!/usr/bin/env bash
# build.sh - makes the two generated files on the site, using Google Chrome:
#   assets/Minmuthu-Wickramarathne-CV.pdf   printed from cv.html
#   assets/og-image.png                     screenshot of tools/og-image.html
# Run it after editing cv.html or tools/og-image.html:  bash tools/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT

# --virtual-time-budget gives the web fonts time to load before the page is captured
chrome() { "$CHROME" --headless=new --user-data-dir="$PROFILE" --no-first-run --hide-scrollbars --virtual-time-budget=10000 "$@" 2>/dev/null; }

chrome --no-pdf-header-footer --print-to-pdf="$PWD/assets/Minmuthu-Wickramarathne-CV.pdf" "file://$PWD/cv.html"
chrome --force-device-scale-factor=1 --window-size=1200,630 --screenshot="$PWD/assets/og-image.png" "file://$PWD/tools/og-image.html"

ls -lh assets/Minmuthu-Wickramarathne-CV.pdf assets/og-image.png
