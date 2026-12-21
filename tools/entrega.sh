#!/bin/bash
# Arranca las compilaciones independientes sobre el mismo main. La firma se hace fuera de CI.
set -euo pipefail
cd "$(dirname "$0")/.."
tag="v$(node -p "require('./packages/modelo/package.json').version")"
test "$(gh release view "$tag" --json isDraft --jq .isDraft)" = true
test "$(gh api 'repos/{owner}/{repo}/commits/main' --jq .sha)" = "$(git rev-parse HEAD)"
gh workflow run lite.yml --ref main
gh workflow run android.yml --ref main
gh workflow run windows.yml --ref main -f version="$tag"
gh workflow run paquete.yml --ref main
