Task 10 upstream check: does a newer KiCadRoutingTools release fix what fails at 405 mm?

Labels: READ = I read the source at that tag; INFERRED = a conclusion I did not test; MEASURED = I ran a command and quote it.
No layout run, build, checkout or install was done. `git fetch --tags` was run (it was needed: the clone held tags only to v0.24.3). The
engine working tree and HEAD (v0.21.3 + three patches) are untouched. Reading used `git show <tag>:<path>`, a temporary
GIT_INDEX_FILE for `git apply --cached --check` (index file deleted afterwards), and `gh release view` for release notes.
Scratch copies of upstream files are under .../scratchpad/up/ (outside the repository).

=====================================================================================================================
HEADLINE
=====================================================================================================================

Latest tag: v0.24.18 (2026-12-09). Default branch head origin/main is 58 commits past it, VERSION still 0.24.18.

The main finding is not any single option. **Upstream retired the placer that every 405 diagnosis is about.** Commit ecd673ebf
("Retire the old placement flows (tier 1)", 2026-10-17, first in v0.23.7, release 2026-10-23) deleted `py_placer/place_seed.py`,
`place_optimize.py`, `place_portfolio.py`, `place_route_loop.py`, `place_reconstruct.py` and `compare_seeds.py`, and the seeder's
placement stages. What remains of `placement/seeder.py` is 1041 lines of seat predicates (its module docstring says so). The
replacement is `py_placer/place_simple.py`: an annealing placer with a different CLI and a different required input.

So D1, D2, D3, Z1, Z3, C1 (and the seeder-based parts of D4, E1) cannot be "ported" or "checked as a patch": the code they
patch no longer exists. The question for each is whether the NEW placer behaves as the option asked. Re-pinning to any tag at or
after v0.23.7 also breaks this repository's placement stage as written (see Q3).

=====================================================================================================================
Q1. The options in the 405 report, at v0.24.18 and origin/main
=====================================================================================================================

All "READ" citations are file:line in the v0.24.18 blobs. origin/main was checked for the files named; where I say "same on main" I
read that file at origin/main (quench.py:1276 and route.py were compared directly; place_simple/simple.py were not diffed against main,
so for those the claim is v0.24.18 only).

