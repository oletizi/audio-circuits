# h7-seed-prototype: the Seed through-hole prototype board, drawn one page per block

The circuit: `circuits/h7-seed-prototype/board.ts` (`h7SeedPrototype()`, `DESIGNATORS`, `PIN_NUMBERS`,
`PAGE_GROUPS`, `PAGE_NOTES`, `drawingPages()`), thirteen `include()`d blocks (plan Task 10). Model-authoritative
(`TOOLING.md` step 0): every page is derived from the model. The board is `boards/h7-seed-prototype/perfboard.json`,
kind `pcb`; since Task 11 its `sch` is the root, `h7-seed-prototype.kicad_sch`, and its `netlist` the root's export,
`tests/fixtures/h7-seed-prototype.net`.

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"), as the h7 pedal's is
(`../../h7-platform/h7-pedal/RECORD.md`): one sheet per block, each block's ports drawn as hierarchical labels, and
a root sheet joining them. `kicad-cli`'s export of that root is the evidence of how the pages connect
(`integration/circuits/drafted-kicad-round-trip.test.ts`, and `sh draughting/pages/verify-root.sh
drafted/h7-seed-prototype/h7-seed-prototype`). Each block page is checked against its own block of the model by the
shared tools, `sh draughting/pages/verify.sh drafted/h7-seed-prototype/h7-seed-prototype <block> <sheet>` (all
thirteen at once: `sh repair/tools/verify-all.sh <out-dir>`). The board's data for those tools is in `repair/tools/`:
`pwr-flag-homes.ts` (six nets flagged on the root), `cross-page-drivers.ts` (eight entries), `erc-allowances.ts`
(none), and `title_block.py`.

The pages carry the h7 module's and pedal's page conventions unchanged (CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS,
CR-MODULE-CROSS-PAGE-DRIVERS, CR-MODULE-PORT-LABEL-CHECK; `docs/h7-platform/decisions.md`).

**A page here is UNREVIEWED until the owner records a verdict on its sha256.** A verdict is bound to the sha256 in
the table below; `docs/schematic/verdicts.md` is where it is recorded. Every page here has one: the root's recorded
2026-12-02, and the thirteen block pages' re-approved 2026-12-03 against the sha256s in "Sheets" below after the
Footprint change (next section).

## RE-APPROVED 2026-12-03: the thirteen block pages changed in their Footprint fields (plan 2, Task 6c)

**The owner re-approved all thirteen changed block pages on 2026-12-03**, and the verdicts now bind the sha256s in
the right-hand column of the table below (and in "Sheets"). He was shown the panel page's render with the question
*"What is your verdict on the panel page?"*, and the other twelve pages' renders with the question *"What is your
verdict on these twelve pages?"* His answer, verbatim, 2026-12-03: *"pages approved"*. The change he approved is the
Footprint field of every placed symbol on the thirteen pages, plus J13's and J15's Value on panel; nothing else on
any page. The re-approval is recorded in `docs/schematic/verdicts.md` beside the 2026-12-02 verdicts, which stay
there as history. The rest of this section is the record of the change as it stood before the re-approval.

**Before 2026-12-03 the committed block pages no longer had the bytes their verdicts were bound to.** Plan 2's amendment 2 (the owner,
2026-12-02: *"footprints written into the schematic"*) had the model's footprint assignment written into the
Footprint field of every placed symbol: 322 placed symbols, 299 references, on the thirteen block pages. **The panel
page also changed in two Value fields:** J13 and J15, the hung boards' ends of the footswitch lead, went from
"TSW-102-07-G-S" to "solder wire 0.25 mm²". Controller rulings R14 and R15 (CR-SEED-FSW-WIRE-PADS,
`docs/h7-seed-prototype/decisions.md`) changed their part to solder-wire pads with no part fitted. Nothing else on
any page changed: `repair/footprints/check-only-footprints.ts` holds each page against its approved bytes.
**The root sheet did not change** (it holds only power flags), and its verdict still binds its bytes.

Until the re-approval, the table "Sheets" below and `docs/schematic/verdicts.md` named the 2026-12-02 sha256s, and
each block page was awaiting re-approval. Since 2026-12-03 "Sheets" names the re-approved sha256s.

