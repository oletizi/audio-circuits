Task 10 compact revision (G344): independent review

Reviewer: not the drafter. Read-only; no repository file edited, nothing committed. Scratch scripts:
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/rot0.ts
and variants.ts (same directory).

Verdict: NEEDS FIXES. Critical 0, Important 4, Minor 5.

Snapshot note: I worked from CLAUDE.md as injected into my context and did not diff it against HEAD.

## 1. Does the proposal do what was asked, and nothing else

The owner's words (G344): rotate the headers on the left 90 degrees; collapse the "fairly large vertical gap in the
middle". I looked at runs/1/render/bench-view.png. It shows an empty north-south strip from about x 73 to 86 mm, running
almost the full height (the west edge of the controls zones plus the unzoned part of the Seed's row), and an empty band
between the controls rows (y 41 to 69). The drafter read this as two things: the unzoned span, and slack in the controls
column. The picture supports that reading. The controller's reading (the unzoned span only) covers only the middle of
that strip.

Changed fields, from my own `diff` of each proposed file against the approved one. Commit 7fcf029b adds only the 7 files
in proposed-compact/. The approved files' sha256 at HEAD: floorplan-intent.json 4c0335bb..., placement-rules.json
83b2e017.... No later commit touches drafted/h7-seed-bench.

floorplan-intent.json:

| Field | Classification |
| --- | --- |
| zones input_path.x1, output_path.x1 0.406 -> 0.441 | Follows from "collapse the gap": the columns are re-apportioned |
| zones controls_north/south x0 0.406 -> 0.441, x1 0.743 -> 0.713 | Follows: this is where the gap is collapsed (about 89% of the depth saved, see I-4) |
| zones power.x0, rear_io.x0 0.743 -> 0.713 | Follows |
| zones centre_west.x1 0.406 -> {from east, 81.5} | EXTRA as measured: the first fit does not need it (I-1) |
| blocks[centre_west].note | Follows from the centre_west change, so it is extra with it |
| context.status | Required (marks the file as a proposal) |
| context.outline_derivation.what, why_each_zone (7 entries), ground_loops | Follow from the fractions |
| context.outline_derivation.why_these_fractions | New method: follows from the request, but is a change of method (I-2, I-4, section 4) |
| context.edge_connectors | Follows from the rotation |

placement-rules.json:

| Field | Classification |
| --- | --- |
| orientations.required[0].refs (16 -> 11) and the new entry [1] (J23 J24 J25 J26 J35, rotation 0, text 270) | Required by "rotate 90 degrees" |
| junctions.silkscreen_reads_from_front.what, .enforced_by | Follow |
| status | Required |

Unchanged, and I confirmed each by the diff: envelope (width 80.48..406.4, height 108, panel_edge west), blocks'
membership (refs lists byte-identical), keepouts, edge_connectors (all edge_receptacle, overhang 0, max_setback 1.5),
decaps, must_lock [J1, J2, J19], legality_budget, severity, seed and seed_side bounds (51.5 and 81.5 from the east edge),
row bounds 44.5, faces / top-face rules, and the part gap (0, G341).

## 2. Re-measured figures

All of these come from running the repository's zone-fit.ts (firstFitDepth, zoneFindings, edgeAvailable) on the
committed files, plus my own variants in variants.ts.

| Drafter's figure | Status |
| --- | --- |
| Proposal first fit 161.2 mm; binding: controls_north's 4 wire-pad groups need 44.84 and the zone has 44.82 | CONFIRMED. Arithmetic check: 161.1 x 0.272 + 1.0 tolerance = 44.82 |
| Approved first fit 137.3 mm (centre_west/seed_side overlap) | CONFIRMED |
| zoneFindings none at 165, 175, 180 | CONFIRMED |
| Zone widths at 165: west 72.77, controls 44.88, east 47.36; zones cover 17,820 of 17,820 mm2 | CONFIRMED |
| 175 failures: every seed fails zone_containment in rear_io (C87 on seeds 1 and 2; R125/R126 on seed 3; R122 on seed 4) | CONFIRMED from size-search/175x108/runs/*/logs/placement-grade.log. But seed 4's R122 is 22.80 mm past rear_io's NORTH edge, not its west edge (I-2) |
| 170: rear_io on three seeds, output_path on one | CONFIRMED. The output_path failure is R41, 17.97 mm past its NORTH edge (I-2) |
| 165: J37 keep-out on all four seeds; rear_io; power | CONFIRMED (J37 inside mounting_hole_se on all four) |
| West junction depth at 270 -> 0: 7.40 -> 4.31, 9.94 -> 5.31, 12.48 -> 5.31 | CONFIRMED. Matches the footprint courtyard: local x -1.77..2.55 or 3.55, y -3.1..last pad + 1.77 |
| West edge runs at 0: input 17.34 of 36.55; J35 12.48 of 20.00; output 14.80 of 36.55; total 44.62 of 91.1 | CONFIRMED. edgeAvailable gives 44.5 + 0.5 - 8.45 = 36.55 and 20.00; 108 - 2 x 8.45 = 91.1 |
| Rotation 0 rather than 180 puts the pads 1.77 from the courtyard's west side, with T at the north end | CONFIRMED from the footprint: pads at local x 0, T at local y 0, the others at +y |
| Narrowest controls zone ever placed: 55.61 | CONFIRMED by arithmetic: 165 x 0.337 |

## 3. The rotation blocker

CONFIRMED, with one correction to how it fails. I ran it on a scratch copy of the committed board (rot0.ts), using the
proposal's orientations:

- `setOrientations` THROWS before seeding: "the written board does not hold the orientations asked; it is unchanged".
  There are 18 findings, every silkscreen text of the five junctions "drawn at 0, required 270". tools/pcb/orientation.ts
  setOrientations re-checks the written copy with orientationFindings and refuses.
- So the run stops before any candidate exists. CHANGES.md and the rules' `why` say instead that the check "would fail
  every candidate" (M-2).
- With silkscreen_text_angle 0 for the five, setOrientations succeeds and leaves no findings. The text then reads from
  the south edge.

Smallest change that lets the proposal run, and whose decision each option is:

1. Set silkscreen_text_angle to 0 for the five. This is one field and needs no code. It is the OWNER's decision, because
   it drops the brief's "readable from the front edge" for these five.
2. Have the runner set the text angle as well as clearing keep-upright (footprint-orientations.py write, plus a spec field
   from orientation.ts). This is a tool change for an agent to make, reviewed. It does not touch the criterion. Not
   measured: whether text turned to 270 about its anchor collides. The item name sits at local (0, -2.4) on the pad row's
   axis, and a 4-character name run north-south from there would reach toward pad T (pad edge at -0.85) and past the
   courtyard's north side (-3.1).
3. A west-edge footprint variant with its text at local 270. This changes the library and the model, so it needs owner
   approval because it changes the board's parts.

## 4. The derivation method: a risk, not a violation

The invariant forbids the PRODUCING agent from authoring the criteria for its own artifact. The failure behind it is an
agent building the intent from the layout it had already produced, then passing the layout against that intent. Here:

- The drafter is not the layout producer.
- The criteria go through the drafter, this review and the owner, which are the sanctioned channels.
- The new zones will be checked against placements that do not exist yet.

So it is not a violation, and the circle is not closed.

It IS a risk, of the same family:

- The widths are read off the placer's past behaviour, so the criterion is fitted to what the placer happened to do,
  not to the parts. R13 was rejected for resting "on the fill assumption rather than on the parts", and this method rests
  on placer outcomes in the same way.
- The evidence is confounded (I-2).
- The method is mixed: two columns are sized from placement outcomes and the third (controls) from a necessary condition,
  so nothing in the method guarantees the three columns run out of room at the same depth. R18's stated aim was that
  they do.
- For comparison, R18's own method at G341's 0 mm (fractions 0.341 / 0.759, the approved text's "for the owner, not
  applied") gives a first fit of 112.5 mm with centre_west run to seed_side, and 123.7 mm without (variants.ts).

The owner should rule on the method change with both derivations in front of them. The drafter flags this; it is
correct to.

## 5. Findings

**I-1 (Important). centre_west's widening is not needed and reverses an approved reason.**
- Where: floorplan-intent.json `context.outline_derivation.zones.centre_west.x1`, and `blocks[centre_west].note`.
- Measured: with the proposal's fractions and centre_west left at 0.441, the first fit is still 161.2 mm with the same
  binding condition, and zoneFindings at 165 is none. centre_west and seed_side only meet at 145.8 mm, below the first fit.
- What it buys: at 165, a 10.73 x 19 mm area that would otherwise be in no zone.
- What it costs: the approved derivation (G343 text) explicitly declined this widening, because it takes the relay
  driver out of the relays' column. At 406.4 mm the zone runs about 273 mm east (intent.png, lower panel).
- Settle: present it to the owner as a separate option with this measurement, or drop it.

**I-2 (Important). Some failures used as width evidence are cross-row excursions.**
- Where: why_these_fractions and CHANGES.md "The derivation".
- The west figure (71.05 held, 69.02 failed) rests on one failure: 170 seed 3, R41 17.97 mm past output_path's NORTH edge.
  That is a part pulled across the row boundary, not a part pushed out of a narrow column.
- Likewise 175 seed 4 (R122, 22.80 north) and the north-edge failures at 165 and 170 (R129 33.21, R122 22.90 and 32.51).
- Settle: the derivation should say which failures are west-edge overflow and which are north-edge excursions, and state
  the west figure as resting on one cross-row failure.

**I-3 (Important). The proposal cannot run as drafted.**
- Where: placement-rules.json `orientations.required[1]`.
- The entry requires something the runner refuses (section 3). The proposal sends the owner a criterion that no run can
  meet, along with three ways out.
- Settle: the owner rules on text angle 0 before or with approval, or approves the tool change in option 2. Either way
  the decision must come before any search.

**I-4 (Important). The saving comes almost entirely from the least-supported figure.**
- Against the approved 180 widths (73.08 / 60.66 / 46.26), the proposal's 161.15 saves 18.85 mm:
  - controls: 16.82 mm (about 89%);
  - west: 2.03 mm;
  - east: 0.
- The rotation contributes nothing to any measured figure. The west width was taken from runs at rotation 270, and the
  first fit is the same at either rotation.
- The controls figure is the one with no placement behind it (narrowest placed 55.61, now 44.88 at 165), with about
  1 mm over its necessary condition.
- CHANGES.md states each piece, but nowhere puts them together.
- Settle: one sentence in CHANGES.md and in the owner message saying where the reduction comes from and that the rotation
  does not move the depth figure.

**M-1 (Minor). Two texts still describe the old rotation.**
- placement-rules.json `orientations.required[0].why` still says "Every junction group's..." but now covers 11 of 16.
- `junctions.silkscreen_reads_from_front.why` (line 64) still says "rotation 270 makes it upright", which is not
  amended for the five.
- Settle: amend both.

**M-2 (Minor). The failure mechanism is misstated.**
- CHANGES.md "THE PROPOSED ROTATION CANNOT PASS..." and the rules entry [1] `why` say the orientations check fails every
  candidate. In fact setOrientations refuses before seeding (measured, section 3).
- Settle: correct the wording.

**M-3 (Minor). The 165 J37 keep-out failure is not discussed.**
- At 165, J37 was in the MH3 washer keep-out on all four seeds. The proposal would start a search at 165, and CHANGES.md
  does not say whether the proposal bears on this.
- rear_io at 165 is 47.36 wide under the proposal, against 42.41 approved, so it has more south-edge room. That room is
  not measured as a cure.
- Settle: one line saying it is unaddressed and not measured.

**M-4 (Minor). The picture does not draw what its legend lists.**
- proposed-compact/intent.png's legend has a grey "Wire pads ... each group's row of pads running along that edge"
  swatch, but no wire pads are drawn on either panel.
- The proposed rotation appears only as label text ("along the panel edge").
- Settle: draw the five groups' courtyards at rotation 0, or remove the swatch.

**M-5 (Minor). zone-fit.ts would measure the west run at the wrong rotation if the proposal is adopted.**
- circuits/h7-seed-bench/layout/zone-fit.ts:41 hard-codes `JUNCTION_ROTATION = 270`. Under the proposal its west-edge
  run (and the zone-fit test) would use 270, not 0.
- It does not bind today (17.34 < 36.55, 12.48 < 20.00), but the tool would report a figure for a rotation the criteria
  no longer require.
- Settle: before adoption, read each junction's rotation from placement-rules.json orientations.

Checked and holding:
- Both JSON files parse.
- The approved files are untouched.
- The Seed pose, J19 (must_lock, band, rotation 90 unchanged), panel edge, the 0 mm gap, top face, block membership,
  keep-outs and envelope are unchanged.
- The ground-loop quadrant condition holds (0.441 < 0.5 < 0.713).
- The "zones tile with nothing left over" claim holds at depths over 81.5 (covered area equals board area at 165, 175
  and 180).
- render-intent.ts writes only beside itself.


## Re-review: fix round 1, commit de082152

Scope: only whether each finding is addressed as the controller ruled, and whether the fix introduced anything wrong.

What I checked:
- `git diff 7fcf029b de082152` touches only proposed-compact/ (7 files).
- The approved floorplan-intent.json and placement-rules.json still hash to 4c0335bb... and 83b2e017....
- Both proposed JSON files parse.
- The working tree equals de082152 for proposed-compact/.
- I re-ran measure-first-fit.ts once: proposal first fit 161.2 mm, bound just below it by controls_north's wire pads
  (44.84 needed, 44.82 available). zoneFindings reports none at 165, 175 and 180. The approved intent is 137.3 mm.
  R18 at 0 mm is 123.7 mm (centre_west/seed_side overlap).

| Finding | Ruling | Status |
| --- | --- | --- |
| I-1 | Drop the centre_west widening | ADDRESSED. Details below |
| I-2 | Text | ADDRESSED. Details below |
| I-3 | Keep text 270; tool change required before any run | ADDRESSED. Details below |
| I-4 | Text | ADDRESSED. Details below |
| M-1 | Text | ADDRESSED. Details below |
| M-2 | Wording | ADDRESSED. Details below |
| M-3 | Text | ADDRESSED. Details below |
| M-4 | Picture | ADDRESSED, with a new issue (N-1) |
| M-5 | Deferred to the tool change | ADDRESSED as ruled. Details below |

**I-1.**
- zones.centre_west.x1 is back to 0.441.
- The note and why_each_zone carry the approved relay-column reason.
- outline_derivation.what again names the unzoned area and says why it is left unzoned.
- Overlap is stated below 145.8 mm. 81.5 / 0.559 = 145.8, which is below the 161.2 first fit.
- The unzoned area is stated as 10.73 x 19 mm at 165 and 25.42 x 19 at 180. I re-measured both. Zone coverage is
  17,616 of 17,820 mm2: the difference is 204 mm2, which equals 10.73 x 19.
- No leftover "nothing left over" or "tile" claim remains in the JSON, CHANGES.md or render-intent.ts.

**I-2.**
- why_these_fractions and CHANGES.md now split the failures into west-edge overflow and north-edge (cross-row) excursions.
- Every part and figure in both lists matches the placement-grade logs I read in the first review.
- The west figure is stated as resting on one cross-row failure (R41, 17.97 mm).

**I-3 and M-2.**
- The text angle stays 270.
- The wording now says setOrientations refuses before seeding (18 findings).
- It also says a separate, reviewed tool change that sets the text angle is required before any run.
- Collision at 270 is listed as not measured.
- The phrase "fails every candidate" is gone from the entry's `why` and from CHANGES.md. The generic `enforced_by` text
  for the check itself still describes candidate checking, which is accurate for the check.

**I-4.**
- CHANGES.md "Where the depth reduction comes from" and why_these_fractions now give the breakdown: controls about
  16.8 mm, west about 2.0, east 0.
- Both say that the controls figure has no placement behind it.
- Both say that the rotation does not move the first fit.

**M-1.**
- orientations.required[0].why now says "These eleven" and names the five that left.
- silkscreen_reads_from_front.why now has a PROPOSED clause for the five at rotation 0.

**M-3.**
- The J37 keep-out at 165 is stated as not addressed and not measured.
- rear_io's width at 165 is given as 47.36 mm, against 42.41 approved.

**M-4.**
- intent.png (sha256 edc46b87...) now draws the five groups at rotation 0, with courtyard and pads, on both panels.
- The grey legend swatch names them.

**M-5.**
- CHANGES.md records that zone-fit.ts holds every junction at 270.
- It records that the west run does not bind at either rotation.
- It records that the fix goes with the text-angle tool change.

**New: the "Two derivations" section.**
I checked its figures:
- R18 columns 0.341 / 0.759.
- First fit 123.7 mm, with 81.5 / 0.659 = 123.7.
- Widths at 125: 42.63 / 52.25 / 30.13, each 125 x its fraction.
- Ratios at 165, by recomputing two of them: input_path 1606 / (56.27 x 44.5) = 0.641; controls 966 / (68.97 x 44.5) = 0.315.

All of these figures are confirmed.

**N-1 (Minor, introduced by the fix).** On intent.png, the drawn junction groups lie over the zones' label text:
- J23 sits on the "wire pads IN L, IN R along the panel edge" line on both panels.
- J35 sits on "relay driver" on both panels.
- On the 406.4 panel, J25 sits on "wire pads OUT L, OUT R".
- The groups are drawn at their proposed positions. The labels are placed at the zone's top-left, where the groups now
  are.

To settle it, move the zone labels east of the courtyards, or the groups below the labels, and re-render. This is a
render-script change only; no criterion changes.

Re-review verdict: NOT CLEAN. Open: N-1 (Minor). All nine original findings are addressed as ruled.
