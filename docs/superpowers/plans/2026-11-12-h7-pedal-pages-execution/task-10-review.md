Task 10 review: model the analog group (c1445c6..5156513)

### Spec Compliance

- ✅ Spec compliant. Every brief item and the dispatch's added part has its hunk:
  - per-block tests for parts, values, ports and each dual's A = L / B = R (tests/circuits/h7-pedal-{in-fe,adc-drv,out,jacks-byp}.test.ts); the relay map read from bypass-relay.md:97-101 themselves (h7-pedal-jacks-byp.test.ts, rolesFromLine97 / pinsFromLine);
  - the whole board: `checkInterface(PEDAL, "pedal", SOCKETS)` at no mismatch with all 19 blocks, and the G4 control for each reserved pin 16-19 under three nets (h7-pedal.test.ts diff lines 2497-2506). The negative case can fail: it asserts a non-empty, exact mismatch list, so a check that ignored reserved pins (mismatches `[]`) fails it;
  - provenance per block; "every block included exactly once, in CR-PEDAL-BLOCKS' order" (h7-pedal.test.ts, diff 2473-2475);
  - one block per commit (c6fdd19, 233db2c, f34cae4, d78e2ad), board inclusion after (baf3f03);
  - PEDAL-ANALOG-PARTS-TO-MODEL, BYPASS-PARTS-TO-MODEL, INTERFACE-PARTS-TO-MODEL narrowed in place, still open; the relay footprint check stays open; CONTRACT-MODEL-CHECK records the pin and net comparison only and says it closes nothing of the failsafe half (open-items.md, 5 lines changed, no row removed or closed);
  - dispatch: the two one-item allowances replaced by VINL/VINR cross-page driver entries (drafted/.../tools/cross-page-drivers.ts diff 1139-1154); one-item support deleted from erc-allowances.ts, erc_match.py, erc_sheets.py, root_erc.py, kicad-pro.ts with its control and test; the codec page at 0 errors, sha256 unchanged; the amendment appended (decisions.md CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED).
- Extra, each needed by the task and disclosed: the 22M formatter widening (R_PD), the PIN_NUMBERS resolution and empty `pinName` in the shared driver check, `testPad` in pedal-rulings.ts.
- ⚠️ Cannot be settled by this review: the three drafted rulings (CR-PEDAL-ANALOG-READINGS, the two mechanisms in CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED, CR-PEDAL-NETS-AMENDED) await the controller; recommendations below. Whether Task 11's assembled root clears VINL/VINR is Task 11's to show (see I1 and M5 for what it rests on).

### Checks run (by this reviewer)

- `bun run typecheck`: exit 0.
- Port verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): exit 0, 17 PASS.
- Pedal replay into a new empty dir (scratchpad t10-review/replay-dir): exit 0, "replay.sh: every sha256 reached"; the four new drafts reached 7bc866bc / a745a03f / 2bda188d / 5652b8ed; codec replayed byte-identical at 1c17ed16...4c414588. Run alone, nothing else touching build/draw/h7-pedal.
- Pedal erc-control.sh: exit 0, "every control came out as stated"; 11 pass (/codec/ errors 0, warnings 0; stand-ins for R107 and R112 pin 2), 12 fails as stated (errors 2, U9 pins 25 and 26), 13 refused as stated; 7-10 (the two-item PWR_FLAG path, expr_ref) unchanged and passing.
- Module verify-root.sh (draughting/pages/verify-root.sh drafted/h7-platform/h7-module): exit 0.
- Module erc-control.sh (the VCAP allowance): exit 0, "every control came out as stated".
- Full `bun test`: 3350 pass, 1 fail, 3351 tests across 321 files; the one failure is the known temp-scratch test ("every mkdtemp site under tests/ either removes its own directory or registers it"). Its output carried no warning line beyond that failure.
- Working tree: this review made no repository edit. At the end of the run `git status` showed `circuits/h7-platform/pedal/population.ts` and `tests/circuits/h7-pedal-population.test.ts` modified (mtime 18:00:03, during the last seconds of the bun test run), a DEMP pull-down fix citing "GitHub issue 33, the review of 5156513": another session's uncommitted work, left untouched. The suite ran against HEAD for all but possibly that one file pair.
- `shasum -a 256`: codec.kicad_sch 1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588; carrier c9355a88...61d8f8; no .kicad_sch or .svg in the diff range.
- One-item support gone: grep for ONE_ITEM / one-item over draughting, tests, lib, tools, circuits finds only history prose (erc-allowances.ts:32-37, kicad-pro-refusals.test.ts:5-6, RECORD/REPLAY/table headers). `git diff 68c26d2^ HEAD` on erc_match.py, erc_sheets.py, root_erc.py: empty; on erc-allowances.ts: one added paragraph; on kicad-pro.ts: only c1445c6's refuse-before-read reordering. The report's "byte-identical to pre-68c26d2" claim holds.
- SHARED_NETS entries with fewer than two blocks after the change: SPARE1-5 only (each `interface`), so no other entry repeats IN_TIP_L's case; SOCKET_ONLY_NETS (spares) and UNDRAWN_CONNECTOR_NETS (MIDI pin 4/5) are each held by the board test to their pin counts.
- decisions.md: the three entries sit after the last CR-PEDAL entry and before the trailing "What this document does not carry" section (old line 2255), the file's existing place for new entries; nothing in the repository cited a line at or after old 2255 (grep of `decisions.md:<n>`: highest earlier citation :2210), so no citation shifted.
- Probe of `symbolPinConnection` over the board's three duals and R_O/C_VIN/C_AC (scratchpad t10-review/sympin.ts): see I1.

