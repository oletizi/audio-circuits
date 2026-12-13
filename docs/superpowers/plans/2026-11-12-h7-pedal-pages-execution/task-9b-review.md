Task 9b review: controls_a, controls_b, expr_ref (8246d2d..00a1bcc)

### Spec Compliance

- ✅ Spec compliant. All three pages drawn, repaired, verified, rendered, recorded and committed as Task 7 Step 2 sets out; each RECORD.md section is UNREVIEWED with its rulings, measurements and field tables; replay extended; nothing sent to the owner.
- ⚠️ Cannot verify from diff: whether the owner has been shown the three pages (Step 2 is the controller's). The model (Task 8) is taken as given; I spot-checked it against analog.md, below.
- Extra, accepted: four shared-tool changes (erc_match.py, erc-allowances.ts, kicad-pro.ts, text_edits.py). Each was needed to land expr_ref, and each comes with a control or a test. One of them has a defect (I1).
- Reading of the review package: I read the stat and every non-.kicad_sch/.svg hunk in full (docs, RECORD.md, REPLAY.md, replay.sh, controls_page.py, the four repair/tools files, the four draughting/pages files, the new test). I did not read the sheets as text, apart from the specific items named below.

### Checks I ran (logs in /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9b-review/)

- `draughting/pages/verify.sh drafted/h7-platform/h7-pedal <block> <sheet>` on all 12 pedal pages: every run exits 0, with no model disagreement, and port labels on the wrong net are 0 of N on every page (interface 0/35, controls_a 0/6, controls_b 0/6, expr_ref 0/5). Every `/<block>/` sheet reads 0 errors and 0 warnings, except `/expr_ref/`: "errors 1 (1 excused by a declared allowance), warnings 0". That one is `pin_to_pin` between U12 pin 5 [ST, Open collector] and #PWR01 pin 1 [Power output]. The root `/` figures match RECORD: interface 0 errors/62 warnings, controls_a and controls_b 3/0, expr_ref 3/6.
- sha256 of all 12 pages equals RECORD.md's table. The nine owner-approved pages equal docs/schematic/verdicts.md's h7-pedal entry byte for byte (interface 963777..., entry 5352fd..., pf 7096a9..., modsw 89ed82..., prail f440c0..., ldo_vmid 584cdc..., usb efe062..., midi_i2c fb12cf..., fsw_led de6b3e...).
- `bash drafted/h7-platform/h7-pedal/repair/replay.sh <new empty dir>`: exit 0, "every sha256 reached"; `cmp` shows all 12 replayed sheets identical to the committed ones.
- Module replay into a new empty dir: exit 0, .kicad_pro byte-identical, "every block sheet is unchanged". `draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: "every check passed".
- Carrier sha256 is `c9355a88...f8d8f8`, unchanged.
- Pedal erc-control.sh: controls 1-10 all come out as stated. Control 8 (no allowance) fails on exactly the U12 ST / #PWR01 pair; 9 (U12 pin 4) is refused for its `free` type; 10 (flag pin 2) is refused. Module erc-control.sh passes too.
- `bun run typecheck`: clean. Port verify.sh: exit 0, 17 PASS, 0 FAIL.
- `bun test`: 3318 pass, 1 fail. The failure is the known tests/stripboard/temp-scratch.test.ts, flagging only schgen-trial/comparator-controls.test.ts. The new test's mkdtemp sites clean up and are not flagged.
- `bun test tests/draught/text-edits-mirror-forms.test.ts`: 2 pass.
- Data sheet: I fetched TI SLVSEZ8A (LM66100, "SLVSEZ8A – MARCH 2019 – REVISED JUNE 2019") from https://www.ti.com/lit/ds/symlink/lm66100.pdf. Page 3, section 5 "Pin Configuration and Functions", table "Pin Functions":
  - pin 5 ST: I/O "O", "Active-low open-drain output, pulled low when the chip is disabled. Hi-Z when the chip is enabled. Connect to GND if not required."
  - pin 4 N/C: "-", "Not internally connected, can be tied to GND or left floating."

  So `open_collector` for ST and `free` for N/C match the data sheet. The data sheet's own "Connect to GND if not required" supports analog.md:314.
- Sheet-alone ERC on controls_a, run by me: 5 `pin_not_connected` items (VREF_A, GND, POS1, POS2, 3V3_D); POS3 is absent, as reported. The kicad-cli netlist export puts /POS3 on R60 pin 2 and C51 pin 1, and the same export puts the pull-ups (R52/R55/R58, R61/R64/R67) on 3V3_D and R_POS/C_POS on each POS net. So the designators in the page notes agree with the nets.
- expr_ref's embedded lib_symbols, read from the sheet: `Connector_Audio:NMJ6HCD2` has Value "AudioJack3_Switch" and no Footprint or Datasheet; `Transistor_FET:2N7002` has Value "Q_NMOS_GSD" and no Footprint or Datasheet. Both Descriptions agree with RECORD.md's field table. The instance Values on the sheet are NMJ6HCD2 and 2N7002,215.

### The named risks

1. **CR-PEDAL-LM66100-ST-ERC: is the allowance as narrow as stated? Yes on this page, with one defect at the board root (I1).**
   - Match: `erc_match.matches` requires sheet `/expr_ref/`, type `pin_to_pin`, and items that are exactly {(U12,5), (PWR_FLAG,1)}.
   - Model check: `pinProblems` holds U12 pin 5 to net GND in the model and to `open_collector` in the installed library. `flagPartnerProblems` (draughting/pages/erc-allowances.ts:539-547) holds the partner to pin 1 and to a declared flag home for GND.
   - Can the flag partner excuse anything else? Only another `pin_to_pin` on `/expr_ref/` between U12 pin 5 and some `#PWR<n>` pin 1 of type Power output. A `pin_to_pin` needs both items on one net, and the model check pins U12.5 to GND. So the only thing it can excuse is ST against a power output on GND. Also, erc_sheets.py fails an allowance matched more than once.
   - The factual claim is right. KiCad reports open_collector against power_out as an error: control 8 measures it, failing without the allowance on this exact pair. With ST on GND (analog.md:314, and the data sheet's own recommendation) and GND carrying its one flag, no wiring avoids it. An alternative the ruling does not list is to change the root project's pin-conflict matrix. That is wider than one allowance, so leaving it out does not weaken the ruling.
2. **VREF_A homed on the root: justified.** VREF_A comes in from the module through J2 pin 1, which is passive. Its pedal pins are passive apart from U12 VIN and U13 VDD (`power_in`), and nothing on it is a power output, so it is the same case as 3V3_D. No approved page's bytes changed (sha256 above). The `/` counts moved as recorded: interface 64 -> 62 warnings, controls 4 -> 3 errors.
3. **text_edits.py mirror forms: correct and tested with a real negative control.** The regex at text_edits.py:663 accepts either akcli's inline form or copperhead's own-line form, and `mirror_of` returns whichever group matched. The test reproduces the committed expr_ref bytes from a stroke-reset copy. Its control, J4's own-line mirror deleted, is refused with the exact message. Every earlier page still replays byte-identical.
4. **CR-PEDAL-POPULATION class 3: met.** Both fits are drawn at all six positions, with ids taken from `VARIANT_POSITIONS` (circuits/h7-platform/pedal/controls.ts:29-43 refuses a malformed list). The note's first line on both sheets is verbatim "Each control position is fitted per effect with a pot or a button: exactly one fit is placed per position." The per-position lines name the pot fit, the button fit with R_PU, and the always-fitted parts, by designator, and the net export confirms those designators.
5. **Traceability.** The pages agree with the model 0/0/0/0. The model's per-part source strings cite analog.md:307-314, 320, 331, 335, 339, 340, 347, 351, 364, schematic-checklist.md CTL-08/09/10, parts.md, power.md:417, mechanical-and-controls.md:300 and the CR-PEDAL rulings. I spot-checked analog.md §9.6, §10, §11 and §12 against expr-ref.ts and controls.ts: every value and connection there is present. The RECORD sections are UNREVIEWED, every ruling they cite exists in decisions.md, and the J4/Q6 field table matches the sheet.
6. **Sheet-alone POS label omission: hides nothing.** The sheet-alone ERC is not the gate. The one-block root reads `/controls_a/` and `/controls_b/` at 0/0, the port-label check is 0 of 6, and the export puts POS3 and POS6 on the right pins. The cause is still undiagnosed, and is recorded as such in RECORD.md.

### Strengths

- controls_page.py puts both control pages in one shared plan. Each block names only its parts, which removes the copy drift Task 9a's review flagged. Its `on()` asserts refuse a pin that is not where the plan says (controls_page.py:291-293).
- The ERC allowance extension refuses loudly in every direction it does not cover:
  - kicad-pro.ts:90-97 refuses a flag partner and names what is not implemented;
  - erc-allowances.ts refuses a partner on a pin other than 1, or on a net without a declared flag home;
  - controls 7-10 exercise the positive case and two refusals.
- The text_edits change has a byte-for-byte reproduction test and a negative control that names the exact refusal.
- RECORD.md's crossing explanations (K3,3 on the control pages, four causes on expr_ref) and the lib_symbol_mismatch trap note ("an export reading the library fields gets the generic jack and MOSFET") record what a later output needs.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

**I1. The PWR_FLAG partner matcher keys on `#PWR<n>`, but a board root's flags are renamed `#FLG<n>`. The comment and the ruling both say it covers the board root.**
- Where: draughting/pages/erc_match.py:20-23 (`FLAG_ITEM = re.compile(r"^Symbol #PWR\d+ Pin 1 \[Power output[,\]]")`), with its comment "(the one-block root's stub, or the board's root)". draughting/pages/erc-allowances.ts:505-509 makes the same statement.
- What is wrong: draughting/pages/root_flag_refs.py renames a board root's PWR_FLAG references `#PWR0<n>` -> `#FLG0<n>`. Its docstring says '"#FLG" is the reference prefix KiCad's own `power:PWR_FLAG` symbol carries', and the module replay applies it at drafted/h7-platform/h7-module/repair/replay.sh:235. When the pedal root is assembled the same way, `root_erc.py` will see "Symbol #FLG0n Pin 1 [Power output ...]". `FLAG_ITEM` will not read that as the partner, `pin_pairs` will return ("#FLG0n","1"), and the allowance will match zero times. root_erc.py, which requires exactly one match, will then fail.
- Why it matters: the failure is loud, not silent, so this is no false green. But both comments state something about the board root that the code does not do. The ruling's "Not settled here: the pedal root" clause (decisions.md, CR-PEDAL-LM66100-ST-ERC) names only the `.kicad_pro` uuid, so the root task inherits a second, unrecorded blocker. That is a stale cause written on day one. Separately, `#PWR` is the reference prefix KiCad's stock library gives ordinary power symbols, not the flag. The match is narrow today only because block pages carry no power symbols and stock power symbols are `power_in`.
- Fix: match the references the tools actually assign, `^Symbol #(PWR|FLG)\d+ Pin 1 \[Power output`, or better, identify the flag positively. Correct both comments, and add the reference rename to the ruling's "Not settled here" clause, or settle it now. A control could run erc_match on a synthetic violation item carrying `#FLG01`.

#### Minor (Nice to Have)

**M1. RECORD.md's expr_ref rulings list still calls the ruling "drafted by this task and awaiting the controller".** At drafted/h7-platform/h7-pedal/RECORD.md (the expr_ref "rulings this page rests on" bullet for CR-PEDAL-LM66100-ST-ERC) the text is stale: 00a1bcc adopted the ruling but changed only decisions.md. Update the bullet to "adopted by the controller, 2026-11-13".

**M2. No negative control for the "net has no declared PWR_FLAG home" refusal** (draughting/pages/erc-allowances.ts:542-545). Controls 9 and 10 cover the part pin's type and the flag's pin number only. A unit-level control (checkErcAllowances with a FlagHomes lacking GND) would show the branch can fire.

**M3. The implementer's report says the CLAUDE.md drift check was "not diffed against HEAD in full".** CLAUDE.md asks for exactly that mechanical diff. This is process only; I found no instruction the work relied on that disagrees with HEAD.

**M4, an observation and not a defect: the sheet-alone ERC omits the third position's POS label on both control pages.** I reproduced it on controls_a. For the reasons in risk 6 it hides no electrical fault, and RECORD.md records it as undiagnosed.

### Assessment

**Spec compliance:** ✅ Spec compliant.

**Task quality:** Needs fixes.

**Reasoning:** The three pages verify against the model with 0 disagreements. Every sha256 replays, the nine approved pages are unchanged, and the one ERC allowance is held to a single pin pair, backed by the data sheet and four controls. The one Important item is the shared matcher's `#PWR`-only flag pattern: it contradicts its own comment and the ruling about the board root, where flags are `#FLG<n>`, so it should be corrected before the pedal root task relies on it.

Count: 0 Critical, 1 Important, 3 Minor (plus 1 observation).
