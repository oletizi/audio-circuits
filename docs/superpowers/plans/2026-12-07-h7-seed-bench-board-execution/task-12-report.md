Task 12 report: bench wiring and bring-up notes, and the execution record
=========================================================================

Status: DONE_WITH_CONCERNS (minor; listed at the end)

Commit: bce8bced "h7 Seed bench board: bench wiring and bring-up notes, and the plan's execution record" (base
8d183e8d), pushed. Box-version guard `git diff --quiet 62f46517 HEAD -- ...` clean before and after; the prototype
.kicad_pro was neither touched nor staged.

Checks: `bun run typecheck` clean. `bun test --timeout 60000`: 5203 tests, 5187 pass, 16 fail. The 16 are the known
baseline (prototype board 2, geometry 4, intent 5, tall-parts 2; anchors-check "anchors survive the run"; run-layout
R30 "seed input locks J1 and J2"; run-layout "declares every role"). New test file 5/5.

## What was done

- `circuits/h7-seed-bench/bring-up.ts` (new, 208 lines): writes six marked regions of the notes from the model and the
  fab package: `wiring` (one table per junction from JUNCTIONS + OFF_BOARD, both fits per control position; pad, net,
  the wired part's terminal in model name and plain words), `pull-ups` (from BOARD_CONTROL_FITS: R83 R86 R89 R92 R95 R98
  fitted with a button only; R_BTN R84..R99 always), `selectors` (MANIFEST.selectors: J8-J11 shunt pins 1-2),
  `test-pads` (read off h7SeedBench(): TP1-TP23, label, net), `usb` (board.ts NOTES verbatim, which carry the operating
  rule) and `size` (the two lines of fab/MANIFEST.txt, read, never retyped). `bun circuits/h7-seed-bench/bring-up.ts`
  rewrites them. No fallbacks: missing MPN, label, designator, terminal words or manifest line each throw.
- `docs/h7-seed-bench/bring-up.md` (new): plain-word notes with a glossary (designator, junction, pad, net, shunt; tip,
  ring, sleeve, switched contact, wiper, pull-up, bootloader explained where first used), board orientation, the Seed's
  orientation, junction locations and pad order by place, the R_PU rule, selectors, the USB operating rule as a
  three-step bench procedure plus the shunt direction on J20, test pads, size and price break. Points at the
  prototype's bring-up notes for the shared electrical checks, saying which parts do not apply (codec path, G343).
- `tests/circuits/h7-seed-bench-bring-up.test.ts` (new, 5 tests): `the wiring tables equal OFF_BOARD` (rows parsed from
  the doc and re-derived from OFF_BOARD/JUNCTIONS in the test, not via the generator); every generated region equals
  the generator's output now; size lines equal MANIFEST.txt; on runs/17/final each junction's only square pad is its
  first pin and pads run in table order at 2.54 mm; J1 pad 1 within 2.54 mm of the right edge (width read from
  MANIFEST.txt), pad 20 over 40 mm west, J1 on F.Cu. RED observed (doc absent, ENOENT), then GREEN 5/5.
- `docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/`: README plus progress.md, plan-path, every
  task-*.md (briefs, dispatches, reports, reviews, re-reviews; 107 files) and shown-165/180-sha256.txt. Not copied:
  review-*.diff, *.log, the four search run directories (~340 MB), three bisect commit-message drafts, verify-180.ts.
  README says it is not findings, that decisions.md binds, and that the final whole-branch review is still to come and
  the record is refreshed after it.

## Seed orientation check

Measured on runs/17/final/h7-seed-bench.kicad_pcb (outline 0,0..165,108): J1 at (163.571, 46.351) rot -90 on F.Cu, pad 1
(Seed pin 1, USB end) at x 163.57, pad 20 at x 115.31; J2 at (115.311, 61.591) rot 90, pad 20 at the right edge. The
bench view shows the Seed outline at the right edge with the USB plug volume past it and the debug-cable volume at the
USB end. layout/seed.ts and seat.ts model the Seed chip side up. **The plan's wording and the board agree; no
disagreement to report.**

