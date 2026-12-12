Task 12 review: bench wiring and bring-up notes, and the execution record
==========================================================================

Reviewer: independent task reviewer. Range 8d183e8d..bce8bced. Read in full: circuits/h7-seed-bench/bring-up.ts,
docs/h7-seed-bench/bring-up.md, tests/circuits/h7-seed-bench-bring-up.test.ts, the execution README and its file list,
the spec, LAYOUT-APPROVAL.md, fab/MANIFEST.txt, junctions.ts, off-board.ts, CONSTITUTION.md Principle 4. CLAUDE.md at
HEAD matches the working tree (`git diff --quiet HEAD -- CLAUDE.md`). Copied briefs, reports and reviews in the record
were not read, as instructed.

**Spec verdict: ✅ compliant.** Every item in the brief's notes list is present and, where I could check it, true.
**Quality verdict: approved with fixes.** Two Important findings (Q3's hard-coded board path; silent defaults in the
generator) and one Important wiring-notes gap (four-legged tact switches), plus Minors.

Counts: Critical 0, Important 3, Minor 6.

## What I checked, and how

- `bun test tests/circuits/h7-seed-bench-bring-up.test.ts`: 5 pass, 169 expects. Grep for ` as `, `any`, `ts-ignore`
  in both new .ts files: none (one false hit in a comment). Imports relative with `.ts`. bring-up.ts 208 lines, test
  142 lines.
- Box version: `git diff --stat 8d183e8d bce8bced -- circuits/h7-seed-prototype drafted/h7-seed-prototype
  docs/h7-seed-prototype circuits/h7-platform` is empty. The working tree's modified prototype .kicad_pro is not in
  the commit.
- Credential scan of `docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/`: token prefixes (ghp_,
  github_pat_, gho_, sk-, xox, AKIA, AIza), private-key headers, user:pass URLs, email addresses, and
  password/bearer/api-key/secret keywords. No hits.
- README: says "This is not findings. Do not cite it as evidence." and "`decisions.md` binds". 111 record files copied;
  the exclusions are stated with reasons.
- Board facts, measured by me on the approved board (the kicad-pcb row of LAYOUT-APPROVAL.md,
  runs/17/final/h7-seed-bench.kicad_pcb), with a scratch script that rotates pad offsets as the test does:
  - J1 at (163.571, 46.351) rot -90, F.Cu: pad 1 square at x 163.57 (1.43 mm from the 165 mm edge), pad 20 at
    x 115.31 (48.26 mm west). J2 rot 90, F.Cu, pad 1 at x 115.31, pad 20 at x 163.57, 15.24 mm below J1. "J1 upper,
    pins 1-20; J2 lower, 21-40" holds, with pin 21 opposite pin 20.
  - Left edge x 2.27, top to bottom: J23 (y 12.1), J24 (28.6), J35 (50.9), J25 (76.5), J26 (93.8); square pad (T) at
    the top of each, rest downward. J35 from the top T, R, S, RN; J24 T, S, TN. As stated.
  - Top edge y 2.27, left to right: J27 (82.2 east end), J28, J29, J33; bottom: J30, J31, J32, J34, J36, J37. Square
    pad at the east end; J27 from the east GND, NODE, VREF, BTN. As stated.
  - J22 at (161.4, 20.86): +9V square on the east, GND west. As stated.
  - J20: pad 1 square (136.10, 84.70) on `/USB_DM`, pad 2 east of it; pad 3 below pad 1 on `/USB_DP`, pad 4 east of
    pad 3. So a shunt along a row (1-2, 3-4) is the intended one and a shunt across rows (1-3) joins D- to D+. As stated.
  - MH1 (5,5) top left, MH2 (160,5) top right, MH3 (160,103) bottom right, MH4 (5,103) bottom left. As stated.
  - J8 pin 1 square; audio-in.ts:14 and audio-out.ts:14 say pin 1 is the Seed side, pin 2 the centre. As stated.
- Wiring tables against JUNCTIONS and OFF_BOARD: all sixteen headings in JUNCTIONS order (J22..J37). Spot-checked
  J22 (+9V to DC pin 2 sleeve, GND to pin 1 centre; off-board.ts:55-56 and CR-SEED-DC-JACK "pads 1 centre, 2 sleeve"),
  J24 (TN on IN_TIP_L), J27 both fits (pot ccw GND, wiper NODE, cw VREF; button 1 NODE, 2 BTN; GND and VREF not wired
  in the button fit, BTN not wired in the pot fit), J33 (1 SW, 2 GND), J35 (T R S RN), J37 (T, R only). All match.
- R_PU rule: spec ruling 3 ("fitted with a button only"); panel.ts CONTROL_FITS (`pot: []`, `button: [r_pu<n>]`),
  read by the generator, which refuses if the shape changes. Matches. Designators R83/R86/.../R98 and R_BTN
  R84/.../R99 come from DESIGNATORS.
