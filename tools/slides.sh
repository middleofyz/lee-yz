#!/bin/sh
# PDF → 슬라이드 이미지. 사용: sh tools/slides.sh <slug> <파일.pdf>
set -e
d="$(dirname "$0")/../public/assets/posts/$1"; mkdir -p "$d/slides"
[ "$2" -ef "$d/$1.pdf" ] || cp "$2" "$d/$1.pdf"
rm -f "$d"/slides/*.jpg
pdftoppm -jpeg -jpegopt quality=86 -scale-to-x 1920 -scale-to-y -1 "$2" "$d/slides/p"
i=1; for f in "$d"/slides/p-*.jpg; do mv "$f" "$d/slides/$i.jpg"; i=$((i+1)); done
echo "slides: $((i-1))"
