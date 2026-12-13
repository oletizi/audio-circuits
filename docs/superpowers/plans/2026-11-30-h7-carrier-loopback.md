# H7 Carrier Loopback: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the codec loopback to the bring-up carrier `h7-carrier`. The pedal's codec blocks come in through `include()`, and the codec's analog output is wired back to its analog input through a fixed attenuator. The carrier becomes a hierarchical project with one page per block. Each page goes to the owner as it is drawn. The contract freeze runs alongside.

**Architecture:** Five parts.
- **Rulings first.** The loopback's form, its attenuator, its 5 V supply, and what the carrier does with the pedal-only nets are settled from the PCM3060 data sheet and recorded as controller rulings before anything is modelled.
- **One shared LDO.** The pedal's 5 V LDO is factored into a helper that both boards call. The pedal's model and pages must come out unchanged.
- **The carrier as blocks.** Cut one's parts move, unchanged, into one block. New blocks are added beside it: the codec supply, the three pedal codec blocks (included, not copied), and the loopback.
- **The drawing.** Cut one's page is repaired as an existing page. The three reused pedal pages start from the pedal's committed sheets wherever the intent is the same. The new pages are drafted. Then the root.
- **The contract freeze**, worked alongside, never ahead.

**Tech Stack:** Bun + TypeScript (`bun test`, `bun run typecheck`), GNU make, KiCad 10.0.5 `kicad-cli` (at `/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli`; it is not on PATH), copperhead and akcli as pinned in `draughting/tools.lock.json`.

**Spec:** `docs/superpowers/specs/2026-11-10-h7-platform-models-and-schematics-design.md` (approved 2026-11-11). This plan covers Sequence step 5: *"The carrier's loopback, after a controller ruling on its form. If the ruling reuses the pedal's codec and SAI isolation, they come in through `include()` from the pedal's blocks, not as copies."* It also covers the contract-freeze track.

**Precedent:**
- `docs/superpowers/plans/2026-11-11-h7-carrier-first-page.md` and its execution record: cut one, the flat carrier page.
- `docs/superpowers/plans/2026-11-12-h7-pedal-pages.md` and its execution record: the block pages, the shared page tools in `draughting/pages/`, and the per-board tables.
- Every module and pedal ruling about how pages are drawn and checked carries over unchanged (the CR-MODULE-* page rulings that the pedal plan lists, and the CR-PEDAL-* page rulings).

**Starting state (2026-11-30):**
- Cut one is `circuits/h7-platform/carrier-board.ts`, one flat page at `drafted/h7-platform/h7-carrier/`. The owner approved it on 2026-11-12. Its four SAI nets reach only the breakout pins and the test points TP5–TP8.
- The pedal's codec blocks are `circuits/h7-platform/pedal/{codec-sup,codec,sai-iso}.ts`. Their pages carry owner verdicts.
- Open item CARRIER-LOOPBACK-FORM is open. The controller announced to the owner on 2026-11-30 the ruling this plan records in Task 1.

## Global Constraints