- Seed orientation: spec ruling 7 and CR-BENCH-SEED-POSE (USB end toward the right edge, flush, debug header at the
  USB end on the chip side, reached from above). The notes say the same and the board agrees.
- USB rule: the notes' three steps match the parent spec's operating rule (parent design lines 281-291): links open or
  cable unplugged before any reset or bootloader entry and while the ROM or Daisy bootloader runs; joined only once the
  owner's firmware has set pins 36/37 up as the USB device. The plain-words reason ("more current through a Seed pin
  than it is rated for") is a faithful simplification of parent lines 267-279 (>20 mA past absolute maximum). Spec
  ruling 4 carries the rule over unchanged.
- Size and price break: the generated `size` region equals MANIFEST.txt's two lines (`size: 165 x 108 mm ...`,
  `100 x 100 mm price break: exceeds by 65 x 8`), and `fabManifestLine` refuses zero or several matches.
- Owner words: the notes quote none. The one quotation is the plan's ("chip side up, USB end at the right edge"),
  attributed to the plan.

## Question 2: could the test fail on drift?

- **A table row or a net drifting in the model: yes.** Test 1 re-derives (pad, net, terminal name) from JUNCTIONS and
  OFF_BOARD without the generator and compares row by row, in pad order, per fit, and the heading list; test 2 compares
  every generated region with the generator's output now. A changed net, pad order, wiring or fit fails both.
- **The price line drifting: yes.** A new MANIFEST.txt fails test 2 (`size` region) and test 3.
- **Not caught** (see Minor m-2): the terminal *words* are checked only against the generator, so an error inside the
  word tables (say, POT's clockwise and anticlockwise swapped, or DC_JACK's 1 and 2 swapped) is invisible to every
  test; and the prose's board facts beyond square-pad order and J1's position (edge lists, J20's row direction, J22,
  mounting-hole corners, "both sockets on the top face" while only J1's layer is checked) are not tested.

## Question 3: should the test read the board path from LAYOUT-APPROVAL.md?

Yes. See Important I-1.

## Question 4: can anything here settle the PTV09A-6 lug numbering?

**Nothing in the repository can.** docs/h7-seed-prototype/decisions.md CR-SEED-POT-PTV09 (around line 3010) says so
directly: "DS p. 1 does not say from which face its layout is drawn, so which end is pin 1 is not on record. The
footprint numbers the pins as KiCad's library does" (circuits/h7-seed-prototype/footprints.pretty/
Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod, pads 1, 2, 3 positioned as KiCad's PTV09A-1). The model's
`ccw: "1", wiper: "2", cw: "3"` (circuits/h7-platform/pedal-parts.ts:177, POTENTIOMETER_PIN_NUMBERS) is that same
controller ruling, not evidence. docs/h7-seed-prototype/bring-up.md section 4.1 makes it a meter check on the first
pot. Only Bourns or a fitted part settles it. Describing the pot terminals by direction is therefore the right call
on the bench, where no footprint fixes the lugs; what is missing is how the builder finds that end (Minor m-1).

## Findings

### Important

**I-1. The test checks a hard-coded board, not the approved one.**
tests/circuits/h7-seed-bench-bring-up.test.ts:21 (`APPROVED_PCB = .../runs/17/final/h7-seed-bench.kicad_pcb`).
exportFab resolves the board from LAYOUT-APPROVAL.md's `kicad-pcb` row (tools/pcb/fab-export.ts:82-91, via
`readLayoutApproval` in tools/pcb/layout-approval.ts). If a later verdict replaces attempt 17, the fab package and
MANIFEST.txt follow the new board, so the generated `size` region updates and test 2 passes on regeneration, while
tests 4 and 5 keep verifying the orientation and pad-order prose against a board that is no longer approved: a check
on the wrong artifact that reads as a pass. Fix: resolve the path from the `kicad-pcb` row as exportFab does (and,
ideally, assert MANIFEST.txt's `board:` line names the same file). The prose's own "runs/17" and "attempt 17" mentions
(bring-up.md:8, :40, :55) then go stale loudly rather than silently, which is the point.

**I-2. Three silent defaults in the generator (CONSTITUTION Principle 4; brief constraint "No fallbacks").**
- circuits/h7-seed-bench/bring-up.ts:142: `selectorRegion` iterates `MANIFEST.selectors["seed-default"]` but never
  reads `s.side`; every row says "pins 1 and 2 (pin 1 is the Seed side ...)". The type allows `"codec"`
  (circuits/h7-seed-prototype/population.ts:60). A side change would leave the table claiming the Seed side, and
  test 2 would pass, because it compares the doc to this same output. Refuse anything but `"seed"`, or derive the pin
  pair from the side.
- bring-up.ts:50: any fit at a `panel_jn_pos*` junction other than `"pot"` silently gets BUTTON's words; bring-up.ts:52:
  any junction not matched above gets JACK's words. A new kind falls through to another kind's vocabulary and is caught
  only if its pin names happen to miss. Key the words by an explicit (junction kind, fit) and refuse an unknown one.
- bring-up.ts:101-102: `FIT_TITLE[fit]` is undefined for an unknown fit, and the template prints a heading starting
  "undefined (". Refuse an unknown fit.
Each is hypothetical with today's model, but each is the shape Principle 4 forbids: a lesser output with nothing said.

**I-3. The button and footswitch rows do not tell the builder which legs to use.**
docs/h7-seed-bench/bring-up.md:86-87 ("A push button's two contacts are interchangeable") and the tables' "`1`: one
contact / `2`: the other contact" (e.g. :156-158, :266-267). Both parts have four legs: TC-6610-17-100G "4 x 1.0 mm
holes" (circuits/h7-seed-prototype/parts.ts:155) and the B3F-1000 (footprint `SW_TH_Tactile_Omron_B3F-100x`,
parts.ts:93). On the box board the footprint chose the legs; wired off-board, the owner chooses them, and two legs of
an internally joined pair read as a button held down permanently. For a non-engineer owner the notes should say the
part has four legs joined in pairs and give a meter check (continuity only while pressed) before soldering. I have not
read either datasheet, so I do not state which legs pair; the check avoids needing to.

