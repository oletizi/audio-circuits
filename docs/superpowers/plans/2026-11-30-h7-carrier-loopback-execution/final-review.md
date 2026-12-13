Final whole-branch review: h7 carrier loopback plan, range 04705fd2..b709a75d (32 commits)

Reviewer: final whole-branch reviewer (did not author or class anything in this range). Read-only; nothing in the tree, index, HEAD or branches was changed.

## Verdict

**Ready for the fix wave as listed.** No Critical or Important findings. The model, the rulings' arithmetic, the rail budget, the ruling-12 port change and the commit hygiene all check out against their cited inputs. The fix wave below is made of small, cheap items. Most are stale pointers or doc lines that disagree with the model, plus three one-line test tightenings. Blocker 10: all 21 derived nulls are accepted (item 1). Two of the bases should be strengthened with a citation, but none needs reclassing.

## Critical

None.

## Important

None.

## Minor (new findings from this review; each recommended for the fix wave unless marked)

1. **TOOLING.md:1104 now says something false.** It reads "`tools/cli/draw.ts` unchanged - the h7-carrier still drafts to its recorded sha256". Since Task 3 the carrier is block-composed, and `tests/draught/draw-pages.test.ts` holds the transistor-preamp staged board's one-page draft instead. The branch corrected the same sentence in `tools/draught/draw-sheet.ts:8-10` but not here, which makes it a cross-task miss in a document every rendering agent must read. Fix: name the staged board, as draw-sheet.ts now does.
2. **draughting/pages/erc_counts.py:4 points at a deleted file.** It names "the h7-carrier's `../../../h7-carrier/repair/erc_counts.py`", which Task 5 deleted. `draughting/pages/render.sh:2` and `verify.sh:8` likewise say they were "copied from the h7-carrier's repair/render.sh / repair/verify.sh", both deleted. Fix: add "(deleted at the h7 carrier loopback plan's Task 5; in git at 2edf28c8)", or drop the comparison. The rule is CLAUDE.md's "a dead pointer here defeats the whole paragraph".
3. **The CR-CARRIER-BLOCKS "Decides" line disagrees with the model** (decisions.md, the `### CR-CARRIER-BLOCKS` entry). It still says `codec_5v` is "the 5 V LDO and a test pad on 5V_A_CODEC". Since ruling 6, the block also holds R_PFTPD (R43) and the PF_TRIP pad (TP10) (`circuits/h7-platform/carrier/codec-5v.ts:64-70`). This is task-4-review Minor 5, still open. Fix: amend within the line and cite CR-CARRIER-PF-TRIP.
4. **The carrier's two layout.py files insert a sys.path entry that does not exist.** `drafted/h7-platform/h7-carrier/repair/{codec_5v,loopback}/layout.py` (lines 36 and 28) use `Path(__file__).resolve().parents[4]`, which resolves to `drafted/`, so the inserted path is `drafted/draughting/pages`. That directory does not exist (checked: `ls drafted/draughting` fails). The import works only because the caller (`draughting/pages/place.py`, or `02-wire.py`, whose `HERE.parents[4]` does reach the repository root) already has the right path. A standalone import of layout.py fails. Fix: `parents[5]`, then re-run `repair/replay.sh` to confirm every sha256 (layout values do not change, so no page should move). The pedal's copies (`h7-pedal/repair/{adc_drv,codec_sup,fsw_led}/layout.py`) have the same defect. They are outside this plan's scope, so record that in a comment beside them.
5. **Two `as const` assertions came in with Task 6**, at `circuits/h7-platform/module-buck-startup.ts:39` and `:60`. A const assertion is not a type cast, but the plan's constraint says "no `as`", and Task 4's fix round removed its own `as const` for exactly that reason (task-4-rereview-1.md:9). Fix for consistency: type the objects explicitly as readonly records.
6. **A stale comment in carrier-rulings.ts:12-13** says "the pedal's rulings import the carrier's model". Since Task 3 `pedal-rulings.ts` imports `cutOneBlock` from `carrier/cut-one.ts`, not `h7Carrier()`. The cycle reasoning still holds by a different path (carrier-rulings -> carrier-board -> pedal-board -> pedal-rulings). Fix: one comment edit.
7. **The rail budget's 2.15 mA for U_ISO_M has no derivation in this repository** (observation, no fix asked here). `rail-budget.ts:34` and decisions.md:1406 take it from power.md:402, whose basis column says only "the module-side SAI buffer (architecture.md §4.8)", and §4.8 gives no current. power.md:395 says the declared loads are "at their 1 % worst case", so using it as a worst-case figure is consistent with how the repository treats it. The 3V3_D worst state is 24.480 mA, leaving 0.52 mA of margin, and that margin rests on this one undocumented figure. It belongs to the pedal's docs, not this plan.
8. **Observation, recorded already.** The three copied pages' title blocks read `h7-pedal: codec_sup`, `h7-pedal: codec` and `h7-pedal: sai_iso`, with the pedal's date (the consequence of ruling 2's byte-for-byte copy). RECORD.md:514-515, :573-574 and :632-633 say so. No fix: changing the title block would change the sha256 that ruling 2 relies on. It is a fact the owner sees on the sheet, and the record carries it.

## Item 1: the 21 derived nulls (controller ruling 15)

Lines read:
- the contract, `circuits/h7-platform/module-interface.json`;
- the split spec at 5b926d0a, lines 462-482 and 764, read from `<pedals repository clone>` by `git show`;
- `docs/h7-platform/architecture.md` lines 191, 226, 270, 276 and 288-291, and power.md:31, :55 and :395.

Facts the rows rely on:
- Pins 16-19 are `reservedCompatibility`, `direction: nc`, signal null.
- Pin 21 is `reference`, VREF_A, `reference-out`.
- Pin 38 is `power`, 3V3_D, `power-out`.
- Pin 39 is `power`, VIN_MOD, `power-in`.
- Every one of the 31 non-null `resetState` values in the contract is a port state: 30 "hi-z" and one "pull-up (NJTRST)".

| Null (pin.key, contract line) | Cited line(s) | Verdict | Reason |
| --- | --- | --- | --- |
| 16.maxSourceCurrent (1169) | SPLIT 472 "Where relevant"; ARCH 288 | ACCEPT | ARCH 288: pins 16-19 are "unconnected on every audio board and on our module". With nothing connected on the far side, no current crosses the interface, so no source limit is relevant. |
| 16.maxSinkCurrent (1170) | same | ACCEPT | Same reasoning; a fitted Seed drives the pin into an open pad. |
| 16.resetState (1180) | SPLIT 478; SPLIT 764; ARCH 288 | ACCEPT | SPLIT 764 refuses "a signal, a function or a port" on a reserved pin, and `moduleMcuPin`/`seedMcuPin` are stated null. A reset state is a state of a port (all 31 non-null values are port states), and an unconnected pin with no port has none to require. The basis would be stronger if it cited 764 directly instead of the generic NO_PORT step. |
| 17.maxSourceCurrent (1201) | as 16 | ACCEPT | As 16. |
| 17.maxSinkCurrent (1202) | as 16 | ACCEPT | As 16. |
| 17.resetState (1212) | as 16 | ACCEPT | As 16. |
| 18.maxSourceCurrent (1233) | as 16 | ACCEPT | As 16. |
| 18.maxSinkCurrent (1234) | as 16 | ACCEPT | As 16. |
| 18.resetState (1244) | as 16 | ACCEPT | As 16. |
| 19.maxSourceCurrent (1265) | as 16 | ACCEPT | As 16. |
| 19.maxSinkCurrent (1266) | as 16 | ACCEPT | As 16. |
| 19.resetState (1276) | as 16 | ACCEPT | As 16. |
| 21.maxSinkCurrent (1330) | ARCH 289 (rule 4) | ACCEPT | Pin 21 is `reference-out`, so a sink is current from the pedal into the module pin. Rule 4 says "nothing on the pedal sources current into it". The quantity is fixed at zero by an interface rule, not left to plan time. Null with "Where relevant" (SPLIT 472) is a faithful encoding, and the rule is enforced in the architecture rules, not by the contract's value. |
| 38.maxSinkCurrent (2184) | ARCH 290 (rule 5) | ACCEPT | Same as 21: `power-out`, and rule 5 says "nothing on the pedal sources current into it". |
| 38.moduleMcuPin (2192) | SPLIT 475, 476; NO_PORT | ACCEPT, strengthen basis | SPLIT 476 allows null without a condition, and ARCH 270 requires the two ports equal only "on every signal pin". The step that the pin has no module port is supported by lines the basis does not cite: power.md:31 ("[U_BUCK's] output feeds the module and leaves on pin 38 as 3V3_D") and ARCH 191 (pins 20, 21, 38, 39 and 40 counted apart from the 31 signal-capable pins). Add those two to the basis. |
| 38.function (2193) | SPLIT 477; NO_PORT | ACCEPT, strengthen basis | `function` is "Peripheral signal in ST naming", a property of a port. With no port (above), there is no peripheral. Same citation addition. |
| 38.resetState (2194) | SPLIT 478; NO_PORT | ACCEPT | This is the weakest of the 21, and it still holds. SPLIT 478's only example, and every non-null value in the contract, is a port state. Any requirement that 3V3_D stay up through an MCU reset would be a property of the rail (`rails[3V3_D]`), not of a port field. Nothing read states such a per-pin requirement. |
| 39.maxSourceCurrent (2217) | ARCH 291 (rule 6) | ACCEPT | Pin 39 is `power-in`, so a source is current out of the module pin into the pedal, which is back-feed. Rule 6: VIN_MOD is "never back-fed from the module". The quantity is fixed at zero by rule, as with 21 and 38 sink. |
| 39.moduleMcuPin (2226) | SPLIT 475, 476; NO_PORT | ACCEPT, strengthen basis | power.md:55 has pin 39 going to the "module input network -> module buck", which is not an MCU port; ARCH 191 also applies. Add both to the basis. |
| 39.function (2227) | SPLIT 477; NO_PORT | ACCEPT, strengthen basis | As 38.function. |
| 39.resetState (2228) | SPLIT 478; NO_PORT | ACCEPT | As 38.resetState. |

**Tally: 21 ACCEPT, 0 RECLASS-MISSING.** Four of them (38 and 39 `moduleMcuPin`/`function`) should have power.md:31 or power.md:55 and ARCH 191 added to their `basis` in `contract-null-classes.ts`. The resetState rows for 16-19 should cite SPLIT 764 directly. Neither change alters any class or the pinned lists. One caveat on consistency: the same physical step (a supply or ground pin is not an MCU port) would apply to the port fields of 20, 21 and 40. The classifier keeps those `missing` because SPLIT 475's literal wording is "power and NC". That is a defensible strict reading and I do not ask for a reclass, but the owner or the freeze decision may want to treat all five pins alike.

**SLUSEA4D Table 10-2: verified.** Source: `scratchpad/downloads/tps62933/tps62933.pdf`, read with `pdftotext` (no Python). The header reads "SLUSEA4D - JUNE 2021 - REVISED AUGUST 2022". "Table 10-2. Recommended LC Combination for TPS62933" sits on PDF page 32 (31 form feeds precede it). The VOUT 3.3 V row has fSW 500 kHz, L 4.7 µH, typical effective COUT **40 µF** and minimum 15 µF. The page also carries "a careful study of start-up at full load and loop stability must be performed". These match `module-buck-startup.ts:34-38`.

Also spot-checked from the same text, p. 6-7 §8.5:
- IHS_LIMIT minimum 4.2 A (TPS62933 and TPS62933x);
- ILS_LIMIT minimum 2.9 A;
- ISS maximum 6.5 µA (TPS62933F);
- fSW minimum 450 kHz with RT floating.

All match the constants.

## Item 2: does anything still assume ruling 5's port set (superseded by ruling 12)?

A script listed the 33 contract names that are now private, from the contract minus `CUT_ONE_PORTS`: SPARE1-5, LED1-2, FSW1-2, RELAY_EN, USB_EN_N, EXP_I2C_SCL/SDA, MIDI_UART_TX/RX, RESERVED_16-19, VREF_A, POS1-6, EXPR_TIP, HW_REV, EXPR_DETECT, USB_VBUS_SENSE, USB_DM, USB_DP and VIN_MOD. It searched every consumer of `h7Carrier()` or the carrier netlist for each name used bare:
- carrier-board.ts and carrier-board.drawing.ts;
- the repair/tools tables;
- the round-trip test, h7-carrier, h7-carrier-loopback and h7-carrier-rulings tests, sheet-model and draw-pages tests;
- rail-budget.ts, vbus-sense.ts, population.ts and pedal-rulings.ts;
- perfboard.json.

Result: **no live assumption of the old set.**
- Every hit against the composed carrier uses `carrier_<NET>` (rail-budget `RAIL_NETS`, `CARRIER_POPULATION_NETS`, the loopback test's controls).
- Some hits read cut one's own block, where the bare name is correct: `checkInterface(cutOneBlock())` and `pedal-rulings.ts` reading `cutOneBlock()`.
- Some are negative assertions: `h7-carrier.test.ts:169` asserts the bare names are absent on the carrier and the prefixed ones present.
- The rest are pedal-side, where the bare names are right.

The only "every contract net is a port" text is `pedal/interface.ts:10` and `socket-pads.ts:22`, both correct for the pedal. The plan file itself (lines 58, 141, 188) still states the Task 3 ports and `checkInterface(h7Carrier())`. That is the plan as approved, and the deviations are recorded in the ledger (rulings 3, 12), the cut-one module doc and RECORD.md:210-214. Not a defect.

## Item 3: the loopback attenuator, re-derived

Inputs: VCC = 5.024 V (power.md:474, the LDO's set point). ADC full scale is 0.6 VCC = 3.0144 Vp-p. DAC full scale is 1.6 VCC differential, so each leg swings 0.8 VCC = 4.0192 Vp-p, centred at 0.48 VCC = 2.4115 V. The series and shunt resistors are 10.2k, 1 %. The bias is 2 x 2.00k, 0.1 %, so 2.512 V with a 1.000k Thevenin and 10 µF at the node.

- **Nominal.** At AC the bias node and the ADC's internal 10k return are both at AC ground, so the shunt is 10.2k || 10k = 5.0495k. Gain = 5.0495 / (10.2 + 5.0495) = **0.331126**. The ADC sees 4.0192 x 0.331126 = 1.3309 Vp-p, and 20 log10(1.3309 / 3.0144) = **-7.10 dBFS**. Agrees.
- **Bound.** Take the input resistance open, series at -1 % (10.098k), shunt at +1 % (10.302k), plus the 1.000k Thevenin. Gain = 11.302 / 21.400 = **0.52813**. Then 4.0192 x 0.52813 / 3.0144 x 1.06 x 1.08 = **0.80614 FS**. Agrees, and it stays under 1.
- **Worst pin current.** The lowest Thevenin seen from VINx is 10.098k || (10.098k + 0.999k) = 5.287k. Then (5.024 + 0.3) / 5.287k = **1.007 mA**, against a 10 mA limit. Agrees. The bound is conservative: VINx is a passive divider between two sources that both sit inside 0..VCC, so it cannot leave the rails in operation.
- **DC offset, input open.** (2.4115 x 11.2k + 2.512 x 10.2k) / 21.4k = 2.4594 V, so the offset from 2.512 V is **-0.05259 V**. Agrees.

Would `tests/circuits/h7-carrier-rulings.test.ts` catch an error?
- **Nominal (-7.10 dBFS):** yes, for arithmetic. Lines 137-142 recompute it from the constant's own inputs, to 5e-6 on gain and 0.005 dB on level. A wrong resistor value or per-VCC factor in the constant fails, because lines 126-131 pin the leg full scale to 4.0192 and the ADC full scale to 3.0144 and cross-check analog.md:73's "3.014 Vp-p".
- **Bound (0.806 FS):** yes, lines 144-151, to 5e-5, with `< 1` asserted. Lines 153-170 are a control showing DC is the gain's peak over frequency, so the 10 µF cannot raise it.
- **Worst pin current (1.01 mA):** yes, lines 182-188, to 0.005 mA, with the < 10 mA limit asserted.
- **What no test catches:** a data-sheet figure mistranscribed identically into the constant and its comment. The test checks arithmetic consistency, not SLAS533B. The ADC side is cross-checked against analog.md:73; the DAC's 1.6 VCC is not cross-checked against any repository line. A one-line `cited("docs/h7-platform/analog.md:7x")` assertion would cover it, if analog.md states the DAC full scale. This is a suggestion, not a fix-wave item.
- The swing-plus-offset check (line 179) uses `boundGain` without the DAC gain error. See item 5, Task 1 minor (c).

## Item 4: the 3V3_D rail budget at 162 ohm

The worst state is both dummies fitted with USB enabled:
- R_DUMMY_3V3D: 3.513 / (162 x 0.99) = 3.513 / 160.38 = **21.904 mA** (power.md:378, the 3.513 V maximum; 1 % low).
- R_USBEN: 3.513 / (10.0k x 0.99) = **0.355 mA** (cut-one.ts:139, 10.0k).
- TS3USB221: 30 µA + 2 x 20 µA + 1 µA = **0.071 mA** (SCDS220M p. 5 §5.5).
- U_ISO_M: **2.15 mA** (power.md:402).

Total: **24.480 mA**, at most 25 mA. Agrees with decisions.md:1406 and `h7-carrier.test.ts:243`.

Check of the E96 rule:
- 158 ohm gives 22.459 + 2.576 = 25.035 mA, over the limit, so 162 ohm is the smallest E96 value that fits.
- 147 ohm gives 26.715 mA, which matches the ledger's ruling 7.

The test at :246-258 asserts 158 fails and 162 passes. `railDraw` refuses any unbudgeted part on the rail, so a new 3V3_D load from an included block cannot be silently left out. See Minor 7 for the 2.15 mA's basis.

## Item 5: the deferred minors

| Minor (ledger) | Fix now / stay deferred | Why |
| --- | --- | --- |
| T1: attenuator entry should name its AIO-11 departure | already fixed | decisions.md:2379 now says "This departs from the pedal's AIO-11" and answers it; loopback.ts:10-11 too. Close. |
| T1: rulings test says "minimum VIN_MOD" (now line 215); input is VIN_IN | **fix now** | It names the wrong net after ruling 3, in a test title a reader takes as the claim. One string. Do it with the 7.93 V item below. |
| T1: swing+offset check omits the gain errors | **fix now** | One line (test :178). Multiply by (1 + DAC gain error). The ADC gain error scales codes, not the clipping voltage, so it does not belong in a volts check. Passes either way: 1.125 + 0.053 = 1.178 V < 1.507 V. Without it, the check guards less than the ruling claims. |
| T1: bound takes the bias Thevenin at nominal, not tolerance | stay deferred | 0.1 % on 1.000k moves the bound's gain by about 2e-5 (0.52813 to 0.52815), far below anything the conclusion depends on (0.806 FS against 1). |
| T1: SLAS533B recommended maximum input (3 Vp-p) not cited | **fix now** | It is a requirement the circuit must meet, and the ruling shows it met only by implication. Add one `datasheet` entry with its page and one assertion: bound Vp-p with the DAC gain error, about 2.25 Vp-p, at most 3. Cheap, and it closes a transcription gap in the ruling that carries the gain. |
| T1: LDO dissipation from VIN_IN up to 18 V not stated | **fix now** (a citation, no new analysis) | power.md:477-482 already gives the pedal's TPS7A4901 dissipation at 60.75 mA: 0.803 W at 18 V, TJ at most 125 °C up to 74 °C ambient. The carrier draws 56.98 mA through the same part from the same VIN range (decisions CR-CARRIER-CODEC-SUPPLY cites 18 V survival), so the pedal's table bounds it. One sentence in the ruling. |
| T1: test hard-codes 7.93 V | **fix now** | Read the contract's VIN minimum, as the module-buck test reads its rails, so the comparison cannot drift from the contract. Same edit as the VIN_MOD-name item. |
| T2: ldo5v test checks only U_LDO pins 1/5/8 | stay deferred | The other six parts' nets are fixed by the ldoVmidBlock snapshot for one input pair. A part hard-wired to VIN_A would leave a one-pin `codec_5v_VIN_A` net on the carrier, which validation refuses. Low residual risk. |
| T2: ldo5v provenance strings name VIN_A/5V_A | stay deferred (resolved by design) | `codec-5v.ts:33-43` `cited()` appends the carrier ruling, and the test requires a source. |
| T2: snapshot fixture path cwd-relative | **fix now** | `h7-pedal-ldo-shared.test.ts:11` reads `"tests/fixtures/..."` relative to cwd, so the test fails when run from anywhere but the repo root. One line, using `import.meta.dir`. |
| T3: carrier replay.sh unrunnable until Task 5 | closed | 5b's replay reaches every sha256 (ledger :80). |
| T3: prefix-strip test cannot tell shared from private nets | stay deferred | The ports test (`h7-carrier.test.ts:153-172`) covers it, and it now asserts private names directly. |
| T3: ~41 sheet pins on the carrier block | closed | Superseded by ruling 12. The block has seven ports. |
| T3: carrier_ prefix rule written three times | **fix now** | Now more than three copies, across tasks: `rail-budget.ts:30` `cutOne`, `vbus-sense.ts:17` `cutOne`, `carrier-board.ts:125-126` (template strings), `h7-carrier.test.ts:47` `id`, and `rail-budget.ts:32` `saiIso`, which hard-codes the literal `"sai_iso_"` with no constant behind it. Export one helper (in `carrier/cut-one.ts`, or a general `prefixedName(prefix, local)` beside `include()`) and use it everywhere. Every site is already under a test that throws on a wrong id, so the change is mechanical and checked. |
| T3: new staged-board sha256 pin recorded only in the test | stay deferred / close | CLAUDE.md puts a measurement in a test that re-runs it. A test is the right home. |
| T4 (review Minor 2): VBIAS_x checked by count only | stay deferred | The per-part net assertions above it (loopback test :183-192) fix every member. |
| T4 (review Minor 3): keptPedalDesignators `startsWith("codec_")` also matches `codec_sup_` | stay deferred | Both blocks are kept, and the exact-key designator test (loopback test :283) catches any stray id. |
| T4 (review Minor 5): CR-CARRIER-BLOCKS omits R_PFTPD and the PF_TRIP pad | **fix now** | Listed above as Minor 3. A ruling's text disagrees with its model across rulings 1 and 6. |
| T4 (review Minor 6): fixture provenance changed with the value | no action | It had to change. The test states it (`h7-carrier.test.ts:100-102`). |
| T4 (review Minor 7): DUMMY-LOADS line leads with the 147 ohm arithmetic | stay deferred | It follows the repository's in-line amendment-record practice. The entry's heading (decisions.md:1403) already says 162 ohm. |
| T4: DATASHEET_PAGE accepts only TI literature and DS numbers | stay deferred | A narrow whitelist that refuses other vendors loudly is the rule's intended shape ("an empty whitelist that refuses loudly beats a general rule"). Widen it per vendor, with a control. |
| T5a: layout.py parents[4] | **fix now** (carrier's two); pedal's deferred | Listed above as Minor 4. A wrong path that works only through the caller's sys.path is a silent success. The pedal's copies are outside this plan's scope; leave a comment beside them. |
| T5a: three copied pages in one commit | stay deferred | History. It cannot be changed without a rewrite, and nothing depends on it. |
| T5b: 33 carrier-only nets keep one local label each | stay deferred (owner) | A drawing question. Only the owner may judge it, with the page in front of him. |
| T5b: lone-block pedal population tests pass empty net lists | stay deferred | `requireNets` does accept an empty list without complaint. But at board level both boards pass their real names, and the carrier's controls (loopback test :203-227) would fail if `CARRIER_POPULATION_NETS` were emptied, so the vacuous case is fenced where it matters. Optional hardening: have the lone-block callers state their reason in the test (h7-pedal-population.test.ts:30-34 already does). |
| T6: pointer from firmware-facing-requirements.md:146 to FB-AN2606 | **fix now** | Two claims stand there unflagged (PB15 low at boot; V9.1 cross-driving) that Table 145 does not support. Firmware readers look at that line. One doc pointer. |
| T7: absolute home paths in 8 execution-record files | **fix now** (at ruling 16's re-copy) | The record is re-copied anyway. The paths are non-portable and carry a home directory. Rewrite them repo-relative in the copy. |
| T7: open-items.md:50 first cell in present tense | stay deferred | The dated 2026-11-30 update follows in the same cell, and the test asserts only its phrase. |
| T7: ruling index covers nine rulings | stay deferred | The README names the nine CR-* entries that bind, and states that progress.md holds rulings 1-16. That is accurate. |

## Item 6: the pre-existing top-level `make check` failures

The failing targets are pt2399-core, transistor-preamp-lab and transistor-preamp-loop. Their inputs are:
- `make/perfboard.mk`;
- the board directories and their `perfboard.json`;
- `circuits/pt2399-core` and `circuits/transistor-preamp`;
- their `tests/fixtures/*.net`;
- `lib/`;
- the shared `tools/` (cli, stripboard, perfboard, bom, kicad);
- `draughting/`, `package.json`, `bun.lock` and `tsconfig.json`.

`git diff --stat 04705fd2..b709a75d` over all of those paths is **empty**. The only tool change in the range is a comment in `tools/draught/draw-sheet.ts`, plus the new `tools/h7-contract/`. **Confirmed: the range touched nothing those targets read.** make check was not run.

## Item 7: CLAUDE.md rules across the branch

- **Relative `.ts` imports:** every added relative import ends in `.ts` (script over the range's added lines: no hits).
- **No `any` / `as` / `@ts-ignore`:** none, apart from the two `as const` in module-buck-startup.ts (Minor 5). The other `as` hits are import renames.
- **Files under 500 lines:** no changed .ts, .py or .sh file exceeds 500. Changed markdown over 500: decisions.md (2483), verdicts.md (945) and RECORD.md (1045). These are registers and records, not code, which is outside the rule as written.
- **No fallbacks:** the added `?? 0` / `?? []` / `?? ""` hits are all in tests. Each is a defined empty in a test helper (e.g. `LINES[line - 1] ?? ""` followed by a `toContain` that would fail), not a production default. Production code refuses with reasons (codec-5v.ts:36-57, rail-budget.ts:167-180, population.ts:64-74, carrier-board.ts:44-61).
- **Supersede means delete:**
  - The flat sheet and render were deleted (ruling 11).
  - The board copies of net_strokes, pins, verify, render, netcompare, depth, erc_counts and counts were deleted in favour of `draughting/pages/`.
  - `CARRIER_DRAWING` and `drawingIntent()` were removed, with no references left.
  - `repair/carrier/flat/` is kept deliberately, as the record of how the page with a verdict was made, and is headed "historical, not runnable". That is consistent with "the work that made an artifact is committed with it".
  - Leftover pointers to the deleted files: Minor 1 and Minor 2.
- **No AI attribution:** `git log 04705fd2..b709a75d --format=%B` contains no Co-Authored-By, Claude-Session or "Generated with" line.
- **Verdicts register:** `docs/schematic/verdicts.md:550` only adds the deletion note and sha256 of the flat sheet. No status was advanced.

## Checks run

- Read the plan, the ledger, task-4/5b/6/7 reviews and rereviews, and the slim diff's code hunks. Read from disk:
  - carrier-rulings.ts, loopback.ts, codec-5v.ts, cut-one.ts, carrier-board.ts and carrier-board.drawing.ts;
  - rail-budget.ts and vbus-sense.ts, plus the diffs of ldo-vmid.ts, pedal-rulings.ts and h7-pedal-provenance.ts;
  - population.ts, module-buck-startup.ts, contract-null-classes.ts and the test files named above;
  - module-interface.json at the 21 lines.
- Split spec lines 460-483 and 762-766 at 5b926d0a (`git show` in the pedals clone).
- SLUSEA4D read with `pdftotext` (Table 10-2 p. 32; §8.5 current limits and ISS).
- `bun tools/h7-contract/contract-null-classes.ts` (the class and line of each derived null).
- `bun test` on h7-carrier-rulings, h7-contract-nulls, h7-carrier-loopback, h7-carrier and h7-pedal-ldo-shared: 89 pass, 0 fail.
- A scratch script listing the 33 private contract names and searching every carrier consumer (item 2).
- A scratch script over the range: file sizes, casts, imports, fallback patterns, attribution, and references to deleted files.
- `git diff --stat` over every input of the three make-check targets (item 6).
- Hand re-derivations: items 3 and 4.
- Not run: full `bun test` (the controller ran it at b709a75d), `make check`, and `replay.sh`. No drawing was opened or assessed.
