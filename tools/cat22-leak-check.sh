#!/usr/bin/env bash
# Run explicitly before every public push on the cat22 branch. Not a git hook.
#   bash tools/cat22-leak-check.sh
# Fails, naming each file, when a staged file or a file added on this branch since it
# left main is an image, PDF, SVG, KiCad schematic or DjVu outside docs/cat22/patents/
# (patent figures are public; everything else of these types may be copyrighted).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

{
  git diff --cached --name-only
  git diff --name-only main...HEAD
} | sort -u | grep -Ei '\.(png|jpg|jpeg|tif|tiff|pdf|svg|kicad_sch|djvu)$' \
  | grep -v '^docs/cat22/patents/' > "${TMPDIR:-/tmp}/cat22-leak.$$" || true

OFFENDERS="${TMPDIR:-/tmp}/cat22-leak.$$"
trap 'rm -f "$OFFENDERS"' EXIT

if [ -s "$OFFENDERS" ]; then
  echo "cat22 leak check: FAILED - not allowed outside docs/cat22/patents/:" >&2
  sed 's/^/  /' "$OFFENDERS" >&2
  exit 1
fi
echo "cat22 leak check: clean"
