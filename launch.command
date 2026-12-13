#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH:/Applications/ChatGPT.app/Contents/Resources"
node -e 'require("node:sqlite")'
docker build -t atlas-capture runner
mkdir -p data
exec node server.mjs
