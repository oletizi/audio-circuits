Final whole-branch review: h7 Seed stack plan 1 (model and bus), 108fa094..8739f92c
=====================================================================================

Reviewer: final whole-branch reviewer (read-only; no file in the repository changed; no subagent dispatched).
Method: superpowers requesting-code-review/code-reviewer.md, under constraints.md. Reviewed in passes: sources
(stack, panel-parts, ownership, crossing-nets, bus-rules, bus, boards, render, descriptions), then every test file,
then decisions.md, FORK.md and G349 against the code, then the ledger.

Checks run (each could have failed):

- `bun run typecheck`: clean.
- `bun test --timeout 120000 tests/circuits/h7-seed-stack tests/stack`: 68 pass, 0 fail, 9 files. The full suite was
  not run (the brief allows targeted runs only).
- Guard `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype
  drafted/h7-seed-prototype`: exit 0.
- `shasum -a 256` of the committed pinout.png: c638fd5a779c7a0d2edc68b09e414d6c236d3eeedfd508b78de929f2a97ce89d, and of
  pinout.svg: 428ede28...0fd. Both equal G349. `git diff --stat 2dd93aff HEAD` touches only docs/known-gaps.md, so the
  bus.ts that G349 binds is the bus.ts at HEAD.
- grep over the added TypeScript for `as` casts, `any` and `@ts-ignore`: none (the only `as` hits are import aliases).
- Line counts: largest new file 295 lines (panel-parts.ts).
- A probe script (scratchpad, not in the repository) that reads BUS_PINS, NET_CLASSES and busPinPlacement and lists
  (a) ribbon adjacency (conductor k beside k-1 and k+1 within one header part), (b) the header neighbours of V_COIL,
  V_LED and V_MIDI, (c) audio pins with a supply neighbour. Its output is quoted under I-1 and I-2.

Strengths
---------

- The stack reads the bench circuit and copies none of it: `h7SeedStack` is `benchRig` less junctions with form-only
  substitutions (stack.ts:31-33), and a test fails if any stack file calls `circuit()` or `include(`
  (h7-seed-stack.test.ts:57-67). The canonical-equality test compares against the bench rig filtered on the canonical
  list, independent of `withoutJunctions` (h7-seed-stack.test.ts:42-47), so it is not the tautology the plan first asked for.
- bus.ts is the one source of the pinout: boards.ts builds every header from `BUS_PINS` through `busPinPlacement`
  (boards.ts:34-44, 71), the extender likewise (boards.ts:86-94), the render reads only bus.ts and descriptions.ts
  (render.ts:14-16), and the render test holds the committed SVG to the render (pinout-render.test.ts:43-47), so a
  bus.ts change that is not re-rendered fails the suite.
- The generic tools (`tools/stack/`) know nothing of this circuit and each rule has its own negative control on a
  hand-built pinout (bus-rules.test.ts:56-126). Review issue 41's three controls run on the real bus
  (h7-seed-stack-bus.test.ts:26-31) and first assert the net is present, so they cannot pass vacuously.
- The non-vacuity guards that the per-task reviews asked for are in place: junction ids are asserted present in the
  rig before absent in the stack (h7-seed-stack.test.ts:36-37); the panel-parts footprint test counts the parts it
  saw (panel-parts.test.ts:133); the ownership tests assert a non-empty set before looping.
- Refusals name what is missing and where to fix it throughout (bus.ts:92-97, 166-172; panel-parts.ts:209-215;
  ownership.ts:42-45; render.ts:48-65).
- decisions.md records every substitution with page citations and its difference from the pedal's part, and records
  each Task 5 and Task 6 ruling (the ESQ per-pin current as Open, VREF_A's figure, the two-part header, the PinSocket
  footprint stand-in, the single-pin port set, now pinned by a test).

Issues
------

Critical

None.

Important

I-1. The bus extender, as the spec describes it, breaks the spec's own pinout rules; the rules model only the board header.

