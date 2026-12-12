Task 1 review (d4009d15..f9bbc335): fork the model at 62f46517

Verdicts

- Spec compliance: PASS, with the gaps below that are admitted or minor. Nothing in the brief is missing.
- Quality: PASS WITH FINDINGS. No Critical. Two Important (isolation scan coverage; sweep and registry blast radius is fine but the scan is the only guard for a hard constraint).

Checks I ran (each one focused, outside the diff)

1. Copy fidelity. Diffed all 30 copied files (28 `.ts` plus the two `.kicad_mod`) against `git show 62f46517:circuits/h7-seed-prototype/<f>`. Every difference is a rename of `h7SeedPrototype`, `H7_SEED_PROTOTYPE_LIBRARY`, the nickname, or a comment or message. I read the full diffs of parts.ts, board.ts, population.ts, footprint-library.ts, manifest.ts and supplies.ts. The two footprints are byte identical. `git diff 62f46517 HEAD` on the prototype, drafted, boards and docs paths is empty, and none of the four is in this diff.
2. Fixtures. Ran `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype <scratch>` and `diff -r` against `tests/fixtures/h7-seed-bench/fork-point`: identical. The fixtures are the prototype's output, not the bench's.
3. Counts. FORK.md says 28 `.ts` and 25 layout files: both match `git ls-tree 62f46517`. The 31 test files are all accounted for (13 copied, 17 not copied, 1 helper).
4. Copied tests. Diffed each of the 13 against its original with the rename lines filtered out. What remains matches the report exactly: audio-out polarity test, panel-io ruling-heading test, parts DECISIONS reads, symbols two connectivity tests, main `boards/` declaration test. Nothing else was changed or suppressed (no skip, no only, no loosened expectation beyond these).
5. Canonical form. Read `equivalence.ts` and the fixtures. Switch contacts are carried: 13 switches in board-codec-button carry non-empty pairs (relays, jacks, button switches), normalised. Pot taper and ohms are carried: 10 pots in seed-default-pot, and the unit test checks `log:2` and that linear versus log and 10k versus 20k differ. The fixtures carry only the `linear` taper, so the `log` branch is exercised by the unit test only.

Spec-compliance findings

None Critical. The brief's interface (`CanonicalComponent`, `canonicalNetwork`, snapshot CLI by path with dynamic import, the five fixtures, FORK.md, decisions.md, isolation test) is all present and matches the declared shape. RED was recorded and reported.

Findings

Important

1. Isolation scan can be walked around, and it is the only guard of a hard constraint. `tests/circuits/h7-seed-bench-isolation.test.ts:27-41`.
   - A file read is flagged only when a prototype path appears on the read token's line or within the two lines after it (`slice(i-2, i+1)`). A path held in a `const` defined three or more lines before the read, or in a constant exported from another file, is missed. A path built from pieces is missed (the report admits this one).
   - It scans only `.ts` files. A `.json` or `.md` the bench reads is not covered, and the fixtures directory is not scanned.
   - The three prefixes omit `boards/h7-seed-prototype`, though the Global Constraints name `boards/` among the box paths. An import is still caught by the bare name check, but a read of `boards/h7-seed-prototype/...` is not.
   - It is not transitive. A bench file importing a shared helper that reads prototype paths passes. I found none today (`tools/draught` and `tools/perfboard` do not name the prototype), so this is a gap in the guard, not a present fault.
   - Fix: add `boards` to the prefixes; flag any string literal containing a prefix that is not in a comment line, regardless of reads, and allow citations by an explicit marker; add a negative control for a path held in a const several lines above the read, and for a multi-line import.
2. Negative control tests the detector on four strings, not the scan over files. `isolation.test.ts:63-71`. It proves `prototypeReferences` flags an import, a same-line read, a dynamic import, and spares a comment citation. It does not prove the real scan would fail on a bench file that did it (the file-gathering and the `.startsWith("h7-seed-bench")` filter are untested by it). Fix: write a temp file under a scratch directory with a violation and run `sourcesUnder` plus the scan over it.

