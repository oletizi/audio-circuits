#!/bin/bash
cd /Users/orion/work/audio-circuits-work/digital-pedal-platform
out=scratchpad/height-pass/dk-lookups.txt
: > $out
while read -r mpn; do
  echo "=========== $mpn" >> $out
  bun run parts lookup "$mpn" --supplier digikey 2>&1 | grep -v '^\$' | grep -i -E "^Digi-Key|packaging|Height|Insulation|Contact Length|Size / Dim|Package|Mounting|Dia|Thickness|Seated|Length|Width|Overall|Supplier Device|Body|Case|error|failed|no " >> $out
done < scratchpad/height-pass/mpns.txt
