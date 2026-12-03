#!/usr/bin/env bash
# Copies the web game into www/ for the app: everything the game loads, without the
# prototypes, the docs and this folder. three.js is bundled from npm, so the app works offline.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=..
rm -rf www && mkdir -p www/vendor/three
tar -C "$ROOT" --exclude='./.git' --exclude='./.github' --exclude='./android-app' --exclude='./proto' \
  --exclude='node_modules' --exclude='*.md' --exclude='./.gitignore' -cf - . | tar -C www -xf -
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js www/vendor/three/
sed -i 's#https://cdn.jsdelivr.net/npm/three@[0-9.]*/build/three.module.js#./vendor/three/three.module.js#' www/index.html
if grep -q 'cdn.jsdelivr' www/index.html; then echo "three.js CDN link still in index.html" >&2; exit 1; fi
echo "www ready: $(find www -type f | wc -l) files, $(du -sh www | cut -f1)"
