### Spec Compliance

- ✅ Spec compliant for steps 1-3 and the dispatch additions: the test (`tests/circuits/h7-seed-stack-pinout-render.test.ts:15-43`) names every pin once, every bus net, and byte-identical re-render. The script writes SVG and PNG (`render.ts` main, magick `-strip`). `NET_DESCRIPTIONS` is a table, and a missing entry throws in `render.ts` `descriptionOf` and fails the test (the module throws before assertions). Reserved pins are drawn as dashed spare boxes (`render.ts` `pinSvg`, null-net branch) and counted by the test. Fill colour comes from `NET_CLASSES`, and the key lists six classes.
- ⚠️ Cannot verify from diff: the subtitle in `render.ts` (`renderPinoutSvg`) says "Each board carries every pin". That is a claim about all seven boards, not derived from `bus.ts` in this diff. The controller should check it against `boards.ts`.
- ⚠️ Cannot verify from diff: "pin 1 square at the top, odd pins left, even pins right, front view" is a drawing convention the implementer chose (report concern 2), not read from `bus.ts` beyond the numbering. The owner's verdict covers it. I did not judge the rendered drawing and did not open the PNG.
- ⚠️ Not run: I did not re-run the tests, per instructions. The report says 5 pass.

### Strengths
- Derivation is narrow: `render.ts` imports only `bus.ts` and the descriptions table. Class, placement and reserved state all come from `BUS_PINS`, `NET_CLASSES` and `busPinPlacement`. Nothing in the render restates the pinout.
- Refusals name what is missing and where to fix it (`render.ts` `descriptionOf` and `classOf`). The `magick` failure also names the install need.
- Test names carry no figures. The 78 comes from `BUS_HEADER.rows * columns`. The committed-SVG equals the render check catches a stale commit.
- The description wording is plain and sourced from the model.

### Spot-check of descriptions against `circuits/h7-seed-bench/blocks/*.ts` (the named risk)
I checked 16 nets across classes against the blocks. All say what the net carries in the model.
- Supply: `VIN_MOD` (`power.ts:61-62`, d_mod to Seed VIN, pin 39). `V_COIL` (`bypass.ts:66-79`, coils and zener diodes). `V_LED` (`panel.ts:147-148`). `V_MIDI` (`io.ts:131-156`, driver, opto and pull-ups). `3V3_PU` (`panel.ts:108,133`, button and footswitch pull-ups). `VA_PROTO` (`power.ts:17`, LM2940CT-12 regulator).
- `VREF_A` (`io.ts:110-122`, `panel.ts:15`): feeds the expression op-amp, the knob tops and the HW_REV divider. The description names two of the three. This is incomplete, not wrong.
- Audio: `VMID_PROTO` (`audio-in.ts:16-18`). `SEED_AUDIO_IN_x` (`audio-in.ts:21-26`). `FX_IN_x` and `FX_OUT_x` (`bypass.ts:66-70`).
- Slow and switching: `HW_REV` (`io.ts:122-124`). `EXPR_DETECT` and `io_EXP_RN` (`io.ts:115-116`). `RELAY_EN` (`bypass.ts:73`). `io_MIDI_IN_RING` (`io.ts:152`, opto pin 1). `io_USB_SHIELD` (`io.ts:165,169-170`, 1M and 4.7n to GND). `POS1`-`POS6` (`panel.ts:9-23`).
- `SPARE1`-`SPARE5` header pin numbers 1, 2, 3, 7, 10 match `circuits/h7-platform/module-interface.json` (lines 416, 465, 515, 715, 864).
- Not checked: the "with its pull-down" claim on `io_USB_CC1` and `io_USB_CC2`.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)
- `docs/h7-seed-stack/bus-pinout/render.ts` `keySvg`: `Object.keys(CLASS_STYLES) as BusLineClass[]` is an `as` cast, which the plan's global constraints and the user's TypeScript rule forbid. Fix: derive the class list without a cast, for example an explicit `const CLASS_ORDER: readonly BusLineClass[] = ["ground","supply","audio","switching","slow"]`. The `Record<BusLineClass, ...>` type then still forces completeness.

#### Minor (Nice to Have)
- `render.ts`, comment on `PNG_DENSITY`: it says the smallest text "comes out 21 px". The report says 14 units at density 108 is about 15.75 px, so the comment is stale. Correct it, since this is the figure the owner's reading depends on.
- `tests/circuits/h7-seed-stack-pinout-render.test.ts:25-31`: the table is only checked from bus nets towards descriptions. An entry for a net no longer on the bus goes unnoticed. Add an assertion that every `NET_DESCRIPTIONS` key is a bus net, so descriptions cannot drift into stale entries.
- `VREF_A`'s description lists knob tops and the expression op-amp but not the HW_REV divider (`io.ts:122`). Add it so the owner is not led to think those are the only uses.
- The PNG is compared only for existence and signature. That is a deliberate choice stated in the report. It is acceptable, and I note it so the controller knows the PNG bytes are not guarded by a test.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The behaviour, test and derivation from `bus.ts` meet the brief, and the sampled descriptions are accurate. One forbidden `as` cast in `render.ts` `keySvg` breaks a binding constraint and must be removed before approval. The remaining items are small.
