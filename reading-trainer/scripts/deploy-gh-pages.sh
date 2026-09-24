#!/usr/bin/env bash
# Deploy Luma Reads (reading-trainer module) to GitHub Pages (offline PWA for iPad).
set -euo pipefail
MODULE="$(cd "$(dirname "$0")/.." && pwd)"
REPO_ROOT="$(cd "$MODULE/.." && pwd)"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "Building static bundle from $MODULE → $TMP"
cp -a "$MODULE/index.html" "$MODULE/style.css" "$MODULE/app.js" "$MODULE/sw-boot.js" \
  "$MODULE/service-worker.js" "$MODULE/manifest.json" "$MODULE/apple-touch-icon.png" \
  "$MODULE/avatar.svg" "$MODULE/animals.json" "$MODULE/fonts" "$MODULE/icons" "$TMP/"
touch "$TMP/.nojekyll"

cd "$TMP"
git init -q
git checkout -b gh-pages
git add -A
git commit -q -m "Deploy Luma Reads offline PWA $(date -u +%Y-%m-%dT%H:%M:%SZ)"

REMOTE="${1:-origin}"
REMOTE_URL=$(git -C "$REPO_ROOT" remote get-url "$REMOTE")
git remote add deploy "$REMOTE_URL"
echo "Force-pushing to $REMOTE gh-pages"
git push -f deploy gh-pages

REPO=$(git -C "$REPO_ROOT" remote get-url "$REMOTE" 2>/dev/null | sed -E 's#.*github.com[:/]([^/]+)/([^/.]+)(\.git)?#\1/\2#')
OWNER=$(echo "$REPO" | cut -d/ -f1)
NAME=$(echo "$REPO" | cut -d/ -f2)
echo "Done. iPad Safari: https://${OWNER}.github.io/${NAME}/ → Share → Add to Home Screen"
