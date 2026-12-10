Task 9b report: the h7-pedal controls_a, controls_b and expr_ref pages

RENDERS FIRST (150 dpi PNG, white background, 1650x1275)
- controls_a: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9b/final/controls_a-white.png
- controls_b: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9b/final/controls_b-white.png
- expr_ref: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9b/final/expr_ref-white.png
- Committed SVGs: drafted/h7-platform/h7-pedal/controls_a.svg, controls_b.svg, expr_ref.svg

All three pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS (concern 1 is a drafted ruling the controller must adopt or reject)

COMMITS (pushed; no AI attribution)
- 9cd04ce h7 pedal: the controls_a page (Task 9b)
- 56f23df h7 pedal: the controls_b page (Task 9b)
- f71f61e h7 pedal: the expr_ref page, and a PWR_FLAG partner for ERC allowances (Task 9b)
The controller's dfa742b (owner verdicts on nine pages) sits between them; its RECORD.md lines were
not touched (my RECORD.md diff after it is insertions plus the two controls rows named below).

PAGES
| page | sha256 | model | ports wrong | /<block>/ under one-block root | crossings (draft) |
| --- | --- | --- | --- | --- | --- |
| controls_a | 0e01516c5059915c4bc1b9b22d711689c7f5311af0c78d22bbc7cda3fbdd5888 | 0/0/0/0 | 0 of 6 | 0 errors, 0 warnings | 1 (3) |
| controls_b | cd3f1a0869064b31cd5d9302e188614e4fb6f58e74481c8c2ae342644f0da9db | 0/0/0/0 | 0 of 6 | 0 errors, 0 warnings | 1 (3) |
| expr_ref | f85af0345995f4a4b162ecbe287849ebbcbbdaa6eea9b06f229dab14b011539c | 0/0/0/0 | 0 of 5 | 1 error EXCUSED (CR-PEDAL-LM66100-ST-ERC), 0 warnings | 4 (5) |
All fit US Letter; 0 orphan junctions, 0 tees without a dot, 0 collinear pairs, 0 multi-stroke groups;
symbols and pins unchanged from the drafts. Full before/after tables, field tables and observations
are in RECORD.md, one section per page.

CONTROLS PAGES
- One shared plan, drafted/h7-platform/h7-pedal/repair/tools/controls_page.py (placement, fields,
  note, wiring); each block's layout.py/02-wire.py names only its parts (avoids the copy drift the 7a
  review flagged).
- Three positions stacked, each read west to east (pot wiper -> node row -> R_POS -> POSn label east),
  position 2 mirrored top to bottom; VREF_A bus west, 3V3_D bus east, GND rows joined east.
- One crossing on each, recorded as forced: three positions each joined to three one-label rails is
  K3,3 (no plane drawing).
- Page note, as required: "Each control position is fitted per effect with a pot or a button: exactly
  one fit is placed per position." plus the rulings/open row and each position's pot fit, button fit
  and always-fitted parts by designator (ids per VARIANT_POSITIONS).
- Observation, undiagnosed: the sheet ALONE reports pin_not_connected on 5 of 6 hierarchical labels;
  the third position's POS label is never reported (both pages, repeatable). Under the one-block root
  all is 0/0.

EXPR_REF
- Bands from J4 (mirrored top to bottom): tip chain top, plug detect middle, ring + blocking network
  bottom read east to west (U12 and Q6 mirrored left to right); VREF_A and GND verticals east of the
  labels; HW_REV divider east of those.
- Four crossings, each with its cause in RECORD.md: C46's GND lead across the + input row; follower
  feedback across VSS; R42 (VOUT to CE) across U12's GND lead; tip-band GND across the VREF_A vertical.
- J4 and Q6 are extends symbols, embedded as the parent flattened (no footprint/datasheet); field
  table recorded. U13's project symbol draws VDD/VSS names over VIN+/VIN- (symbol geometry, not
  changed). Open row EXPR-JACK-CONTACT-MAP noted.

TABLE AND SHARED-TOOL CHANGES (all in the expr_ref commit)
1. pwr-flag-homes.ts: VREF_A homed on the ROOT (expr_ref reported power_pin_not_driven on U12 VIN;
   survey script over h7Pedal(): J2 pin 1 passive, U12 VIN and U13 VDD power_in, rest passive, no
   power output). Effect on earlier pages, bytes unchanged: interface's `/` 64 -> 62 warnings;
   controls_a/b `/` 4 -> 3 errors (label_dangling); their RECORD rows were written with the new table.