### Transcription (spot-check against the cited lines)

Checked every part, value and connection of all four blocks against analog.md:124-200 (and :207, :211), schematic-checklist.md:93, :110, :132, :149-171, bypass-relay.md:86-125, :185, :238-246, parts.md:57, :61, :105-108, :122-125, :133, CR-PEDAL-TEST-PADS (pedal-rulings.ts:106-113) and the codec block's VOUT/VIN pins (codec.ts:59-60). No value or connection mismatch was found:

- in_fe: R_RF FX_IN->IN_RF; C_RF and R_PD on IN_RF (the R_RF/C_IN node, analog.md:124-126, bypass:122); C_IN IN_RF->IN_AC; R_DIV1 with C_COMP across it IN_AC->IN_T; R_DIV2 IN_T->VMID_x; C_T IN_T->GND; U_IN A/B in+ on IN_T_L/R, out = in- on IN_FOLLOW_x, VIN_A; pads on IN_RF_x and GND. Values 1.0k/100p/22M/47n/1.50M/110p/1.00M/160p as cited.
- adc_drv: C_AC + on IN_FOLLOW_x; R_IN, R_FA with C_FA, VBIAS 2 x 2.00k from 5V_A with 10u, R_O ADC_OUT->VINx, C_VIN VINx->GND; U_ADC on 5V_A, in+ VBIAS_x.
- out: VOUTx+ -> C_A+ -> R_D1 -> in-, VOUTx- -> C_A- -> R_D2 -> in+; pins 20/19 L, 18/17 R as AIO-15 (codec.ts:59); R_FO/C_FO in-->out, R_GO/C_GO in+->VMID_x; R_S after the tap; C_OUT at R_S/C_DC; C_DC + toward the op-amp onto FX_OUT_x; R_B; pads on FX_OUT_x.
- jacks_byp: relay pins 1..8 as bypass:97-101 for both relays; Q_BYP / Q_PFG on CR-PEDAL-SYMBOL-AO3400A's 1 G 2 S 3 D; R_RELAY_EN 3.9k RELAY_EN->gate, R_BPD 15.0k gate->GND; suppressors anode/cathode as bypass:102; ESD on IN_TIP_x / OUT_JACK_x (AIO-21).
- Each OPA1688 dual is one component in one block with A = L, B = R; PWR-11's pins 8 and 4 match the dual's symbolPins package v+ 8, v- 4.

Source disagreements not recorded: see M1. Part counts against the inventory: see M8.

### Strengths

- The relay test reads bypass-relay.md:97 and :99-101 from the file and derives each pin's expected net from the line's roles, so a transcription slip and a document edit both show; the out test checks AIO-15's leg assignment against the codec block's own pin map rather than against restated net names.
- The one-item support is removed to the byte, with the earlier review's ordering fix in kicad-pro.ts kept; the replacement controls (11-13) include a negative that proves it is the VINL/VINR entries that clear the errors, and one that refuses R_O's other end.
- The amendments are written as appended entries because tests cite decisions.md by line, and say so; open-items rows were edited in place without adding lines.
- The value formatter widening is the narrow one the repository asks for: one boundary moved, its refusal message updated, 22M formatted and 23M refused in the test.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