### Minor

**m-1. No way given to find the pot's ends, the jack's lugs, or which lugs to leave free.** bring-up.md:146-148 and
bring-up.ts:39-43. "The end the wiper reaches when turned fully anticlockwise" is a correct definition but not a
procedure, and omits "seen from the shaft end", which the prototype's section 4.1 states. The bench notes point at the
prototype notes for the adapter, unpowered, first-power, relay, audio and MIDI checks (bring-up.md:13-15), not 4.1.
Add a one-line meter step. Likewise nothing says the jacks' unused lugs (R, RN, SN on the audio jacks; the DC jack's
pin 3 switch) stay unconnected, though off-board.ts:8 makes that the rule.

**m-2. The word tables are tested only against themselves.** tests/circuits/h7-seed-bench-bring-up.test.ts:70 strips
the words (`to.split(":")[0]`) and test 2 compares against the generator, so POT/DC_JACK/JACK word maps
(bring-up.ts:35-45) are never checked against their sources (POTENTIOMETER_PIN_NUMBERS's ccw/cw, CR-SEED-DC-JACK's
"1 centre, 2 sleeve"). A swap there would ship. A small assertion per map against the source constant would close it.

**m-3. Prose board facts beyond the two tested ones are untested.** bring-up.md:56 says "both sockets are on the top
face" but the test checks J1's layer only (test:139). The edge lists (:72-82), J20's row direction (:357-358, a
safety statement) and the mounting-hole corners (:40-41) are true on the board today (measured above) but no test
re-reads them; with I-1 fixed they would still not follow a new board.

**m-4. Typed figures in prose and table headers.** bring-up.ts:124 types "10.0 kOhm" in the pull-up header and
bring-up.md:311, :315 type 10.0 kOhm and 1.00 kOhm; bring-up.md:8 and :38 type 165 mm / 165 x 108. The fab size is
generated, but these repeat it or other model values by hand. CLAUDE.md: "A FIGURE IN PROSE IS A TRANSCRIPTION WITH A
DATE ON IT." Read the values from the model in the generated region, or drop them from the prose.

**m-5. "This overlap was measured" overstates what this task did.** bring-up.md:74-75. The implementer's report says
the silkscreen-over-pad overlap was not re-measured, and G346 records it as known in the shown layout with DRC
reporting it as a warning. Say "G346 records it" rather than "was measured".

**m-6. Process talk and wording in a builder's document.** bring-up.md:57 ("The plan's wording ... and the board
agree") is review talk, and an unwrapped long line, as is :74. bring-up.md:361-362 says the drawn pages' notes "say the
same, word for word", but the `usb` region (:365-368) also carries the USB_EN_N and no-ESD notes, which are not the
rule; "the notes the drawn pages carry, the rule among them" would be accurate. The region name `usb`
(bring-up.ts:161) has the same mismatch.

## Not findings

- Test-file `??` defaults (test:57, :62, :70, :109) resolve to values that fail the assertion; acceptable in test code.
- `padAt`'s `?? "0"` for a missing rotation is KiCad's own default for `(at x y)`.
- The record's exclusions (diffs, logs, ~340 MB of search runs) are stated with reasons and regenerate.
