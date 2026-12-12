Task 5 review: the bench's schematic pages (range fa7623c7..46e7eee3)

Reviewer scope: the brief, the implementer's report, the review package's non-sheet diff read in full, a sample of
the sheets, and EVALUATING-DRAWINGS.md / TOOLING.md (step 5.5, C4) / the drawing-a-schematic skill. This review does
not assess any page's appearance; only the owner gives a verdict on a page. Nothing in the repository was edited.

Checks run by the reviewer
--------------------------

- `bash drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh <scratch dir>`: exit 0, "replay.sh: every sha256
  reached". It reached all 13 draft sha256s, every generated op-list byte-identical to the committed copy, all 13
  block sheets, the root blank, the root (51e9023d...) and the .kicad_pro (b114d7ad...). The working tree was
  unchanged by it. (Two untracked or modified files under tests/fixtures/pcb/layout-checks/ appeared at the same
  time. No draw, replay or make path references that directory, and they match Task 6's subject. They come from
  concurrent work, not from this task or this review.)
- `bun test tests/draught/project-symbol-libraries.test.ts tests/circuits/h7-seed-bench-page-notes.test.ts
  tests/draught/draw-intent.test.ts`: 20 pass, 0 fail.
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype`: exit 0. The owner's uncommitted h7-seed-prototype.kicad_pro edit is still the only
  change in that tree.
- `git diff --quiet fa7623c7 HEAD -- docs/schematic/verdicts.md docs/known-gaps.md`: exit 0 (both untouched).
- Footprints: every placed part symbol on every bench sheet (references not starting with `#`) carries a non-empty
  Footprint. Its 47 distinct fpids all exist on disk, either in /Applications/KiCad/.../footprints/<lib>.pretty or
  in circuits/h7-seed-bench/footprints.pretty. There are 0 empty footprints and 0 missing files (a scratch script,
  not committed). The replay's write-footprints.ts run applies the same check (checkLibraries).
- Residue: `git ls-files drafted/h7-seed-bench` has no .bak, .orig, ~, akcli backup or .err file. Nothing committed
  references drafted/h7-seed-prototype, circuits/h7-seed-prototype or docs/h7-seed-prototype except the prose
  pointer in RECORD.md:9. That pointer names the box version as the worked example. It is not a read.
- codec.kicad_sch against the box version's: the only diff is the title and date lines (the report's claim holds).
- Commit messages carry no AI attribution and no forbidden word about a drawing. RECORD.md, REPLAY.md and the repair
  scripts contain none of better/best/good/clean/readable/legible. The report's two uses of "clean" are about tool
  output (draught-doctor and typecheck), not about a drawing.

Verdict 1: spec compliance
--------------------------

Verdict: ✅ for the scope the controller assigned (draw, repair, verify, record UNREVIEWED, commit with a replay;
no owner contact, verdicts.md untouched).

The brief's Steps 3 and 4 remain outstanding for the controller: send each page to the owner, record verdicts in
RECORD.md and docs/schematic/verdicts.md, and make the "owner verdict recorded" commits. The brief's file list
includes `Modify: docs/schematic/verdicts.md`. The binding constraints for this review require that file untouched,
so its absence is correct here and is not a gap in the implementer's work. Task 7 must not start until every page
has a verdict.

| brief item | status |
| --- | --- |
| boards/h7-seed-bench/perfboard.json: kind pcb; sch, circuit, export, netlist as specified | ✅ boards/h7-seed-bench/perfboard.json:1-7, exactly the five values |
| boards/h7-seed-bench/Makefile as the prototype's | ✅ |
| drafted/h7-seed-bench/h7-seed-bench/: root and 13 block pages, RECORD.md, repair/ with replay.sh reaching every sha256, renders/ | ✅ replay re-run by the reviewer: every sha256 reached |
| tests/fixtures/h7-seed-bench.net | ✅ the root's export through netlist-sync; replay step 1 confirms make draw reads it (no NO INDEPENDENT NETLIST block) |
| drafted-kicad-round-trip.test.ts PROJECTS: the bench as its own entry | ✅ tests/circuits/drafted-kicad-round-trip.test.ts:165-173 (the report says it passes; the reviewer did not re-run it) |
| h7-seed-bench-page-notes.test.ts, the copy bound to the bench's sheets | ✅ passes; it imports only circuits/h7-seed-bench and drafted/h7-seed-bench |
| Follow the skill: draught-doctor, make draw, akcli repair, repair committed (step 5.5) | ✅ op-lists, layout.py, 02-wire.py, intent.json, tools and replay are all committed; the replay regenerates every op-list and holds it to the committed copy |
| Op-lists from the prototype copied, never referenced in place | ✅ there are no in-place reads of drafted/h7-seed-prototype |
| Step 1: verification set before and after each repair | ✅ RECORD.md:88-115, one before row and one after row per page; root at RECORD.md:119-122 |
| Step 2: round-trip PASS; verify.sh per block and verify-root.sh: no disagreement, ERC clean | ⚠️ Cannot verify from diff. The reviewer did not re-run these. The report and RECORD carry the evidence: 0/0/0/0 on every page, ERC under a one-block root 0/0, and verify-root exit 0 with root ERC 0 errors and 30 warnings (28 lib_symbol_mismatch, 2 isolated_pin_label) |
| Every page recorded UNREVIEWED with its sha256 | ✅ RECORD.md:28-43; the sha256s match replay.sh:54-74, and the replay reached them |
| Steps 3-4 (owner verdicts) | Outstanding, the controller's step (see above) |
| Tooling generalised to several project symbol libraries; other boards unchanged | ✅ tools/draught/draw-intent.ts:103-162, draughting/pages/board.ts:121-122, draughting/pages/cross-page-drivers.ts:183-185; the carrier and pedal tests hold the single-library case |

