#!/usr/bin/env bash
# Run explicitly before every public push on the cat22 branch. Not a git hook.
#   bash tools/cat22-leak-check.sh
# Fails, naming each file, when a staged file or a file added or changed on this branch
# since it left local main is an image, PDF, SVG, KiCad schematic or DjVu outside
# docs/cat22/patents/ (patent figures are public; everything else of these types may be
# copyrighted). Any git failure aborts with a non-zero exit; it never reports "clean".
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

if ! git rev-parse --verify --quiet refs/heads/main >/dev/null; then
  echo "cat22 leak check: ERROR - no local branch 'main' to compare against" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/cat22-leak.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

# Separate commands: set -e aborts on any git failure. -z keeps odd names unquoted.
# --diff-filter=d skips deletions (a deleted file leaks nothing).
git diff --cached --name-only -z --diff-filter=d > "$WORK/staged"
git diff --name-only -z --diff-filter=d main...HEAD > "$WORK/branch"

FOUND=0
shopt -s nocasematch
while IFS= read -r -d '' path; do
  case "$path" in
    docs/cat22/patents/*) continue ;;
    *.png|*.jpg|*.jpeg|*.tif|*.tiff|*.pdf|*.svg|*.kicad_sch|*.djvu)
      if [ "$FOUND" -eq 0 ]; then
        echo "cat22 leak check: FAILED - not allowed outside docs/cat22/patents/:" >&2
      fi
      FOUND=1
      printf '  %s\n' "$path" >&2
      ;;
  esac
done < <(cat "$WORK/staged" "$WORK/branch")

if [ "$FOUND" -ne 0 ]; then
  exit 1
fi
echo "cat22 leak check: clean"
