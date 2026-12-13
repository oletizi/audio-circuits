Task 2 review, 6f2de72a..3468d083

Spec compliance: ✅ (no gaps against the brief, CR-BENCH-JUNCTION-FOOTPRINTS, CR-BENCH-WIRE-HOLE, CR-BENCH-PIN-NAMES or spec ruling 2)

Quality: sound, two Minor test-strength points and one Minor footprint point. Nothing Critical or Important.

What was checked
- Eight specs, in the pad order of CR-BENCH-PIN-NAMES. Names follow `Junction_1x0N_P2.54mm_<pins>` with `+9V` written `9V` in the name only (junction-footprints.ts:42-57).
- Pads are not typed. `installedHeaderPads` parses the installed `PinHeader_1x0N_P2.54mm_Vertical` and `padForm` copies position, shape, size, drill and layers (junction-footprints.ts:72-117). The generated files show pad 1 rect, the others circle, 1.7 mm pad, 1.0 mm drill, at 2.54 mm steps. I confirmed the installed 1x04 file has `(pad "1" thru_hole rect` followed by circles. The test compares the generated pads to the installed file with the pad number blanked, so the claim is checked and not only asserted (test:76-85).
- Wire hole: the source is cited in decisions.md and in the generator header. 1.0 - 0.762 = 0.238 >= 0.2. The generator throws if a copied drill ever falls under the margin (no fallback). The decision record says openly that the sheet is a six-conductor shielded cable and not a hook-up wire sheet. The conductor figure is still the 22 AWG 7/30 strand's, so I accept it. It is the owner's ruling to override.
- Silkscreen: pin names are fp_text on F.SilkS, 1.3 mm right of each pad, left-justified. The pad radius is 0.85 mm, so about 0.45 mm of clear space remains. The Value is on F.SilkS above pad 1. Text size 1 mm with 0.15 mm stroke is read against RULE_MINIMUMS from tools/pcb/fab-standard.ts. The courtyard right edge is computed from the longest pin name.
- The isolation constraint holds. The test resolves the KiCad directory with `defaultFootprintDir(KICAD_CLI)` and imports no prototype path. The prototype directories are unchanged, and only bench files and decisions.md are touched. No `any`, `as` or `@ts-ignore`. Files are under 500 lines, and imports are relative with `.ts`.
- TDD: RED is recorded, with a missing-module failure.

Named risks
1. Do the generated pads equal the installed PinHeader files? Yes, by construction and by a test that reads the installed file. I did not re-run the suite.
2. Does the Value text overhang the courtyard? Yes. The Value is centred at x=0 and is the whole footprint name, up to 39 characters at 1 mm, so it extends roughly 20 mm each way. It does not matter if Task 3 sets the Value to the item name (POS1, IN L, ...), which is the plan's intent. See finding M3.
3. Did avoiding the footprint-name sweep weaken a test? Not materially. No existing test was edited. The only change is inside the new test, which writes `"Junction_1x02_P2.54mm_+9V-GND".replace("+9V", "9V")` instead of the literal `h7_seed_bench:Junction_`. The assertion still checks the real 9V name. It is awkward, and it covers only one of the eight names. See M1.

Findings

Minor

M1. Name test is thin and indirect. tests/circuits/h7-seed-bench-junction-footprints.test.ts:72 checks one name through a `.replace` workaround (which exists only to dodge the sweep), and line 73 checks only the count of fpids. The name rule (`1x0N`, the `9V` rewrite, pin order) is covered for no other spec, and `JUNCTION_FOOTPRINTS` keys and values are never checked.
Fix: assert the full list of eight expected names written as literals, and assert `JUNCTION_FOOTPRINTS` maps each pin-list key to `h7_seed_bench:<name>`. If the sweep objects to the literals, fix the sweep's matcher and do not contort the test.

M2. Regeneration test cannot see stray files. test:144-153 compares only the eight expected names. A stale or hand-added `Junction_*.kicad_mod` in `footprints.pretty` would pass the byte-for-byte check, which weakens the CR-BENCH-JUNCTION-FOOTPRINTS claim that a hand edit fails. The temp-dir cleanup also does not run if an assertion throws (use try/finally).
Fix: list the library's `Junction_*` files and expect the set to equal the spec names.

M3. Value text is wider than the courtyard. junction-footprints.ts:152-153 centres the full footprint name on x=0 at y=-2.4. If any placement leaves the Value as the footprint name, 30-40 mm of silk lands on neighbouring parts.
⚠️ Cannot verify from diff: whether Task 3 overrides every junction's Value with the item name. Fix: have Task 3 assert that a placed junction's Value is the item name, so that this footprint's Value is never what prints. If the owner wants the library to stand alone, left-justify the Value.

M4. The beside-the-pad test (test:93-112) checks only that the text's y equals the pad's y and its x is greater than 0.85. It does not check that the text fits inside the courtyard or stays clear of the neighbouring pad's text. With a 1 mm height on a 2.54 mm pitch and the generator's width estimate this holds today (the longest name, NODE, ends near 5.3 against a courtyard edge of 5.55). A test that computed the estimated text extent against the courtyard would pin it.

Not an issue, noted: the `KICAD_FOOTPRINTS` env override is the existing convention for locating the install. It is not a fallback of data, because a missing file throws.