2. ERC allowance with a PWR_FLAG partner (new; ruling CR-PEDAL-LM66100-ST-ERC drafted and appended to
   decisions.md after the last CR-PEDAL entry, hunk at line 2225, labelled Controller ruling (the
   owner may override), "awaiting the controller"). U12 ST is open_collector by SLVSEZ8A/PIN-MATCH and
   tied to GND by analog.md:314; GND's PWR_FLAG makes KiCad report pin_to_pin. The existing allowance
   schema needs two block pins, so: erc_match.py reads "Symbol #PWR<n> Pin 1 [Power output" as
   ("PWR_FLAG","1"); erc-allowances.ts holds such a partner to pin 1 and a declared flag home for the
   net (checkErcAllowances now takes the flag homes); kicad-pro.ts REFUSES a PWR_FLAG partner (the
   .kicad_pro exclusion needs the root flag's uuid; left for the pedal root task). Pedal erc-control.sh
   controls 7-10 added and pass (verifies with; fails without on that pair; pin 4 and flag pin 2
   refused). Module allowance, replay and controls unchanged.
3. text_edits.py reads a mirror in copperhead's own-line form as well as akcli's. copperhead drafted J4
   and Q6 already mirrored as the layout wants, so akcli left the own-line form and the tool refused J4.
   No committed pedal/module sheet had that form before (counted). New test
   tests/draught/text-edits-mirror-forms.test.ts (reproduces expr_ref's bytes; control: deleting J4's
   mirror line makes the tool refuse).

REPLAY
- replay.sh: REPAIRED + controls_a, controls_b, expr_ref, three repair_block calls; REPLAY.md end rows
  and prose. Replayed into a new empty directory after each page; last one (scratchpad/t9b/replay-er):
  exit 0, "every sha256 reached", 12 pages byte-identical (the nine earlier ones included).

CHECKS (closing run, scratchpad/t9b/final-checks.log)
- verify.sh exit 0 on all twelve pedal pages; each block sheet 0 errors 0 warnings except expr_ref's
  one excused error.
- typecheck clean; port verify 17 PASS 0 FAIL; carrier c9355a88... unchanged; module replay exit 0, 14
  byte-identical; module verify-root "every check passed"; module and pedal erc-control "every control came out as stated".
- bun test: 3318 pass, 1 fail, the pre-existing tests/stripboard/temp-scratch.test.ts flagging only
  schgen-trial/comparator-controls.test.ts.

CLAUDE.md drift: not diffed against HEAD in full; no instruction I relied on disagreed with the file.
FETCHES: none (every part, value and pin from the Task 8 model; pin tables already cite SLVSEZ8A).

CONCERNS
1. expr_ref is not "0 ERC errors": it has one error excused by a declared allowance under a ruling I
   drafted (CR-PEDAL-LM66100-ST-ERC). The controller must adopt or reject it; alternatives are listed
   in the ruling (retype ST, or leave ST open, both changes to a ruled reading). The shared-tool change
   for a PWR_FLAG partner goes with it; kicad-pro.ts refuses it until the pedal root task teaches it the
   root flag's uuid.
2. Three shared-tool changes beyond the brief (erc_match.py, erc-allowances.ts, kicad-pro.ts,
   text_edits.py), each checked against the module replay/controls and every pedal page's replay.
3. Sheet-alone ERC omits the third control position's label (undiagnosed, harmless under the root).
4. expr_ref observations a reviewer may ask about: U13 project symbol's overlapping pin names; C46
   drawn beside U13 at the cost of one crossing rather than on the east verticals.
5. Pre-existing, not mine: tests/stripboard/temp-scratch.test.ts; make check at boards/pt2399-core
   (not run).


FIX ROUND 1 (review: task-9b-review.md, I1 and M1-M3)

STATUS: DONE. Commit 260703d, pushed (no AI attribution). No sheet changed.

- I1 (controller ruling, the owner may override):
  - FLAG_ITEM in draughting/pages/erc_match.py is now `^Symbol #(?:PWR|FLG)\d+ Pin 1 \[Power output[,\]]`. It matches:
    - #PWR<n>, the reference akcli writes (a one-block root's stub flags);
    - #FLG<n>, the reference root_flag_refs.py renames a board root's flags to.
  - The comments in erc_match.py and erc-allowances.ts now state exactly which references are matched.
  - New test tests/draught/erc-match-flag.test.ts runs the real matcher on synthetic violations:
    - #PWR01 pin 1 and #FLG01 pin 1 (Power output) match;
    - #PWR01 pin 2, a #PWR02 Power input pin, and the prefix #U01 do not.
    - The #FLG01 case would fail on the previous pattern.
  - decisions.md, CR-PEDAL-LM66100-ST-ERC, "Not settled here" was edited in place (git diff: @@ -2233 +2233 @@, one line, no line moved). It now says the pedal root still needs the flag's .kicad_pro uuid, and only that.
- M1: the expr_ref RECORD.md bullet now reads "adopted by the controller, 2026-11-13 (commit 00a1bcc)".
  - The tables bullet also says the matcher reads #FLG<n>.
  - The nine REVIEWED pages' lines are untouched.
- M2: new test tests/draught/erc-allowances-flag-home.test.ts.
  - The pedal's committed allowance passes checkErcAllowances with the committed FlagHomes.
  - It is refused when GND is removed from the homes, with "net GND has no declared PWR_FLAG home in pwr-flag-homes.ts, so no flag on it can be the PWR_FLAG partner".
- M3: CLAUDE.md drift was checked mechanically with scratchpad/t9b/claude_drift.py, which compares 14 passages the work relied on with `git show HEAD:CLAUDE.md` as exact text after collapsing whitespace.
  - All 14 were FOUND, and a control passage not in the file came back MISSING.
  - The first run reported one passage missing ("canonical on drawings"). The cause was my transcription without the file's bold and backtick markup; with the markup it is FOUND. No drift.
  - CLAUDE.md was last changed 2026-11-01.

CHECKS
- Pedal replay into a new empty directory (scratchpad/t9b/replay-fix1): exit 0, "every sha256 reached", 12 pages byte-identical.
- verify.sh exits 0 on all 12 pedal pages:
  - every block sheet is at 0 errors and 0 warnings, except expr_ref's one error, which the allowance excuses;
  - every page has 0 ports on the wrong net.
- Module: replay exit 0 with 14 byte-identical; verify-root "every check passed"; erc-control passes.
- Pedal erc-control passes (controls 1-10).
- Typecheck clean.
- Port verify: 17 PASS, 0 FAIL.
- Carrier c9355a88... unchanged.
- bun test: 3321 pass, 1 fail. The failure is the pre-existing temp-scratch test, flagging only schgen-trial/comparator-controls.test.ts.

CONCERNS
- kicad-pro.ts still refuses a PWR_FLAG partner. The pedal root task must teach it to read the root flag's uuid, as the ruling now states.
- M4 (the sheet-alone ERC omitting the third control position's label) remains undiagnosed.
