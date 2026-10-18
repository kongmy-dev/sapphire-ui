#!/bin/sh
set -e
cd "$(dirname "$0")/.."
rm -rf size/out
mkdir -p size/out
for name in empty lib-button radix-button; do
  bun build "size/$name.ts" --minify --target=browser --format=esm --external react --external react-dom --outfile "size/out/$name.js" --metafile="size/out/$name.meta.json" > /dev/null
  raw=$(wc -c < "size/out/$name.js" | tr -d ' ')
  gz=$(gzip -9 -c "size/out/$name.js" | wc -c | tr -d ' ')
  echo "$name raw=$raw gzip9=$gz"
done
