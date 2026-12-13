### Finding Verdicts

- **(a) The six pots panel_rv_pos1..6 carry no footprint in h7SeedStack** - ADDRESSED. `applyKeptForms` (panel-parts.ts) now gives each kept part its `ALREADY_PANEL_MOUNT` footprint and pads, and it is wired into `h7SeedStack` (stack.ts). The pot entry carries `pads: POTENTIOMETER_PIN_NUMBERS` (ccw 1, wiper 2, cw 3), and `keptFor(fits)` drops the pot entry when no position takes the pot fit. The new test "every component of the stack has a footprint that resolves on disk, for every fit" fails on any component without a footprint, runs over all 64 fits, and rejects an `h7_seed_prototype:` prefix. The lamps, which had the same gap, are covered too (`LED_THT:LED_D5.0mm`, cathode 1, anode 2). The focused run of tests/circuits/h7-seed-stack-panel-parts.test.ts passed 12 of 12.
- **(b) Controller ruling: PTV09A-6 footprint copied byte for byte, box library not read, bushing cited** - ADDRESSED.
  - Hash: the stack's footprints.pretty copy hashes to 99e786f5...c8ab, and `git show 1b41307e:circuits/h7-seed-prototype/footprints.pretty/...` hashes to the same value. The copy is byte-identical. `COPIED_FOOTPRINTS` records the name, hash and origin, and a test holds the file to the hash and holds the directory listing to STACK_FOOTPRINTS plus COPIED_FOOTPRINTS.
  - Box library: the test no longer imports `h7-seed-prototype/footprint-library.ts`. It resolves from the stack's and the bench's libraries only. The only remaining `h7-seed-prototype` mentions in circuits/h7-seed-stack/*.ts are provenance strings (footprints.ts:131, 138).
  - Bushing: the source string and decisions.md cite Bourns PTV09 REV. 01/25 p. 3 for the threaded bushing (M9 x 0.75, 5.0 of thread, 8.4 to the front face). They cite the p. 3 Mounting Hardware drawing for the nut (11.0 across flats, 2.0 thick) and washer (15.0 OD, 0.4 thick), and p. 1 Hardware for the one washer and one nut supplied. They also cite the p. 1 recommended layout.
- **Minor 1 (PJ-011A origin wording)** - ADDRESSED. The footprints.ts descr and the regenerated .kicad_mod now say "Origin on the M13 thread axis, the housing's centre, which is where the panel hole is drilled". They also say the plug opening and pin sit 2.00 +-0.15 off it, read as (0, -2.00). decisions.md matches. The test that holds the committed file to `footprintText` passes.
- **Minor 3 (hard-coded button MPN)** - ADDRESSED. `BUTTON_FIT_MPN` and the PANEL_SUBSTITUTIONS entry's `benchMpn` now come from `requireMpn(BUTTON_KEPT.mpn, ...)` (panel-parts.ts), which imports from h7-seed-bench/parts.ts. `POT_FIT_MPN` uses the same pattern. A missing MPN throws with a message naming the file.

### New Breakage in the Fix Diff

None. Two minor remarks that do not block:
- The footprint's `generator` string is "h7_seed_prototype_small_pots", a consequence of the byte-for-byte copy. It is harmless.
- decisions.md says the controls-board task must add this fpid to `MECHANICAL_PADS` (lib/kicad/footprint-pads.ts). That is recorded, so the `MP` pads are not lost.

The copy is not tied to the original after the copy. Nothing re-checks it against the box version's file, but the hash pin does what the ruling asks.

### Out-of-Scope Observations

None.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage.
