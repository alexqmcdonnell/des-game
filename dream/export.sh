#!/bin/sh
# New comic illustrations. Trim the center seam of each paired master.
set -eu
cd "$(dirname "$0")/.."
texture() {
  convert "artwork/dream/$2.png" -crop "$3" +repage -quality 94 "dream/$1.webp"
}
left() { texture "$1" "$2" 883x887+0+0; }
right() { texture "$1" "$2" 883x887+891+0; }
single() { texture "$1" "$2" 1254x1254+0+0; }
single 0 doctor
right 1 doctor-dj
single 2 costco
single 3 disney
left 4 ref
single 5 defender
left 6 jockey-inspector
right 7 jockey-inspector
left 8 pickleball-dinner
right 9 pickleball-dinner
single 10 curling
right 11 curling-bartender
single 12 spreadsheet
right 13 spreadsheet-pancake
left 14 cruise-hiker
right 15 cruise-hiker
