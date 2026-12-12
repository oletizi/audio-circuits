Task 8 review: outline, mounting holes and the locked Seed pose (0c9dd02e..dd7b8ec4)

Reviewer: task reviewer, fresh context. Read: task-8-brief.md, task-8-report.md, the source/test/doc part of the review
diff (the .kicad_pcb hunk read only where it carries Edge.Cuts and MH1), spec ruling 7/8 and "The layout", plan rulings
12-14 and Task 10's candidate passage, docs/standards/pcbway-fab-rules.md "Mounting holes", and the box version's
board-geometry.ts / clearances.ts (read only, as precedent).

Ran (targeted, nothing edited):
- bun test tests/circuits/h7-seed-bench-geometry.test.ts tests/circuits/h7-seed-bench-board.test.ts
  tests/circuits/h7-seed-bench-isolation.test.ts: 25 pass, 0 fail.
- git diff --stat 0c9dd02e dd7b8ec4 over the four box paths and every *.kicad_sch: empty. Box version untouched; no sheet
  changed, so the 14 RECORD.md sheet sha256s cannot have moved.
- grep of the three new layout modules for h7-seed-prototype: none.
- A scratch script (scratchpad codec-area.ts, not committed) measuring the lower bound's parts from the committed board
  with the commit's own courtyardArea: total 9316.65 mm^2 (matches the source string); the 90 codec-path parts
  (CODEC_PATH_IDS through DESIGNATORS, all 90 matched) 769.11 mm^2; J1+J2 courtyards 365.64 mm^2; Seed plan 920.70 mm^2.
- Committed board's Edge.Cuts read directly: gr_poly (0,0) (90,0) (90,108) (0,108). MH1 at (5,5), locked.


VERDICT 1 - SPEC COMPLIANCE: ❌ (one item); every other item ✅

| Brief item | Verdict |
| --- | --- |
| OUTLINE_SIZE {width, height, source}, source "provisional, for the criteria render", size = the search's lower bound | ✅ (but see I2 on what the bound counts) |
| benchGeometry: rectangle, origin top-left | ✅ (board-geometry.ts:77; committed Edge.Cuts verified) |
| MH1-MH4 per CR-BENCH-MOUNTING as boardOnlyFootprints | ✅ (board-geometry.ts:70-82) |
| J1/J2 anchors at seedPose, checked by checkBenchSocketPair before return | ✅ (board-geometry.ts:65-68) |
| "no keep-outs other than the holes'; no cut-outs" | ❌ keepouts: [] (board-geometry.ts:80). The brief's sentence presupposes the holes' keep-outs exist; see I1 |
| candidateInputs = benchGeometry(w,h) + benchLayoutData(seedPose(w,h)) | ✅ (board-geometry.ts:89-91) |
| BOARD_GEOMETRY_SOURCE / LAYOUT_DATA_SOURCE of candidateInputs(OUTLINE_SIZE) | ✅ by equality. LAYOUT_DATA_SOURCE is built at layout-data.ts:51-53 from the same expression rather than from candidateInputs, to avoid an import cycle; the test at geometry.test.ts:150 holds it toEqual candidateInputs(...).layoutData. Acceptable deviation, recorded in both headers |
| CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs } | ✅ (board-geometry.ts:94; test asserts identity) |
| The five named tests | ✅ all present, plus six more |
| make pcb-geometry run; CR-BENCH-SEED-POSE and CR-BENCH-MOUNTING recorded | ✅ (board carries outline, locked pair, holes; decisions.md entries) - but see I3 on the pose entry's attribution |
| RED recorded | ✅ module-not-found RED; acceptable for a new module |
| Extra file seed-pose.ts | ✅ justified: both layout-data.ts and board-geometry.ts need seedPose and the latter imports the former |
| Footprint exists on disk; copied byte for byte | ✅ test reads both files and compares strings (geometry.test.ts:135-141) |
| Binding constraints (box untouched, no prototype import, sheets unchanged, no any / as / ts-ignore, .ts relative imports, files < 500 lines) | ✅ (`as const` only; largest new file 92 lines) |

