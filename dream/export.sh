#!/bin/sh
# The illustrated masters fill 2.5 x 3.5 inches at 424 pixels per inch.
set -eu
cd "$(dirname "$0")/.."
for id in 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 cover; do
  convert "artwork/tall/$id.png" -quality 93 "dream/$id.webp"
done