**I1. `symbolPinConnection` numbers a dual op-amp's pins with the single op-amp's kind table, so a driver entry naming a wrong pin passes the model check.** draughting/pages/cross-page-drivers.ts (diff 1452-1460), used at problemsWith (diff 1484).
- What: when the model's own key misses, the function looks the number up in `board.pinNumbers[component.kind]`. For kind `opamp` the pedal's table is the MCP6001 SOT-23-5 map (`opamp: { out: "1", "v-": "2", "in+": "3", "in-": "4", "v+": "5" }`, circuits/h7-platform/pedal/build.ts:177), but every OPA1688 dual is numbered from its own `part.symbolPins` (pedal-parts.ts:52-56: A out 1, in- 2, in+ 3; package v- 4; B in+ 5, in- 6, out 7; v+ 8), which is what the drawing uses (lib/kicad/from-network.ts:75-84, `pinNumberFor`, multi-unit first). Measured with scratchpad t10-review/sympin.ts on h7Pedal():
  - U18 (u_adc) pin 2 -> GND (symbol: A in-, ADC_INV_L); pin 4 -> ADC_INV_L (symbol: V-, GND); pin 5 -> 5V_A (symbol: B in+, VBIAS_R); pins 6-8 -> undefined.
  - U17 (u_in) and U19 (u_out) wrong the same way on pins 2, 4 and 5.
- Why it matters: an entry `{ net: "5V_A", block: "adc_drv", designator: "U18", pin: "5", pinName: <the library's name for pin 5> }` now passes `checkCrossPageDrivers`, though symbol pin 5 is B's +IN on VBIAS_R; the one-block root would then place a stand-in for a pin that is not on that net. Before this change `pinConnection(U18, "5")` was undefined and the entry was refused. This is the named risk "could a wrong pin pass", in the shared tool both boards use; nothing today names a dual's pin, which is why every control passed.
- Fix: resolve the symbol number with the drawing's own numbering, e.g. invert `pinNumberFor` over the component's pins (multi-unit packages through `symbolPinTable`, the rest through PIN_NUMBERS), and refuse when no pin or more than one pin carries the number. Add a bun test beside it (none exists; the only coverage is erc-control.sh 11-13): resistor `b` -> pin 2 resolves to VINL; U18 pin 5 resolves to VBIAS_R (so a 5V_A entry is refused); U18 pin 7 resolves to ADC_OUT_R.

#### Minor (Nice to Have)

**M1. analog.md:184 places the output ESD diodes "on the jack node at R_B", which in the relay design is FX_OUT_x (bypass-relay.md:93), not OUT_JACK_x.** circuits/h7-platform/pedal/jacks-byp.ts (diff 495, `ESD` cites analog.md:184). The model follows AIO-21 (schematic-checklist.md:171, "output diodes on OUT_JACK_x, the jack side of the relays") and bypass-relay.md:94, which is the reading the newer, explicit row supports, but the provenance cites :184 without saying it disagrees. Record the disagreement and the reading in CR-PEDAL-ANALOG-READINGS.

**M2. CR-PEDAL-ANALOG-READINGS' R_O clause states one reading of AIO-11 and not the other that keeps the model.** decisions.md:2264. Besides "the AC-coupled resistor analog.md:144 rejects", AIO-11 is a protection row (clamps, ESD, VCOM bias) citing §6.6, whose point is that VINx is protected by U_ADC's rail and not by a series limiting resistor; "no series resistor at VINx" can read as "no protective resistor beyond R_O". Both readings keep R_O; stating both makes the clause robust to whichever the owner holds. See the ruling recommendation.

**M3. The three drafted rulings depart from the file's entry form.** decisions.md:2255-2300. CR-PEDAL-NETS-AMENDED has no "Alternatives, not taken" (e.g. keep AWAITING_NETS as an empty list; keep IN_TIP_L as a `jacks_byp` port with nothing else on it); none of the three has a "Why" clause (the reasons are folded into Decides). The controller asked for alternatives to be stated; add them to NETS-AMENDED.