Task 10's dependency - every size-dependent input from one (W, H): ✅ VERIFIED. benchGeometry(W, H) derives the
outline, the four holes, the anchors and parkOrigin from (W, H) alone; benchLayoutData takes only seedPose(W, H); the
rest of BenchLayoutData (BENCH_FRAME, BENCH_HEIGHTS, MANIFEST) is size-independent. seedPose is pure, so the two calls
to it agree; the tests check geometry anchor == seedPose and layoutData volumes/outlines == benchSeed*(that pose) at
three sizes (90, 155, 406.4). If I1 is fixed, the keep-outs must also be functions of (W, H) inside benchGeometry,
which the current shape already accommodates.


VERDICT 2 - TASK QUALITY

Critical: none.

I1. Important - no copper keep-out round the mounting holes, contrary to an owner decision and to the brief.
    circuits/h7-seed-bench/layout/board-geometry.ts:80 (`keepouts: []`), docs/h7-seed-bench/decisions.md CR-BENCH-MOUNTING
    ("No rule area surrounds a hole").
    docs/standards/pcbway-fab-rules.md "Mounting holes" (lines 82-88) records owner decision G312: a 7.0 mm keep-out
    envelope round each M3 hole, "no copper, part or silkscreen may sit under the washer". The box version implements it
    as a copper/vias/footprints rule area per standoff (circuits/h7-seed-prototype/layout/clearances.ts:68-80), which is
    what the brief's "no keep-outs other than the holes'" points at. The stock footprint's 3.45 mm F.CrtYd stops parts
    only; a router does not read courtyards, so at Task 10 copper will be routed right up to the NPTH clearance under the
    screw head (top) and standoff (bottom). Failure: a bench board with tracks under a metal fastener, mask the only
    insulation - and a fab standard the owner set, silently not applied. Implementer concern 2 rated: not merely a
    reading choice; the standard settles it. Fix: one KeepoutSpec per hole, circle of radius >= 3.5 centred on the hole,
    layers all copper + courtyards, forbids copper/vias/footprints, computed from (W, H) in benchGeometry; test it at the
    three sizes; amend CR-BENCH-MOUNTING (and cite G312).

