#!/usr/bin/env bash
# Run explicitly before every public push on the cat22 branch. Not a git hook.
#   bash tools/cat22-leak-check.sh
# Fails, naming each file, when any of these is a scan, image, document, archive or
# schematic type (the list in the second case statement below):
#   - a staged file;
#   - a file added or changed on this branch since it left local main;
#   - a file added in any commit on this branch, even if a later commit deleted it
#     (it is still in the history that a push publishes).
# The only exemption is patent figures (public): files named us*-fig*.png directly in
# docs/cat22/patents/. Any other file of these types may be copyrighted.
# Any git failure aborts with a non-zero exit; it never reports "clean".
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

if ! git rev-parse --verify --quiet refs/heads/main >/dev/null; then
  echo "cat22 leak check: ERROR - no local branch 'main' to compare against" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/cat22-leak.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

# Separate commands: set -e aborts on any git failure. -z keeps odd names unquoted.
# --diff-filter=d skips deletions in the net diffs (a deleted file leaks nothing there);
# the history scan (third command) catches files added and later deleted on the branch.
git diff --cached --name-only -z --diff-filter=d > "$WORK/staged"
git diff --name-only -z --diff-filter=d main...HEAD > "$WORK/branch"
git log --diff-filter=A --name-only -z --format= main..HEAD > "$WORK/history"
# One list, each path once (a file can appear in more than one source).
cat "$WORK/staged" "$WORK/branch" "$WORK/history" | LC_ALL=C sort -zu > "$WORK/all"

FOUND=0
shopt -s nocasematch
while IFS= read -r -d '' path; do
  [ -n "$path" ] || continue
  # Exempt only us*-fig*.png directly in docs/cat22/patents/ (no subdirectories:
  # in a case pattern * also matches '/').
  case "$path" in
    docs/cat22/patents/*/*) ;;
    docs/cat22/patents/us*-fig*.png) continue ;;
  esac
  case "$path" in
    *.png|*.jpg|*.jpeg|*.gif|*.webp|*.bmp|*.tif|*.tiff|*.jp2|*.djvu|\
    *.pdf|*.ps|*.eps|*.svg|*.doc|*.docx|*.rtf|*.zip|\
    *.sch|*.kicad_sch|*.kicad_pcb|*.kicad_pro)
      if [ "$FOUND" -eq 0 ]; then
        echo "cat22 leak check: FAILED - not allowed (only docs/cat22/patents/us*-fig*.png is exempt):" >&2
      fi
      FOUND=1
      printf '  %s\n' "$path" >&2
      ;;
  esac
done < "$WORK/all"

if [ "$FOUND" -ne 0 ]; then
  exit 1
fi
echo "cat22 leak check: clean"
