Task 11 phase A review: h7 Seed prototype pages (range 069a90b6..03fd096a, 11 commits)

Reviewer did not evaluate any drawing. No PNG was opened. Nothing below is a statement about layout,
arrangement or appearance; crossing counts are quoted only as the tools print them.

VERDICTS
- Spec compliance (phase A scope): PASS
- Task quality: APPROVED (no Critical or Important-blocking finding; one Important item is a
  controller decision the implementer already raised, plus Minor items)

FINDINGS: 0 Critical, 1 Important, 3 Minor

-----------------------------------------------------------------------------------------------
What was re-run by this reviewer (each a check that could have failed)

1. Connectivity
   - `bun test tests/circuits/drafted-kicad-round-trip.test.ts tests/circuits/h7-seed-prototype-page-notes.test.ts`:
     24 pass, 0 fail. The junit test list includes
     "h7-seed-prototype: kicad-cli's export of the project root, right now, agrees with the model ..." and
     "h7-seed-prototype: moving one pin in the fresh root export is reported - the control ...", so the board is
     registered (tests/circuits/drafted-kicad-round-trip.test.ts:153-161, PROJECTS entry) and not passing
     vacuously; the control mutates the fresh export and requires a non-empty netMembership.
   - `sh draughting/pages/verify-root.sh drafted/h7-seed-prototype/h7-seed-prototype`: exit 0. Root export vs
     the whole model: componentIdentity 0, netMembership 0, pinIdentity 0, values 0 (299 components, 220 nets,
     824 members; footprints 299 reported, not compared, as for every h7 board). PWR_FLAGs: 6, one per flagged
     net, each at its declared home. Cross-page drivers: all 8 on their nets with their real drivers.
   - `sh drafted/h7-seed-prototype/h7-seed-prototype/repair/tools/verify-all.sh <scratch>`: exit 0, all 13
     pages PASS, each componentIdentity/netMembership/pinIdentity/values 0/0/0/0 against its block, port labels
     on the wrong net 0, orphan junctions 0, wire-to-wire tees without a dot 0, fits yes.

2. ERC (errors and warnings separately)
   - Binding, one-block root (verify.sh, via verify-all.sh): every block sheet `/<block>/: errors 0, warnings 0`
     on all 13.
   - Binding, assembled root (`sh draughting/pages/verify-root.sh drafted/h7-seed-prototype/h7-seed-prototype`):
     errors 0 on all 14 sheets; warnings: root sheet `/` 35 (lib_symbol_mismatch 33, isolated_pin_label 2), every
     block sheet 0. Matches RECORD.md:51 and the report.
   - Stand-alone per-sheet ERC (verify.sh's first ERC block) matches the report's per-page "after" numbers
     (e.g. power 11E/12W, io 21E/17W, seed 39E/38W); expected, labels have no parent.
   - Root warnings investigated with
     `kicad-cli sch erc --format json --severity-all -o <scratch>/root-intree.json drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_sch`:
     * isolated_pin_label x2: "Label 'USB_EN_N'" (root, h7-seed-prototype.kicad_sch:219) and "Hierarchical Label
       'USB_EN_N'" (seed.kicad_sch:882). BENIGN, not a connectivity fault: the model makes USB_EN_N a one-pin
       net by design (circuits/h7-seed-prototype/board.ts:88-94, SOCKET_ONLY_NETS, CR-SEED-USB; the board
       port at board.ts:99), and the committed fixture's /USB_EN_N net has exactly one node, J1 pin 11
       (tests/fixtures/h7-seed-prototype.net:21761-21767). The label meets one pin because the model says one
       pin is all there is; the export agrees with the model (0/0/0/0). The pages also carry the note saying so
       (seed and io, bound by tests/circuits/h7-seed-prototype-page-notes.test.ts).
     * lib_symbol_mismatch x33: all "Symbol 'X' doesn't match copy in library 'Y'" for stock-library parts
       (TLC272 U3-U7 units, MCP6002-xP U17, NMJ6HCD2 J4-J7/J16, 1N4148, 1N5819, BAT43, AO3400A, L7812,
       R-78E3.3-0.5). BENIGN: the sheet's embedded lib_symbols copy differs from the installed library copy; it
       is a library-drift warning, carries no net information, and the export the round-trip test compares is
       0/0/0/0. The h7 pedal's committed pages carry the same class (drafted/h7-platform/h7-pedal/RECORD.md:458,
       :474, :644). Note: a copy of the project outside the tree reports 15 extra lib_symbol_issues because the
       sym-lib-table uses a `${KIPRJMOD}/../../../circuits/...` path; in place it reports none.