Minor

3. `canonicalNetwork` drops `ports` and `blocks`. `equivalence.ts:97-100` returns only components. A renamed or rebound port, which changes what composes, is invisible to the fork-point comparison. State it in the module header or carry ports.
4. Equivalence carries no electrical value for diode, opamp, ic and connector kinds, and drops MPN. A swapped diode or op-amp part with the same pins passes. This is the ruling's stated cost for footprints and MPN; the header should say plainly that it also applies to part identity of active parts.
5. Polarity coverage lost. The audio-out copy drops the whole polarity test (inversions counted jack to jack) because its oracle is `docs/h7-seed-prototype/firmware-notes.md`. The inversion computation (`inversions`, `stageResponse`) could have been kept against an in-test expected table. Nothing in the bench now tests the polarity once Task 3 changes the networks; the fork-point equality only holds while the bench equals the fork. Recommend a Task 3 or later test that keeps the inversion count with an inline expectation.
6. `parts` copy weakened to `entry.ruling).not.toBe("")` (`tests/circuits/h7-seed-bench-parts.test.ts`), and the `not.toContain("### CR-SEED-OPEN-POT")` assertions dropped. Admitted. The bench's `parts.ts` comments still cite `docs/h7-seed-prototype/decisions.md` headings that nothing verifies. Either carry the used rulings into `docs/h7-seed-bench/decisions.md` and assert there, or note in parts.ts that the headings are citations of the box version.
7. Dangling pointers. `tests/circuits/h7-seed-bench-symbols.test.ts` header still names `./h7-seed-bench-connectivity.ts`, which was not copied. Several bench module comments say "plan Task N" for the prototype plan, which is a different plan from the bench plan; harmless but ambiguous.
8. `fork/snapshot.ts` has no test. The only guard is that the fixtures happen to match (verified above). A test that runs `snapshot()` on the bench directory into a temp dir and equals the fixtures, and that it throws when both or neither builder name is exported, would pin the script's behaviour. Also `tests/circuits/h7-seed-bench-footprints.test.ts` tests `withFootprints` only; the library files are covered by the population and parts tests, which is acceptable.
9. Uniform sweeps only (pot everywhere, button everywhere). Admitted in CR-BENCH-FORK-SNAPSHOT. Fine at the fork.
10. Committed `.kicad_pro` modification in the working tree is pre-existing and not in the commit; no action.

Specific questions you asked

- Canonical form carries switch contacts and pot taper: YES, verified in the code, the fixtures and the unit test.
- Isolation negative control could have failed: the detector control can fail (and the first RED did fail, though on the file-count guard, not on detection). What it misses: findings 1 and 2.
- Copied tests suppressed or weakened beyond the report: NO. The report's list of five removals and one weakened assertion is complete and accurate.
- `tests/kicad/footprint-sweep.ts` behaviour for other boards: unchanged. It now reads the merged map from `tests/kicad/footprint-library.ts` rather than importing the prototype's map directly; the merged map is the prototype's entry plus the bench's, the nicknames differ, so no board's resolution changes. `resolveFootprintOnDisk`'s default is the merged map, which only adds a nickname. The prototype's own export, read by `footprint-pads.test.ts` and `place-anchors.test.ts`, is untouched.
- FORK.md completeness: complete against the brief (fork sha, copied and not-copied with reasons, test classification, snapshot command, carry-across method). Counts verified. The one omission is the finding-3 and finding-4 limits of the canonical form, which live in decisions.md and `equivalence.ts` but not FORK.md.

Cannot verify from the diff

- The report's baseline of 16 prototype-side failures in the full suite, and `make check` showing exactly three `.vrt` failures. I did not re-run the suite as instructed, and the report itself says the 16 were not diffed against a clean HEAD. Only that no failing name is a bench file rests on the report.
