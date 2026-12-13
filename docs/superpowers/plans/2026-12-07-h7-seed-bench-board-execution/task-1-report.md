Task 1 report: fork the model at 62f46517

Status: DONE_WITH_CONCERNS (concerns at the end).

What was done

- Step 1: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype` exited 0. Every copy came from `git show 62f46517:<path>`.
- Copied 28 model `.ts` (everything but `layout/`; none imported `layout/`) into `circuits/h7-seed-bench/`, with the renames, via a one-off script (scratchpad `bench-t1/fork.ts`). Two footprints copied byte-for-byte into `footprints.pretty/`, library nickname `h7_seed_bench`; `parts.ts` fpids renamed.
- New: `equivalence.ts` (`CanonicalComponent`, `canonicalNetwork`), `fork/snapshot.ts` (path-taken, dynamic imports, no static import of the box version), `FORK.md`, `docs/h7-seed-bench/decisions.md` (CR-BENCH-FORK, CR-BENCH-FORK-SNAPSHOT, CR-BENCH-REGISTRIES, each labelled as a controller ruling with its cost).
- Snapshot command run: `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point`; wrote the four network JSONs and `designators.json`.
- Registry (CR-BENCH-REGISTRIES): `tests/kicad/footprint-library.ts` now exports `PROJECT_FOOTPRINT_LIBRARIES` as the prototype's entry plus the bench's entry, and uses it as the resolver default. `tests/kicad/footprint-sweep.ts` reads that export, so `h7_seed_bench:` names are swept too (this goes one file beyond the brief's `footprint-library.ts:28`; without it the sweep would silently skip the bench's fpids). The prototype's own export and its readers are untouched.
- Tests: new `h7-seed-bench-isolation.test.ts` (2 tests) and `h7-seed-bench-fork-point.test.ts` (7 tests); 13 copied circuit tests.
- No edits under `circuits/h7-seed-prototype/`, `drafted/`, `boards/`, `docs/h7-seed-prototype/`. `git diff --quiet 62f46517 HEAD -- <those four>` exits 0. The `.kicad_pro` was already modified at the start and is not staged or touched by me. `docs/known-gaps.md` not edited.

RED run (before any bench file existed; scratchpad `bench-t1/red.log`)

    tests/circuits/h7-seed-bench-isolation.test.ts:
    error: expect(received).toBeGreaterThan(expected)   Expected: > 10   Received: 2
    (fail) the bench is isolated from the box version > no bench source or test imports or reads a prototype path
    tests/circuits/h7-seed-bench-fork-point.test.ts:
    error: Cannot find module '../../circuits/h7-seed-bench/board.ts' from '.../tests/circuits/h7-seed-bench-fork-point.test.ts'
     1 pass / 2 fail / 1 error

(The one pass was the isolation negative control, which does not depend on the bench.)

GREEN run

    bun test tests/circuits/h7-seed-bench  ->  408 pass, 0 fail, 15 files

Of these, the fork-point file proves the copy is faithful: all four snapshots and `designators.json` equal `canonicalNetwork` of the bench's own fitted networks. The first isolation run failed on a false positive from my own test's error message (a command string naming the prototype directory beside an `existsSync`); I reworded the message rather than loosen the scan.

Test-file classification (the 31 `tests/circuits/h7-seed-prototype*` files; also in FORK.md)

Copied as `h7-seed-bench-<name>.test.ts` (13), pass counts original / bench: audio-in 52/52, audio-out 44/43, bypass 16/16, codec-path 13/13, footprints 3/3, nodal 8/8, panel-io 80/79, parts 99/99, pin21 8/8, population 15/15, power 18/18, symbols 18/16, main `h7-seed-prototype.test.ts` 30/29. Every difference is a removed test or assertion that read a prototype path:

- audio-out: polarity test read `docs/h7-seed-prototype/firmware-notes.md` (removed).
- panel-io: "each ruling is a heading in the prototype's decisions.md" (removed).
- parts: ruling-heading assertions rewritten to check the ruling is named; count unchanged. This is the one weakened assertion.
- symbols: the two connectivity-fixture tests (fixture is the prototype's capture) removed; the fork-point test supersedes them.
- main: the `boards/h7-seed-prototype` declaration test removed.

Population and footprint tests are copied whole and pass against the bench's own library (population 15/15, footprints 3/3).

Not copied (17 tests, 1 helper): board-depth, board, control-clearances, control-poses, depth-records, drc-rules, footprint-geometry, geometry, hung-leads, intent, layout-data, mech, owner-placement, page-notes, panel, tall-parts, usb-right-angle (import `layout/`, or read `drafted/` or `docs/h7-seed-prototype/` scripts and sheets); and `h7-seed-prototype-connectivity.ts` (helper whose only copied consumer was the removed symbols tests). Fixtures `h7-seed-prototype.net` and `h7-seed-prototype-connectivity.json` not copied.

Checks

- `bun run typecheck`: clean.
- `bun test`: 4898 pass, 16 fail, 425 files. All 16 are pre-existing and prototype-side, none in a bench file: 4 approved-criteria (intent block/tall-parts/seed-zone/fit-figures family: "every block of the intent...", "every part too tall...", "the seed zone holds...", "the fit figures..."), 1 unrecorded heights ("no placed part is judged on a height that is not on record"), 7 stale board ("the board agrees with the whole model", "committed model partition", "every anchor is at its pose", "owner-placed J1 and J2", "writing the geometry again changes nothing", "a board where an owner-placed part has moved is refused", "the anchor check > anchors survive the run"), 2 stale partition ("THE BOARD PLACES", "NEAR OWN CIRCUIT"), 2 by-design (R30 seed input lock; "the h7 Seed prototype's board declares every role"). The grouping is by the brief's description of the HEAD baseline; I did not run the suite at a clean HEAD to diff, but the failing names are all prototype layout and board tests that this change does not touch.
- `make check`: exit 2, exactly three `.vrt` FAIL lines (pt2399-core, transistor-preamp-lab, transistor-preamp-loop), the known ones.

Concerns

1. The 16-failure classification rests on names and count matching the brief, not on a baseline run at HEAD.
2. `symbols` and `main` lost tests that pinned the fork against fixtures; the fork-point test covers the same ground more strongly, but Task 3 will change the bench's networks on purpose, so the fork-point test's "equal to the bench's own fitted network" assertions must then be replaced by the rig comparison. That is planned in the brief but is a task boundary to watch.
3. The `parts` copy asserts a ruling is named rather than present in a decisions file; if the bench later wants those rulings checked, `docs/h7-seed-bench/decisions.md` has to carry them.
4. The isolation scan treats a prototype path as a violation only in import specifiers and on a line within two lines of a file-read token; a path assembled from pieces would not be caught.

Fix round 1: isolation scan (review findings 1 and 2)

Changed only tests/circuits/h7-seed-bench-isolation.test.ts. The scan is now one function, `isolationFindings(root)`:
- reads every file under circuits/, drafted/ and boards/ at the bench's name, and tests/circuits/h7-seed-bench*, of any type
  (.md files are prose and are skipped; everything else is read);
- flags any non-comment occurrence of the four prefixes (circuits, drafted, docs, boards under the prototype's name), with no
  read token needed, plus any import specifier containing the prototype's name, including multi-line imports;
- follows relative imports transitively from every bench .ts file and fails if a module under a prototype directory is
  reached, or a relative import does not resolve;
- exceptions list `EXCEPTIONS` is empty (nothing needed one).
Negative control: the same `isolationFindings` over a scratch tree (os temp dir, removed afterwards) with planted files: direct
import, multi-line import, string-literal path with no read nearby, a boards/ path, a .json file, and an import through a shared
module that names no prototype path itself (caught only by the graph); a clean file citing only in comments is not reported.
Covering tests: 6 in the file (1 real scan, 5 scratch controls).
Command: bun test tests/circuits/h7-seed-bench   Output: 412 pass, 0 fail across 15 files. bun run typecheck: clean.
The real tree passed with no transitive hit and no exception needed.
