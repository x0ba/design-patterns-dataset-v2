#!/bin/sh
set -eu
script=$0
while [ -L "$script" ]; do
  dir=$(CDPATH= cd -- "$(dirname -- "$script")" && pwd -P)
  target=$(readlink "$script")
  case "$target" in
    /*) script=$target ;;
    *) script=$dir/$target ;;
  esac
done
cd -- "$(dirname -- "$script")"
if [ "$(uname -s)" = Darwin ] && [ -d /opt/homebrew/bin ]; then
  case ":$PATH:" in
    *":/opt/homebrew/bin:"*) ;;
    *) PATH="/opt/homebrew/bin:$PATH" ;;
  esac
fi
for p in "$HOME/.local/bin" /usr/local/bin /Applications/ChatGPT.app/Contents/Resources; do
  [ -d "$p" ] || continue
  case ":$PATH:" in
    *":$p:"*) ;;
    *) PATH="$PATH:$p" ;;
  esac
done
export PATH
node -e 'require("node:sqlite")'
[ -x node_modules/.bin/next ] || npm ci
npm run prestart
if command -v docker >/dev/null 2>&1; then
  docker build -t atlas-capture runner
else
  echo 'Docker is not installed. Importing and labeling batches work. Collecting new screens and rendering designs will fail.' >&2
fi
mkdir -p "${ATLAS_DATA:-data}"
exec node server.mjs
