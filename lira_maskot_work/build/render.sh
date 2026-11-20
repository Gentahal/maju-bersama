#!/bin/bash
# render.sh <svg> <png> [scale]  — renders at exact 240x270 aspect
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SVG="$1"; OUT="$2"; S="${3:-3}"
W=$(python3 -c "print(int(240*$S))")
H=$(python3 -c "print(int(270*$S))")
mkdir -p "$(dirname "$OUT")"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --default-background-color=00000000 --screenshot="$OUT" \
  --window-size="$W,$H" "file://$(cd "$(dirname "$SVG")" && pwd)/$(basename "$SVG")" >/dev/null 2>&1
echo "$OUT ($W x $H)"
