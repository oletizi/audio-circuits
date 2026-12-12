Task 3 review: the carrier as blocks, cut one unchanged (0ab31233..6669ef33)

Reviewer: task reviewer (read-only). Diff read in full from the review package; the brief, report and global constraints read. Checks run are listed with each item.

## Spec Compliance

- ✅ Spec compliant, with one justified deviation from the brief, set out below (Extra: the port list).
  - `circuits/h7-platform/carrier/cut-one.ts` exists (177 lines) and `cutOneBlock(): Network` holds cut one's part-building, moved verbatim (diff 313-495 against the deleted 97-299 block: same `make`, `parametersFor`, `contractNets`, `rowPins`, sources, ids, pins and values).
  - `h7Carrier()` is composed only of `include()`d blocks (carrier-board.ts:62-68, review package 290-299), with identity port binding.
  - `BLOCKS` holds only `carrier`, and a module-load check refuses any entry that departs from `CARRIER_BLOCKS.blocks` at its index (carrier-board.ts, package 150-177). That check throws with a reason. It is not a fallback.
  - `DESIGNATORS` is re-keyed `carrier_<id>` with every reference unchanged (package 302-312 against 139-148). `PIN_NUMBERS` is unchanged. `PAGE_GROUPS` and `drawingPages()` follow the pedal pattern, and `carrier-board.drawing.ts` goes through `drawingPagesFromNetwork` (package 55-64).
  - The fixture was committed before any edit. 5bcf0612 touches only `tests/fixtures/h7-carrier-cut-one-components.json` (`git show --stat 5bcf0612`).
  - Check run: I extracted 0ab31233 with `git archive` into the scratchpad, ran `JSON.stringify(h7Carrier().components)` there, and compared it with the committed fixture. Result: **IDENTICAL**, 31 components. So the fixture is the pre-move model, not a snapshot of the new code.
  - Both named tests are present: h7-carrier.test.ts "cut one's components are unchanged by the move" (package 861-867) and "every component has one designator, and the references are cut one's" (package 870-876). The existing tests are re-keyed through `id()`.
  - The round-trip entry still binds and was not moved to `test.todo`. Check run: `bun test tests/circuits/drafted-kicad-round-trip.test.ts -t h7-carrier` gave 2 pass, 0 fail. Nothing under `drafted/` changed (`git diff --stat 0ab31233..6669ef33 -- drafted/` is empty).
  - Extra (justified): the brief lists the ports as GND, VIN_MOD, 3V3_D and the four SAI nets, and the controller added VIN_IN. The implementation ports every socket net (the 36 contract signals and RESERVED_16..19) plus VIN_IN (cut-one.ts `cutOneBlock`, package 493). The reason is sound: `checkInterface(h7Carrier(), ...)` reads the contract names at the root, and private nets would be renamed `carrier_LED1` and so on. It follows the pedal's `interfaceBlock` precedent. All the required ports are present and asserted (h7-carrier.test.ts, package 887-894). This is a departure from the brief's wording, so the controller should accept it explicitly. Its cost lands on Task 5 (Minor 3).
- ⚠️ Cannot verify from this diff: whether every module and pedal page keeps its sha256 and its `verify-root.sh` passes (global constraint). Nothing in the diff touches a pedal or module page source except `pedal-rulings.ts`, and its values are read from components shown identical to the pre-move ones. The report cites verify.sh with 17 PASS. I did not run either.

## Strengths

- The fixture discipline is real. It was pinned in its own earlier commit, and it matches the pre-move code byte-for-byte when that code is re-run from 0ab31233. The test compares in two ways (package 864-866): the bare block against the fixture, and the composed carrier with the prefix stripped against the fixture. Either one fails on any changed id, kind, value, part, pin, net or provenance.
- The references are pinned literally (`CUT_ONE_REFERENCES`, package 849-858), so re-keying cannot silently renumber. Combined with the id-set equality and the uniqueness assertion, this gives exactly one designator per prefixed id.
- The rail-budget and VBUS-sense lookups refuse loudly on a missing id:
  - `component()` throws (rail-budget.ts:66-68), and so do `dummyResistorBehind` (rail-budget.ts:89-102) and `ohms`/`farads` in vbus-sense (vbus-sense.ts:72, 79-87).
  - `railDraw` throws on any rail component without a `RAIL_LOADS` key (rail-budget.ts:145-156). So a wrong prefix would refuse every carrier part; it could not pass silently.
  - The existing numeric rail and VBUS tests still pass with prefixed keys. Check run: `bun test tests/circuits/h7-carrier.test.ts` gave 26 pass, 0 fail.