| page | 2026-12-02 approved sha256 (superseded) | committed sha256, re-approved 2026-12-03 |
| --- | --- | --- |
| `power.kicad_sch` | `04de203124523b6b6910351f38f53ade64f923c5311ca741e01fb8579e9c9f46` | `9f47808b2bafbe0d02d3aec8aa342bcfa5dd3ead016faeedad2515f345ad7028` |
| `seed.kicad_sch` | `1a7d6a6da2e2307c948fe063b3b8d939bc66be804ea7584a5a9730d3b630d0cf` | `0f5265426d49bf3f94c800349675c0f13ead734ed025ee7219d9d2282457de32` |
| `bypass.kicad_sch` | `0d626f4227f15685d6b22aaf0d6749ac0f7916040e9e1a98f37f1835fd9dd31a` | `3b7367eb45fddb37aeb02d9fe890ed24e138ee0813e530dcdd7623c560ad93b8` |
| `audio_in.kicad_sch` | `2ff51093b32db564efcaa798ec3769137b27ae083ee9cdd4c4ece3f16dcc4c6b` | `9b20408336c1114a306b4b5d6bb219fe5e00107b48a84743a2042346555572d4` |
| `audio_out.kicad_sch` | `4328846b574ffe57a858ee7263379965b2d86d55176836fbdd97e78637b8e076` | `13b097df3f82d515460a4766eaf63aed74f65e010e8ff16b9a0276fbaa2801f7` |
| `codec.kicad_sch` | `be6067528a82c2373156af3b7cddb326a047829b64e820dac344a2b39e9bda01` | `f990d81ce87679274b855b8b02ec0ff0563b9ef07cbcc20757482138c0f4e10f` |
| `codec_sup.kicad_sch` | `bc7da50b90156c9f434ac35d93929122acec088850912d9a6174e7c161a581d2` | `5a42c793b890983006f994491161ed6364c8c8946399ebde52901c9281547f30` |
| `sai_iso.kicad_sch` | `30e23d2d0f3865c12fae552718f9ecf28fa50eea93345034ac15e59cede7f9e9` | `7b6c990f9e7b5afa82be0f4d3558f5fe080984c63d8298f858f09bac3c22b784` |
| `adc_drv.kicad_sch` | `0efb4c7b05348f9152a96dd9f82ce928b2cdf3823b6ec2bd500ef8325b76d50a` | `87a148a3115f6a4d0ac52f4e0f6d62908e44709b8f773eb269cd402984fe123c` |
| `supply.kicad_sch` | `a8cd2ea1abbd39e4d4a41357dea8407305b45c0516579f571040b57db871ae2b` | `42114072905b6e0cd914a03f944be5f55197632e2d3b47241de72593bd394a3f` |
| `diff.kicad_sch` | `a4ef8fcc928d2092cfd5c6b743e069f80b8b002c4edbfdee661d3ef940914c33` | `d33462c88f7d66077de2aadf5d97ee6323922e59d820817523f8f32f9477382b` |
| `panel.kicad_sch` (also J13's and J15's Value) | `1c4781b6e411a8b2227d39549ec47789027c3244cc3815662edad4ac37173813` | `c5486a76ee2036cf42232d218a41b1a9871d4b6c03caf9c1d5cb1dc7c2698948` |
| `io.kicad_sch` | `b174d6744d83f7356938e23b3ec3bbd570a320df556d00aa3de81e507f492a33` | `f15fd1b496e923ffbab52d9eff6afac32434c89c6b3eda319636ed4482a941d4` |

The renders (`renders/<page>.png`, `<page>.svg`) are `repair/tools/render-all.sh`'s renders of the bytes committed
now, not of the approved ones; the approved renders are in git at the commit before Task 6c's page change.
**What the renders show changed, as measured** (`magick compare -metric AE` against the approved renders, 300 dpi;
not a judgement of either): 0 pixels on the twelve other block pages and on the root. On panel, 4670 pixels:
- 2,170 pixels each at J13's and J15's Value text;
- 159 and 155 pixels at SW7's and SW8's "B3F-1000" text, where it crosses J12's and J14's body outline: the drawing
  order changed, so the approved render drew the outline over "-100" and the new one draws the text over the outline;
- four 4-pixel spots at wire corners, each a change of one grey level.

