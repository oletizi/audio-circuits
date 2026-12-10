Task 10 report: model the analog group (in_fe, adc_drv, out, jacks_byp)

Status: DONE_WITH_CONCERNS. Base c1445c6.

## Commits (all pushed to feature/digital-pedal-platform)

| commit | what |
| --- | --- |
| c6fdd19 | in_fe block and test; CR-PEDAL-ANALOG-READINGS drafted (decisions.md:2255, appended); resistor formatter widened to 22M for R_PD, boundary tested |
| 233db2c | adc_drv block and test |
| f34cae4 | out block and test (leg assignment checked against AIO-15's codec pins through codecBlock); `testPad` shared in pedal-rulings.ts |
| d78e2ad | jacks_byp block and test (relay pins read from bypass-relay.md:97-101 themselves) |
| baf3f03 | the four blocks on the board; designators; SOCKET_ONLY_NETS = spares; AWAITING_NETS deleted; IN_TIP_L out of SHARED_NETS; board tests; VINL/VINR cross-page driver entries replace the two one-item allowances; driver-check mechanisms; erc-control.sh controls 11-14 replaced by 11-13; erc-allowances-one-item.test.ts deleted |
| 539535b | one-item allowance support deleted from shared tools; kicad-pro-refusals one-item case removed; decisions.md amendments CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED and CR-PEDAL-NETS-AMENDED (appended); RECORD.md codec section and REPLAY.md |
| d8f72de | open-items.md rows narrowed in place (no line added) |
| 5156513 | replay.sh checks the four new drafts; RECORD.md drafts table, REPLAY.md |

Each block was committed on its own, with its test, before the board included it: including one alone would have left one-pin nets (FX_IN_x, etc.) that validation refuses. RED was confirmed for each block test (module not found) before its block was written; in_fe's block was written first and its RED shown by moving the file aside.

## What was built

Per block, every part cites `docs/h7-platform` lines (tests check each cited line contains the quoted text) or a ruling heading; each block has a provenance test.

- in_fe (23 parts): per channel R_RF 1.0k, C_RF 100p, R_PD 22M, C_IN 47n, R_DIV1 1.50M with C_COMP 110p, R_DIV2 1.00M to VMID_x, C_T 160p, input pad on IN_RF_x plus GND pad; U_IN OPA1688 dual (A=L, B=R) unity followers at node T to IN_FOLLOW_x; 100n + 10u (CL31B106KBHNNNE).
- adc_drv (21): per channel C_AC 22u EEE-FT1E220AR (+ toward U_IN), R_IN 10.0k, R_FA 10.0k with C_FA 47p, VBIAS_x 2 x 2.00k from 5V_A with 10u, R_O 100 to VINx, C_VIN 2.2n; U_ADC dual on 5V_A, in+ on VBIAS_x; 100n + 10u.
- out (31): per channel C_A+/C_A- 10u, R_D1/R_D2 20.0k, R_FO/R_GO 19.1k, C_FO/C_GO 47p, R_GO to VMID_x, R_S 100 after the feedback tap, C_OUT 220p, C_DC 22u (+ toward op-amp) onto FX_OUT_x, R_B 100k, output pad plus GND pad; U_OUT dual on VIN_A; 100n + 10u.
- jacks_byp (18): four NMJ6HCD2 TS jacks (right input TN on IN_TIP_L, no-plug contact T-TN); four PESD12VL1BA; K_BYP_IN/K_BYP_OUT G6K-2F-Y DC3 with bypass:97's map; Q_BYP; R_RELAY_EN 3.9k; R_BPD 15.0k; Q_PFG; per coil 1N4148W + BZT52C12.
- Board: 19 blocks, 312 components (219 + 93). The commit message of baf3f03 says "87 new parts"; that figure is wrong, 93 is right (make check: 312).

Board tests added/changed: every block included exactly once in CR-PEDAL-BLOCKS' order; each reserved pin 16-19 given any of three nets fails checkInterface on the whole board (G4), and the existing no-mismatch test passes with all blocks; no shared net waits for a block (every listed block built, two or more pins); analog shared-net block lists; SOCKET_ONLY_NETS equals the five spares.

## Shared-tool changes (need the controller's eye)

1. `lib/kicad/value-notation.ts`: resistor range top 10M -> 22M (R_PD, schematic-checklist.md:153), with 22M formatting and 23M refusing in its test. Formatting only; no existing value changes.
2. `draughting/pages/cross-page-drivers.ts`: `symbolPinConnection` resolves an entry's symbol pin number through the board's PIN_NUMBERS when the model keys the pin by name (a resistor's `b` = Device:R pin 2); `pinName` may be empty (Device:R pins are `(name "")` on disk). Every module entry still resolves by its own key. Needed because the only parts on VINL/VINR in adc_drv are R_O and C_VIN (both a/b-keyed); the module's table records the same limitation for its R12.
3. `draughting/pages/one-block-root.ts`: the stand-in log names an unnamed pin by number ("VINL (for adc_drv R107 pin 2)").
4. One-item allowance support deleted: erc-allowances.ts (ONE_ITEM_TYPES, path), erc_match.py, erc_sheets.py, root_erc.py (each byte-identical to pre-68c26d2 text; erc-allowances.ts the same plus one paragraph recording the deletion), kicad-pro.ts's one-item refusal (the c1445c6 "refuse before reading" ordering kept for the PWR_FLAG refusal).

## Rulings (appended after the last CR-PEDAL entry, before "What this document does not carry")

- CR-PEDAL-ANALOG-READINGS (decisions.md:2255), awaiting the controller, with alternatives: block-private node names; VBIAS node cap to GND; U_ADC's 10u is parts.md:57's part though on 5V_A; R_O kept against AIO-11's "no series resistor at VINx" (read as analog.md:144's AC-coupled resistor; AIO-12 and analog.md:176 name R_O); audio sleeves on GND; left input TN NC and only the right input's normal modelled as a contact; PESD pin 1 on the line; audio test pads on in_fe and out pages; the two suppressors on the same nets.
- CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED (decisions.md:2275): records the removal under the original ruling's Set by clause; the two driver-check mechanisms marked awaiting the controller.
- CR-PEDAL-NETS-AMENDED (decisions.md:2289), awaiting the controller: AWAITING_NETS deleted (empty construction state), socket-only = spares, IN_TIP_L block-private (the board test showed it has no port: include() prefixed it).

## Open rows (open-items.md, each edited on its own line)

- PEDAL-ANALOG-PARTS-TO-MODEL: analog stages and audio jacks modelled; nothing re-derived; tolerances, ratings, codes not carried. Open.
- BYPASS-PARTS-TO-MODEL: modelled with the pin map; ratings/codes not re-derived; footprint not checked against K106-E1-11 p. 6 (model sets no footprint). Open.
- INTERFACE-PARTS-TO-MODEL: relay gate 15.0k and 3.9k modelled; no figure re-derived. Open.
- CONTRACT-MODEL-CHECK: pedal passes the pin and net comparison only; the failsafe half untouched. Open.
- EXPR-JACK-CONTACT-MAP: widened to the audio jacks' TN (right-input normalling depends on it).

No data sheet was fetched in this task. Neutrik's NMJ6HCD2 drawing was not fetched (as at Task 8), so which physical contact the symbol's TN is stays open (EXPR-JACK-CONTACT-MAP).

## Closing checks (all run to completion, none left running at hand-back)

- Pedal replay into a new directory, twice (before and after adding the four drafts to replay.sh): exit 0, "every sha256 reached", 15 pages byte-identical, the four new drafts identical across both runs (in_fe 7bc866bc, adc_drv a745a03f, out 2bda188d, jacks_byp 5652b8ed). Never run concurrently with another pedal replay.
- verify.sh on all 15 pedal pages: exit 0 each; every sheet 0 errors 0 warnings except expr_ref (1 error excused by CR-PEDAL-LM66100-ST-ERC). codec: 0 errors, 0 warnings, no allowance; sha256 1c17ed16... unchanged.
- Pedal erc-control.sh: every control as stated (1-10 unchanged, new 11-13).
- Module replay into a new directory: exit 0, every sheet byte-identical, .kicad_pro identical. Module verify-root.sh: every check passed. Module erc-control.sh: every control as stated.
- Carrier page sha256 c9355a88...61d8f8 unchanged.
- typecheck clean. make -C boards/h7-pedal check: 312 components, 36 pass.
- Port verify.sh: 17 PASS, exit 0.
- Full bun test: see the summary line appended below.

## Concerns

1. Three drafted rulings await the controller: CR-PEDAL-ANALOG-READINGS (the R_O-vs-AIO-11 reading is the substantive one: if AIO-11 is literal, R_O goes and analog.md §6.5's filter changes), the two driver-check mechanisms in CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED, and CR-PEDAL-NETS-AMENDED.
2. VINL/VINR's driver entries name R_O's passive pin, not U_ADC (which is not on VINx). Task 11's root must clear both with R107/R112 via root-drivers.ts.
3. Shared tool changes touch module-used code (cross-page-drivers.ts, value-notation.ts); module replay, verify-root and erc-control all pass.
4. AWAITING_NETS deleted rather than left empty (supersede means delete); CR-PEDAL-NETS' original clause still names it, amended by an appended entry only.
5. IN_TIP_L removed from SHARED_NETS (inventory listed it with one block).
6. baf3f03's message says "87 new parts"; the correct count is 93 (not amended, already pushed).
7. Process: early scratch scripts were written via Bash heredocs containing `#` (python comments / shell comments); later ones used the Write tool. No file in the repository was affected.
8. Pre-existing, not mine: temp-scratch failure (see suite line); make check at boards/pt2399-core not run.

- Full bun test (run detached with nohup): 3350 pass, 1 fail, the known temp-scratch failure ("every mkdtemp site under tests/ either removes its own directory or registers it"), 3351 tests across 321 files.

## FIX ROUND 1 (review task-10-review.md; built on HEAD 2b37aa8)

Commit: 537aac7 (pushed).

- I1 + M7 (controller ruling): `symbolPinConnection` numbers every pin of the component with `pinNumberFor` (multi-unit packages through their symbolPins) and keeps the pins given the entry's number. No pin means "no such pin"; two or more are refused as ambiguous, by name. `libraryPin` reads a multi-unit symbol unit by unit, because `symbolPins` refuses it. The new test, tests/draught/cross-page-pin-resolution.test.ts, has 7 cases:
  - U17, U18 and U19 pins 2, 4 and 5 resolve to their symbol's nets; for example, U18 pin 5 is VBIAS_R.
  - U18 pins 1, 7 and 8 resolve to their symbol's nets.
  - R107 pin 2 is on VINL.
  - A pin number the part does not have is reported as no such pin.
  - An ambiguous number is reported as ambiguous.
  - A 5V_A entry naming U18 pin 5 is refused, while one naming pin 8 passes.
  
  The refusal case fails against the first version, which put U18 pin 5 on 5V_A.
- The rulings are adopted with the review's changes. Each was edited within its own lines, and decisions.md's line count is unchanged:
  - **CR-PEDAL-ANALOG-READINGS:** the analog.md:184 ("at R_B") vs AIO-21 / bypass-relay.md:94 disagreement and the reading taken are on the PESD line (M1); AIO-11's second reading is on the R_O line (M2).
  - **CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED:** the connectivity-not-drive clause is on the first Decides line (M5), and mechanism 1 is rewritten as corrected.
  - **CR-PEDAL-NETS-AMENDED:** Alternatives, not taken (M3). Its Date moved onto the Label line to free a line for them.
  - **All three:** a Why clause on the Label line, and Set by reads "adopted by the controller, 2026-11-13, with the review's changes".
- M1 provenance: the ESD constant in jacks-byp.ts cites AIO-21 as the basis and names analog.md:184 as disagreeing. bypass-relay.md:90 and :94 are cited per part, as before. M5 is also in the pedal's cross-page-drivers.ts header.
- M4: 12.5M and 15M format, and 22.1M is refused.
- M6: C10U_50V is exported once from pedal-parts.ts, with a PEDAL_PARTS entry citing parts.md:57. The copies in in-fe, adc-drv, out and ldo-vmid are removed; ldo-vmid's copy was a fourth, with the same value, so no model change. The doubled blank lines and the now unused withMpn imports are removed.
- M8: RECORD.md reconciles the part counts:
  - in_fe has 23 parts: B9's 21 plus 2 GND pads.
  - out has 31 parts: B11's own items total 29, plus 2 GND pads. The B11 heading says "about 28", one below its own list, and that accounts for the third extra part.
- M9 and M10 were not fixed, as directed.

Closing checks, run one at a time to completion:
- Pedal replay into a new directory: every sha256 reached, 15 pages byte-identical.
- verify.sh: exit 0 on all 15 pages. codec is at 0 errors; expr_ref has 1 error, excused by CR-PEDAL-LM66100-ST-ERC.
- Pedal erc-control: exit 0.
- Module replay, verify-root and erc-control: exit 0 each.
- Carrier c9355a88…61d8f8: unchanged.
- typecheck: clean.
- Port verify: 17 PASS.
- bun test: 3359 pass, 1 fail. The failure is the known temp-scratch test, which flags schgen-trial/comparator-controls.test.ts.

Concern: `modelPinNets` in draughting/pages/hierarchy-flags.ts numbers multi-unit pins with the raw unit pin name rather than `<unit>/<pin>`. I noticed this while reading for I1 but did not test or change it. It may misnumber or refuse dual op-amp pins at Task 11's root checks, so Task 11 should look at it.
