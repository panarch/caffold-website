#!/bin/sh
# From video/film-locales/mp4. Inspect the decoded frames of each finished movie.
set -eu
tmp=../../.captures/film-locales/export-mp4
for p in ../../preview/film-locales/caffold-*.mp4; do
    f=${p##*/}
    dest=$tmp/${f%.mp4}/decode.txt
    if [ ! -s "$dest" ] || [ "$p" -nt "$dest" ]; then
        nice -n 10 "$tmp/decode" "$p" > "$dest.tmp"
        mv "$dest.tmp" "$dest"
        cat "$dest"
    fi
done
