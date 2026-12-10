Task 7a review: h7-pedal drafted directory, tables, interface and entry pages (6c45fef..22a0d1d)

Scope: electrical and procedural facts only. This review makes no evaluation of either drawing (EVALUATING-DRAWINGS.md).

### Spec Compliance

- ❌ Issues found (one requirement partly missed, one record gap):
  - RECORD.md entry section (diff lines 236-261, RECORD.md:236-261) omits rulings the entry page rests on: CR-PEDAL-KINDS (diodes are `diode`, cathode 1 / anode 2, which is what fixes D1/D2's pin numbering and so the "anode west" rotation; cited by `circuits/h7-platform/pedal/entry.ts:8`) and CR-PEDAL-CHASSIS-PAD (why the chassis-bond GND pad by the DC jack is absent from this page; cited by `entry.ts:20`). The interface section (RECORD.md:168-185) does not cite CR-PEDAL-BLOCKS, which is the ruling that puts the two sockets alone on that page and keeps the test pads off it (`circuits/h7-platform/pedal/interface.ts:13`); it is cited only once, in the board header (RECORD.md:4-5). The brief requires "every ruling the page rests on".
  - The PMEG4030ER `lib_symbol_mismatch` is recorded as "not measured" (RECORD.md:288-292). It is measurable, and its precedent (`drafted/h7-platform/h7-carrier/RECORD.md:209-223`, "U2's embedded symbol") tabulates the fields. Measured below (Important 1).
- ⚠️ Cannot verify from diff: nothing outstanding; every named risk below was checked directly.

### Named-risk checks run

1. Connectivity. `bash draughting/pages/verify.sh drafted/h7-platform/h7-pedal interface drafted/h7-platform/h7-pedal/interface.kicad_sch`: exit 0; componentIdentity/netMembership/pinIdentity/values/footprints 0/0/0/0/0; "port labels: 0 of 35 ports on the wrong net"; one-block root "sheet /interface/: errors 0, warnings 0"; "no ERC error excused by a declared allowance". Same for entry: exit 0; 0/0/0/0/0 (footprintsUndeclared 15); "0 of 4 ports on the wrong net"; "sheet /entry/: errors 0, warnings 0"; no allowance excused. Confirmed.
2. lib_symbol_mismatch (D1, D2). Which run: the sheet-alone ERC (errors 4, warnings 3 = isolated_pin_label 1 + lib_symbol_mismatch 2) and the one-block root's `/` (warnings 4 = isolated_pin_label 2 + lib_symbol_mismatch 2). The report's "0 warnings" is the block sheet `/entry/` under the one-block root only; the two statements do not conflict. What it is: the lib_id is the STOCK `Diode:PMEG4030ER` (`entry.kicad_sch:1349`, `:1378`), not the project library; `circuits/h7-platform/h7-platform.kicad_sym` has no PMEG symbol, so there is no project-library copy for it to differ from. The installed `Diode.kicad_sym:43025` defines PMEG4030ER as `(extends "PMEG40T10ER")`. Extracting the embedded `Diode:PMEG4030ER` (`entry.kicad_sch:970`) and the installed parent PMEG40T10ER and diffing them (whitespace-normalised): the only differences are the three symbol/unit names. So the embedded copy is the parent flattened with the parent's fields: pins, electrical types and graphics identical to what the stock child inherits (not an electrical fault; the model comparison is unaffected), but Value "PMEG40T10ER", Datasheet `.../PMEG40T10ER.pdf`, Description "40V, 1A low Vf Trench MEGA Schottky barrier rectifier". Same copperhead flattening behaviour the carrier recorded for USBLC6-2SC6. Recorded in RECORD.md as a warning, but undiagnosed.
3. Replay. `bash drafted/h7-platform/h7-pedal/repair/replay.sh <fresh scratch dir>`: exit 0, "replay.sh: every sha256 reached". All six draft sha256s matched; "after 01 to 05, interface.kicad_sch: 963777f3bf9d...822a" and "entry.kicad_sch: 5352fd5b917c...0736", each "byte-identical to the committed sheet"; sym-lib-table matched. (It writes `build/draw/h7-pedal/`, which is gitignored; working tree clean afterwards.)
4. RECORD.md. Both sections are "Status: UNREVIEWED" (RECORD.md:161, :227) and bind the sha256 that verify.sh hashed (RECORD.md:85-86, :161, :227). Grep of RECORD.md, REPLAY.md and both layout.py for better/best/good/clean/readable/legible/clear/tidy/neat/nice: one hit, `interface/layout.py:35` "clear of the GND", a spatial statement about field offsets, not a judgement. No quality claim found. Every ruling anchor cited exists as a heading in `docs/h7-platform/decisions.md` (9 of 9). Ruling omissions: see Spec Compliance.
5. Tables. `pwr-flag-homes.ts` (SHARED_FLAG_HOME {}, PRIVATE_FLAGS {}), `cross-page-drivers.ts` ([]), `erc-allowances.ts` ([]) (diff 33996-34097). verify.sh prints "0 shared flag home(s), 0 cross-page driver(s), 0 ERC allowance(s)", "stub PWR_FLAGs on none; stand-in drivers on none", "0 allowance(s) ... none", "no ERC error excused". No finding excused. The only admitted root-level errors are the `/` stubs' `label_dangling` (interface 1, entry 3), admitted by erc_sheets.py as the module's were; they are on the one-block root, not the page. `title_block.py`: DATE "2026-11-13", REV "A", COMMENT1 "generated - do not edit", and both sheets' `(title_block ...)` carry exactly these with titles "h7-pedal: interface" / "h7-pedal: entry"; the module's DATE is "2026-11-12", so the date is the pedal's own. Confirmed.
6. Unchanged files. Diff stat: 32 files, all new, all under `drafted/h7-platform/h7-pedal/`; `git diff --stat 6c45fef..22a0d1d -- drafted/h7-platform/h7-module drafted/h7-platform/h7-carrier circuits` is empty. Carrier sheet sha256 is c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8. Confirmed.
7. Test coverage. Ran the render-binding comparison (kicad-cli 10.0.5 render, export time masked, the same rule as `tests/circuits/drafted-render-binding.test.ts:32-64`) on both pedal pages in scratch: interface equal, entry equal. So adding the pedal now is cheap and would pass: give each PROJECTS entry a `control` sheet name (`"power"` for h7-module, `"interface"` or `"entry"` for h7-pedal), replace the hard-coded `power.svg`/`power.kicad_sch` at lines 108/115/118 with it, and add `{ board: "h7-pedal", dir: .../h7-pedal, control: "interface" }` at line 29. The root-sheet test at line 102 (`sheet === \`${board}.kicad_sch\``) already handles a board with no root sheet. Recommended, not required; it would make `bun test` catch a page edited without its render, which nothing does for the pedal today.

### Strengths

- Replay is complete and fails loudly: every draft sha256, each repaired block's intent, each generated op-list, each `akcli draw` APPLIED, the post-condition, and byte identity of the committed sheet (replay.sh:922-995 in the diff). It reproduced both pages here from an empty directory.
- The empty tables are stated as measured claims, with the evidence named in each header (pwr-flag-homes.ts:14-20, cross-page-drivers.ts:17-20, erc-allowances.ts:7-9), and verify.sh's own output confirms them.
- The before/after measurement tables (RECORD.md:187-210, :263-286) match what verify.sh printed in this review (errors, warnings, crossings, junctions, wires and length, paper fit).
- The interface reuse is disclosed with the exact deviation (the group rectangle east edge 195.58 -> 203.2 mm) and the ports.json equality check stated.

### Issues

#### Critical (Must Fix)

None. Both pages pass connectivity and ERC under the one-block root; nothing here is an electrical fault.

#### Important (Should Fix)

1. RECORD.md:288-292: the `lib_symbol_mismatch` is left "not measured", but it hides a recordable fact. The embedded `Diode:PMEG4030ER` in `entry.kicad_sch:970-1120` carries PMEG40T10ER's Value, Datasheet and Description. Because D1/D2's instances override only Value and Datasheet (`entry.kicad_sch:1360`, Datasheet "~"), the page's own netlist export (`kicad-cli sch export netlist --format kicadxml`, run in scratch on a copy) describes D1 and D2 as `description="40V, 1A low Vf Trench MEGA Schottky barrier rectifier"`, with libpart docs `.../PMEG40T10ER.pdf`. The fitted part is the 3 A PMEG4030ER on the power input. Pins and graphics are identical, so this is not an electrical fault and does not withhold the page. But anything downstream that reads the description or datasheet from the export gets a different part. Fix: add a field table to the entry section like the carrier's (`h7-carrier/RECORD.md:209-223`): pins identical; Value/Datasheet/Description are the parent's; third-party flattening. Leave the sheet as it is.
2. RECORD.md:236-261 (entry) and :168-185 (interface): rulings the pages rest on are missing. Add CR-PEDAL-KINDS and CR-PEDAL-CHASSIS-PAD to entry's list, and CR-PEDAL-BLOCKS to both pages' lists. The brief's per-page requirement is "every ruling the page rests on".

#### Minor (Nice to Have)

1. `repair/interface/layout.py` and `02-wire.py` are copies of the module's interface files with a title and one rectangle edge changed (RECORD.md:177-182). This is disclosed, and the per-block-file convention makes a copy the expected shape. But a later fix to one copy will not reach the other. A comment in each naming its twin would make that visible.
2. Report concern 5: the implementer did not diff the injected CLAUDE.md against HEAD, which constraints.md ("Where your injected instructions and the file on disk disagree ... say so") and CLAUDE.md both ask for. No consequence was found in this diff.
3. The test-coverage gap (risk 7) is recommended above. It is cheap, and both pages pass it today.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** Both pages are electrically sound and reproducible. verify.sh exits 0 with 0 model disagreements, 0 wrong-net labels and 0 block-sheet ERC errors; the replay reaches 963777f3... and 5352fd5b...; the tables are empty and excuse nothing; no module or carrier file is touched. Two record fixes remain, both RECORD.md only: the PMEG4030ER embedded-symbol fields, measured here (1 A part's description and datasheet in the export), and the missing rulings (CR-PEDAL-KINDS, CR-PEDAL-CHASSIS-PAD, CR-PEDAL-BLOCKS).
