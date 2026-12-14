#!/usr/bin/env bash
# Deck identity for the control-voltage run (acceptance a, plan
# docs/superpowers/plans/2026-12-12-cat22-control-voltage.md, Task 5 step 4b).
#
# Adds a detached git worktree at C3's measurement commit under
# build/cat22-reference/control-voltage/historical/, installs its dependencies, and emits for each
# driven level at C3's stop: that commit's deck with C3's measureStop settings, and this tree's
# deck with controlVoltageSettings (historical-deck.ts). Writes both under
# build/cat22-reference/control-voltage/decks/, prints their line diff, and removes the worktree,
# also on failure.
#   bash tools/cat22-reference/historical-deck.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
HISTORICAL_COMMIT=98fa6eba2085f4224e50449ffa2fef5b3e5276f0
OUT="$ROOT/build/cat22-reference/control-voltage"
WORKTREE="$OUT/historical"
DECKS="$OUT/decks"
EMITTER=tools/cat22-reference/emit-transient-deck.ts

if [ -e "$WORKTREE" ]; then
  echo "historical-deck: $WORKTREE already exists; remove it with git worktree remove first" >&2
  exit 1
fi

cleanup() {
  if [ -d "$WORKTREE" ]; then
    git -C "$ROOT" worktree remove --force "$WORKTREE"
  fi
}
trap cleanup EXIT

git -C "$ROOT" worktree add --detach "$WORKTREE" "$HISTORICAL_COMMIT"
(cd "$WORKTREE" && bun install --frozen-lockfile)
cp "$ROOT/$EMITTER" "$WORKTREE/$EMITTER"

rm -rf "$DECKS"
(cd "$ROOT" && bun tools/cat22-reference/historical-deck.ts "$WORKTREE" "$DECKS")

for historical in "$DECKS"/*.historical.cir; do
  name="$(basename "$historical" .historical.cir)"
  launch="$DECKS/$name.launch.cir"
  echo "=== $name: historical ($HISTORICAL_COMMIT, C3 settings) against launch (controlVoltageSettings)"
  # diff exits 1 when the decks differ (a result, printed) and 2 on trouble (fatal).
  code=0
  diff "$historical" "$launch" || code=$?
  if [ "$code" -eq 0 ]; then echo "(identical)"; fi
  if [ "$code" -gt 1 ]; then echo "historical-deck: diff failed for $name" >&2; exit "$code"; fi
done
