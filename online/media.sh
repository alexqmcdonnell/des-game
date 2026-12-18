#!/usr/bin/env bash
# Build web delivery copies. Full-resolution print and review sources stay untouched.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dream/web/large
for i in {0..19}; do
  convert "dream/$i.webp" -filter Lanczos -resize 300x420 -strip -quality 66 -define webp:method=6 "dream/web/$i.webp"
  convert "dream/$i.webp" -filter Lanczos -resize 520x728 -strip -quality 66 -define webp:method=6 "dream/web/large/$i.webp"
done
convert packaging/posters/headliner.webp -resize 560x784 -strip -quality 80 -define webp:method=6 dream/web/cover.webp
bash online/previews.sh