**ERC.** The project ERC (the root and its whole hierarchy) is unchanged: 0 errors on every sheet, 35 warnings on the
root. Opened alone, without its parent, the panel page no longer reports the error "Hierarchical label 'LED1' in root
sheet cannot be connected to non-existent parent sheet"; LED1 is still flagged as an isolated label. That error is
spurious for any sheet opened without its parent. The task's review established that on the approved page the J13/J15
Value change alone drops it and the Footprint fields alone keep it, and that it depends only on the length of the
J13/J15 value text (20 characters drop it; 14 or 37 keep it; 8 of 8 runs). The exact KiCad mechanism is not found.
Opened alone, power and panel also gain footprint_link_issues warnings (1 and 6), because a sheet opened without its
project does not load the project fp-lib-table.

`repair/REPLAY.md` step 5 reaches every sha256 in the right-hand column. The project gained an `fp-lib-table`
naming the project footprint library (`h7_seed_prototype`, `circuits/h7-seed-prototype/footprints.pretty`), which
the Footprint fields need and which no page's bytes depend on.

## The relay's names, 2026-12-14 (owner decision G351, `docs/known-gaps.md`)

K1 and K2's symbol is `h7-platform:G6K-2` and their footprint `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`: KiCad 10.0.5's
`Relay:G6K-2` and `Relay_THT:Relay_DPDT_Omron_G6K-2P-Y`, copied into the h7-platform libraries because later KiCad
libraries renamed the one and renumbered the other's pads. The owner lifted plan 2's freeze on this board for that
change alone. It is step 6, `repair/relay-names/` (`rename.py`, `replay.sh`), from the bypass page's step-5 bytes
(`3b7367eb...`) to `2f16dd8a...`: the two names, and the relay's embedded library symbol moved to where copperhead's
case-ignoring order puts the new name. `rename.py` was checked against three fresh draws, the bench's bypass, the pedal's
jacks_byp and the stack's bypass page, and reproduces each byte for byte (its first version sorted the embedded
symbols in lowercase byte order, which the bench's replay showed is not copperhead's order; corrected before use). The project `fp-lib-table` gained the `h7_platform` row. No
other page names the relay. `bypass.svg` and `renders/bypass.png` were rendered by KiCad 10.0.9.