**M4. 22M is proven at two points.** tests/kicad/value-notation.test.ts (diff 2790-2803). 10M and 22M format and 23M refuses; nothing between (15M, 12.5M) or just above the top (22.1M) is asserted. The spelling path is the same "M" branch, so this is coverage, not a defect.

**M5. "Driver" for R_O's passive pin is a connectivity claim, and the amendment should say so.** CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED (decisions.md:2281) and the table header (drafted/.../tools/cross-page-drivers.ts diff 1110-1117). Task 11 can honour the entries: root-drivers.ts looks up `R107.2` / `R112.2` in the root's kicad-cli export and requires every model pin of VINL/VINR on that net (draughting/pages/root-drivers.ts:33-45), and the export numbers pins as Device:R does. It is not a false green about connectivity. But KiCad counts any passive pin as driving an input (control 11 is that measurement), so at the root C_VIN alone would also clear VINL's `pin_not_driven`; the ERC half of the root check therefore proves nothing about R_O, and only root-drivers.ts does. One sentence in the amendment saying the entry certifies R_O on VINL, not drive, would stop a later reader treating the 0-error ERC as evidence of U_ADC's drive.

**M6. `C10U_50V = withMpn(CAPACITOR, "CL31B106KBHNNNE")` is defined identically in in-fe.ts, adc-drv.ts and out.ts** (diff 403, 323, 606). It is parts.md:57's one part; export it once from pedal-parts.ts beside COUPLING_CAPACITOR. Also a doubled blank line in in-fe.ts (diff 409-410) and out.ts (diff 614-615).

**M7. `symbolPinConnection` reports an ambiguous number as missing.** diff 1455-1459: when two keys carry the number it returns undefined, and problemsWith prints "has no pin ... in the model". Name the ambiguity. (Folds into I1's fix.)

**M8. Part counts differ from the inventory and nothing reconciles them.** Inventory §1.3 (docs/superpowers/plans/2026-11-12-h7-pedal-pages-inventory.md:32-35): B9 21, B10 21, B11 28, B12 18; model 23, 21, 31, 18. in_fe's +2 are CR-PEDAL-TEST-PADS' GND pads; out's +3 is two GND pads and one more the report does not name. The inventory is a proposal and not binding, but RECORD.md's drafts table is where a reader will compare them; one line saying where the differences come from.

**M9. baf3f03's message says "87 new parts"; 93 is right** (report concern 6; board at 312). Already pushed; the report records it.

**M10. Process: scratch scripts written through Bash heredocs containing `#`** (report concern 7), against constraints.md. No repository file affected.

### Ruling recommendations

- **CR-PEDAL-ANALOG-READINGS: adopt with change.** Each clause is supported by its cited lines, and none redesigns the circuit: node names are labels; VBIAS cap to GND matches ldo_vmid's precedent and schematic-checklist.md:160; U_ADC's 10u is PWR-11's "10 µF 50 V" (an MPN a schematic does not need, G245); R_O is in AIO-12 (:162), analog.md:176 and :190's nodal model, and dropping it (alternative 2) would remove a stated 723 kHz filter; sleeves on GND, left TN open, PESD pin 1 on the line, pad pages and suppressor nets each follow a cited line or an existing ruling. Changes: record analog.md:184's "at R_B" against AIO-21 (M1), and state AIO-11's second reading (M2).
- **CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED: adopt with change.** The first clause is the adopted ruling's own Set by, carried out and measured (codec at 0 errors, sha256 unchanged, controls 11-13). Mechanism 2 (empty `pinName`) adopt as is: the name is still compared with the library (empty only matches an unnamed pin; a nonexistent pin gives `undefined` and is refused), and the pin number and net carry the check. Mechanism 1 adopt only after I1's fix: as written it numbers multi-unit packages wrongly. Add M5's sentence.
- **CR-PEDAL-NETS-AMENDED: adopt with change.** Deleting the ended construction state is "supersede means delete"; SOCKET_ONLY_NETS = spares is architecture.md:181; IN_TIP_L as block-private follows from a shared net being a port two blocks bind, and the board test measured it. Change: add the alternatives (M3).

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The four blocks transcribe their sources without a value or connection mismatch I could find, the one-item support is removed to the byte, and every gate passes; but the shared driver check's new fallback numbers dual op-amps with the single op-amp's table, so a wrong pin can pass a check both boards rely on (I1), which should be fixed with a test before Task 11 leans on it.