## Junction pad facts used in the notes (measured on runs/17/final)

- Left edge (x 2.27), rot 0, square pad on top, pads run down: J23 IN L, J24 IN R (T,S,TN), J35 EXP (T,R,S,RN),
  J25 OUT L, J26 OUT R. Value text at 270 (G345); the overlap of pin-name text with pads was not re-measured by me, it is
  stated as the brief gives it.
- Top edge (y 2.27), rot -90, square pad at the east end, pads run west: J27-J29 POS1-3, J33 FSW1.
- Bottom edge, same orientation: J30-J32 POS4-6, J34 FSW2, J36 MIDI OUT, J37 MIDI IN.
- J22 9V at (161.4, 20.86) rot -90: +9V square east, GND west.
- J20 USB links: pads 1 (USB_DM) and 2 side by side at y 84.70, 3 (USB_DP) and 4 at y 87.24: shunts go left to right.
- J8-J11 selectors: pad 1 square.

## Secret scan of the copied record

Grepped for email addresses, credential-bearing URLs, token prefixes (ghp_, github_pat_, sk-, xox, AKIA, AIza...),
password/secret/api-key/bearer/private-key keywords, URLs naming krt, long mixed-case strings, NUL/CR bytes. **No
hits** other than briefs instructing agents never to print the .tools/krt remote URL (instructions, no URL or
credential). Long mixed-case strings were three KiCad footprint names. Nothing redacted.

## Concerns

- The silkscreen-over-pad overlap on the five left-edge junctions is stated as the brief and G345 give it; I did not
  re-measure it. The notes tell the builder to read pads by place and name instead.
- Terminal words for the pot ("the end the wiper reaches when turned fully anticlockwise") avoid naming a lug number,
  because the PTV09A-6 lug numbering was not checked against its data sheet.
- The test reads runs/17/final directly; if a later approved layout replaces attempt 17, the test path changes with it.

Fix round 1
-----------

Review: task-12-review.md (I-1, I-2, I-3, m-1, m-5, m-6; m-2, m-3, m-4 parked, untouched).

- I-1: the test resolves the board from LAYOUT-APPROVAL.md's kicad-pcb row via readLayoutApproval
  (tools/pcb/layout-approval.ts), as approvedBoard in fab-export.ts does, and throws naming the record if the row is
  missing. New test: fab/MANIFEST.txt's board line names that same row's path.
- I-2: bring-up.ts no longer defaults. selectorRegion reads s.side through SELECTOR_SHUNT and throws on an unknown
  side; terminalWords keys words by an explicit JUNCTION_KIND table and a WORDS[kind][fit] table and throws on an
  unknown junction, fit or terminal; FIT_TITLE is replaced by fitTitle, which throws on an unknown fit. Each throw names
  the table to add to. New test exercises the three refusals.
- I-3: the notes explain a continuity check where it first appears, say both button parts have four legs in two
  internally joined pairs, and give the meter method (legs that beep unpressed are one pair; wire one leg from each;
  check it beeps only while pressed). No leg numbers stated: the bench wires these parts off-board, so no repository
  footprint fixes which physical legs pair. Table words for the button and footswitch are now "a leg on one side" /
  "a leg on the other side".
- m-1: a meter step for a pot's ends and wiper, with "seen from the shaft end" defined; the pot words in the tables say
  "seen from the shaft end"; unused jack lugs (and the DC jack's switch lug) stay unconnected.
- m-5: the overlap sentence now says docs/known-gaps.md G346 records it, from the measurement taken when the text
  angle was changed.
- m-6: the review-talk line is gone; the usb region is split into usb-rule (the two rule notes, matched by their
  opening words, each required to match exactly one note) and page-notes (the others), under their own lead-ins.

Checks: tests/circuits/h7-seed-bench-bring-up.test.ts 7 pass, 0 fail; typecheck clean; box-version guard clean.