The board's two relay footprints (`h7-seed-prototype.kicad_pcb`, the two `(footprint ...)` header lines) and
`model-partition.json` (two `footprint` values) carry the new name, edited in place: `make pcb-model-partition` refuses
this paused board on the six pots G347 records, and names neither relay. On the bench, where that target runs, it
regenerated the same two-value change.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-prototype.kicad_sch` | root | `8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc` |
| `power.kicad_sch` | block power | `9f47808b2bafbe0d02d3aec8aa342bcfa5dd3ead016faeedad2515f345ad7028` |
| `seed.kicad_sch` | block seed | `0f5265426d49bf3f94c800349675c0f13ead734ed025ee7219d9d2282457de32` |
| `bypass.kicad_sch` | block bypass | `2f16dd8adebdccd738c802b88da0fde29396ff1115aa6d7f344ffafd80a09b8a` |
| `audio_in.kicad_sch` | block audio_in | `9b20408336c1114a306b4b5d6bb219fe5e00107b48a84743a2042346555572d4` |
| `audio_out.kicad_sch` | block audio_out | `13b097df3f82d515460a4766eaf63aed74f65e010e8ff16b9a0276fbaa2801f7` |
| `codec.kicad_sch` | block codec | `f990d81ce87679274b855b8b02ec0ff0563b9ef07cbcc20757482138c0f4e10f` |
| `codec_sup.kicad_sch` | block codec_sup | `5a42c793b890983006f994491161ed6364c8c8946399ebde52901c9281547f30` |
| `sai_iso.kicad_sch` | block sai_iso | `7b6c990f9e7b5afa82be0f4d3558f5fe080984c63d8298f858f09bac3c22b784` |
| `adc_drv.kicad_sch` | block adc_drv | `87a148a3115f6a4d0ac52f4e0f6d62908e44709b8f773eb269cd402984fe123c` |
| `supply.kicad_sch` | block supply | `42114072905b6e0cd914a03f944be5f55197632e2d3b47241de72593bd394a3f` |
| `diff.kicad_sch` | block diff | `d33462c88f7d66077de2aadf5d97ee6323922e59d820817523f8f32f9477382b` |
| `panel.kicad_sch` | block panel | `c5486a76ee2036cf42232d218a41b1a9871d4b6c03caf9c1d5cb1dc7c2698948` |
| `io.kicad_sch` | block io | `f15fd1b496e923ffbab52d9eff6afac32434c89c6b3eda319636ed4482a941d4` |

The root sheet's blank text, `assemble-root.ts blank h7-seed-prototype`, is sha256
`75f643cbe73b8ef457da59901ba3ea317b15f077d8edc3258c8777d737bd9a9e` (`repair/REPLAY.md`); `h7-seed-prototype.kicad_sch`
above is that text after the root's repair.

The root's `.kicad_pro`, `h7-seed-prototype.kicad_pro` (sha256
`3057caf93454dc691779f0b034287d5f72e5748f758c60120cf58a502803f3f9`, no ERC exclusion), is committed beside it and
is not a sheet.

**CHANGED (board settings only), AWAITING THE OWNER: the `.kicad_pro` is now sha256
`3ceeaab09277448c3306430c0bbd0afa47f6dd03d1b7bbae953e6d39b5b96b0d`** (plan 2 Task 6d). The root's verdict in
`docs/schematic/verdicts.md` cites the old sha256 above, `3057caf9...`, and is not edited. The board now lives beside
the schematic as `h7-seed-prototype.kicad_pcb` (KiCad allows one board per project), so the project file gained the
board's settings: `board.design_settings` (the fab standard's rules and rule severities, `tools/pcb/fab-standard.ts`)
and `net_settings` (the Default and Power net classes, and the Power class's 16 patterns: the schematic names of
CR-SEED-POWER-NETCLASS's nets). Its `erc` and `meta` blocks are unchanged, and no sheet's bytes changed. Measured
afterwards: `integration/circuits/drafted-render-binding.test.ts` (every committed render is kicad-cli's render of its sheet)
and `integration/circuits/drafted-kicad-round-trip.test.ts` both pass. The owner's 2026-12-03 re-approval of the pages does
not cover this file.

**The change reaches the schematic's own netlist export.** With the Power patterns in the project, `kicad-cli sch
export netlist` writes `(class "Power,Default")` on those 16 nets in place of `(class "Default")`, and lists 5
multi-unit symbols' tstamps in another order, so the committed fixture `tests/fixtures/h7-seed-prototype.net` changed
with it (commit e981bbc1; components, nodes and net names unchanged; that commit's message calls the nets unchanged,
which is wrong about the class lines). If the owner rejects the board settings, the fixture reverts with them.

The board files beside the schematic are the PCB's, not the drawing's: `h7-seed-prototype.kicad_pcb`, `pcb-board.json`,
`Makefile`, `model-partition.json`, `h7-seed-prototype.kicad_dru` (custom DRC rules, written from
`circuits/h7-seed-prototype/layout/drc-rules.ts`) and `HAND-PLACEMENT.md` (plan 2 Task 6d; `docs/h7-seed-prototype/decisions.md`,
CR-SEED-PANEL). Each `.svg` beside a sheet and each `renders/<page>.png` (300 dpi, from the PDF) is
`repair/tools/render-all.sh`'s render of that sheet's committed bytes with the pinned kicad-cli.

| page | status | verification | render |
| --- | --- | --- | --- |
| root | owner: "approved" (2026-12-02) | `verify-root.sh` exits 0: ERC 0 errors on every sheet; the root sheet 35 warnings (33 `lib_symbol_mismatch`, 2 `isolated_pin_label` on USB_EN_N) | `renders/h7-seed-prototype.png` |
| power | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/power.png` |
| seed | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/seed.png` |
| bypass | relay rename (2026-12-14, G351) approved 2026-12-15, *"all sheets approved"* (`docs/schematic/verdicts.md`). Before it: owner: "ok, good. approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03), on `3b7367eb...` | `verify.sh` exits 0 | `renders/bypass.png` |
| audio_in | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/audio_in.png` |
| audio_out | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/audio_out.png` |
| codec | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/codec.png` |
| codec_sup | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/codec_sup.png` |
| sai_iso | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/sai_iso.png` |
| adc_drv | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/adc_drv.png` |
| supply | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/supply.png` |
| diff | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/diff.png` |
| panel | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/panel.png` |
| io | owner: "approved" (2026-12-02); re-approved after the Footprint change: "pages approved" (2026-12-03) | `verify.sh` exits 0 | `renders/io.png` |

