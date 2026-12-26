#!/bin/sh
# Rebuild 14's flow and check everything, on this Mac only. Stops at the first thing that fails.
#   sh scripts/all-14.sh          all twelve readings must be in and OK
#   sh scripts/all-14.sh --part   go ahead with whichever are ready (never for going live)
cd "$(dirname "$0")/.." || exit 1
[ "$1" = "--part" ] && FINAL="" || FINAL="--final"
node scripts/build-14.mjs && npx tsx scripts/check-14.mjs $FINAL && node scripts/make-14-pdfs.mjs && python3 scripts/check-14-pdfs.py
