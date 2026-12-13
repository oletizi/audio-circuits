Engine strap-width fix (Task 10, ruling R29) - report

STATUS: DONE. The pinned engine, as this repository builds it, now lays ground straps at the board's fab track floor. Proved on seed 2's
placed board: narrowest /GND track 0.25 mm, track_width DRC 0, routed-survey pass.

COMMITS (all pushed to feature/digital-pedal-platform)
- cb1af90d krt: a committed engine patch so ground straps honour the fab track floor
- 79e9a8a8 h7 Seed bench: record CR-BENCH-ENGINE-STRAPS
- 3a9969e3 krt: invocation record re-proved on the patched engine (build/krt/invocations.json, tracked; only engineCommit changed)

1. UPSTREAM CHECK (read-only; a bare clone of the public repo in scratch)
- Newest tag v0.24.18 (e63874dfa7dd...; it is a lightweight tag). The default branch is 4773 commits past v0.21.3.
- Checked route.py at v0.21.3, v0.22.0, v0.23.0, v0.24.0, v0.24.5, v0.24.18 and the default branch head (75b90af5): each has the same two
  in-run finalize calls to repair_planes, and none passes min_track_width. routing_defaults.REPAIR_MIN_TRACK_WIDTH is still 0.2 at head.
  plane_region_connector at head still tries min_track_width first.
- So no release fixes it. krt.pin was NOT re-pinned; the "what else changed between releases" question does not arise.

2. THE PATCH
- tools/krt/patches/route-finalize-strap-floor.patch (one file, py_router/route.py, +19 lines). After the finalize imports repair_planes,
  it computes _strap_w9 = max(REPAIR_MIN_TRACK_WIDTH, fab_tiers.fab_floor_for_param('min_track_width', <board copper layer count>)) and
  passes it as min_track_width to BOTH _rdp_engine calls (the GUI/return_results branch and the CLI file branch). It prints
  "Plane finalize: strap min width <w>mm (fab track floor)". It raises (caught and printed loudly by the finalize's existing handler) if
  the board declares no copper layers.
- Why that value: it is exactly what repair_planes' own CLI pins --min-track-width to (enforce_fab_floors, issue #513 item 9). With
  --fab-overrides the ladder is one hard rung, so the floor is the override (0.25 on the bench). Without overrides the 2-layer floor is
  0.10 and max() keeps 0.2, so an unpatched-equivalent board routes as before.
- krt.pin gains a repeatable `patch <repo-relative path>` field, with a comment saying why this patch exists. readPin now refuses any
  other field given twice.
- tools/krt/acquire.ts: buildIdentity(pin) = commit + "+<patch basename>@sha256:<digest>" per patch. acquire resolves it first (a patch
  missing from disk refuses before anything runs), drops the stamp, clones if absent, `git reset --hard` (discards an earlier build's
  patch; untracked .venv and router library kept), checks out the commit, then per patch `git apply --check` (refuses loudly: "no longer
  applies ... never skipped ... re-make it or drop it from krt.pin", tree left unstamped) and `git apply`, then builds and stamps the
  identity. ensureBuilt compares the stamp with the identity, so a bare-commit stamp or a stamp from an edited patch re-acquires.
  builtCommit keeps its name and now documents that it returns the build identity.
- Stamp after `make krt`: 749cfa8333765288a807f825064b68015fd10ea9+route-finalize-strap-floor.patch@sha256:68c8a28df6e94afc254a432e685058ce45d3d1ffa8952c716507a9bc07b9158e
- `make krt-preflight`: all 5 operations held on that identity.
- Tests: tests/krt/acquire-patches.test.ts (8 tests): readPin collects patches / refuses duplicates; identity form; order reset <
  checkout < apply --check < apply < build and the stamp names the patch; a non-applying patch refuses, builds nothing, leaves unstamped;
  a bare-commit stamp re-acquires; an edited patch re-acquires; a missing patch refuses before any command; the committed krt.pin names
  the patch and it gives both finalize calls the floor. tests/krt/acquire.test.ts: Pin literals gained `patches: []`.

3. PROOF RUN (patched engine, `bun tools/pcb/run-layout-cli.ts <staged> --from-placement <placed> 2`, nohup)
- Staged fresh at 150x108 by stageCandidate (scratchpad/straps-stage.ts) into
  /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/straps-proof/150x108
  Placement: copy of drafted/h7-seed-bench/h7-seed-bench/size-search/150x108/runs/2/placement/h7-seed-bench.kicad_pcb, sha256 259f8cce...
  (identical to fix round 4's proof input). About 23 min.
- Record: .../scratchpad/straps-proof/150x108/runs/2/run.json (engineCommit is the patched identity). Log: .../scratchpad/straps-proof.log
- route.log: "Plane finalize: strap min width 0.25mm (fab track floor)".
- Measured with scratchpad/straps-measure.ts on the final board (same script on fix round 4's final board reproduces its 174):
  - narrowest track overall 0.25 mm; /GND widths {0.25: 179, 0.3: 444, 0.5: 61, 0.8: 55, 1.0: 43}; 0 tracks below 0.25 (was 174 /GND at 0.2).
  - KiCad DRC (all severities): track_width 0 (was 174). Remaining errors: courtyards_overlap 199 (cap), clearance 50, annular_width 32,
    silk_over_copper 2; unconnected 128. Error total 283 = 457 - 174.
- Every check:
  - PASS: isolated-copper, pour ({B.Cu: 14}), model, fab-floor-not-relaxed, engine-project-fab-standard, routed-survey (NEW: "no copper
    below the fab floor; no part moved"), anchors-unmoved, volumes, faces, orientations.
  - FAIL: grade (check_floorplan exit 4), policy (117: zone_containment 74, decap_distance 24, edge_connector 16, legality 2,
    zone_exclusive 1), drc-routed and drc-unrouted (283 errors, 199 courtyards_overlap, 128 unconnected), model-parity-drc (same),
    engine-drc (check_drc exit 1, 55 violations), engine-connected, kept-parts (178), heights (J22 under the Seed).
  - REFUSED: schematic-parity (capped at 199; model-parity-drc fails, R44).
  - Verdict: fail. The track_width part of 5b is gone; 5a (82 in-footprint errors) and the placement-dependent failures remain.

TESTS
- `bun test tests/pcb tests/krt`: 473 pass, 3 fail - exactly the 3 known box failures (anchors-check "anchors survive the run",
  run-layout R30, input-set "declares every role"). bun run typecheck clean.
- Box version: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype` holds. The prototype .kicad_pro working-tree modification was there before I started; untouched, uncommitted.

CONCERNS
1. Every record bound to the engine changes identity: the committed 150x108 size-search record (seed 1 "fail", made on the unpatched
   engine) will NOT resume on a relaunch, and runs/run.json written before this record the bare commit. That is intended (a different
   engine), but the search restarts that size from scratch.
2. The patch is local to this repository. Any re-pin must re-make it or drop it once upstream carries the change; acquire refuses
   loudly if it does not apply. No upstream issue was filed (outward-facing; not put to the owner).
3. The patch changes only the in-run finalize's strap floor. I did not audit other engine paths for sub-floor copper; on this run none
   appeared (narrowest anything 0.25), but that is one board.
4. Still blocking any pass: 5a (J19, Q1/Q3/Q4/Q5, U15 clearance/annular, 82 errors, a criteria/footprint decision) and the placer's
   out-of-bounds parts.
