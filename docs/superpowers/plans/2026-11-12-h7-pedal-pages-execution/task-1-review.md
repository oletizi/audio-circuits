Task 1 review: Multi-unit packages lower without loss (spec C6), 04ce50e..4dd49d1

### Spec Compliance

- ✅ Spec compliant, judged with the controller's two rulings: `symbolUnitPins(block)` in place of a per-unit `symbolPins(libId)`, and off-board multi-unit parts left refusing.
  - Every listed file has its hunk. `lib/kicad/symbol-library.ts` (diff 388-550): `supportedUnitSymbols` is replaced by `unitSubSymbols`, `singleUnitSubSymbols` and `symbolUnitPins`. `lib/kicad/from-network.ts`: `pinNumberFor` is at diff 147-156 and `everyPin` at 177-181. `pinNumbersFromTable` has no hunk because it already composes `everyPin` with `pinNumberFor` (checked at from-network.ts:116-125), so it picks up the change. `toImportedNetlist` is at diff 203-213. `tools/draught/intent-from-network.ts` is at diff 2485-2487. `lib/kicad/sheet-agreement.ts` `resolvePins` is at diff 287. `tests/circuits/sheet-pin-numbers.ts` is at diff 790.
  - Fixture created: `tests/fixtures/dual-opamp-board/` (diff 2083-2158), with its drafted sheet, RECORD.md and replay.
  - `tests/kicad/multi-unit.test.ts` holds all six of the brief's tests. Its first test takes the pin numbers from the installed symbol (`stockDualNumbers`, diff 2216-2227) and does not type them in. The 3-unit test uses OPA2197xD for the mechanism only (diff 2365-2377).
  - Refusal with no symbolPins: `unit-pins.ts` diff 672-680 names the component and its units.
  - `symbolStrokeSegments` stays refusing with the reason the brief asked for (diff 574-580).
  - TOOLING.md C6 records the measured lines (diff 41-92).
- ⚠️ Cannot verify from the diff: the carrier sha256, the module-page replays, verify.sh 17 PASS and the full suite. These rest on the implementer's report only; I did not re-run them. The controller may spot-check `drafted/h7-platform/h7-carrier/repair/replay.sh` if desired.
- Brief Step 4 says "draft with `make draw`". The replay runs `tools/cli/draw.ts`, the program `make draw` runs, from a scratch directory. It follows the two-block-board precedent and gives its reason (replay.sh diff 2042-2046). Not a deviation of substance.

### Strengths

- The whole `symbolPins` table is checked once, in `symbolPinTable` (unit-pins.ts diff 667-714). It catches a missing pin, an extra pin, a stray key, a unit named `package`, a number given to two pins, and a key collision. Every refusal says what is missing and why it is not defaulted.
- Only one table feeds every path (intent, netlist writer, comparison map, Pultec builder). So the paths cannot disagree on numbering.
- The test reads the stock pin numbers off disk by name and electrical type, and the fixture is required to equal them. That follows the "verify against the thing itself" rule.
- The fixture's commit includes everything needed to remake it: the intent, the replay with a sha check, and a record of the ERC result.

### Named-risk checks

1. Do the controls exercise the lowering path, and could they fail?
   - Swap control (test diff 2322-2327): the swapped table goes through `pinNumbersFromTable` → `symbolPinTable` → `resolvePins` (`pinKey`), and is compared against a fresh export of the unchanged sheet. IN_A becomes U1.5 in the model while the sheet has U1.3, so `netMembership` cannot be empty.
   - It can fail. If `pinKey` collapsed unit pins to their bare names, `symbolPinTable`'s `out.has(key)` check (diff 702) would throw. If the per-kind path were still used, numbering would not depend on `symbolPins` at all, the swap would leave the result unchanged, and the assertion would fail.
   - Duplicate control (diff 2329-2334): see Minor 1.
2. Is single-unit lowering unchanged? `isMultiUnit` is `units.length > 1` (diff 617-619). `pinKey` returns the bare pin unless the part is multi-unit (diff 622-624). `pinNumberFor` takes the old path whenever `isMultiUnit` is false (diff 148). The one existing `symbolPins` declaration, `circuits/opamp-buffer.ts:144`, is single-unit, so it still takes the per-kind path. Checked by grep.
3. Can the `<unit>/<pin>` key misnumber silently?
   - A collision between a package pin literally named "A/in+" and a unit key, or a unit name containing "/", reaches `out.has(key)` and throws (diff 702).
   - The other users of `everyPin` are `padOrderFor` (from-network.ts:146) and `tests/circuits/sheet-model.test.ts:15`. Both pair `everyPin` keys with `pinNumberFor`, or with `indexOf` on the same keys (diff 213), so producer and consumer agree.
   - The off-board pad order for a multi-unit part would have to name `A/in+` keys. That stays under the ruling.
4. Are the fixture sheet and replay consistent with the model?
   - `shasum -a 256` of the committed sheet is b345f056f147bd2552dbd2f5acecd2177ae0d9f997e72ba36e48b0b049bdfdb4. That equals `PAGE` in replay.sh (diff 2056) and the sha in RECORD.md (diff 820).
   - intent.json (diff 1950-2026) matches the net table the test expects (diff 2284-2291) and the model (diff 2134-2140).
   - The sheet places TL072 units 1, 2 and 3 under one reference, U1 (diff 1835-1919).

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. `tests/kicad/multi-unit.test.ts:170-175` (diff 2329-2334): the duplicate control never reaches the round trip. `pinNumbersFromTable` throws in `symbolPinTable`'s duplicate-number check (unit-pins.ts diff 694-700) before `compareSheetToModel` or the export are used, so the `exported` fetched at diff 2332 is unused by the assertion. The control does fail on the defect, so it is valid as a refusal test. The brief's "fails the round trip" is met only in the sense that a refusal blocks it. RECORD.md says "refused", which is accurate. If wanted: also assert that `resolvePins`'s own `claimedBy` guard refuses when given a hand-built duplicated map, so the comparison's defence is exercised independently of the table check.
2. `lib/kicad/symbol-library.ts` is now 500 lines by `wc -l`. The report says 498. The constraint is "files under 500 lines", so the file sits at the limit and the next addition will cross it. Consider splitting the pin readers (`readPin`, `pinsOf`, `symbolPins`, `symbolUnitPins`) into their own module.
3. `circuits/optical-compressor/parts/sidechain.ts` and `audio-path.ts` declare two-unit op-amps with no `symbolPins`. No board or tool lowers them today (grep of boards/, tools/ and drafted/ found nothing). Any future lowering will now refuse loudly instead of silently putting both sections on A's pins, which is the intended effect. Neither the TOOLING.md C6 section nor the report mentions these as the next callers to hit the refusal.
4. `lib/kicad/symbol-library.ts` diff 546: `symbolUnitPins` calls `pinsOf` over all units only for the cross-unit duplicate check and discards the result. A short comment on that line would keep it from being removed as dead code.
5. `lib/kicad/unit-pins.ts` diff 636: `table[key] ?? {}`. An absent unit entry is reported per pin ("has no entry in part.symbolPins.B") and not as "unit B missing". It is still loud and names the location; noted only for consistency with the no-fallback rule.

### Assessment

**Task quality:** Approved

**Reasoning:** Every lowering path reads one checked, unit-aware table, and single-unit parts are provably on the old path. The swap control truly exercises the comparison and could fail. The duplicate control is a refusal check, not a round-trip check (Minor 1). The fixture's sheet, sha, replay and intent agree with each other and with the model.
