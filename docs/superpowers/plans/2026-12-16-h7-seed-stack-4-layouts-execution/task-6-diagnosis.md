# Task 6, first runs: why power, audio-in, audio-out and io have no passing candidate

2026-12-18. Runs: `make -C drafted/h7-seed-stack/h7-seed-stack-<board> pcb-run SEEDS="1 2 3 4"` at b2801046, against
the criteria the owner approved in G367. bypass and seed passed every check on all four seeds; power, audio-in,
audio-out and io failed on all four. The runs are gitignored (`runs/`), so this file is the record.

Measured by a diagnosing agent that ran no layouts and changed no file (scripts in `task-6-diagnosis/`). The
controller re-checked the two main claims (marked CONTROLLER-CHECKED); everything else is RELAYED from that agent,
which labelled each finding CONFIRMED (measured) or INFERRED.

## Cause 1: the placer's clearance fallback (explains all 182 courtyards_overlap errors)

- `.tools/krt/py_placer/placement/seeder.py:681`: `for clr in (full, full / 2.0, min(0.02, full))`. When a part has no
  pose at the required 2.0 mm (G315), the placer retries at 1.0 and then 0.02, writes a NOTE ("placed at reduced
  courtyard clearance"), and the run carries on. CONTROLLER-CHECKED: the line, and the NOTE count across each board's
  four runs' logs: power 3, bypass 0, audio-in 26, audio-out 33, io 18, seed 0.
- `seeder.py:134-140`, `reseat_zone_violators`: a part re-seated after polish goes through the same ladder and the
  clearance it settled at is not reported at all. RELAYED, CONFIRMED: the 12 of 182 pairs without a NOTE each contain a
  re-seated part.
- Not a measuring difference: the placer's own courtyard-box gap agrees with KiCad's to about 0.01 mm (C8/U3 KiCad
  1.2425, placer 1.23). Nothing moves after the placer. RELAYED, CONFIRMED.
- Why the bench passed: it places at 0.25 against a 0 mm DRC rule (G341), so no rung of the ladder could break DRC.
  RELAYED, CONFIRMED by reading.
- Bearing on CONSTITUTION.md "a fallback is loud or it does not exist": the re-seat path is silent, and the NOTE path is
  not read by any check. The courtyard errors were caught only by KiCad's DRC after routing.

## Cause 2: the router does not read G357's rules (explains all 46 other DRC errors on power)

- `.tools/krt/py_router/kicad_dru.py` parses only `(constraint clearance (min ...))` rules and skips the rest ("not a
  clearance rule (or no min): not ours to model"). CONTROLLER-CHECKED. So the power board's `disallow track`, the 12.05 mm
  `hole_clearance` and `disallow via` under the laid-down U2 never reach the router, and it routes Net-(U1-OUT),
  /V_LED, /3V3_PU and others under U2.
- Mechanisms that exist (RELAYED): KiCad keep-out rule areas in the board (`obstacle_map.py:734`, already used for the
  standoff washers, but fixed geometry and not per-net), footprint-owned rule areas, and `--keepout` on a User.2 polygon
  (not allowed by the approved policy's route operation).

## Cause 3: the zones have no slack at 2.0 mm (drives cause 1 and every zone_containment error)

- `integration/circuits/h7-seed-stack-zone-fit.test.ts` packs every zone at 2.0 mm, largest part first. Fill with
  courtyards grown 1.0 a side: audio-in level_stage 97 %, input_stage 80 %; audio-out output_stage 95 %, level_stage
  88 %; power vmid 86 %, supply 78 %; io midi_out 87 %, midi_in 77 %. RELAYED, CONFIRMED (the test passes, 18/0).
- Each board's size is the least whole-mm size at which that greedy packing fits, so there is no slack by construction.
  The engine does not pack that way (pin count first, a random tie-break, decaps within 10 mm), so it rarely finds the
  packing. Courtyard errors follow fill: audio-in level_stage 42, audio-out output_stage 28. RELAYED.
- zone_containment: parts that found no pose inside an overfull zone at any rung were seated outside it (audio-in R18
  15.59 mm out, audio-out C35 7.65 mm out). RELAYED, CONFIRMED by log.

## Cause 4: io C87 left off the board on seeds 1-3

- C87 (laid down, G357) is 13.0 x 18.56. The usb zone's only space for it is south of J39, turned 90 degrees, with
  about 2.6 x 0.7 mm of slack. On seeds 1-3 a 2-pin resistor took that space first (the placer orders by pin count, then
  a random tie-break, `seeder.py:1106-1108`), C87 got no pose and kept its parking pose off the outline: 2 unconnected,
  2 legality, 1 zone_containment. Seed 4 placed it, at reduced clearance. RELAYED; the ordering is INFERRED.

## Incidental, not diagnosed

- placement-policy.json `acceptance_predicate.outside_the_grader` says the .kicad_dru carries G315's rule "with the
  header pair's exception"; no such exception exists (it was deleted in Task 5 round 9). RELAYED.
- io C87 is laid down (G357) but the io .kicad_dru carries no laid-down rules for it, as power's does for U2. RELAYED.
- io seed 3: C85 is 16.95 mm from U18 (decap_distance). Not diagnosed.

## What would settle each

1. Cause 1: make the fallback loud. The runner fails a candidate whose placer log reports a reduced clearance, and the
   re-seat path reports its clearance. A runner/engine change; it turns the DRC failures into placer refusals and does
   not make the boards fit.
2. Cause 2: keep the router out from under U2: a runner step adding a keep-out area over the placed U2, a router change
   honouring the non-clearance rules, or a policy amendment allowing `--keepout`. Each goes through the drafter, review
   and the owner where it touches the policy.
3. Cause 3 and 4: room. Larger boards or zones (a criteria change for the owner), or a candidate search (more seeds,
   `--anchors-first`, allowed by the policy) which, with no slack, is not expected to yield clean boards reliably.