## The drafts every repair starts from

`make -C boards/h7-seed-prototype draw`, 2026-12-02, toolchain checked first by `make draught-doctor` (every pinned
tool matched). The first run printed one `NO INDEPENDENT NETLIST:` block (the board declared no netlist then) and no
ADVISORY section; `repair/replay.sh`'s run, after the board declared the root's export, ran the partition check
against it and drafted the same thirteen sheets byte for byte. Each block's intent is committed as
`repair/<block>/intent.json`.

| block | parts | draft sha256 |
| --- | --- | --- |
| power | 24 | `28619ac13b2fb0c9edf2ea256772bc8c22bec2b8c97bd3bf6972ac471b055040` |
| seed | 2 | `7dab4ebddeb7143188970fae064cb65a6e4d264e73d0c5578ab0adb1fd4c9cdd` |
| bypass | 13 | `7ec07dbea7a210e2e6923dd71ccb1a32e7fe4faea9d1c286515cb38f618f7a53` |
| audio_in | 38 | `993bb187efcc7630fb8e0476c97c24266ff2b653cdebcb1e9e6b859b81d39c23` |
| audio_out | 37 | `569af14d177abdd1bd10a26cb811b6d63218c3354ec786f9c45f1a11e20b43e0` |
| codec | 13 | `9c71ebe3d7e0f0e0aa5dd7478146143c53aa994f9c155af1e790af5efc2235cf` |
| codec_sup | 11 | `fb501f12b8bd6d6e3be0f3c935bd8aad8819ff99fa50f156654a6077c993d4aa` |
| sai_iso | 11 | `fbae0fd1b4522b6a32d930992619760b10abef928c7479c7627f21b886fe862f` |
| adc_drv | 21 | `e75645df8d9293da34cc77c7c593bf3e4202eecc63bd272bd48c518a86a60724` |
| supply | 8 | `2253728483e393fd3ea82570b4cefd15bcaf2c9215b43cb9544c400f26354cbb` |
| diff | 19 | `11b50b8b531ddc01274e4fba96f79cc17ade4611f096a0d5af7908e5fbe7b7b3` |
| panel | 58 | `7a0f69600f4c9d5988ac3fe709114c8c0aba17d1dd49d1415f524613e18a10df` |
| io | 46 | `c44bb8d72c6a09a2151065c968d32ea19716013b95f88f445734d99ed535d60e` |

copperhead drafted audio_in, audio_out, panel and io on A3 and codec on A4 content that did not fit US Letter after
re-papering (io overshot the inner frame east by 139.0 mm and south by 48.9 mm); every repaired page fits.

## How each page was repaired

Every page by the h7 pedal's shared procedure (`draughting/pages/page.py`, `repair/tools/build_block.sh`, which is
`replay.sh`'s `repair_block`): op-list 01 deletes copperhead's wiring and labels and places every part
(`<block>/layout.py`); op-list 02 draws every net as wire with one label per port (`<block>/02-wire.py`); op-list 04
makes each port label hierarchical; `text_edits.py` sets fields, strokes, rectangle and notes.

- codec, codec_sup, sai_iso and adc_drv are the h7 pedal's blocks under other designators: their `layout.py` and
  `02-wire.py` are the pedal's, ported by `repair/tools/port_pedal_block.py`, which pairs the two committed intents
  part by part and refuses on any difference but one: codec_sup's Q2 (Q_PFR) gate is on GND here (CR-SEED-PF-TRIP as
  amended in CR-SEED-BOARD), so its PF_TRIP label became a wire down to the GND row.
- seed takes the pedal's interface placement; supply the pedal's ldo_vmid LDO section; diff the pedal's out page's
  difference amplifiers; bypass the pedal's jacks_byp placement less its ESD diodes and PF_TRIP pull-down; panel two
  stacks of the pedal's control-position arrangement (`repair/tools/positions.py`) with the footswitches and LEDs
  under them. power, audio_in, audio_out and io are new arrangements, each described in its `layout.py`.