3. Replay
   - `bash drafted/h7-seed-prototype/h7-seed-prototype/repair/replay.sh <scratch>/replay`: exit 0, last line
     "replay.sh: every sha256 reached". All 13 draft sha256s, all 13 page sha256s (each "byte-identical to the
     committed sheet"), the root blank 75f643cb..., the root 8a1bda55..., and the .kicad_pro 3057caf9... reached.
     Every page sha256 equals RECORD.md:29-42 and the on-disk shasum printed by verify-root.sh; the .kicad_pro
     shasum on disk equals RECORD.md:45. `git status --short` after: empty (make draw writes only gitignored
     build/). No restore needed.

4. RECORD.md (drafted/h7-seed-prototype/h7-seed-prototype/RECORD.md)
   - 14 sheets listed with sha256 (lines 29-42); every page row status "awaiting the owner's verdict"
     (lines 51-64); "The owner's verdicts: None recorded" (lines 142-144). No verdict, no assessment.
   - Forbidden-word grep over every added non-sheet line in the range (RECORD.md, REPLAY.md, scripts, tests),
     over all JSON added, and over the 11 commit messages: 0 hits. The report has one hit, "bun run typecheck:
     clean" (task-11-report.md:119), which is about the typecheck, not a drawing.
   - Commit messages: no Co-Authored-By, Claude-Session or generated-with footer.

5. Phase B did not happen
   - `git diff --stat 069a90b6 03fd096a -- docs/schematic/verdicts.md`: empty. No file under docs/ changed in
     the range at all.

6. No other committed page changed
   - `git diff --name-only 069a90b6 03fd096a -- drafted | grep -vc '^drafted/h7-seed-prototype/'`: 0.
     Outside drafted/, only boards/h7-seed-prototype/perfboard.json, the two tests and
     tests/fixtures/h7-seed-prototype.net changed. circuits/h7-platform/ untouched.

7. Code
   - TypeScript added/changed: tests/circuits/drafted-kicad-round-trip.test.ts (178 lines),
     tests/circuits/h7-seed-prototype-page-notes.test.ts (42), repair/tools/cross-page-drivers.ts (101),
     pwr-flag-homes.ts (45), erc-allowances.ts (11). No `any`, no `as` cast (only `import { X as Y }` aliases),
     no @ts-ignore; relative imports with `.ts`. Largest added script 202 lines (replay.sh). The `?? ""` in the
     page-notes test (line 22) is test code. Every ruling ID the tables cite exists as a heading in
     docs/h7-platform/decisions.md (CR-MODULE-CROSS-PAGE-DRIVERS, CR-MODULE-PWR-FLAGS,
     CR-PEDAL-CROSS-PAGE-POWER-DRIVERS, CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED) or
     docs/h7-seed-prototype/decisions.md (CR-SEED-VA-PROTO, CR-SEED-SYMBOLS, CR-SEED-PF-TRIP, CR-SEED-BOARD).
   - The page-notes test can fail: it asserts each PAGE_NOTES line is in the joined sheet text, plus a control
     that the power page carries none of them.
   - perfboard.json gains the `sch`/`netlist` pair CR-SEED-BOARD (decisions.md:1342-1345) said Task 11 adds.

8. Full checks
   - `bun run typecheck`: exit 0.
   - `bun test`: 3901 pass, 1 fail; the fail is "every mkdtemp site under tests/ either removes its own
     directory or registers it" in tests/stripboard/temp-scratch.test.ts, the allowed pre-existing failure.
   - `PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`:
     17 PASS lines, no FAIL.

-----------------------------------------------------------------------------------------------
Page content against the model (text on pages, not drawing judgement)

Every top-level text and title-block field of all 14 sheets was extracted and every CR-* ID checked:
- Captions match PAGE_GROUPS (board.ts:53-80); the six codec-path pages carry "(board codec build only)",
  which matches board.ts NOT_FITTED. Title blocks "h7-seed-prototype: <block>", rev A, "generated - do not edit".
- io: USB_NOTES verbatim; cites CR-SEED-OPEN-ESD (exists in docs/h7-seed-prototype/decisions.md), OWN-03, R-14,
  AN2606 - all from the model's USB_NOTES (circuits/h7-seed-prototype/blocks/io.ts), bound by the page-notes test.
- seed: the pin 11 note, from PAGE_NOTES, bound by the same test.
- codec: see the Important finding.
No page names a wrong configuration, and no page other than codec cites a ruling absent from this board's
decisions.

-----------------------------------------------------------------------------------------------
CRITICAL
None.

IMPORTANT
I-1. The codec page carries the h7 pedal's population note, which this board's model does not name and no
     test binds. drafted/h7-seed-prototype/h7-seed-prototype/repair/codec/layout.py:118-133 (NOTES) writes it;
     it is on codec.kicad_sch as the text beginning "Not fitted, not modelled and not drawn
     (CR-PEDAL-POPULATION, class 1):". Evidence:
     - The extracted note is byte-identical to the h7 pedal's codec page note (compared with `cmp`).
     - CR-PEDAL-POPULATION is not in docs/h7-seed-prototype/decisions.md (it is a pedal ruling in
       docs/h7-platform/decisions.md); the note also names "v1's R_RST_PD", the pedal's history.
     - PAGE_NOTES (circuits/h7-seed-prototype/board.ts:111-114) names io and seed only, and CR-SEED-BOARD
       (docs/h7-seed-prototype/decisions.md:1339-1341) says the same; the page-notes test iterates PAGE_NOTES,
       so nothing holds this sheet's note to any constant. The pedal binds its copy with
       tests/circuits/h7-pedal-codec-note.test.ts against pedal-population.ts; this board has no counterpart.
       The layout.py comment at :119-122 still says the pedal's test "holds the committed sheet's note", which
       is false for this sheet.
     - What it states is true of this board's model: codec and codec_sup are the pedal's blocks included
       unchanged (circuits/h7-seed-prototype/blocks/codec-path.ts header), so the five parts are not modelled
       here either, and EXP_I2C_SCL/SDA are contract pins 12/13 on this board too (blocks/io.ts:44). It is
       therefore not a connectivity fault and does not withhold the page; it is text on this board's page
       whose authority is another board's ruling, with no binding. The implementer raised it (report
       concern 4). Settles by a controller ruling: either adopt it (add `codec` to PAGE_NOTES from
       NOT_FITTED_PARTS/CODEC10_SHEET_NOTE with a CR-SEED ruling citing CR-PEDAL-POPULATION, and fix the
       layout.py comment), or drop it from the page (which changes the codec sha256 and its replay record).
       Should be decided before phase B sends the codec page.

MINOR
M-1. tests/circuits/drafted-kicad-round-trip.test.ts:108 - the added clause makes the sentence read "the h7
     pedal the second ..., the h7 Seed prototype the fifth (its plan's Task 11), and the h7 carrier the
     third", out of order, and nothing names a fourth. Comment only.
M-2. RECORD.md does not cite the root's blank sha256 (75f643cb...); REPLAY.md:10 and replay.sh carry it, so
     it is recorded, just not in RECORD.md's sha table. Informational.
M-3. Report concern 6: the implementer typed two Bash heredocs containing '#', against constraints.md
     ("Shell and git"). Self-reported, nothing committed from them; process note only.

Report concerns 1, 2, 3, 5 and 7 are reported facts (crossing/length counts, rectangle bounds, absent
footprint fields as on every h7 board, pedal designators in ported-script comments, no panel population note
because PAGE_NOTES names none); none is a connectivity or ERC fault, and judging 1 and 2 is the owner's.