I2. Important - the "lower bound" may be above the true minimum, which Task 10's ascending search cannot recover from.
    circuits/h7-seed-bench/layout/outline-size.ts:154-157 (WHICH PARTS COUNT) and :212-219 (OUTLINE_SIZE).
    CR-BENCH-OUTLINE-SEARCH sums the "top-face courtyard area of the fitted parts". The commit counts every footprint,
    including the 90 codec-path parts (769.1 mm^2, measured), on the ground that the board-codec variant fits them. But
    spec ruling 6 lets exactly those parts go on EITHER face, by room - so their area is not necessarily top-face area.
    Measured: all parts 9316.7 / 108 = 86.27 -> 90; without the codec path 8547.5 / 108 = 79.14 -> 80. Counting the
    Seed's plan in place of its sockets' courtyards would push the other way (91.40 -> 95), but omitting that is the safe
    direction: it understates. Including the either-face parts is the unsafe direction: if the codec SMD parts end up on
    the bottom face, the true minimum could be 80 or 85, and plan Task 10 Step 2 only steps upward ("if the first
    candidate passes, the next larger is run as well"), so spec ruling 8's "shortest rectangle" would be missed without
    any signal. The module comment ("a lower bound that is low only costs the search one more step") addresses only the
    understating direction. Implementer concern 4 rated: the Seed-plan omission is honest; the codec inclusion is not
    shown to be. Fix: either count only parts constrained to the top face (and say so), or put the ambiguity to the
    controller as a ruling with the two measured figures (80 vs 90). Related: the test at geometry.test.ts:157-160 asserts
    every body is on the top face, so it will refuse once any codec part is placed on the bottom - loud, which is right,
    but its message will not say why.

I3. Important - the Seed's position along the edge is the implementer's choice, recorded as a controller ruling.
    docs/h7-seed-bench/decisions.md CR-BENCH-SEED-POSE second paragraph ("This ruling takes the height's centre"), under
    the heading "Controller ruling (the owner may override)"; seed-pose.ts:10-11. Neither plan ruling 12, R2 nor
    progress.md fixes the coordinate along the right edge; the report (concern 1) says "I chose the height centre".
    The choice itself is reasonable and the cost is recorded; the defect is attribution. The geometry test then asserts
    the centring "as recorded" (geometry.test.ts:66-68), so the producing agent authored both the decision and the check,
    and the record makes it look as though someone else decided. Failure: a later reader treats an implementer default as
    reviewed. Fix: the controller rules on it (ratify centre or choose), and the entry says who chose it. The owner sees
    the pose in Task 9's intent render either way.

Minor:

m1. Mounting-hole Reference silk off the board edge at MH1/MH2. The stock Reference is at (0, -4.15), 1.0 high, 0.15
    stroke; at a 5.0 inset its top is about 0.275 mm from the edge (not ~0.35). Not clipped, but
    tools/pcb/mounting-hardware-forms.ts:155-190 records that this exact footprint drew silk_edge_clearance at a 4.0
    inset and already has a remedy (referenceLabelOffsetY / flip toward the interior). Whether KiCad's DRC reports it at
    0.275 depends on the board's silk-to-edge setting: ⚠️ Cannot verify from diff (no DRC run on the geometry here).
    Concern 3 rated: real, cheap to pre-empt, not blocking.
m2. No test reads the committed board's Edge.Cuts. "the outline is a closed rectangle of OUTLINE_SIZE"
    (geometry.test.ts:144-152) checks BOARD_GEOMETRY_SOURCE, not the .kicad_pcb; the committed-board test (:175-187)
    checks anchors and holes only. I read the gr_poly by hand and it is correct; a regenerated board with a stale outline
    would pass.
m3. Vacuous assertion: geometry.test.ts:71 `expect(anchor(g, "J1").ref).toBe("J1")` - anchor() already found it by ref.
m4. requireSeedInside's message hardcodes "51.15 x 18.00" (board-geometry.ts:58) instead of SEED.board's figures; and
    benchGeometry does not check holes against the Seed plan for small heights (e.g. h = 30 puts MH2's courtyard on the
    Seed's plan). Harmless while height is fixed at 108; a guard or a refusal for h != EURORACK_PANEL_SIDE_MM would make
    the function's domain explicit.
m5. parkOrigin (width, 0) parks the 317 parts off the right edge, i.e. into the plan of the USB plug volume (concern 5).
    Harmless if no pre-engine check judges volumes against parked parts; Task 10's preflight runs "the pre-engine checks"
    on the staged board: ⚠️ Cannot verify from diff whether any of them reads volumes. Parking to the left (x < 0) or
    below (y > height) avoids the question.
m6. outlineLowerBound (outline-size.ts:198-209) duplicates the rounding Task 10's outlineCandidates is specified to do
    (ceil(lowerBound / panelSide) to the next stepMm); Task 10 should call one from the other rather than grow a second.

Concerns assessed (implementer's list):
1. Seed centred along the edge: choice fine, attribution not (I3).
2. No copper keep-out round the holes: a defect, G312 (I1).
3. Hole Reference text near the edge: real, minor (m1); distance is ~0.275 mm, not ~0.35.
4. 90 mm lower bound without the Seed's plan: that omission is honest (it understates). Does the Seed fit at 90 x 108?
   Yes: its plan is x 38.85-90, y 45-63 (the test at three sizes checks min/max against SEED figures); the receptacle
   overhangs 1.301 past x = 90 and the straight-plug volume lies wholly past the edge, by ruling 12's design, so nothing
   on the board can obstruct it. The bound's inclusion of the either-face codec parts is the dishonest direction (I2).
   Whether every layout check accepts a Seed-body volume extending past Edge.Cuts: ⚠️ Cannot verify from diff (only
   layoutData()'s shape validation is exercised).
5. seed-pose.ts added: justified.
6. LAYOUT_DATA_SOURCE built in layout-data.ts: justified by the cycle, held equal by test; Task 10 stages from
   CANDIDATE_INPUTS_FOR_SIZE anyway, so it does not depend on where LAYOUT_DATA_SOURCE lives.
7. Footprint copied byte for byte: correct, test-held against the installed file, and lets the geometry writer take it
   from the project library. Fine.