- Read `CLAUDE.md`, `EVALUATING-DRAWINGS.md`, `TOOLING.md` and `.claude/skills/drawing-a-schematic/SKILL.md` before any task that renders.
- **Forbidden words about any drawing:** better, best, good, clean, readable, legible. No agent evaluates a drawing. Only an electrical fault (connectivity disagreeing with the model, or an ERC error) may withhold one. A message carrying a drawing carries a question and nothing else, and the render goes first.
- **No circuit question to the owner without a drawing.** Open choices are settled by controller rulings, labelled "Controller ruling (the owner may override)". They are recorded in `docs/h7-platform/decisions.md` and in the page's `RECORD.md`.
- **`decisions.md` is cited by line number in tests.** Append new entries only before "## What this document does not carry"; amend only within existing lines. Find the citing tests with `grep -rlE 'decisions\.md|open-items\.md' tests` and run them after every edit to either file.
- **The owner's decisions stand:** D2 (hardware mode), O-2/D20 (the codec is clock master, its oscillator on the board), D21 (local codec reset) and D22 (VDD from its own regulator, so VCC comes first). The owner confirmed on 2026-11-30: "Let's keep our current decisions." Nothing in this plan revisits them.
- **Transcription:** every component, value and connection cites a `docs/h7-platform/` line, a data sheet page, or a controller ruling. Nothing comes from memory.
- **A fetched data sheet** is cited by document number, revision, page and table, with the URL it came from. The fetch is recorded in the task report. A document that cannot be fetched is never stood in for from memory: what depends on it stays open, and the row says so.
- **Chosen and drawn is not electrically shown.** A ruling or a page closes a row that asks for a choice. A row that states a quantity closes only on an analysis meeting its own requirement, with its inputs cited.
- **Downloaded files are untrusted.** Keep each in its own new directory. Run any Python that reads them with `-I`.
- No `any`, no `as` casts, no `@ts-ignore`. Relative imports with `.ts`. Files under 500 lines.
- No placeholder data or fallbacks outside tests. Every refusal names what is missing, where to fix it, and why it is not defaulted.
- Never type control-character escapes into a tool parameter; build them in code.
- No `#` inside Bash heredocs or multi-line quoted arguments. Write files with the Write tool, and commit with `git commit -F <file>`.
- Never use `sed` for writes. Prefer a script over a complex one-liner. Use `nohup` for runs over 10 minutes.
- Commit and push after each coherent step. No AI attribution in commits. No git hooks, no `--no-verify`. No PR or merge, and never ask the owner about either.
- No memory files. Pass every constraint above to every sub-agent, and tell each one to Write its report to disk.
- **Checks stay green after every task:**
  - the port verifier prints 17 `PASS` (`PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`);
  - `bun run typecheck` is clean;
  - `bun test` shows only the pre-existing failure (`tests/stripboard/temp-scratch.test.ts` flagging `tests/schgen-trial/comparator-controls.test.ts`);
  - every module and pedal page keeps its sha256, and their `verify-root.sh` still pass. Cut one's page changes only in Task 5, which says so.

## Review Focus

1. **The pedal changing under the shared LDO.** Factoring the LDO must leave `h7Pedal()` identical: the same components, ids, values and nets. The pedal's replay must reach every sha256. Test owned by Task 2.
2. **A copy instead of an include.** The carrier's codec_sup, codec and sai_iso components must be the pedal block functions' output, prefixed, and not a second transcription. The test compares them to `codecSupBlock()`, `codecBlock()` and `saiIsoBlock()` directly. Test owned by Task 4.
3. **The loopback reaching a codec pin it must not.** VCOM must carry no load other than its decoupling (CODEC-03). VINx must be driven only through the attenuator. Neither VOUTx leg may be shorted to its partner or to GND. Test owned by Task 4.
4. **A not-fitted codec option arriving through the include.** `checkDefaultPopulation(h7Carrier())` must return no findings, and its three test-only controls must fail on the carrier as they do on the pedal. Test owned by Task 4.
5. **A contract pin bound to the wrong net, or a reserved pin connected, once the SAI pins gain real loads.** `checkInterface(h7Carrier(), "carrier", …)` must report no mismatch. A test-only copy with CODEC_DIN and CODEC_DOUT swapped at the sai_iso binding must fail it. Test owned by Task 4.
6. **Cut one's parts changing in the move to a block.** The cut-one block's components, unprefixed, must equal the pre-move `h7Carrier()` components one for one. Test owned by Task 3.

---

### Task 1: The loopback rulings, from the data sheet

**Files:**
- Modify: `docs/h7-platform/decisions.md` (new `CR-CARRIER-*` entries), `docs/h7-platform/open-items.md` (CARRIER-LOOPBACK-FORM)
- Create: `circuits/h7-platform/carrier-rulings.ts`: the ruled values as constants, each carrying its ruling id, as `pedal-rulings.ts` does
- Test: `tests/circuits/h7-carrier-rulings.test.ts`

**Sources:**
- PCM3060 data sheet SLAS533B, fetched from ti.com, for:
  - the DAC output's DC level and minimum load;
  - the ADC input's resistance, full scale and bias requirement (Figure 34);
  - the absolute maximum on VINx.
