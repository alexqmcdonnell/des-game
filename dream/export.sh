#!/bin/sh
# Extract the original illustration panels as compressed web textures.
# CSS sets the card frame and 5:7 trim. All type stays live.
set -eu
cd "$(dirname "$0")/.."
texture() {
  convert "artwork/$2.png" -crop "$3" +repage -resize '1000x1050>' -quality 93 "dream/$1.webp"
}
texture 0 one 509x509+0+0
texture 1 remix 1254x1254+0+0
texture 2 bulk 1254x1254+0+0
texture 3 fast 1254x1254+0+0
texture 4 one 506x508+515+515
texture 5 breakfast-goalie 766x1024+770+0
texture 6 two 508x509+0+0
texture 7 two 506x509+515+0
texture 8 two 509x509+1027+0
texture 9 two 508x508+0+515
texture 10 delivery 1254x1254+0+0
texture 11 alternate 509x509+0+0
texture 12 sheet 1254x1254+0+0
texture 13 breakfast-goalie 766x1024+0+0
texture 14 cruise 1536x1024+0+0
texture 15 hike 1536x1024+0+0
texture 16 one 509x508+1027+515