D1 (a pin cluster takes every same-rail cap of its block) - FIXED by replacement, from v0.23.7; not tested on this board.
- READ py_placer/placement/simple.py:897-921 `cluster_match`: a rail's decaps are matched to the supply-pin SITES by a least-total-
  distance assignment, "every site taking one decap before any takes two"; with one site (a dual op-amp's single VA_PROTO pin) both
  caps match to that site. This is the behaviour D1 asked for. It is a cost term (`--decap-weight`, default 2), not a seeding stage.
- Commit f87f1593c "Placement: one decap rule for placer and grade; the intent's decap limits priced" (2026-10-19), first tag v0.23.7.
- Caveat READ README.md ("decaps" row): a decap none of whose chips is in its own group (per the groups file) "is left out of this
  term". So a cap whose group has no chip on its rail is not pulled at all, while the grade still measures it.

D2 (surplus decap to its block's same-rail IC, not the board centre) - FIXED by replacement, v0.23.7. Same code as D1: there is no
"stage 3 target = board centre" path any more. The decap term pulls a cap to its matched site; the groups file decides which chips are
its candidates (`pins_for`, simple.py:864-866: the group's pins, else the rail's). INFERRED: surplus caps will no longer sit 56-97 mm away.

D3 (seat an IC's decaps before the rest of its zone is packed) - NOT APPLICABLE / fixed by replacement. There is no pack-then-seat
ordering: the anneal prices the decap distance throughout and carries the capping cap with the chip's move (README "The anneal": "A
chip's own move carries the caps that hold its decap limits"). `--decap-limit-weight` (default 10) prices `decaps.max_distance_mm`
"measured as check_floorplan measures them" (place_simple.py:1144-1146 help text).

D4 (take pin owners from the grader's own IC test, so C5/C7 are not seated for U2) - FIXED from v0.23.7. READ groups.py:536-551
`decap_population`: "the decaps by the ONE rule place_simple prices (`grouping.BoardView.decaps`)"; the placer and the grade share
`decap_view`, so the owner set is one definition (commit f87f1593c). Whether U1/U2 (3-pad regulators) count as chips is decided in that
one rule (supply-pin based, groups.py:300-348 `passive_by_role`, `_draws_supply`), not by pad count alone as in v0.21.3; I did not
trace the 3-pad case to its end.

D5 (a decap term in the polish) - FIXED by replacement, v0.23.7: the decap term and the decap-limit term are part of the one anneal
cost (README "The objective" table; place_simple.py:1139-1146). No polish stage exists. Also new: `--repair-decaps`
(place_simple.py:1147): after the anneal, move each cap still past a limit to the nearest legal pose inside it, when that makes no other
limit worse (default off), and a limit still broken is WARNED naming rail, cap, pin and distance.

Z1 (stage-1 edge connectors take their along-edge position from their zone) - PARTLY, INFERRED. READ edge_seat.py:1-80: an edge part
the intent declares on an edge is seated on that edge before the anneal and the anneal slides it along the edge; the along-edge
freedom is "wherever every conjunct the grade puts on it holds", and that list (band, pad copper edge clearance, edge read, setback,
check_assembly gate, along_edge_band/center_on_edge, fixed-part conflicts) does not include the part's zone. Zone containment is a
binding term of the anneal's state (edge_seat.py:1382-1397 `seat_state` passes `intent_zones`; "zones bind every part through the
anneal's overlap term", place_simple.py:50), so a connector seated off its zone can be pulled in by the anneal, but nothing seats it in
its zone to begin with. Whether J27/J30/J31 land in controls_north/south on this board is not knowable from the source; it needs a run.

Z3 (post-polish re-seat uses the zone-centred edge seat) - NOT APPLICABLE. The re-seat in place_seed.py is gone. Closest thing:
`--legalise-only` (place_simple.py:1198-1205), which keeps a board's poses and moves only illegal parts to the nearest legal pose
(an edge-seated part slid along its edge). It does not re-seat by zone.

E1 (other blocks' exclusive zones are keep-outs for non-members; re-seat acts on zone_exclusive) - FIXED, in two steps.
- The seat search refuses a stranger in an exclusive zone: commit 11baa9f8c (#797, 2026-08-31), first tag v0.21.5. READ quench.py:2213
  `exclusive_clear` and seeder.py:112-131 `pose_ok` (fourth conjunct). At the pinned v0.21.3 "exclusive" appears 0 times in quench.py
  (MEASURED: `git show v0.21.3:py_placer/placement/quench.py | grep -c exclusive` prints 0), which matches the 405 report.
- At v0.24.18 `place_simple` is held to `pose_ok` for final legality (seeder.py docstring; place_simple.py:569-611 reports a part
  "inside the exclusive zone of block(s) ...").
- Not changed: the grade's zone tolerance default is still 0.5 mm (floorplan.py:63 `DEFAULT_ZONE_TOLERANCE_MM`); I did not check whether
  `exclusive_clear` applies it. The 405 report's R119 case (0.4 mm over a zone edge) depended on the seeder's tolerance; I could not
  settle from source whether the new gate is tolerance-free.

C1 (zone-constrained search covers the whole zone before relaxing clearance below 2.0) - NOT APPLICABLE as stated, and the clearance
side is WORSE for this repository. There is no +/-30 mm `_try_place` window. But READ place_simple.py:146-152: a part with no legal pose
at the board clearance is seated at `TIGHT_CLEARANCE_MM = 0.01` mm from neighbours ("legal at that closeness, reported as `tight`"),
and place_simple.py:1866 prints "has no legal pose at the board clearance ... seated N mm from <neighbour>". See Q3: the board clearance
is not our 2.0 mm.

R3 (route fine-pitch escapes, or the fine-grid rescue, before the main pass) - PARTLY.
- Fixed in kind but not in order: commit 8cdfd382a (#1763, 2026-11-08), first tag v0.23.9, adds py_router/finer_grid_rung.py: "ONE
  more reconciliation lap, after the ordinary laps, for the nets still open whose failure was the static box-in verdict: it re-routes
  them at HALF the run's grid, with rip authority over the blockers the last lap named". It addresses the 405 report's symptom
  (boxed_in_static, "no rippable blockers found", pads walled in by copper laid this run) by ripping the blockers, but it still runs
  AFTER the main pass. Bounded by a whole-board cell budget (`FINER_GRID_RUNG_MAX_CELLS`); a 405x108 board at half grid may exceed it and
  skip the rung "and say so" (INFERRED, not computed).
- v0.24.18 also adds a rescue "far way for a walled-in gap" (PR #2137, release notes v0.24.18).
- Direct-first ordering (#472) exists but is for bare BGA balls only (docs/net-ordering.md:359); not a fine-pitch SSOP/TSSOP escape-first.
- Not found: any pre-main-pass escape for a TSSOP/SSOP. `qfn_fanout.py` and `bga_fanout` are separate CLIs, as at v0.21.3.

=====================================================================================================================
Q2. Our three local patches
=====================================================================================================================

route-finalize-strap-floor - NOT FIXED upstream (v0.24.18, and origin/main).
- READ route.py (v0.24.18) lines 8469 and 8580: both `_rdp_engine(...)` finalize calls still pass no `min_track_width`. origin/main:
  same two lines, no `min_track_width` in the file (MEASURED by grep). The patch does not apply at either (context moved: route.py:3938
  -> now 8300-8590), so it would need a re-port, not a drop.
- Upstream did add a per-net join-width resolver (repair_planes.py:874-1000 `plane_join_widths`, `_plane_join_width_resolver`), but
  under the default policy it returns `min_w, max_w, default_w` unchanged (repair_planes.py:896-897, "``fab``: unchanged"), and the
  default is `ESCALATION = 'fab'` (routing_defaults.py:24). Only `--escalation board` or `off` read a floor (`board` uses
  `max(min_w, floor_w)`). INFERRED, untested: `--escalation board` may make the strap floor patch unnecessary, but it also turns on
  "board's own declared floors" semantics for every descent site in the router, which is a policy change, not a flag swap.

place-edge-margin - STILL NEEDED in kind; the patch still applies cleanly.
- READ quench.py:1276 (v0.24.18) and at origin/main: `margin = max(clearance, board_edge_clearance)`, unchanged.
- MEASURED: `git apply --cached --check tools/krt/patches/place-edge-margin.patch` against a temporary index of v0.24.18 and of
  origin/main both succeed (no output).
- But the situation differs at v0.24.18: a declared edge part is no longer placed by `usable`; it goes through edge_seat.py, which
  reads the band and "no nearer the edge than keeps every pad's copper the board's edge clearance inside the outline" (edge_seat.py
  header, #1325) and the declared-pose legality "its courtyard may cross the outline when every pad and hole ... stay on the board".
  So the 2.0 mm inset the patch removes may no longer bind the J22-J37 edge parts. INFERRED. Needs a run to know; the patch stays
  applicable if wanted for non-edge parts.

oracle-via-floor - FIXED upstream at v0.23.0 (#1170, commit afeef2d72; `git tag --contains` lists the archive/bus_take6 branch tag first,
then v0.23.0 as the first release tag).
- READ kicad_oracle.py:2231-2260 `oracle_via_rungs`: own via, then one rung from `fab_tiers.escalation_rungs`, only when smaller than the
  configured via. The patch no longer applies (MEASURED: `git apply --cached --check` fails on py_router/kicad_oracle.py:31 at v0.24.18
  and origin/main). Same conclusion as the previous check recorded in krt.pin.
- INFERRED: under `--fab-overrides` the ladder is one hard rung (fab_tiers.py header lines 20-23), so no sub-floor rung is offered.

=====================================================================================================================
Q3. What else changes in how this repository runs the engine
=====================================================================================================================

A. REMOVED entry points we call (READ git ls-tree v0.24.18):
- py_placer/place_seed.py: GONE (ecd673ebf, v0.23.7). tools/pcb/run-stage.ts, run-layout.ts, the placement-policy.json `place`
  operation, and build/krt/invocations.json "seeding" operation all name it.
- py_placer/place_optimize.py: GONE (same commit). Named by the `place` operation and the invocation record's "placement" operation.
- py_placer/place_portfolio.py, place_route_loop.py, place_reconstruct.py, compare_seeds.py, plane_score.py: gone.
- Still present: py_tools/check_floorplan.py, py_router/route.py, route_planes.py, check_connected.py, py_placer/place_fanout_clearance.py,
  pose_score.py.

B. FLAGS we pass, versus v0.24.18 (READ add_argument and shared-argument helpers):
| Flag | Tool | At v0.24.18 |
| --- | --- | --- |
| --intent | place_seed | place_simple has `--intent` (REQUIRED) but also REQUIRES `--groups` (a groups file, check_groups.py): new input |
| --clearance 2.0 | place_seed | DOES NOT EXIST on place_simple. Part spacing = the board's own Default netclass clearance floored at Board Setup min_clearance (floorplan.py:12027-12047 `resolved_floors`; list_nets.py:438-468 `board_floor_knobs`). G315's 2.0 mm is a `courtyard_clearance` rule in the .kicad_dru; the placer does not read it for spacing (grep: only floorplan.py:6849 measures it). Expressing 2.0 mm to the placer would mean setting the board's Default class clearance to 2.0, which the router also reads |
| --seed | place_seed | exists, same meaning (`--seed`, `--seeds LIST`, OUT with {seed}) |
| --force | place_seed | not a place_simple flag. INFERRED: no "refuses a placed board" gate (not verified) |
| --anchors-first | place_seed | gone (place_simple has `--anchored`, `--anchored-seeds`: a different notion) |
| --no-polish | place_seed | gone (no polish stage) |
| --repair | place_seed | gone; nearest: `--legalise-only`, `--repair-decaps`, different meanings |
| --dry-run, --no-rotate | place_seed | gone |
| --max-displacement | place_optimize | gone with the tool (still on place_fanout_clearance) |
| --require-rules, --intent, --json, --quiet, --health | check_floorplan | exist, same |
| --board-edge-clearance, --clearance, --exit-zero, --group-by, --emit-intent, --declare-classes | check_floorplan | exist (we forbid most of them) |
| --nets, --output, --fab-overrides, --no-fix-drc-settings | route.py | exist (`add_drc_fix_args`, `add_fab_tier_args`, route.py:11815-11866) |
| --plane-layers, --nets, --no-fix-drc-settings, --output | route_planes.py | exist |
| --refill-zones, --save-board | kicad-cli / our own tooling | not engine flags |
New in route.py (additive, not required): --quick, --write-fill, --via-span*, --keep-away*, --defer-audits, --impedance-declare-only, --mask-keepouts.
Removed from route.py (v0.21.3 only; none of ours): --bus-attraction-bonus, --bus-attraction-radius. Removed from route_planes.py: --plane-track-via-clearance, --track-via-clearance.
New default behaviour to be aware of: `--escalation` (fab|board|off), default fab, did not exist at v0.21.3 (introduced in the v0.22.0
"#530 KiCad-standard design rules" release); `--fab-tier` default auto. Our `--fab-overrides` still pins the floor to one hard rung
(fab_tiers.py:20-23).

C. Required new inputs and checks (READ):
- A groups file (`--groups`, schema in README.md "The groups file"; `check_groups.py`): parts sorted into functional groups. This is
  new authored input to the placement stage. CLAUDE.md's rule is that criteria reach an artifact through a rule file, spec or reviewing
  agent never the producing agent; a groups file decides which chips a cap is pulled to, so it needs a declared channel before use.
- place_simple runs a "plan check" before any seed (`--plan-checked`, place_simple.py:1190-1195) and can refuse the intent.
- floorplan-intent.json: schema stays 1 (floorplan.py:56). Top-level keys we use (schema, kind, board, units, envelope, blocks,
  keepouts, edge_connectors, decaps, must_lock, legality_budget, severity, context) are all in the accepted set (floorplan.py:347-353;
  the set only grew). Not checked: block/edge/decap sub-keys.

D. Output formats our checks parse (READ):
- check_floorplan `JSON_SUMMARY:` line: every key in the v0.21.3 summary (board, intent, pass, rules_run, rules_skipped, violations,
  violations_by_rule, errors, warnings, blocks*, parts_*, cutouts, edge_contours, budget_abstained*) is still emitted; v0.24.18 ADDS
  complete, not_graded, budget_dispositioned, edge_seating_*, decap_pins_*, rules_dark_undispositioned (floorplan.py:14470-14530).
  Our predicate `rules_run >= 8` is the one to re-measure: the grader gained rule_assembly_side, rule_decap_pin_distance,
  rule_decap_ungraded, rule_proximity, rule_keep_away, rule_link, rule_pair_series, rule_replicate, rule_template, rule_cover,
  rule_mountable, rule_pins_to_edge, rule_array_formation (floorplan.py), which run only when the intent declares what they read, so
  the count for our intent may stay 8 or may not (INFERRED).
- Exit codes: check_floorplan 0/4 and UNPLACED_EXIT unchanged in shape (not diffed in full).
- route.py's JSON_SUMMARY / JSON_SUMMARY_MIN and route.log wording (boxed_in_static, "No route found after N iterations", the
  "In-run DRC floors" line): NOT diffed. route.py grew from ~5.7k to ~12.6k lines, so any log-scraping check must be re-validated on
  a real run.
- place_simple writes per-seed boards, `s<seed>.log`, `--json` per seed, and `judge.json`; place_seed's log format is gone, so the
  "polish walked ... re-seated" and "decap for <IC> pad(s) near" lines the 405 diagnosis tallies no longer exist.

E. Python and build:
- Python 3.9+ (README Requirements; router built abi3-py39), unchanged from v0.21.3. Rust crate 0.21.1 -> 0.24.18 (pyo3 0.23 both).
- requirements.txt gains floors: numpy>=1.22 (was 1.21), shapely>=2.0 (was 1.8), and two NEW packages: Pillow>=9.2 and ortools>=9.15.
  krt.constraints.txt pins only numpy, scipy, shapely (2.2.0 satisfies 2.0), so Pillow and ortools would be unpinned until added.
  Pillow is raster-path only; ortools is the bus step only (`--bus-step`, off by default), neither needed for place_simple/route.py
  per the requirements comments. INFERRED that a venv without them still runs both.
- build_router.py `--from-source` still exists (build_router.py:499), cargo still required.

=====================================================================================================================
Q4. Changelog / release notes
=====================================================================================================================

No CHANGELOG file in the tree (docs/release-pipeline.md says CI publishes GitHub Releases). Release notes: `gh release view <tag> -R
drandyhaas/KiCadRoutingTools` (read-only). Releases with notes exist for v0.21.4, .5, v0.22.0, .1, v0.23.0, .1, .7, .8, .9, v0.24.0-.5,
v0.24.18 (16 of the 53 tags; the other tags carry none). Entries that touch the topics asked:

Placement of decoupling capacitors
- v0.21.4: "#701/#704: a declared keep-out is enforced, and a decap limit can be authored".
- v0.21.5: "#705/#792/#794: the decap rule measures the wrong thing, on a set it disagrees about, inside a horizon that hides the worst
  case".
- v0.23.0: "#1051 ... declared arrays, fixed poses, rigid blocks and decap tethers, enforced by the seeder and quench"; "seeder gates tell
  the truth - ... honest repair + opt-in decap rung, tether-aware reseat basis"; "Decaps and their owner ICs on a pile: stage-3.5 claim
  (opt-in)"; "#1143 ... per-cap decap_ungraded".
- v0.23.7: the grouped-placement rewrite (place_simple replaces seeder, polish, loop, portfolio CLIs; commit f87f1593c unifies the
  decap rule); "a part that draws no courtyard is seated on its body and pads".
Edge connectors
- v0.23.1: "P2: edge connectors classified, seated and graded by the mating face (#1155 #1201 #1176 #1172 #1174)" (PR #1239).
- v0.24.1: "#1116: no via is placed inside an edge connector's contact finger".
Zone containment / exclusivity
- v0.21.4: "#793/#799: ... a zone a keep-out leaves no pose in is accepted". #797 (exclusive-zone seat refusal) is in no release note; I took v0.21.5 from `git tag --contains 11baa9f8c`.
- v0.23.7: "Overlaps between parts that are both locked ... are waived in the intent"; "Parts are kept off a castellated pin frame's pad copper".
Clearance relaxation
- v0.22.0: "#530: KiCad-standard design rules - sizes as asked, rules and classes honoured, escalation disclosed" (the `--escalation` policy).
- v0.22.1: --clearance-ceiling honoured by bga/qfn fanout; "a grade now records which clearance floor it used (graded_clearance)".
- v0.24.x: per-net rule-area clearance rules, hole_clearance rules (many #1843/#1853/#1897/#19xx entries); "--escalation off: ship and
  route to the project's declared DRC rules" (v0.24.3); "Plane region joins obey --escalation per net" (v0.24.3).
Routing order / fine-pitch escape
- v0.23.9: #1763 half-grid reconciliation rung (via the commit; the release-note body for v0.23.9 does not list it, the commit does).
- v0.24.5: "Router: a net's lane is priced, not rewarded (attraction removed; crate 0.24.5)": behaviour change in the Rust router.
- v0.24.18: "Rescue: a far way for a walled-in gap, kept only where it closes its net ... island-first searches"; bus step; QFN lattice
  fanout (experimental).
Nothing in the notes mentions a change to how a 2.0 mm part-to-part spacing is requested from the placer.

=====================================================================================================================
What this means for the controller's choice (facts, not a recommendation)
=====================================================================================================================

1. D1-D5, E1 and the decap/zone causes in the 405 report are addressed (or made moot) by the v0.23.7 placer, but only for a placer that
   this repository does not yet drive.
2. Adopting it is not a re-pin; it is replacing the placement stage: new CLI, a new required groups file, no `--clearance`, no
   `--force/--repair/--no-polish/--anchors-first`, new logs. The 2.0 mm G315 spacing has no flag path (Q3.B).
3. The routing-side options stay engine work either way: the strap patch is still needed (or `--escalation board`, untested), R3 is
   only partly met (#1763 rung, after the main pass, cell-budgeted).
4. Not measured anywhere above: whether place_simple gets the bench board to zero unseated parts and a passing grade at 405 x 108.
   That needs a run, which this brief forbids.