- Also: `analog.md` :71-73 (full scales at 5.024 V), :144 (why VINx is DC-coupled from a mid-VCC bias), §6.1 (VCOM carries no load); `schematic-checklist.md` CODEC-03, AIO-10, AIO-11; `power.md` :474 (the LDO); `architecture.md` :356-359 (the carrier's contents and acceptance); the contract's VIN_MOD rail limits.

**Interfaces:** produces these constants, imported by Tasks 2–4:
- `LOOPBACK_ATTENUATOR`: its topology and values per channel, and the ADC peak it gives at DAC full scale;
- `CARRIER_CODEC_SUPPLY`: the 5 V supply's input net and output net;
- `CARRIER_PF_TRIP_NET`: the parent net PF_TRIP binds to;
- `UNUSED_DAC_LEG`: what the unused DAC legs get;
- `CARRIER_BLOCKS`: the carrier's blocks, in page order.

Each ruling below is a controller ruling with a cost if wrong. An owner decision outranks it.
- **CR-CARRIER-LOOPBACK-FORM.** Analog: each channel's DAC output goes back into the same channel's ADC input through a fixed attenuator. The pedal's codec_sup, codec and sai_iso come in through `include()`. The pedal's input front ends, ADC drivers and output stages are not carried.
  - Why: firmware can play a tone and read it back, which exercises the SAI in both directions, and the slave lock that the carrier's acceptance names (`architecture.md`:359), with no analog stage beyond the codec's own pins.
  - Cost if wrong: a digital-only loopback would test less and need its own clock source, because O-2 puts the clock at the codec.
- **CR-CARRIER-LOOPBACK-ATTENUATOR.** One DAC leg per channel (VOUTx+) drives VINx through a divider. The divider's lower leg returns to a mid-VCC bias node built as AIO-10 builds VBIAS_x, not to VCOM (CODEC-03). That holds VINx's DC at mid-VCC while attenuating the AC.
  - The values come from SLAS533B, so that the DAC full scale lands below the ADC full scale (3.014 Vp-p at 5.024 V, `analog.md`:73), with the ADC input's resistance included in the divider.
  - The DAC's minimum load is met.
  - VINx stays inside its absolute maximum for any DAC code.
  - If SLAS533B shows the DAC leg's DC level is not mid-VCC, the ruling says how the divider handles it, with its arithmetic.
  - If SLAS533B cannot be fetched, the values stay unruled, the loopback block is not modelled, and Task 4 models everything else.
  - The ruling records the arithmetic. The gain is a quantity: the row records it as conditional until bring-up measures it.
- **CR-CARRIER-UNUSED-DAC-LEG.** What VOUTx− gets: open with a test pad, or a matching load, read from SLAS533B's output requirements. The block port must reach a real part, because a one-pin net is refused.
- **CR-CARRIER-CODEC-SUPPLY.** The codec's 5 V (5V_A_CODEC) comes from the pedal's LDO circuit (`power.md`:474, TPS7A4901 at 5.024 V), through the helper Task 2 factors out.
  - The output feeds 5V_A_CODEC directly, so there is no R_5VA on the carrier (PWR-15's link has no other consumer there).
  - The input is VIN_MOD, after the fuse, so the bench supply's current limit and F1 cover the codec too.
  - The ruling records the LDO's dropout from SBVS121E as the minimum bench VIN for 5.024 V regulation. That is a bring-up note, not a contract change.
  - D22's order still holds: U_CVDD makes 3V3_CODEC from 5V_A_CODEC.
  - Cost if wrong: the LDO's draw adds to F1's current. The ruling states that figure.
- **CR-CARRIER-PF-TRIP.** codec_sup's PF_TRIP port binds to GND on the carrier, so Q_PFR is held off. The carrier has no power-fail supervisor, and the codec reset comes from U_CRST alone.
  - Cost if wrong: the carrier cannot exercise the pedal's power-fail reset path. That path belongs to the pedal's bring-up, not the carrier's acceptance.
- **CR-CARRIER-BLOCKS.** Six blocks, in page order: `carrier` (cut one, unchanged), `codec_5v` (the 5 V LDO and a test pad on 5V_A_CODEC), `codec_sup`, `codec`, `sai_iso` and `loopback`.
- **CR-CARRIER-DESIGNATORS.** Two numbering rules:
  - The included pedal blocks keep the pedal's designators, so their pages can start from the pedal's sheets. Read the pedal's `DESIGNATORS` entries for these three blocks and confirm that none collides with cut one's.
  - New parts take the next numbers free on the carrier across all its blocks.
  - The cost if wrong is gaps in the numbering, which the ruling states.

- [ ] **Step 1: Write the failing tests.** Each constant exists, carries its ruling id, and that id is a heading in `decisions.md`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Write the rulings and constants.** Record the SLAS533B and SBVS121E fetches: URL, document number, revision, and the pages and tables read. Move CARRIER-LOOPBACK-FORM to "form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up". Run the line-citing tests.
- [ ] **Step 4: Verify,** then commit and push.

### Task 2: One 5 V LDO for both boards

**Files:**
- Modify: `circuits/h7-platform/pedal/ldo-vmid.ts`
- Test: `tests/circuits/h7-pedal-ldo-shared.test.ts`

**Interfaces:** produces `ldo5v(input: string, output: string): Component[]`, exported from `pedal/ldo-vmid.ts`.
- It returns U_LDO, R_LDOT, R_LDOB, C_LIN, C_LOUT, C_NR and C_FF.
- Their ids, values, MPNs and provenance are unchanged from today's `ldoVmidBlock`.
- The input net replaces VIN_A, and the output net replaces 5V_A. The private nets LDO_FB and LDO_NR are unchanged.
- `ldoVmidBlock` calls `ldo5v("VIN_A", "5V_A")`.

- [ ] **Step 1: Write the failing tests.**
  - `"ldoVmidBlock is unchanged by the factoring"`: deep-equal against a JSON snapshot of `ldoVmidBlock()` taken before the change and committed as a test fixture.
  - `"ldo5v puts the LDO on the nets it is given"`: `ldo5v("VIN_MOD", "5V_A_CODEC")`, where U_LDO pin 8 and pin 5 are on VIN_MOD and pin 1 is on 5V_A_CODEC.
- [ ] **Step 2: Run them and confirm the second fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.**
  - `make -C boards/h7-pedal check` passes.
  - The pedal's `replay.sh`, run into a new directory, reaches every sha256.
  - The pedal's `verify-root.sh` exits 0.
  - Commit and push.

### Task 3: The carrier as blocks, cut one unchanged

**Files:**
- Create: `circuits/h7-platform/carrier/cut-one.ts`, which moves cut one's part-building out of `carrier-board.ts` unchanged as `cutOneBlock(): Network`. Its ports are every net another block will share: GND, VIN_MOD, 3V3_D and the four contract SAI nets.
- Modify:
  - `circuits/h7-platform/carrier-board.ts`: `h7Carrier()` includes `cutOneBlock` under prefix `carrier`. `DESIGNATORS` is re-keyed by prefixed id, with the references unchanged. `PAGE_GROUPS` and a `drawingPages()` follow `pedal-board.ts`.
  - `circuits/h7-platform/carrier-board.drawing.ts`: it goes through `drawingPagesFromNetwork`.
  - `tests/circuits/h7-carrier.test.ts`.
- Test: `tests/circuits/h7-carrier.test.ts`

**Interfaces:**
- Produces `h7Carrier()` composed only of `include()`d blocks, a `BLOCKS` list in `CARRIER_BLOCKS` order, `DESIGNATORS` with one reference per prefixed id, and `PIN_NUMBERS`.
- In this task `BLOCKS` holds only `carrier`. The other blocks are added in Task 4.

- [ ] **Step 1: Write the failing tests.**
  - `"cut one's components are unchanged by the move"`: the block's components, with the `carrier_` prefix stripped, deep-equal those of the pre-move `h7Carrier()`. Pin the pre-move components as a committed fixture before editing.
  - `"every component has one designator, and the references are cut one's"`.
  - The existing carrier tests are kept green, with their ids re-keyed.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** No part, value or net changes.
- [ ] **Step 4: Verify.**
  - Run the tests, typecheck and `make -C boards/h7-carrier check`.
  - The round-trip test's carrier entry still binds the committed flat page: the netlist is unchanged; only the ids gained a prefix. If the round trip cannot bind a flat page to a block-composed model, mark that entry as awaiting Task 5's page in the test, naming Task 5. That is the one allowed red-to-pending change, and it is recorded in the report.
  - Commit and push.

### Task 4: Model the codec supply, the included codec blocks and the loopback

**Files:**
- Create: `circuits/h7-platform/carrier/codec-5v.ts` (`codec5vBlock(): Network`) and `circuits/h7-platform/carrier/loopback.ts` (`loopbackBlock(): Network`).
- Modify:
  - `circuits/h7-platform/carrier-board.ts`: include `codec_5v`, then the pedal's `codecSupBlock`, `codecBlock` and `saiIsoBlock` under prefixes `codec_sup`, `codec` and `sai_iso`, then `loopback`. Each port binds to the parent net of its own name, except PF_TRIP, which binds to `CARRIER_PF_TRIP_NET`.
  - Extend `DESIGNATORS` by CR-CARRIER-DESIGNATORS.
  - Update the carrier file's "NOT CARRIED" comment.
- Test: `tests/circuits/h7-carrier.test.ts`, `tests/circuits/h7-carrier-loopback.test.ts`

**Interfaces:**
- Consumes `ldo5v` (Task 2), Task 1's constants, and the pedal's block functions.
- `codec5vBlock` is `ldo5v(CARRIER_CODEC_SUPPLY.input, "5V_A_CODEC")` plus a test pad on 5V_A_CODEC (CR-CARRIER-CODEC-SUPPLY).
- `loopbackBlock` holds `LOOPBACK_ATTENUATOR` for L and R, its bias nodes, and `UNUSED_DAC_LEG`'s parts.
- The ports of `loopbackBlock` are VOUTL+, VOUTL−, VOUTR+, VOUTR−, VINL, VINR, 5V_A_CODEC and GND.
- Its private nets are named in the ruling.

- [ ] **Step 1: Write the failing tests.**
  - `"the included codec blocks are the pedal's"`: for each of codec_sup, codec and sai_iso, the carrier's components under that prefix, unprefixed, deep-equal the pedal block function's components.
  - **Control:** a test-only carrier with one codec resistor value changed fails it.
  - `"VCOM carries only its decoupling"`: the CODEC_VCOM net's members are exactly U_CODEC pin 21, C_VCOM_HF and C_VCOM_BULK.
  - `"each VINx is reached only through its attenuator"`: VINL's members are U_CODEC pin 25 and the parts of `LOOPBACK_ATTENUATOR` for L, and the same for R.
  - **Control:** a test-only copy with VOUTL+ wired straight to VINL fails it.
  - `"no DAC leg is shorted"`: VOUTL+, VOUTL−, VOUTR+ and VOUTR− are four distinct nets, none of them GND.
  - `"the default population holds on the carrier"`: `checkDefaultPopulation(h7Carrier())` returns `[]`, and the pedal's three controls (the MODE 0 Ω, the pin-2 pull-up, the pin-1 I²C link), applied to the carrier, each return a finding.
  - `"the interface holds"`: `checkInterface(h7Carrier(), "carrier", { J_MOD_A, J_MOD_B })` reports no mismatch.
  - **Control:** CODEC_DIN and CODEC_DOUT swapped at the sai_iso binding fails it.
  - `"PF_TRIP is held off"`: Q_PFR's gate is on GND.
  - `"every block is included once, and every component cites a source"`, with the pedal's empty-provenance control.
  - `"the attenuator's values are the ruling's"`: each part's value against `LOOPBACK_ATTENUATOR`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement one block per commit:** codec_5v, then the three includes, then loopback.
- [ ] **Step 4: Verify.**
  - Run the tests, typecheck, `make -C boards/h7-carrier check` and the port verifier.
  - The pedal is unchanged: its tests and its `verify-root.sh` pass.
  - Commit and push.

### Task 5: Draw the carrier's pages and its root

**Files:**
- Modify: `drafted/h7-platform/h7-carrier/`. It becomes a hierarchical project like `drafted/h7-platform/h7-pedal/`:
  - one sheet per block, plus the root and its `.kicad_pro`;
  - `RECORD.md`, with one section per page;
  - `repair/<block>/` and `repair/replay.sh`;
  - the board's tables under `repair/tools/` (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`).
  - Cut one's flat-page tools under `repair/` move to `repair/carrier/` with their replay steps. Where `draughting/pages/` now does the same job, the shared tool replaces the board copy, and that is recorded.
- Modify: `boards/h7-carrier/perfboard.json` (`sch` and `netlist`), `tests/fixtures/h7-carrier.net` (via `make netlist-agrees`), and the round-trip entry (`registerDraftedProjectTests`).

- [ ] **Step 1: The reused pedal pages.**
  - For each of codec_sup, codec and sai_iso, compare the carrier's `DrawingPage` intent with the pedal's.
  - Where they are equal, the pedal's committed sheet is the starting point: an existing page, so the draft step is skipped. Copy it, and its repair record, by reference.
  - Where they differ, record how, and repair from the pedal's sheet as an existing page.
- [ ] **Step 2: Cut one's page.** It is an existing page with an owner verdict, so it is repaired, not re-drafted. Its port nets now carry hierarchical labels.
  - Its sha256 changes. RECORD.md says so, and says that the 2026-11-12 verdict is bound to the old sha256.
- [ ] **Step 3: The new pages,** codec_5v and loopback. Draft them with `make draw` (run `make draught-doctor` first), and repair with akcli.
- [ ] **Step 4: For each page, in the order cut one, codec_5v, codec_sup, codec, sai_iso, loopback:**
  - `draughting/pages/verify.sh` exits 0: 0 model disagreements, 0 port labels on the wrong net, 0 ERC errors under the one-block root;
  - render it;
  - add a `RECORD.md` section, with status UNREVIEWED and every ruling the page rests on, including Task 1's;
  - commit and push.
  - **The controller sends each page to the owner** with a question and nothing else, the render first, as it lands. The reused pages are sent too, because a verdict binds to a page on its own board.
  - A verdict asking for a change comes before the next page.
- [ ] **Step 5: The root.**
  - Assemble it with `assemble-root.ts`, plus a `.kicad_pro`. It fits US Letter.
  - There is exactly one PWR_FLAG per flagged net across the hierarchy.
  - Root ERC clears every cross-page-drivers entry with its real driver.
  - Root ERC shows 0 errors apart from declared allowances, each with its own ruling.
- [ ] **Step 6: Bind and check the project.**
  - `registerDraftedProjectTests` reports 0 disagreements against `h7Carrier()`, with every component once.
  - Update `perfboard.json` and `tests/fixtures/h7-carrier.net`.
  - `replay.sh`, run into a new directory, reaches every sha256.
  - Commit and push. The controller sends the root with a question.

### Task 6: The contract freeze, alongside

This task runs whenever an implementer slot is free. It never blocks a page, and it changes no page or contract byte.

The CONTRACT-FREEZE row (`open-items.md`:39) lists nine open blockers. Work on the ones that need no owner and no outside party, in this order, recording each result in its row:
1. **Blocker 10, "every plan-time value is present".** Enumerate every `null` in `module-interface.json`, and for each one cite the schema or document line that makes it structural, or record it as a missing value.
2. **Blocker 7, the module 3V3 buck's loop stability and start-up** with the contract's external capacitance (R-18). Do the analysis from the TPS62933F data sheet's compensation and start-up sections, with inputs cited. If the data sheet does not give what the analysis needs, the row says what is missing.
3. **Blockers 1 and 2, AN2606 and RM0433.** One fetch attempt each, from st.com and from any mirror whose document number and revision can be verified. Record the attempt. No figure comes from memory.
4. **Blocker 3, MIDI-IN-RECEIVER-STOCK.** One LCSC read, with the date and the code.
5. **Blocker 9, the wrong source strings.** Write a controller ruling choosing between correcting the strings (a contract byte change, with its own verifier amendment and controls, done in a later plan) and freezing with them as they are (with the correct citations recorded beside the contract). The ruling makes no byte change in this plan.

Blockers 5 (Mill-Max confirmation), 6 (STACK-HEIGHT-CONFIRM) and 8 (part-height readings) need an outside party or a built board. The row keeps them open, and says why.

- [ ] **Step 1:** Items 1–5, each with its record, rows updated, committed and pushed.
- [ ] **Step 2:** Rewrite the CONTRACT-FREEZE row's blocker count. The freeze does not happen in this plan unless every blocker closes. Plan Task 12 of the pedal plan governs how it would.

### Task 7: Records

- [ ] Update open item OSCAR-AUDIO-LICENCE-L1's row: the carrier now carries the codec circuitry, through the include.
- [ ] Update CARRIER-LOOPBACK-FORM's row to its final state, and update `architecture.md`:358's sentence, which says the form "was left to the plan and never decided", so that it cites CR-CARRIER-LOOPBACK-FORM.
- [ ] Update `RECORD.md`: every ruling the carrier pages rest on, linked to `decisions.md`, with the measurement set before and after each repair.
- [ ] Commit the execution record to `docs/superpowers/plans/2026-11-30-h7-carrier-loopback-execution/`, with its README.
- [ ] Commit and push.

## Risks the owner should know about

- **Cut one's approved page will change.** Its parts stay the same, but turning it into one page of several means its shared nets become labels to the other pages. It comes back to you as a changed page.
- **The three codec pages may come back unchanged.** The plan keeps the pedal's part numbers so that they can. They are still sent, because your verdicts are tied to a page on a board.
- **The loopback's level depends on the codec data sheet.** If it cannot be fetched, the loopback is not modelled; everything else is, and the page says why.
- **The contract freeze will not complete in this plan.** Three of its blockers need an outside party or a built board.
