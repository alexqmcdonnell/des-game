#!/usr/bin/env bash
# Build web delivery copies. Full-resolution print and review sources stay untouched.
set -euo pipefail
cd "$(dirname "$0")/.."
ids=$(node --input-type=module -e "import {cards} from './lineup-cards.mjs'; console.log(cards.map(c=>c.id).join(' '))")
read -r -a roles <<< "$ids"
mkdir -p dream/web/large test-assets/web
for i in "${roles[@]}"; do
  if (( i >= 20 )); then
    convert "test-assets/$i.webp" -filter Lanczos -resize 520x728 -strip -quality 66 -define webp:method=6 "test-assets/web/$i.webp"
    continue
  fi
  convert "dream/$i.webp" -filter Lanczos -resize 300x420 -strip -quality 66 -define webp:method=6 "dream/web/$i.webp"
  convert "dream/$i.webp" -filter Lanczos -resize 520x728 -strip -quality 66 -define webp:method=6 "dream/web/large/$i.webp"
done
convert packaging/posters/headliner.webp -resize 560x784 -strip -quality 68 -define webp:method=6 dream/web/cover.webp
bash online/previews.sh
