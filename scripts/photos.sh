#!/bin/sh
# Crops the real photos listed in scripts/photos.txt into square WebPs:
#   img/p/<id>-<n>.webp (1000 px) and img/p/<id>-<n>-sm.webp (500 px).
# Needs ffmpeg and cwebp (brew install ffmpeg webp). Sources: the drive folder.
set -eu
cd "$(dirname "$0")/.."
SRC=${SRC:-$(ls -d drive-download-* | head -1)}
OUT=img/p
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
LIFT="eq=contrast=1.05:gamma=1.18:saturation=1.1,colortemperature=temperature=5600:mix=0.6"
mkdir -p "$OUT"
rm -f "$OUT"/*.webp
last=""; n=0
grep -v '^#' scripts/photos.txt | grep . | while read -r id file x y size lift; do
  [ "$id" = "$last" ] && n=$((n + 1)) || n=1
  last=$id
  [ -f "$SRC/$file" ] || { echo "missing $SRC/$file" >&2; exit 1; }
  crop="crop=w=iw*$size:h=iw*$size:x=iw*$x:y=min(ih*$y\,ih-oh)"
  [ "$lift" = 1 ] && vf="$crop,$LIFT" || vf="$crop"
  ffmpeg -nostdin -loglevel error -y -i "$SRC/$file" -vf "$vf,scale=1000:1000:flags=lanczos" "$TMP/big.png"
  ffmpeg -nostdin -loglevel error -y -i "$TMP/big.png" -vf scale=500:500:flags=lanczos "$TMP/small.png"
  cwebp -quiet -q 80 "$TMP/big.png" -o "$OUT/$id-$n.webp"
  cwebp -quiet -q 78 "$TMP/small.png" -o "$OUT/$id-$n-sm.webp"
  echo "$OUT/$id-$n.webp"
done