On the implementer's points:

- **Footprints written into every Footprint field (beyond the brief?).** This is within the plan, not scope creep.
  The plan's architecture (docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md:9) says "The bench's pages ...
  carry the footprints; the board is populated from them." Writing them before the owner sees the pages means the
  owner reviews the bytes Task 7 will populate from. Writing them afterwards would change every sha256 after the
  verdict. Every fpid was verified on disk (above). One coordination note follows under Minor.
- **The sed -i and the heredoc with #.** These are process breaches of the user's rules. They are recorded honestly
  in the report, and they leave nothing in the repository (no .bak or other residue is tracked). Nothing further to
  do in the code. The controller may want the breach noted in the plan's execution record.
- **Copied file:line citations in repair/tools/cross-page-drivers.ts.** The reviewer sampled five and found one
  wrong. See Minor 1.

Verdict 2: task quality
-----------------------

Critical: none.

Important: none.

Minor:

1. drafted/h7-seed-bench/h7-seed-bench/repair/tools/cross-page-drivers.ts:44 cites
   `circuits/h7-seed-bench/blocks/power.ts:77` for u_va. In the bench's forked file u_va is at line 78. Line 77 is a
   blank line before the part, and the box version's file has it at 77. The bench added a header line, so the copied
   citation is off by one. The other four sampled citations are correct: codec-sup.ts:42 (u_cvdd), :48 (u_xo) and
   :51 (u_crst), and sai-iso.ts:61 (u_iso_c). All four are in the shared, unforked h7-platform/pedal files, so they
   did not move. The failure this causes: a reader following the citation lands one line early. checkCrossPageDrivers
   does not check `source` text, so no test catches it. Re-read every `source` line against the bench's own files.
2. drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts:7 says "Keys are the PROTOTYPE's net names".
   That is copied prose; on the bench, the keys are the bench's root nets from `h7SeedBench()`. The failure this
   causes: the table claims the bench reads the prototype's nets, the exact coupling the plan forbids, when it does
   not.
3. tools/draught/draw-intent.ts:93-96: the doc comment on `projectSymbolLibrariesFor` still describes only
   `PROJECT_SYMBOL_LIBRARY`. The function now returns either export through `projectSymbolLibrariesOf`. The failure
   this causes: a stale description in shared tooling, the kind CLAUDE.md warns becomes a stale cause.
4. drafted/h7-seed-bench/h7-seed-bench/repair/tools/sym-lib-table.sh:14-15 hardcodes the two libraries. That is a
   second declaration of `PROJECT_SYMBOL_LIBRARIES` (circuits/h7-seed-bench/board.ts:48). The replay compares the
   generated table only with the committed table, which this same script wrote. The failure this causes: if the
   board's export changes, the replay still passes on a sym-lib-table that no longer matches what make draw drafted
   with. Derive the rows from the export, or have replay.sh compare the two.
5. draughting/pages/board.ts:121-122: `if (libraries.length === 0) need("PROJECT_SYMBOL_LIBRARY")` refuses only
   because `need` throws on undefined. It is correct but indirect, and no new test covers the case where a board
   exports neither name. The failure this causes: a later edit that makes `need` lenient would silently accept a
   board with no project library.
6. drafted/h7-seed-bench/h7-seed-bench/repair/tools/build_block.sh:47-50 has a `03-pwr-flags.py` branch, and no
   bench block has that file. It is dead code copied from the box version, so the authoring run carries a step the
   replay (replay.sh:141-176) does not have. Supersede means delete.
7. repair/tools/render-all.sh:16 and repair/tools/measure-draft.sh:16 hardcode
   /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli rather than the resolver the shared tools use
   (lib/kicad/install.ts defaultKicadCli). This is the same as the box version's copies. The failure this causes:
   these scripts fail on any other install layout, while replay.sh does not.
8. Forward coordination with Task 7, not a defect of Task 5. The plan's Task 7 (plan lines 328-331) lists
   `Create: h7-seed-bench.kicad_pro` (with the fab standard and net classes) and `Create: fp-lib-table`. Task 5 has
   already committed both, and replay.sh:74 and :200-202 pin the .kicad_pro sha256. Task 7's brief must say "modify"
   for both, and Task 7 must amend replay.sh's ROOT_PRO (and RECORD.md:46-47) in the same change. Otherwise the
   replay stops reaching its recorded sha256. The box version's replay has the same pin
   (drafted/h7-seed-prototype/.../replay.sh:77), so the pattern is known.
9. ⚠️ Cannot verify from diff: the TDD RED claim (9 fail, 1 pass before the change) is recorded only in the
   gitignored report, not in a commit message or a committed record. Also, the tooling commit 75600c4c's
   loadBoard test loads drafted/h7-seed-bench/h7-seed-bench, which only the following commits create. At that commit
   the test may fail, or it may pass only because loadBoard reads boards/h7-seed-bench by basename. The reviewer did
   not check out the intermediate commit.

Observations for the controller (not findings, and not judgements of any page)
-------------------------------------------------------------------------------

- The implementer's own notes on the panel page (six true crossings) and the bypass page (J24 at 270, J23 at 90) are
  measurements and arrangement facts. They go to the owner with the pages as he chooses; nothing here withholds a
  page. Connectivity against the model is 0/0/0/0 on every page and ERC is 0 errors, so no page has grounds to be
  withheld.
- Test pad Values read as the model gives them (a rail pad's Value is its net, a stage pad's the op-amp unit). If
  that should change, it is a model question, not a drawing one, and changing it would move the affected sha256s.