- `pedal-rulings.ts` reads `cutOneBlock()` by unprefixed id (package 538-553). Because those components are identical to the pre-move `h7Carrier()` components, `carrierValue` returns the same numbers, and the refusal message is updated to name the new file.
- `h7-pedal-usb.test.ts` compares the pedal's USB block against `cutOneBlock()`, where private nets stay unprefixed (package 1143-1150). So the exact part-for-part comparison keeps its strength. Against the composed carrier it would have needed the prefix stripped.
- The moved draw test is a real check:
  - `STAGED_DRAFT` pins the one-page path's output, and the only change to `tools/draught/draw-sheet.ts` is a comment (package 2511+). So the HEAD sha equals the 0ab31233 sha by construction.
  - Check run: `bun test tests/draught/draw-pages.test.ts -t "staged board still drafts|h7-carrier, composed"` gave 2 pass, 0 fail, 16 s.
  - The carrier's draft is still covered: the new test (package 1237-1254) requires exit 0, one `page carrier:` heading, `carrier/carrier.kicad_sch` on disk, and no `NO INDEPENDENT NETLIST`. So the per-block partition check ran against the declared flat netlist, and that check refuses on disagreement (RECORD.md records it refusing on C4).
- There is no `any`, no `as` cast and no `@ts-ignore` in the changed code (`expect<unknown>` is a type argument, not a cast). Imports are relative with `.ts`. Files: carrier-board.ts 82 lines, cut-one.ts 177, h7-carrier.test.ts 325, rail-budget.ts 160. No commit in the range carries AI attribution (`git log --format=%B 0ab31233..6669ef33` shows no Co-Authored-By and no Claude line).

## Issues

### Critical (Must Fix)

None.

### Important (Should Fix)

None.

### Minor (Nice to Have)

1. **The carrier's committed repair replay is now broken, and that is recorded only in the gitignored report.**
   - Where: `drafted/h7-platform/h7-carrier/repair/replay.sh:18,53-57`.
   - What: the replay checks `make draw` against the flat start sha `f5c427e8...` and copies `build/draw/h7-carrier/h7-carrier.kicad_sch`. A pages board no longer writes that file, so the replay stops at step 1. It does refuse by name, so the failure is loud, not silent.
   - Why it matters: CLAUDE.md holds that a replay reaching the page's sha256 is part of the artifact, and that a defect left unfixed goes in a comment beside the code. The `carrier-board.drawing.ts` module comment (package 39-42) says the committed page is the flat one and that Task 5 redraws it. It does not say the replay no longer runs.
   - Fix: add one sentence to that comment, or carry it into Task 5's brief. `drafted/` is off-limits, so the comment belongs in the drawing module.
2. **The composed-side comparison strips the `carrier_` prefix from every net, so it cannot tell a port net from a private one.**
   - Where: `tests/circuits/h7-carrier.test.ts` `unprefixed`/`cutOneAsComposed` (package 817-839).
   - What: if a shared net (for example VIN_MOD) silently became private, the composed comparison would still pass. The separate ports test (package 887-894) covers the named nets, so nothing is uncovered today; the composed comparison is weaker than its name suggests.
   - Fix (optional): assert that the set of nets the stripping changed equals the block's private nets.
3. **The port list is wider than the brief's, and drawing kinds were dropped. Both are recorded for Task 5.**
   - Port list: cut one now exposes about 41 ports. Each becomes a hierarchical label and a sheet pin when Task 5 draws the hierarchy.
   - Drawing kinds: `CARRIER_DRAWING.netKinds`, which marked GND as ground and the rails as power, is gone (package 51-54), because page intents force kind `signal`. This matches the pedal's path.
   - Why it matters: neither is wrong for Task 3, but both change what Task 5 will draw. The controller should carry both into Task 5's brief instead of leaving them in the report alone.
4. **The prefixing rule is spelled out three times.**
   - Where: `rail-budget.ts` (package 578-579), `vbus-sense.ts` (package 659-660) and the test's `id` (package 812). Each defines its own `cutOne = (id) => \`${CUT_ONE_PREFIX}_${id}\``.
   - Why it matters: it encodes `include()`'s separator in three places.
   - Fix: export one helper from `carrier/cut-one.ts`. This is small.
5. **`STAGED_DRAFT` is self-measured.**
   - Where: `tests/draught/draw-pages.test.ts` (package 1196-1199).
   - What: the old pin `f5c427e8...` was anchored to an independent record (`REPLAY.md`). The new sha appears nowhere else in the repository. That is acceptable for a regression pin: no one-page code changed in this diff, and I confirmed the sha at HEAD. But the test name's "still drafts to its measured sha256" means "measured by the implementer at 0ab31233", not "matches a committed artifact".

## Assessment

**Task quality:** Approved

**Reasoning:** The move is shown to be verbatim, against a fixture I confirmed was generated by the pre-move code. The references, rail and VBUS lookups, pedal values, round-trip binding and the carrier's draft coverage all hold under focused re-runs, and the prefixed lookups refuse loudly. The remaining items are recording and robustness polish, mostly to carry into Task 5's brief.