- Where: tools/stack/bus-rules.ts:48-52 (`neighbourPins`: n-2, n+2 and the pair across) and circuits/h7-seed-stack/bus.ts:50-90
  (`COLUMNS`), against spec docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md:105-106 ("a bus extender (a
  short ribbon with the bus connector at each end)") and spec lines 125-128 (USB D+/D- as a pair beside ground; every
  audio line has a ground pin beside it). The ledger's Task 6 ruling also calls it a ribbon ("a ribbon carries every
  conductor").
- What is wrong: on a flat ribbon from a two-row header, conductor k lies beside k-1 and k+1, not k-2 and k+2. The
  pinout was laid out, checked and approved under header adjacency only. Nothing in the branch states what adjacency the
  extender has, and decisions.md is silent on it.
- Evidence (the probe, reading bus.ts as committed): under ribbon adjacency, 9 of the 13 audio conductors have no ground
  conductor beside them (pins 1, 5, 7, 11, 13, 17, 19, 23, 25; for example pin 13 SEED_AUDIO_OUT_L lies between 12
  VREF_A and 14 POS1). The two USB pairs interleave: 28 USB_DP, 29 io_USB_C_DP, 30 USB_DM, 31 io_USB_C_DM, so neither
  pair is on adjacent conductors. No audio conductor is beside a switching conductor on the ribbon. The same probe under
  header adjacency reproduces the test's pass, so the probe reads the file correctly.
- Why it matters: the extender exists so a board can be probed on the bench while the stack runs (spec, approach A),
  which is exactly when the owner measures audio. Over a short ribbon the coupling may well be small; that is a
  measurement nobody has planned, and the spec's rule is not met for the one part of the bus that is a cable.
- What would settle it: a recorded decision on the extender's form before the plan that builds it, with one of:
  (a) the extender is a rigid board (header at each end, traces with ground between), which keeps the pinout and needs
  no owner change unless the owner holds "ribbon" as his word (spec line 105 is the controller's description of approach
  A; the owner picked A); (b) the extender stays a ribbon and the rules gain a ribbon-adjacency mode. Option (b) moves
  pins in bus.ts, which CHANGES THE OWNER-APPROVED DRAWING (G349, sha256 c638fd5a...): the drawing would be re-rendered
  and his verdict asked again. (c) A ribbon accepted as is, with its cost recorded and a crosstalk measurement planned on
  the first stack. At minimum before merge: an Open entry in CR-STACK-BUS naming the gap and the three options, so the
  next plan does not inherit it silently. Whether to put the choice to the owner is the controller's call; it is his only
  if (a) is taken to depart from the word "ribbon".

I-2. V_COIL, V_LED and V_MIDI carry switched current but are classed supply, so the "audio kept apart from switching" rule
does not guard them.

- Where: circuits/h7-seed-stack/bus.ts:129 (all three in the supply class); tools/stack/bus-rules.ts:105-113 (the
  audio-beside-switching rule looks only at class `switching`).
- What is wrong: the bench's bypass block feeds both relay coils from V_COIL and switches them low side, and returns
  each coil's flyback clamp (1N4148 into a 1N5242B Zener) to V_COIL (circuits/h7-seed-bench/blocks/bypass.ts:14, 21);
  V_MIDI is the source of the MIDI output PFET q_midi and the supply of the MIDI buffer and receiver
  (blocks/io.ts:131-156); V_LED feeds the two LEDs, which MOSFETs switch. The spec names relay drives, LEDs and MIDI as
  the switching lines to keep from audio. These rails carry those loops' switched current.
- Evidence: the probe shows the current pinout complies by placement, not by rule: V_LED (pins 63, 64) is beside SPARE4,
  SPARE5 and V_MIDI; V_MIDI (65, 66) beside V_LED and 3V3_PU; V_COIL (69, 70) beside 3V3_PU and VIN_MOD; no audio pin
  is near any of them. Meanwhile the probe lists eight audio-beside-supply pairs (for example pin 1 bypass_IN_TIP_L
  beside 2 VA_PROTO; pin 11 SEED_AUDIO_IN_L beside 12 VREF_A) that the rules accept, correctly, because VA_PROTO and
  VREF_A are quiet. A reshuffle that swapped VA_PROTO for V_COIL would pass every check.