- audio_out's U6 units 1 and 2 (drafted mirrored) and io's U17 unit 3 (drafted turned 180) are put back to rotation
  0, unmirrored, by `repair/tools/unit_transform.py` before op-list 01 (`<block>/00-units.txt`), because akcli 0.22.0's
  `set_component_transform` cannot reach one unit.

## The verification set, before (the draft) and after (the page)

Before: `sh repair/tools/measure-draft.sh <block> build/draw/h7-seed-prototype/<block>/<block>.kicad_sch`. After:
`sh draughting/pages/verify.sh drafted/h7-seed-prototype/h7-seed-prototype <block> <block>.kicad_sch`. On every page,
before and after: the netlist export against the model's block 0/0/0/0 (componentIdentity, netMembership,
pinIdentity, values), parenthesis depth 0, orphan junctions 0, pins on a wire interior without a dot 0, symbols and
placed pins unchanged, every wire group one stroke. Footprints are reported, not compared: the drafted pages carry
no footprint field and the model declares one per part.

| page | crossings | tees without a dot | labels (all on distinct nets after) | wires | wire length mm | paper fit |
| --- | --- | --- | --- | --- | --- | --- |
| power | 0 -> 0 | 0 -> 0 | 24 -> 9 | 88 -> 86 | 596.90 -> 1248.41 | yes -> yes |
| seed | 0 -> 0 | 0 -> 0 | 1 -> 39 | 3 -> 44 | 17.78 -> 382.27 | yes -> yes |
| bypass | 0 -> 0 | 0 -> 0 | 30 -> 7 | 42 -> 54 | 138.43 -> 1101.09 | yes -> yes |
| audio_in | 5 -> 3 | 0 -> 0 | 52 -> 9 | 159 -> 141 | 1253.49 -> 1958.34 | no -> yes |
| audio_out | 1 -> 5 | 0 -> 0 | 56 -> 9 | 144 -> 137 | 843.28 -> 2491.74 | no -> yes |
| codec | 10 -> 4 | 0 -> 0 | 15 -> 15 | 74 -> 72 | 1338.58 -> 1115.06 | no -> yes |
| codec_sup | 0 -> 0 | 0 -> 0 | 17 -> 5 | 42 -> 46 | 238.76 -> 599.44 | yes -> yes |
| sai_iso | 0 -> 0 | 0 -> 0 | 16 -> 11 | 39 -> 36 | 191.77 -> 675.64 | yes -> yes |
| adc_drv | 0 -> 0 | 0 -> 0 | 25 -> 6 | 75 -> 74 | 570.23 -> 1280.16 | yes -> yes |
| supply | 8 -> 1 | 0 -> 0 | 5 -> 4 | 40 -> 36 | 530.86 -> 425.45 | yes -> yes |
| diff | 0 -> 0 | 2 -> 0 | 17 -> 9 | 75 -> 58 | 519.43 -> 746.76 | yes -> yes |
| panel | 9 -> 5 | 0 -> 0 | 69 -> 14 | 197 -> 184 | 1369.06 -> 2874.01 | no -> yes |
| io | 8 -> 3 | 8 -> 0 | 68 -> 18 | 185 -> 191 | 1506.22 -> 2658.11 | no -> yes |

ERC, `kicad-cli sch erc --format json --severity-all <sheet>`: stand-alone, every page reports errors and warnings
(its hierarchical labels and power inputs have nothing to meet without a root), which is why the binding ERC is the
one-block root `verify.sh` runs (0 errors on every block sheet, every page) and the assembled root `verify-root.sh`
runs (0 errors on all fourteen sheets).

## The owner's verdicts

Shown 2026-12-02, one page per message as `renders/<page>.png`, each with only the question "Page N of 13,
<page>: what is your verdict on this page?" (the root: "The root sheet, which links the 13 pages: what is your
verdict on this page?"). The owner's words, verbatim, against the sha256s in the table above:

- power, seed, audio_in, audio_out, codec, codec_sup, sai_iso, adc_drv, supply, diff, panel, io, root: "approved"
- bypass: "ok, good. approved", after asking "explain again why we need a relay instead of a simple switch"

`docs/schematic/verdicts.md`, section "h7-seed-prototype, all thirteen block pages and the root sheet", is the
authority, and says what these verdicts do not claim. A verdict holds only while the page's bytes match its sha256.
