Task 10, G343: change map and scratch measurement - report

STATUS: DONE. Change map written; measurement run on seeds 1-4 (no run still going); recorded in
docs/h7-seed-bench/decisions.md "G343 MEASURED"; committed 79604731 (that file alone) and pushed.

Box guard: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
boards/h7-seed-prototype docs/h7-seed-prototype` returned 0 before the commit. The working-tree change to
drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro was there before this task; it was not
touched, staged or committed.

------------------------------------------------------------------------------------------------------------------------
PART 1 - CHANGE MAP

.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-g343-change-map.md (gitignored, like this report). Summary:

- 90 parts leave (83 SMD + TP24-TP30). 43 nets vanish. 13 shared nets: the Seed's SAI pins 32-35 (J2 12-15) become
  one-pad nets, which the model refuses unless they are ports; 3V3_D, CODEC_IN_x, CODEC_OUT_x and VIN_9V each stop
  crossing a block boundary; VA_PROTO, VMID_PROTO and GND lose loads.
- OWNER-APPROVED ARTIFACTS THE CHANGE TOUCHES:
  - Schematic pages, all carrying "schematics approved" (2026-12-08): six pages are deleted (codec, codec_sup,
    sai_iso, adc_drv, supply, diff); the root is redrawn; seed, audio_in, audio_out and power change if their block
    ports are pruned (Q5). bypass, panel and io are expected unchanged.
  - The criteria bound by APPROVAL.md: floorplan-intent.json, placement-rules.json, placement-policy.json and
    route-fab-floor.txt (a comment, but bound by sha256). h7-seed-bench.kicad_dru does NOT change (the G339 rule is
    generic; only drc-rules.ts's comment names U15).
  - renders/intent.png (the intent page; the G341 redraw is itself still awaiting a verdict).
  - The spec (amended under G343's own authority, then shown).
- Not owner-approved but changed: the model (board.ts, manifest.ts, population.ts, designators, test points, codec
  footprints and parts, supplies, input and output paths, net classes, SMD heights, outline-size.ts), FORK.md (the
  named circuit difference, spec anti-goal 2), RECORD.md, repair tables, the netlist fixture, the committed board,
  net classes in the .kicad_pro, model-partition.json, the size-search records (superseded), about 17 test files
  and the bench layout-check fixture.
- Order: spec and decisions entry; model and tests; then criteria (owner) and pages (owner) in parallel; then the
  board; then checks, a layout run and the size search.
- Ten design questions listed (Q1-Q10), not decided: whether the board-codec configuration is deleted; the four
  selectors and their bias resistors; the Seed SAI pins; designator gaps; pruning block ports; what holds the centre
  of the Seed's row; C1 / C2's decoupling exemption (its reason was U15); OUTLINE_SIZE 140 -> 135; the bench
  layout-check fixture; the FORK.md record for the SMD resume.

------------------------------------------------------------------------------------------------------------------------
PART 2 - MEASUREMENT

Scratch candidate: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/routing-fix/g343-seed1
(staged by routing-fix/stage-only.ts at 405 x 108, as size-search.ts stages a candidate).

EVERY SCRATCH EDIT (routing-fix/scripts/g343-strip.py, then one Edit):
1. h7-seed-bench.kicad_pcb: 90 footprints deleted (323 -> 233). Nets left declared.
2. floorplan-intent.json: blocks codec_path and codec_pads deleted; their two zones deleted (the resolver refuses a
   zone naming no block); C48-C55 and C61-C69 deleted from decaps.exempt. The old codec_pads area is left unzoned.
3. APPROVAL.md: the floorplan-intent.json row re-hashed (71f850b8... -> 22e85236...), with a note at the top that this
   is a scratch copy and the owner approved no such file.
Nothing else: rules, policy, fab floor, .kicad_dru and candidate-inputs.json (its population still lists the 90) are
as staged.

Launch: routing-fix/scripts/run-g343.sh, nohup, one router process at a time. Logs
routing-fix/g343-seed1-s<N>.log; memory routing-fix/g343-seed1-s<N>-rss.json.

FIGURES PER SEED (405 x 108, full layout):

| seed | placement grade | unconnected | DRC errors | warnings | vias | time end to end | peak RSS (route) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | clean, 0 violations, overlap 0, oob 3 / 5.192 | 0 | 0 | 233 | 648 | 261 s | 3.09 GiB |
| 2 | clean | 0 | 0 | 242 | 707 | 267 s | 2.93 GiB |
| 3 | clean | 0 | 0 | 234 | 631 | 398 s | 3.72 GiB |
| 4 | clean | 1 (/GND: U6 pad 4 alone) | 0 | 229 | 654 | 322 s | 3.13 GiB; closing pass 5.18 GiB |

kicad-cli DRC peaked at 1.5-1.8 GiB. The placer is not sampled by the memory script.

- No fine-pitch pass ran (no part left below the 0.8 mm via pitch). Seeds 1-3: the whole-board pass routed all 140
  nets, the closing-scope DRC found nothing open, the closing pass was NOT RUN. Seed 4: /GND open; the closing pass ran
  on it, recovered nothing ("no rippable blockers found"), gate accept 1 -> 1, its output byte-identical to its input.
- Seed 4's cut-off pad is U6.4 (audio_out_u_olvl's GND pin, output-path zone), named by running the kept-parts
  copper-join test over every part (routing-fix/scripts/g343-gnd-island.ts). Not in the codec area, which is gone.
- With the parts (g341-seed1, same size and criteria): 36 unconnected, about 22 minutes.

CHECKS:
- Pass on all four: grade, engine-drc, isolated-copper, pour, fab-floor-not-relaxed, routed-survey, anchors-unmoved,
  heights, volumes, orientations, policy.
- Pass on 1-3, FAIL on 4 for its own reasons: engine-connected (U6.4); engine-project-fab-standard (the closing pass
  left no routed-closing.kicad_pro; undiagnosed runner or engine behaviour, not caused by the removal).
- FAIL on all four ONLY BECAUSE THE SCRATCH BOARD NO LONGER MATCHES THE MODEL OR THE SCHEMATIC (expected of a scratch
  removal): drc-routed and drc-unrouted (90 missing_footprint parity findings; 0 errors), schematic-parity (90
  standing, 199 net_conflict excused as before), model (missingParts 90), kept-parts (90 findings, every one a removed
  part "in the model, not on the board"; no other finding), faces (90, every one a removed part "not on the board"),
  model-parity-drc (the same 90).
- Refused: none. Verdict: fail on all four.

WIDTH FLOOR WITHOUT THE PARTS (computed by routing-fix/scripts/g343-floor.ts, not run; it first reproduces HEAD's
80.94 and 139.7): width floor 80.48 (area 80.48, south 79.08, north 61.74); first fit 130.1, binding controls_north's
north-edge wire-pad run (44.84 needed, 44.81 held); provisional size 135 x 108. Given although only three of four
seeds passed routing.

------------------------------------------------------------------------------------------------------------------------
CONCERNS

1. Seed 4 fails by one pad. At 405 x 108, three of four seeds route clean; a single /GND pad in the output path was
   boxed in. The size search will meet this at smaller sizes too.
2. The closing pass leaves no project file when it changes nothing, and engine-project-fab-standard then fails. It is a
   standing defect for any candidate that reaches the closing pass and gains nothing; not diagnosed or fixed here
   (tools/ was out of scope).
3. The change map and this report are under .superpowers/, which is gitignored. CLAUDE.md says a gitignored ledger is
   not a record. The decisions.md entry is the committed record of the measurement; the change map should be committed
   (or folded into the spec or plan) when the next task starts.
4. The scratch intent left the old codec_pads area unzoned. The real change decides that (Q6) and changes the criteria
   the owner approved, so the placements the real run makes will differ from these.
5. Q2 (selectors and bias resistors) and Q3 (Seed SAI pins) are circuit questions; changing either beyond G343's
   removal is a circuit difference G343 did not name, so it would go to the owner.