- Must it be fixed before merge: yes. It is small, and the property it guards is one the owner has just approved by
  eye, a reader who cannot be expected to check it. Any later pin move (the layout plan is the likely one) needs a new
  verdict, but the rules are what that pin move is checked against.
- How, without changing the drawing: do NOT reclassify the three in `NET_CLASSES`, because render.ts colours each pin by
  its class (render.ts:80) and the key lists the classes (render.ts:111-133): a reclassification changes the SVG and PNG
  bytes and voids G349. Instead export a separate set from bus.ts (the switched-current supplies, each with the reason)
  and assert in tests/circuits/h7-seed-stack-bus.test.ts that no pin of those nets is a header neighbour of an audio pin,
  with a negative control that swaps one of them onto pin 2 and is caught. The current placement passes such a check
  unchanged (probe output above), so bus.ts placement, the SVG and the approved PNG stay as they are. Whether
  power_VIN_JACK (the 3.3 V converter's input current) and VIN_MOD belong in the same set is a judgement for the
  implementer; they are also far from audio today (pins 71-74).

I-3. The plan's execution record is not committed, and three parked observations exist only in the gitignored ledger.

- Where: .superpowers/ is gitignored (`git check-ignore -v` names .gitignore:47). No
  docs/superpowers/plans/2026-12-12-h7-seed-stack-1-model-and-bus-execution/ exists, while the bench plan's does
  (docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/, with README, RULINGS, reviews).
- What is wrong: CLAUDE.md requires a plan's record (rulings and reviews) committed beside the plan; this ledger holds
  about fifteen rulings, the per-task reviews and this review. Separately, three observations live only in the ledger:
  (1) SEED_AUDIO_IN_L (pin 11) beside SEED_AUDIO_OUT_L (pin 13), and SEED_AUDIO_OUT_R (pin 17) beside FX_OUT_R
  (pin 19): an output beside an input of the same channel, to look at in the first noise measurement; (2) the Task 6
  ruling that the extender passes reserved positions through (it is in a boards.ts:81-85 comment, not in decisions.md,
  and it bears on I-1); (3) the warning that "no board restates the pinout" becomes checkable only when the rig reads
  bus.ts.
- What would settle it: commit the execution directory (README saying it is not findings; the ledger; the reviews;
  this file), and add (1) to CR-STACK-BUS's Open section and (2) to the Task 6 section of decisions.md. (3) is carried
  by the rig plan.

Minor

M-1. bus.ts:9 states that `NET_CLASSES` is "read from the parts on the net (`crossingNets` over `h7SeedStack`)". It is a
hand-written table (bus.ts:127-143). A comment that presents a judgement as a derivation is the stale-cause failure
CLAUDE.md warns of, and the classes are the input the rules judge by. Evidence: read the two lines. Settle: reword to
"each bus net's class, chosen by hand; the non-obvious calls are reasoned in CR-STACK-BUS". Fix before merge (one line,
no drawing change).

M-2. Figures in test names, against the plan's constraint: tests/circuits/h7-seed-stack-crossing.test.ts:12 ("GND
crosses all seven boards") and tests/circuits/h7-seed-stack-boards.test.ts:94 ("it has two parts at each end"). The
second is a figure that decisions.md:260-263 already expects may change (a single part if Samtec's sheet allows more than
36 per row). Evidence: the grep of test names for digits and number words. Settle: "GND crosses every board", "it has
the header's parts at each end". May wait, but it is a rename.

M-3. docs/h7-seed-stack/decisions.md:15-16 cites "`make pcb-model-check`" as the check that would catch a stack change
made in the bench model. The target lives in drafted/h7-seed-bench/h7-seed-bench/Makefile (make/pcb.mk) and is not in
the top-level `make check` (Makefile:37); the suite's tests/circuits/h7-seed-bench-board.test.ts reads the same partition.
Settle: cite `make -C drafted/h7-seed-bench/h7-seed-bench pcb-model-check` and the test. May wait.

M-4. tests/circuits/h7-seed-stack-pinout-render.test.ts:43-47 holds the SVG to the render but checks only the PNG's
magic bytes. Nothing ties the committed PNG to the SVG or to G349's sha256, so a re-render under another ImageMagick
version changes the PNG bytes and G349 silently stops holding, with nothing saying so. A check that reports whether the
committed PNG is the one G349 approved would not advance any status (EVALUATING-DRAWINGS.md section 5), only expose a
stale one. May wait for the next drawing task.

M-5. circuits/h7-seed-stack/footprints.ts:167 `half[0] ?? 0, half[1] ?? 0`: a fallback on values that are always
defined (the tuple is built on the line above). Dead, so harmless; the repository forbids fallbacks. Ledger-deferred; may
wait until the file is next touched.

Recommendations
---------------

- Fix I-2, I-3 and M-1 before offering the branch for merge; record I-1 as an Open entry before merge and settle its form
  before the plan that builds the extender.
- None of the fixes asked for before merge moves a pin in bus.ts. Only I-1's option (b) would, and that option changes
  the owner-approved drawing.

Triage of every ledger decision and parked finding
--------------------------------------------------

Rulings (each checked for a durable record):

- Pre-flight ruling, T4 count line: applied: the count is asserted in a test body (crossing.test.ts:29) and the name
  carries no figure. No action.
- Pre-flight ruling, guard base 1d87b315: guard re-run, exit 0. No action.
- Task 1 ruling (I-2, canonical filter instead of `withoutJunctions`): applied (h7-seed-stack.test.ts:42-47,
  panel-parts.test.ts:92-97). No action.
- Task 2 ruling (concern 2, DC jack): recorded, decisions.md:88-91. No action.
- Task 2 ruling (concern 3, USB-C bulkhead): recorded, decisions.md:106-137. No action.
- Task 2 ruling (PTV09 footprint copied byte for byte): recorded, decisions.md:172-176; held by a hash test. No action.
- Task 5 rulings, concerns 1-4 (VREF_A figure, VIN_MOD/VIN_JACK/GND by the 1N5819 rating, 3.5 A per pin from ESW/TSW,
  two header parts): recorded, decisions.md:218-233, 260-263. No action; the per-pin figure stays Open for layout.
- Task 5 concerns 5-6 (class calls, USB pairs by suffix): recorded, decisions.md:235-254; the suffix convention is
  pinned by bus.test.ts:37-40. No action.
- Task 6 ruling (two connector components per header): recorded, decisions.md:265-268. No action.
- Task 6 concern 2 (single-pin nets): recorded, decisions.md:273-276, pinned by boards.test.ts:116-127. No action.
- Task 6 ruling (concern 3, extender spares pass through): only in a boards.ts comment and the ledger. Record in
  decisions.md before merge (I-3); it bears on I-1.

Deferred minors, warnings and items deferred to later plans:

- Task 1, JUNCTION_ONLY_NETS exported from a test file with no consumer: may wait (harmless; drop the export when next
  touched).
- Task 2, deferred to the controls-board layout plan: parts at different depths behind the panel. Recorded as OPEN,
  decisions.md:190-198. Waits for that plan.
- Task 2, noted: MB2011 at-rest terminal unused and orderability unchecked, ACJS-MV-5 SN unused, footprints drawn from
  catalogue drawings. All three recorded (decisions.md:148-154, 54-60, 40-42). Wait for the first-board meter check and
  the layout plan.
- Task 2, CC1/CC2 through the bulkhead lead: recorded (decisions.md:126-134, PANEL_FEEDTHROUGHS.wiring). Waits for the
  first board.
- Task 2 minors: data-sheet sha256 and Neutrik date stamp do not reproduce (already stated in decisions.md:66-67, 116):
  may wait; footprints.ts tidy-ups (the dead `?? 0`, M-5; the string patch in `rect`): may wait; per-assertion RED not
  shown: process, no action.
- Task 2, deferred to the controls-board layout plan: MECHANICAL_PADS lacks the stack's PTV09 fpid. Recorded,
  decisions.md:177-179. Waits for that plan, which runs the board check that needs it.
- Task 3 minors (test-pad test re-implements the prefix rule; unreachable throw at ownership.ts:47-48 with a weak
  message; PANEL_FEEDTHROUGHS[0] only; "exactly one board" checks membership only, true by construction since `boardOf`
  is a function; RED by moving the file): all may wait.
- Task 4 minors (stack rebuilt per call; example-nets test name lacks the issue-41 pointer; port-only nets ignored): may
  wait. The last matches the brief: the whole stack has no outside to cross to.
- Task 5, V_COIL / V_LED / V_MIDI classed supply carry switched current: FIX BEFORE MERGE, drawing-neutral, as I-2
  describes. The controller's flag is right.
- Task 5, bus.ts header comment says classes are read from parts: FIX BEFORE MERGE (M-1, one line).
- Task 5, SEED_AUDIO_IN_L beside SEED_AUDIO_OUT_L and SEED_AUDIO_OUT_R beside FX_OUT_R: record in CR-STACK-BUS Open before
  merge (I-3); the measurement waits for the first stack. Not a rule breach (audio beside audio is allowed); at header
  pitch and the low source impedances of those nets the coupling is expected small, which is what the measurement settles.
- Task 5, non-integer pin message ("outside the header" for a non-integer): may wait.
- Task 5 warning, "no board restates the pinout" checkable only once boards read bus.ts: the boards and the extender now
  read it by construction (boards.ts:17, 71, 88) and the render does too. The rig is the remaining reader; waits for the
  rig plan, which should add a test that the rig's pin map comes from bus.ts.
- Task 6 minors (header found by id regex; pin-for-pin on the first fit only, the header being fit-independent;
  `BUS_PINS[pin - 1]` assumes order, true by construction at bus.ts:99-102): may wait.
- Task 7 minors (indent in keySvg at render.ts:113; CLASS_ORDER not checked exhaustive): may wait. Both are
  drawing-neutral to fix; an exhaustiveness check would not change the bytes.

Declined to judge
-----------------

- Whether the pinout verdict should also be entered in docs/schematic/verdicts.md: set aside; that file covers schematic
  sheets, and the bench layout verdict (G346) set the precedent of known-gaps.md only.
- The data-sheet readings themselves (footprint dimensions, pin functions, the PJ-011A mirroring): set aside; not
  re-fetched here, already reviewed per task, and each is checked by a meter on the first board (decisions.md:40-42).
- The adequacy of 3.5 A per pin for the ESQ mated stack: set aside; recorded Open, and the two-pin minimum governs.
- Class calls other than V_COIL, V_LED and V_MIDI (FSW slow, USB_VBUS_SENSE slow, VREF_A supply): accepted as reasoned in
  CR-STACK-BUS; not re-litigated.
- The full test suite: not run (targeted runs only, per the brief). The ledger shows Task 6 ran it.

Verdict
-------

Not ready to offer for merge as it stands; ready with fixes. There are no Critical findings. The model, the crossing
derivation, the bus file, the board networks and the drawing are consistent with each other and with the spec's
rules as the plan defined them, and bus.ts is the one source of the pinout. Before merge: I-2 (a drawing-neutral guard
for the switched-current rails), I-3 (commit the execution record and move the three parked observations into
decisions.md), M-1 (correct the provenance comment), and an Open entry for I-1. None of these moves a pin or touches the
approved drawing. Settling I-1 itself may wait for the plan that builds the extender, but if it is settled by re-pinning,
that changes the owner-approved drawing (G349) and needs his verdict again.
