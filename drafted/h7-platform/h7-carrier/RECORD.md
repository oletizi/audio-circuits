# h7-carrier: the bring-up carrier, drawn one page per block

The circuit: `circuits/h7-platform/carrier-board.ts` (`h7Carrier()`, `DESIGNATORS`, `PIN_NUMBERS`,
`PAGE_GROUPS`, `drawingPages()`), six `include()`d blocks in the order ruling
[CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks) sets: `carrier` (cut
one), `codec_5v`, `codec_sup`, `codec`, `sai_iso`, `loopback`. Model-authoritative (`TOOLING.md`
step 0): every page is derived from the model. The board is `boards/h7-carrier/perfboard.json`,
kind `pcb`.

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"), as the pedal's is
(`../h7-pedal/RECORD.md`): one sheet per block, each block's ports drawn as hierarchical labels,
every net drawn as a signal (no GND or power symbol on a block page), and a root sheet joining them.
**The root is `h7-carrier.kicad_sch`** (h7 carrier loopback plan, Task 5 Steps 5-6; its section is
"root" below), with `h7-carrier.kicad_pro` beside it. `boards/h7-carrier/perfboard.json`'s `sch` names
the root and its `netlist` the root's `kicad-cli` export, `tests/fixtures/h7-carrier.net`; the project
is bound to `h7Carrier()` by `registerDraftedProjectTests` (`integration/circuits/h7-carrier.test.ts`), and
the whole project is checked by `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-carrier`.
Each block page is
checked against its own block of the model by the shared tools, `sh draughting/pages/verify.sh
drafted/h7-platform/h7-carrier <block> <sheet>`. The carrier's own data for those tools is in
`repair/tools/`: its three declared tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`,
`erc-allowances.ts`, each written page by page from the pages' ERC reports) and its title-block data
(`title_block.py`).

**The pages carry the module's page conventions unchanged** (`docs/h7-platform/decisions.md`):
[CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails),
[CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags),
[CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers) and
[CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check), with the
pedal's [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers).

**A page here is UNREVIEWED until the owner records a verdict on its sha256; each page's status
below says which it is.** A verdict is bound to the sha256 in the table below;
`docs/schematic/verdicts.md` is where it is recorded. **The owner's 2026-11-12 verdict ("ok,
approved") is bound to the FLAT page's sha256 `c9355a88...`** (its record is the last section of this
file), not to the carrier page drawn from it, whose bytes differ.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-carrier.kicad_sch` | root | `2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd` |
| `carrier.kicad_sch` | block carrier | `ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695` |
| `codec_5v.kicad_sch` | block codec_5v | `ad4f5107e1448f25e1a1826a1361c322a28b6bc9b3e00532b0ee39bfe3c58642` |
| `codec_sup.kicad_sch` | block codec_sup | `9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147` |
| `codec.kicad_sch` | block codec | `1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588` |
| `sai_iso.kicad_sch` | block sai_iso | `ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8` |
| `loopback.kicad_sch` | block loopback | `488b4acd2fe35ed5b42ce9db40aa222de6dfe62d058d0a557fec5dc8a4661de3` |

The flat page, `h7-carrier.generated-do-not-edit.kicad_sch` (sha256
`c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8`), is **deleted**, with its render,
its `.kicad_pro` and its (untracked) `.kicad_prl`, by the loopback plan's controller ruling 11 (the
owner may override): the root project replaces it, and supersede means delete. **The last commit that
holds it is `7b4d26ca`**; `git show 7b4d26ca:drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch`
gives its bytes, which reach the sha256 above, so the owner's 2026-11-12 verdict stays bound to bytes git
reproduces. Its record is the last section of this file.

`h7-carrier.kicad_pro`, the root's project file: sha256
`f8455b60df6f63e4dbe2ee678979d13da30b9198c36dc3239546eb4e2b626aae`, no ERC exclusion.

Each committed `.svg` beside a sheet is `draughting/pages/render.sh`'s render of that sheet's
committed bytes, with the pinned kicad-cli (10.0.5).

| page | status | render |
| --- | --- | --- |
| root | **reviewed 2026-11-30**, approved (`docs/schematic/verdicts.md`); `verify-root.sh` exits 0 | `h7-carrier.svg` |
| carrier | **reviewed 2026-11-30**, approved (`docs/schematic/verdicts.md`); `verify.sh` exits 0 | `carrier.svg` |
| codec_5v | **UNREVIEWED** (Task 5); `verify.sh` exits 0 | `codec_5v.svg` |
| codec_sup | **UNREVIEWED** (Task 5; the pedal's page, copied); `verify.sh` exits 0 | `codec_sup.svg` |
| codec | **UNREVIEWED** (Task 5; the pedal's page, copied); `verify.sh` exits 0 | `codec.svg` |
| sai_iso | **UNREVIEWED** (Task 5; the pedal's page, copied); `verify.sh` exits 0 | `sai_iso.svg` |
| loopback | **UNREVIEWED** (Task 5); `verify.sh` exits 0 | `loopback.svg` |

## The drafts

`make -C boards/h7-carrier draw`, 2026-11-30, toolchain checked first by `make draught-doctor` (every
pinned tool matched; akcli doctor's only note, `MISSING config: no akcli.toml`, is optional).

**The declaration's `sch` and `netlist` were removed for that one draft and restored unchanged
after it**, as the flat page's C4 redraft did (its record, below): with them, `make draw` refused,
comparing every block against the flat page's netlist (`tests/fixtures/h7-carrier.net`), which holds
no part of the five new blocks (the refusal named every codec_5v, codec_sup, codec, sai_iso and
loopback net; the carrier block agreed). Without them `make draw` printed its `NO INDEPENDENT
NETLIST:` block (design change C2): the pre-draft partition check did not run. That is a check not
made; the binding check is each page's own `kicad-cli` export against the model, which `verify.sh`
runs. No ADVISORY section printed.

| draft | block | sha256 | paper (copperhead, then re-papered to US Letter) |
| --- | --- | --- | --- |
| `build/draw/h7-carrier/carrier/carrier.kicad_sch` | carrier | `cca3d4919af2f6767babf64577c4452a514d069da434ba8670b062d86121ed0d` | A4; overshoots east by 18.373 mm. Not used: the page is repaired from the flat page |
| `build/draw/h7-carrier/codec_5v/codec_5v.kicad_sch` | codec_5v | `93a947cbddfc88414fc998fb194590554fd1f1f8a6f9817dd451a1deecfd2284` | A5; fits |
| `build/draw/h7-carrier/codec_sup/codec_sup.kicad_sch` | codec_sup | `9390a014569c83cd32908125a65d021e58f18488b79d0f4b4ed6d1f9c4fa723c` | A5; fits. **Byte-identical to the pedal's recorded draft** |
| `build/draw/h7-carrier/codec/codec.kicad_sch` | codec | `06a886b93ffa8ff1a3bb52a04de5d018f765dbd83031ffc6fb8695f547af1a60` | A4; overshoots east by 8.213 mm. **Byte-identical to the pedal's recorded draft** |
| `build/draw/h7-carrier/sai_iso/sai_iso.kicad_sch` | sai_iso | `8686ecd5ebd920c4e74f9f5d90efe3c8bf074b519669507341d439a73690bb6e` | A4; fits. **Byte-identical to the pedal's recorded draft** |
| `build/draw/h7-carrier/loopback/loopback.kicad_sch` | loopback | `52acc13f6edd64a3bcef47f9c5871d31f28b6c895bce6653a589c9843700dcab` | A5; fits |

## The tables

`repair/tools/`, each file's header says why each entry is there and what measured it:

- `pwr-flag-homes.ts`: GND and 3V3_D on the root (the carrier page); VIN_IN on the root (the codec_5v page).
- `cross-page-drivers.ts`: none from the carrier and codec_5v pages; 5V_A_CODEC and PF_TRIP (codec_sup), 3V3_CODEC, CODEC_RST_N, XO_OUT, DIN_CODEC, VINL and VINR (codec).
- `erc-allowances.ts`: empty.

## Ruling index: the loopback plan's rulings, by page

Each ruling is a **controller ruling (the owner may override)** in `docs/h7-platform/decisions.md`.
The index lists the plan's own rulings and the pages whose "The rulings this page rests on" section
cites them; the module and pedal rulings each page also rests on are in that section, not repeated
here. An empty cell means the page's section does not cite the ruling.

| ruling | decides, in one line | pages |
| --- | --- | --- |
| [CR-CARRIER-LOOPBACK-FORM](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-form) | the loopback is analog, each DAC leg into its own ADC input; the pedal's `codec_sup`, `codec` and `sai_iso` come on through `include()` | codec, sai_iso, loopback |
| [CR-CARRIER-LOOPBACK-ATTENUATOR](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-attenuator) | per channel, VOUTx+ through 10.2 kOhm 1 % to VINx, and VINx through 10.2 kOhm 1 % to its own VBIAS_x | codec, loopback |
| [CR-CARRIER-UNUSED-DAC-LEG](../../../docs/h7-platform/decisions.md#cr-carrier-unused-dac-leg) | VOUTL- and VOUTR- are left open, each to one test pad | codec, loopback |
| [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply) | 5V_A_CODEC comes from the pedal's TPS7A4901 circuit fed from VIN_IN ahead of the fuse, with no R_5VA | carrier, codec_5v, codec_sup, codec, loopback |
| [CR-CARRIER-PF-TRIP](../../../docs/h7-platform/decisions.md#cr-carrier-pf-trip) | PF_TRIP is its own net, held low by a resistor, since the carrier has no power-fail supervisor | codec_5v, codec_sup |
| [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks) | the six blocks and their order | root, carrier, codec_5v, codec_sup, codec, sai_iso, loopback |
| [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators) | the reference designators | carrier, codec_5v, codec_sup, codec, sai_iso, loopback |
| [CR-CARRIER-DUMMY-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-dummy-loads) | the dummy-load values | carrier, sai_iso |
| [CR-CONTRACT-SOURCE-STRINGS](../../../docs/h7-platform/decisions.md#cr-contract-source-strings) | the contract's wrong data-sheet citations are corrected in a later plan, before the freeze | none: it concerns `module-interface.json`, which no page draws |

The root's own rulings are CR-MODULE-ROOT-FITS-LETTER and CR-PEDAL-ROOT-FLAG-EDGE-SLOT, in its
section below.

### Where each page's measurements are

The measurement set (the "Measurements" table in each page's section, taken from the repair records
under `repair/`, not re-measured for this index):

| page | repaired | before / after | where |
| --- | --- | --- | --- |
| carrier | yes, from the flat page; re-repaired under ruling 12 | flat page, Task 5a page, and the page after ruling 12 | "Measurements, before (the flat page) and after (this page)" and "Re-repaired under ruling 12 (Task 5b)" |
| codec_5v | yes, from the draft | draft, page | "Measurements, before (the draft) and after (this page)" |
| codec_sup | no, the pedal's page copied | one column | "Measurements (the page is not repaired, so there is one column)" |
| codec | no, the pedal's page copied | one column | the same heading |
| sai_iso | no, the pedal's page copied | one column | the same heading |
| loopback | yes, from the draft | draft, page | "Measurements, before (the draft) and after (this page)" |
| root | assembled, not repaired | one column | "Measurements" |

Where a before-or-after measure was not recorded in those tables, the table says so in its own row;
this index adds no figure.

## carrier: cut one, the sockets, breakouts, VIN entry, USB, dummy loads and test points (Task 5)

**Status: reviewed 2026-11-30** - *"good. both approved"*, recorded in `docs/schematic/verdicts.md` against this sha256. sha256 `ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695` (since the loopback plan's controller ruling 12; it was
`3d9dae2cd3063ecb82a5ba4666f0a0ed6ed331764ee783ac9dd09771909b9ea7` from Task 5a until then, also unreviewed). Render: `carrier.svg` beside it.

The block: `circuits/h7-platform/carrier/cut-one.ts`, 31 parts, cut one moved unchanged into a block
by the loopback plan's Task 3, except R7 (162 Ω, CR-CARRIER-DUMMY-LOADS as re-applied at Task 4).
**7 ports** since ruling 12: GND, 3V3_D, VIN_IN and the four contract SAI nets (CODEC_DOUT, CODEC_DIN,
CODEC_LRCK, CODEC_BCK), the nets another carrier block or a root PWR_FLAG home binds. Private nets:
the other 33 contract and reserved nets (each labelled locally by its contract name, and exported as
`/carrier/<NET>` under the root, `carrier_<NET>` in the model), VBUS, USB_CC1, USB_CC2, USB_C_DP,
USB_C_DM, USB_SHIELD, DUMMY_3V3D, DUMMY_VREF_A, and the unconnected pins.

**Repaired, not re-drafted: the starting point is the flat page** (`h7-carrier.generated-do-not-edit.kicad_sch`,
sha256 `c9355a88...`, the owner's 2026-11-12 verdict, *"ok, approved"*), an existing page (`TOOLING.md`
step 5.5: a repair of an existing page skips the draft step, and its replay starts from the page's
previous committed sha256). **Its sha256 changes, and the 2026-11-12 verdict stays bound to the old
sha256**: this page is unreviewed. The intent the block's draft came from is committed as
`repair/carrier/intent.json`; its nets are the flat page's intent's, pin for pin (compared: the only
differences are every net's `kind`, now `signal`, the group caption and R7's value).

### What the repair did, by class

Every part stays where the flat page put it (`repair/carrier/flat/layout.py`); no part moved, so
every field is the flat page's.

| class | what changed | connectivity |
| --- | --- | --- |
| power symbols and flags | all 30 power symbols (3V3_D 5, GND 17, VBUS 3, VIN_MOD 3, VREF_A 2) and all 5 PWR_FLAGs deleted (op-list 01): a power symbol joins every sheet by name (C3, CR-MODULE-PAGE-RAILS); GND's and 3V3_D's flags are on the root (`pwr-flag-homes.ts`); VIN_MOD, VREF_A and VBUS need none (measured, below) | none: each rail is now wire |
| labels | the flat page's 35 local labels deleted; 40 labels drawn, one per band row and VIN_IN, then each port's made hierarchical at its own place by `tools/draught/hierarchical-labels.ts` (op-list 04): 7 hierarchical, 33 local since ruling 12 (all 40 hierarchical before it). 39 sit in the flat page's label column (x 152.4 mm) on their band row, including the four new ones on B rows 1, 18, 19 and 20 (VREF_A, 3V3_D, VIN_MOD, GND); VIN_IN's is on the J5-F1 wire, rotated 90 | the export is unchanged against the model; 40 of 52 exported nets now carry a model net name |
| wiring | the flat page's 139 wires and 31 junctions deleted and the whole page redrawn by one script, `repair/carrier/02-wire.py`, grown from the flat page's: 208 wires, 45 junctions. The bands, taps, USB path and entry strip run as before. New: B rows 18 and 19 are band wires; 3V3_D down from row 18 to U1, C1 and R1 and west to J7 and TP2; VIN_MOD down from row 19, under J2 and over the entry strip to F1 and TP1; VREF_A up from row 1 over J2 to J8 and TP3; GND as four rows (under the entry strip, under R4/R5/C3/C1, under the USB parts, and row 20's stub), joined down the west edge, down under C3, up to J2's pin 20, and round the east of the breakouts from J4's pin 20 to J3's; VBUS from the receptacle rail down to U2 and over the top of the page and down its east edge to R2 | none |
| value | R7's Value `147R` -> `162R` (op-list 01, `set_component_parameters`) | the model's value; the flat page's `values` disagreement is gone |
| wire stroke | each wire the stroke of its net on the flat page's draft (`flat/net_strokes.json`) | not a connectivity change |
| group rectangle and caption | rectangle (13.97, 15.24)-(261.62, 170.18) mm, wider and taller to hold the new west, top and east runs; caption text `H7 bring-up carrier, cut one`, the model's caption for the block | not a connectivity change |
| title block | title `h7-carrier: carrier`, date 2026-11-30 (`repair/tools/title_block.py`), `comment 1` = `generated - do not edit` | not a connectivity change |

### The rulings this page rests on

Each is a **controller ruling (the owner may override)** in `docs/h7-platform/decisions.md`, carried
from the flat page (its record, below, says what each decides on the page), plus the loopback plan's:

- [CR-CARRIER-BREAKOUT](../../../docs/h7-platform/decisions.md#cr-carrier-breakout),
  [CR-CARRIER-TEST-POINTS](../../../docs/h7-platform/decisions.md#cr-carrier-test-points),
  [CR-CARRIER-USB-C](../../../docs/h7-platform/decisions.md#cr-carrier-usb-c),
  [CR-CARRIER-ESD](../../../docs/h7-platform/decisions.md#cr-carrier-esd),
  [CR-CARRIER-VBUS-SENSE](../../../docs/h7-platform/decisions.md#cr-carrier-vbus-sense),
  [CR-CARRIER-VBUS-SENSE-CAP](../../../docs/h7-platform/decisions.md#cr-carrier-vbus-sense-cap),
  [CR-CARRIER-USBSW-SELECT](../../../docs/h7-platform/decisions.md#cr-carrier-usbsw-select),
  [CR-CARRIER-USBSW-SYMBOL](../../../docs/h7-platform/decisions.md#cr-carrier-usbsw-symbol),
  [CR-CARRIER-RAIL-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-rail-loads),
  [CR-CARRIER-VIN](../../../docs/h7-platform/decisions.md#cr-carrier-vin) and
  [R-14](../../../docs/h7-platform/decisions.md#r-14), as on the flat page.
- [CR-CARRIER-DUMMY-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-dummy-loads): R7 is
  **162 Ω** on 3V3_D (re-applied at the loopback plan's Task 4 with U_ISO_M on the rail); R8 357 Ω on
  VREF_A.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks): `carrier` is cut one,
  unchanged, the first page.
- [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): cut one's
  references are unchanged (J1-J8, F1, U1-U2, R1-R8, C1-C4, TP1-TP8).
- [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply): VIN_IN is
  a port, because the codec's LDO (codec_5v page) is fed from it ahead of F1.
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails),
  [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags) and
  [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check): no
  power symbol or flag on the page; 0 of 7 ports on the wrong net.
- The loopback plan's controller ruling 12 (the owner may override), which supersedes its ruling 5:
  cut one ports only the nets another carrier block, or a root PWR_FLAG home, binds; the 33 nets used
  only on this page stay inside the block, and `checkInterface` reads `cutOneBlock()`, whose own nets
  carry the contract names. Why, as the controller gave it: a net is a port only when it crosses a
  block boundary (CLAUDE.md, "Composition"), and these 33 do not. Under ruling 5 (Task 3: every
  contract net plus VIN_IN a port, 40 hierarchical labels), the assembled root carried 33 sheet-pin
  stubs whose labels met no other sheet, each a `label_dangling` ERC error (measured on a scratch root
  at Task 5b: `/` 33 errors, every block sheet 0); the root label allowance could not admit them
  (`h7Carrier()` declares no board port), and the controller declined an allowance that would hold of
  every dangling stub, board ports the carrier does not have, and dropping the stub labels.

### Re-repaired under ruling 12 (Task 5b)

The page is the same repair replayed with the new ports (`repair/replay.sh`, `replay_carrier`): op-lists
01 and 02 and the pin and stroke files are byte-identical to Task 5a's; `ports.json` holds 7 ports, not
40, and op-list 04 (`04-hierarchical-labels.json`) converts 7 labels, not 40. `02-wire.py` still draws
one local label per band row; its check now requires a label on every port and lets a band row's label
name a private net (its header says so). So the 33 private nets keep a LOCAL label of their contract
name at the same point, one per net, as the flat page's 35 were local; no wire, junction or part moved.
`make draw`'s carrier intent and draft are unchanged by ruling 12 (sha256 `cca3d491...`, and
`carrier/intent.json` byte-identical), since every net on a page is drawn as a signal whether or not it
is a port.

| measure | Task 5a page (`3d9dae2c...`) | this page (`ad8e151c...`) |
| --- | --- | --- |
| labels | 40 on 40 nets, all hierarchical | 40 on 40 nets: 7 hierarchical, 33 local |
| ports whose label is on the wrong net | 0 of 40 | 0 of 7 |
| exported nets carrying a model net name | 40 of 52 | 40 of 52 (the 7 ports and the 33 private nets, by their unprefixed page names) |
| ERC, the sheet alone | 42 errors (`pin_not_connected` 40, `power_pin_not_driven` 2), 2 warnings | 9 errors (`pin_not_connected` 7, one per hierarchical label with no parent sheet; `power_pin_not_driven` 2, U1's GND and VCC), 2 warnings |
| ERC under a one-block root, `/carrier/` | 0, 0 | 0, 0 |
| ERC under a one-block root, `/` | 37 errors (`label_dangling`) | 4 errors (`label_dangling`: the four SAI stubs, alone with one block), 2 warnings |
| every other row of the table below | as listed | unchanged: crossings 63, T-meetings 0, junctions 45 (0 orphans), wires 208 / 6035.04 mm, corners 40, symbols 31, pins 153, paper fits |


### The tables after this page

- `pwr-flag-homes.ts`: **GND and 3V3_D on the root.** The page alone reported `power_pin_not_driven`
  on U1's GND (pin 5) and VCC (pin 10), both `power_in`; survey of the six drafts' embedded symbols:
  no power output on either net (the file's header lists every non-passive pin). With the root's stub
  flags on both, `/carrier/` reads 0 errors.
- **No flag on VBUS, VIN_MOD or VREF_A.** The flat page flagged all five rails. A control copy of an
  earlier build of this page that kept the flat page's VBUS flag, with that flag deleted, reported the
  same two errors and nothing on VBUS: U2's VBUS (pin 5) is `passive` in the embedded
  `Power_Protection:USBLC6-2SC6`, and no other pin on VBUS, VIN_MOD or VREF_A here is a power input.
- `cross-page-drivers.ts` and `erc-allowances.ts`: nothing from this page.

### Measurements, before (the flat page) and after (this page)

The "page" column is Task 5a's page (`3d9dae2c...`, 40 ports); where ruling 12's re-repair changed a
row, the table in "Re-repaired under ruling 12" above gives the current value. Both columns by
`draughting/pages/verify.sh drafted/h7-platform/h7-carrier carrier <sheet>` with the tables as this page
leaves them; on the flat page verify.sh stops at the model comparison, so its
remaining rows are the same steps run without stopping.

| measure | flat page | page |
| --- | --- | --- |
| sha256 | `c9355a88...` | `3d9dae2c...` (Task 5a; `ad8e151c...` since ruling 12, the section above) |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, **1** (R7: the sheet says `147R`, the model `162R`) | 0, 0, 0, 0 |
| footprints; footprints undeclared | 0; 31 (the model declares none) | 0; 31 |
| exported components, nets, net members | 31, 52, 153 | 31, 52, 153 |
| exported nets carrying a model net name | 40 of 52 | 40 of 52 (the 40 ports) |
| ports whose label is on the wrong net | **5 of 40** (3V3_D, GND, VIN_MOD, VREF_A named by power symbols, not `/`-scoped; VIN_IN unlabelled) | 0 of 40 |
| ERC, the sheet alone | 0 errors, 36 warnings (`lib_symbol_issues` 35, `lib_symbol_mismatch` 1) | 42 errors (`pin_not_connected` 40: each hierarchical label has no parent sheet; `power_pin_not_driven` 2, U1's GND and VCC), 2 warnings (`lib_symbol_issues` 1, U1's `h7-platform` library; `lib_symbol_mismatch` 1, U2) |
| ERC under a one-block root, `/carrier/` | 0 errors, 0 warnings | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 78 errors (`hier_label_mismatch` 40: the flat page has no hierarchical label; `label_dangling` 38), 39 warnings | 38 errors (`label_dangling` 38, the stubs' labels, alone with one block; `erc_sheets.py` admits them), 2 warnings; **37** `label_dangling` since the codec_5v page homed VIN_IN's flag on the root |
| parenthesis depth at end, lowest | 0, 0 | 0, 0 |
| true wire crossings, T-meetings | 33, 0 | **63**, 0 |
| orphan junctions, of total | 0 of 31 | 0 of 45 |
| wire-to-wire tees without a dot; collinear overlapping pairs; pins on a wire interior | 0; 0; 0 | 0; 0; 0 |
| labels | 35 on 35 nets (local) | 40 on 40 nets, all hierarchical |
| paper fit (US Letter) | fits | fits |
| wire groups with more than one stroke | 0 of 55 | 0 of 48 |
| symbols (parts, power symbols, PWR_FLAGs) | 66 (31, 30, 5) | 31 (31, 0, 0) |
| placed pins | 188 (153 on parts) | 153 |
| wires, total length | 139, 4378.96 mm | 208, 6035.04 mm |
| wire corners | 11 | 40 |
| junctions | 31 | 45 |
| no-connects | 4 (U1 pins 3 and 4, J6's SBU1 and SBU2) | 4 |

**The 30 new crossings, by cause** (the flat page's 33 are where they were, its record says where):

- 14: the seven B-band taps (rows 11 to 17, down to U1, TP5-TP8 and R2/R3) now also cross rows 18
  (3V3_D) and 19 (VIN_MOD), which were power symbols at each connector's pin on the flat page. The
  flat page's record names that as the reason it drew them by symbol ("21 more crossings" for three
  rows); row 20 (GND) is a stub west of the taps and reaches J4's pin 20 round the east of the
  breakouts, which takes 7 of the 21 away.
- 3: the 3V3_D tap to U1 crosses rows 19 and 20; the 3V3_D drop to R1 crosses row 19.
- 1: the VIN_MOD tap crosses row 20's stub.
- 1: 3V3_D from the entry strip crosses the entry strip's GND row.
- 1: VIN_MOD over the entry strip crosses VREF_A's rise from TP3.
- 1: the mid GND row crosses 3V3_D's drop into U1's VCC.
- 2: GND down from the mid row to the bottom row crosses the D+ and D- lines.
- 2: VBUS down to U2's VBUS pin crosses the mid GND row and the D+ line (on the flat page U2's VBUS had
  its own symbol).
- 4: VBUS to R2 crosses 3V3_D's drop at U1, VIN_MOD and VREF_A over the entry strip, and the GND run
  down from J4's pin 20 (on the flat page R2's VBUS had its own symbol).

Recorded so the cost is visible: driving the 14 down means taking rows 18 and 19 off the band, which
leaves J4's pins 18 and 19 to reach their nets some other way; not drawn, so not measured.

**`lib_symbol_issues` 1**, on U1: *"The current configuration does not include the symbol library
'h7-platform'"*, the pedal pages' warning: a block page has no `.kicad_pro`, and kicad-cli 10.0.5 does
not take the committed `sym-lib-table` without one. U1's symbol is embedded in the sheet. The flat
page's 35 `copperhead_power` warnings are gone with its power symbols. **`lib_symbol_mismatch` 1**,
on U2: the flat page's, measured in its record below (the embedded copy carries the parent's
SOT-666 fields; a footprint for U2 is taken from the part, not the symbol).

### What the page shows, as observations

Coordinates are sheet millimetres, x east, y south.

- The bands, the USB path and the entry strip are where the flat page drew them (its observations,
  below). Each band row carries its label at x 152.4 mm, on the wire: hierarchical on the four SAI rows
  (B 12 to 15) and rows 18 (3V3_D) and 20 (GND); local on the other 33 rows.
- B row 1 (VREF_A) rises at x 160.02 mm to y 22.86, runs west over J2's fields to x 104.14 and down to
  TP3 and J8's pin 1.
- B row 18 (3V3_D): down at x 154.94 to y 83.82 and west to U1's VCC column (x 121.92), which runs
  from C1's top (y 78.74) to U1's VCC (y 88.9); down at x 187.96 to R1's top. From the entry strip,
  3V3_D runs down from x 78.74 to y 60.96 and east to U1's VCC column.
- B row 19 (VIN_MOD): down at x 149.86 to y 81.28, west to x 127.0, up to y 31.75 and west to x 50.8,
  down to TP1 and F1.
- GND: the entry strip's row at y 53.34 from J5 to TP4; the west edge at x 15.24 from y 53.34 to the
  bottom row at y 127.0, which runs east under the shield's R6 and C2, the receptacle, U2, U1 and on
  to x 134.62, where U1's S comes down; from there down to y 167.64 and east under J1 to J1's pin 20.
  The mid row at y 86.36 from R5 east past R4, C3 and C1 to x 157.48, up to J2's pin 20 row; down
  from the mid row at x 96.52 to the bottom row. J4's pin 20: west to x 241.3, down past R3 and C4's
  GND row (y 91.44), to y 109.22, east to x 256.54, down to y 167.64 and west under J3 to its pin 20.
- VBUS: the receptacle rail at y 71.12 east past U2's column (x 86.36, down to U2's VBUS) and C3 to x
  124.46, up to y 19.05, east to x 259.08, down to y 83.82 and west to R2.
- VIN_IN's label sits on the J5-F1 wire at x 27.94 mm, rotated 90.
- The title block shows `h7-carrier: carrier` and the file name `carrier.kicad_sch`.

## codec_5v: the codec's 5 V LDO and the PF_TRIP hold-off (Task 5)

**Status: UNREVIEWED.** sha256 `ad4f5107e1448f25e1a1826a1361c322a28b6bc9b3e00532b0ee39bfe3c58642`.
Render: `codec_5v.svg` beside it.

The block: `circuits/h7-platform/carrier/codec-5v.ts`, 10 parts. U12 (U_LDO, TPS7A4901DGNR,
`h7-platform:TPS7A4901DGN`: IN and EN on VIN_IN, OUT on 5V_A_CODEC, FB on LDO_FB, NR/SS on LDO_NR,
GND and PowerPAD on GND, NC (3) and DNC (7) no-connects), built by the pedal's own `ldo5v`
(`circuits/h7-platform/pedal/ldo-vmid.ts` line 66); C44 (C_LIN 10 uF, VIN_IN to GND); R41 (R_LDOT
32.4 k) and R42 (R_LDOB 10 k), the feedback divider; C47 (C_FF .01 uF, OUT to FB); C46 (C_NR .01 uF,
NR/SS to GND); C45 (C_LOUT 10 uF, 5V_A_CODEC to GND); TP9 on 5V_A_CODEC; R43 (the pedal's R_PFTPD,
100 k, PF_TRIP to GND, read from `pfBlock()`) and TP10 on PF_TRIP. Ports VIN_IN, 5V_A_CODEC, PF_TRIP
and GND. Private nets LDO_FB and LDO_NR.

**Drafted** by `make draw` (draft sha256 `93a947cb...`) **and repaired by the shared tools** (`repair/codec_5v/`,
`repair_block` in `repair/replay.sh`). **The LDO section is placed point for point as the pedal's
ldo_vmid page places the same circuit** (the owner's 2026-11-13 verdict on that page): the same
builder and the same symbols, references mapped (`repair/codec_5v/layout.py` lists the mapping);
that page's R21 (R_5VA) is not on the carrier. The PF_TRIP hold-off is east of it, on its own row.
A drawing choice, not a transcription.

### The rulings this page rests on

- [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply): the
  pedal's TPS7A4901 circuit at 5.024 V, fed from VIN_IN ahead of F1, straight onto 5V_A_CODEC with no
  R_5VA, and a test pad (TP9) on 5V_A_CODEC.
- [CR-CARRIER-PF-TRIP](../../../docs/h7-platform/decisions.md#cr-carrier-pf-trip) (as amended):
  PF_TRIP held low by the pedal's R_PFTPD, 100 kOhm to GND (R43), with a probe test pad (TP10).
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks): `codec_5v` is the
  second page.
- [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): U12, R41-R43,
  C44-C47, TP9 and TP10, the next numbers above every block's highest.
- Carried from the pedal's ldo_vmid page, because the circuit is that page's U_LDO built by the same
  function: [D3](../../../docs/h7-platform/decisions.md#d3) (the LDO);
  [CR-PEDAL-SYMBOL-TPS7A4901](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-tps7a4901) (U12
  is the project symbol; OUT `power_out`, PowerPAD stacked under GND);
  [CR-PEDAL-PIN-MATCH](../../../docs/h7-platform/decisions.md#cr-pedal-pin-match);
  [CR-PEDAL-POWER-READINGS](../../../docs/h7-platform/decisions.md#cr-pedal-power-readings) (pin 3
  open, drawn as a no-connect);
  [CR-PEDAL-POWER-DATASHEET-ENDS](../../../docs/h7-platform/decisions.md#cr-pedal-power-datasheet-ends)
  (C_NR from NR/SS to GND, C_FF from FB to OUT);
  [CR-PEDAL-KINDS](../../../docs/h7-platform/decisions.md#cr-pedal-kinds) (U12 is an `ic`).
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails): VIN_IN,
  5V_A_CODEC and GND are wires ending in hierarchical labels; no power symbol on the page.
- [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags): no PWR_FLAG on
  this page; VIN_IN's flag is on the root (below), GND's too.
- [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers)
  and [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers):
  this page holds 5V_A_CODEC's driver, U12 pin 1 OUT (`power_out`), which the pages that reach
  5V_A_CODEC without it take as a cross-page driver entry.
- [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check):
  0 of 4 ports on the wrong net.

### The tables after this page

- `pwr-flag-homes.ts`: **VIN_IN on the root.** Under this page's one-block root `kicad-cli sch erc`
  reported `power_pin_not_driven` on U12's IN (pin 8, `power_in`). Survey of the six drafts: VIN_IN's
  non-passive pins are U12's IN (power_in) and EN (input); no power output. With the stub flag,
  `/codec_5v/` reads 0 errors.
- 5V_A_CODEC is not homed: U12's OUT (pin 1) is `power_out`.
- **What the new home does to the carrier page: nothing to its bytes.** Its VIN_IN port (J5 pin 1,
  F1) now takes the root's stub flag under its one-block root: `/` reads 37 `label_dangling` where it
  read 38 (the VIN_IN stub's label); `/carrier/` stays at 0 errors, 0 warnings; `verify.sh` exits 0;
  its sha256 is unchanged and the replay reaches it.

### Measurements, before (the draft) and after (this page)

Both columns by `verify.sh` with the tables as this page leaves them (the draft's past the model
comparison by the same steps run without stopping), the draft beside the committed `sym-lib-table`.

| measure | draft | page |
| --- | --- | --- |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 | 0, 0, 0, 0 |
| footprints; footprints undeclared | 0; 10 | 0; 10 |
| exported components, nets, net members | 10, 8, 25 | 10, 8, 25 |
| exported nets carrying a model net name | 6 of 8 | 4 of 8 (the four ports; LDO_FB, LDO_NR and the two no-connects take KiCad's names) |
| ports whose label is on the wrong net | 1 of 4 (GND, a global label) | 0 of 4 |
| ERC, the sheet alone | 2 errors (`power_pin_not_driven` 2, U12's IN and GND), 1 warning (`lib_symbol_issues`, U12) | 6 errors (`pin_not_connected` 4, each hierarchical label with no parent sheet; `power_pin_not_driven` 2), 1 warning (`lib_symbol_issues`) |
| ERC under a one-block root, `/codec_5v/` | 2 errors (`power_pin_not_driven` 2), 1 warning (`same_local_global_label`) | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 6 errors (`hier_label_mismatch` 4, `label_dangling` 2), 3 warnings | 2 errors (`label_dangling` 2, the 5V_A_CODEC and PF_TRIP stubs' labels, alone with one block; `erc_sheets.py` admits them), 1 warning (`lib_symbol_issues`) |
| parenthesis depth at end, lowest | 0, 0 | 0, 0 |
| true wire crossings, T-meetings | 2, 0 | 1, 0 |
| orphan junctions, of total | 0 of 6 | 0 of 13 |
| wire-to-wire tees without a dot; collinear overlapping pairs | 0; 0 | 0; 0 |
| labels | 8 on 6 nets | 4 on 4 nets, all hierarchical |
| paper fit (US Letter) | fits | fits |
| wire groups with more than one stroke | 0 of 8 | 0 of 6 |
| symbols (parts, power symbols, PWR_FLAGs) | 10 (10, 0, 0) | 10 (10, 0, 0) |
| placed pins | 25 | 25 |
| wires, total length | 42, 401.32 mm | 37, 509.27 mm |
| wire corners | 12 | 6 |
| junctions | 6 | 13 |
| no-connects | 2 (U12 pins 3 and 7) | 2 |

**The one crossing**, at (74.93, 88.9) mm: C46's drop from NR/SS to the GND row crosses the FB row,
as on the pedal's ldo_vmid page (NR/SS sits between OUT and FB on the symbol, inside the loop
OUT-R41-FB; `layout.py` says so).

**`lib_symbol_issues` 1**, on U12: *"The current configuration does not include the symbol library
'h7-platform'"*, the pedal pages' warning (no `.kicad_pro` beside a block page); the symbol is
embedded in the sheet.

### What the page shows, as observations

- One band between a VIN_IN row on top (y 60.96 mm) and a GND row at the bottom (y 114.3 mm), both
  from their hierarchical labels at x 33.02 mm.
- C44 across the rows by the labels; a riser at x 49.53 mm from VIN_IN into U12's IN (pin 8) and EN
  (pin 5).
- U12's OUT runs east on the 5V_A_CODEC row (y 73.66 mm) past R41, C47, C45 and TP9 to 5V_A_CODEC's
  label at x 129.54 mm.
- U12's FB drops at x 71.12 mm to the FB row (y 88.9 mm) under R41 and C47; R42 hangs from it to the
  GND row. C46 hangs from NR/SS to the GND row, crossing the FB row.
- PF_TRIP's label at x 167.64 mm, y 88.9 mm, starts a row east past TP10 into R43, which hangs to the
  GND row.
- U12's NC (3) and DNC (7) carry no-connects. TP9's and TP10's Values (`TestPoint`) show, as TP5's
  does on the pedal's ldo_vmid page.

## codec_sup: the codec domain's supply, oscillator and local reset, the pedal's page (Task 5)

**Status: UNREVIEWED** on this board. sha256 `9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147`. Render: `codec_sup.svg` beside it. The
pedal's verdict on the same bytes (2026-11-13, *"approved"*, `docs/schematic/verdicts.md`) is bound to
the pedal's page; a verdict binds to a page on its own board, so this one is sent for its own.

**Copied byte for byte from `../h7-pedal/codec_sup.kicad_sch`**, with its render: the carrier's
`DrawingPage` for the block equals the pedal's (the intent and all 6 ports, parent nets
included, compared as JSON on 2026-11-30), the carrier's generated intent is byte-identical to the
pedal's committed one, and its draft to the pedal's recorded draft. No op-list is duplicated: how the
page was made is the pedal's record (`../h7-pedal/repair/codec_sup/`); `repair/codec_sup/README.md`
says so, and `repair/replay.sh` (`copy_pedal_page`) re-checks the equality on every run before it
copies. 11 parts, the pedal's designators (CR-CARRIER-DESIGNATORS). The block, its parts,
its rulings and what the page shows are in the pedal's section, *codec_sup: the codec domain's supply, oscillator and local reset (Task 9c)*
(`../h7-pedal/RECORD.md`), and hold here for the same bytes.

### The rulings this page rests on

- Every ruling the pedal's section lists for this page: [CR-PEDAL-BLOCKS](../../../docs/h7-platform/decisions.md#cr-pedal-blocks), [R-29](../../../docs/h7-platform/decisions.md#r-29), [R-30](../../../docs/h7-platform/decisions.md#r-30), [R-53](../../../docs/h7-platform/decisions.md#r-53), [R-31](../../../docs/h7-platform/decisions.md#r-31), [R-40](../../../docs/h7-platform/decisions.md#r-40), [R-37](../../../docs/h7-platform/decisions.md#r-37), [D20](../../../docs/h7-platform/decisions.md#d20), [D21](../../../docs/h7-platform/decisions.md#d21), [D22](../../../docs/h7-platform/decisions.md#d22), [CR-PEDAL-DIGITAL-READINGS](../../../docs/h7-platform/decisions.md#cr-pedal-digital-readings), [CR-PEDAL-POPULATION](../../../docs/h7-platform/decisions.md#cr-pedal-population), [CR-PEDAL-SYMBOL-TPS7A2433](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-tps7a2433), [CR-PEDAL-SYMBOL-SG-210STF](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-sg-210stf), [CR-PEDAL-SYMBOL-TLV803EA29](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-tlv803ea29), [CR-PEDAL-SYMBOL-AO3400A](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-ao3400a), [CR-PEDAL-SYMBOL-AO3400A-AMENDED](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-ao3400a-amended), [CR-PEDAL-SYMBOL-DIODES](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-diodes), [CR-PEDAL-KINDS](../../../docs/h7-platform/decisions.md#cr-pedal-kinds), [CR-PEDAL-PIN-MATCH](../../../docs/h7-platform/decisions.md#cr-pedal-pin-match).
- [CR-CARRIER-PF-TRIP](../../../docs/h7-platform/decisions.md#cr-carrier-pf-trip), [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply). PF_TRIP binds to the carrier's own net, held low by R43 on the codec_5v page (CR-CARRIER-PF-TRIP, as amended); 5V_A_CODEC comes from U12 on the codec_5v page (CR-CARRIER-CODEC-SUPPLY), where the pedal fed it through R21.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks), [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): the block is included from the pedal, unchanged, as the
  page after `codec_5v`'s in the ruled order, keeping the pedal's designators.
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails), [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags), [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers), [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers), [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check), with the carrier's tables (below).

### The tables after this page

`cross-page-drivers.ts` gained **5V_A_CODEC** (U12 pin 1 OUT, codec_5v, `power_out`, so a PWR_FLAG stand-in) and **PF_TRIP** (R43 pin 1, codec_5v, passive, a TestPoint stand-in; it certifies connectivity, not drive). The page alone under the board's tables before them: `/codec_sup/` 2 errors, `power_pin_not_driven` on U6's IN (pin 1) and `pin_not_driven` on Q5's gate (pin 1); with them, 0.

### Measurements (the page is not repaired, so there is one column)

`verify.sh drafted/h7-platform/h7-carrier codec_sup codec_sup.kicad_sch`, with the tables as this page
leaves them. Every line but the one-block root's is a property of the bytes and equals the pedal
section's page column; the one-block root's lines read the same under the pedal's tables (re-run
2026-11-30).

| measure | page |
| --- | --- |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 |
| exported nets carrying a model net name; ports whose label is on the wrong net | 6 of 7; 0 of 6 |
| ERC, the sheet alone | 9 errors (`pin_not_connected` 6, `pin_not_driven` 1, `power_pin_not_driven` 2), 5 warnings (`isolated_pin_label` 2, `lib_symbol_issues` 2, `lib_symbol_mismatch` 1) |
| ERC under a one-block root, `/codec_sup/` | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 2 errors (`label_dangling` 2), 5 warnings |
| parenthesis depth at end, lowest | 0, 0 |
| true wire crossings, T-meetings | 0, 0 |
| orphan junctions, of total | 0 of 22 |
| wire-to-wire tees without a dot; collinear overlapping pairs | 0; 0 |
| labels | 6 on 6 nets, all hierarchical |
| paper fit (US Letter) | fits |
| symbols (parts, power symbols, PWR_FLAGs) | 11 (11, 0, 0) |
| placed pins | 29 |
| wires, total length | 44, 591.82 mm |
| wire corners; junctions | 4; 22 |

### What the page shows, as observations

The pedal section's observations hold for these bytes. One more, about this board: the title block
reads `h7-pedal: codec_sup` and the date 2026-11-13, the pedal's; a copy does not take the carrier's
`title_block.py`.

## codec: the PCM3060 in hardware mode, the pedal's page (Task 5)

**Status: UNREVIEWED** on this board. sha256 `1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588`. Render: `codec.svg` beside it. The
pedal's verdict on the same bytes (2026-11-13, *"approved"*, `docs/schematic/verdicts.md`) is bound to
the pedal's page; a verdict binds to a page on its own board, so this one is sent for its own.

**Copied byte for byte from `../h7-pedal/codec.kicad_sch`**, with its render: the carrier's
`DrawingPage` for the block equals the pedal's (the intent and all 15 ports, parent nets
included, compared as JSON on 2026-11-30), the carrier's generated intent is byte-identical to the
pedal's committed one, and its draft to the pedal's recorded draft. No op-list is duplicated: how the
page was made is the pedal's record (`../h7-pedal/repair/codec/`); `repair/codec/README.md`
says so, and `repair/replay.sh` (`copy_pedal_page`) re-checks the equality on every run before it
copies. 13 parts, the pedal's designators (CR-CARRIER-DESIGNATORS). The block, its parts,
its rulings and what the page shows are in the pedal's section, *codec: the PCM3060 in hardware mode (Task 9c)*
(`../h7-pedal/RECORD.md`), and hold here for the same bytes.

### The rulings this page rests on

- Every ruling the pedal's section lists for this page: [CR-PEDAL-BLOCKS](../../../docs/h7-platform/decisions.md#cr-pedal-blocks), [CR-PEDAL-PCM3060-VALUES](../../../docs/h7-platform/decisions.md#cr-pedal-pcm3060-values), [D20](../../../docs/h7-platform/decisions.md#d20), [D2](../../../docs/h7-platform/decisions.md#d2), [CR-PEDAL-DIGITAL-READINGS](../../../docs/h7-platform/decisions.md#cr-pedal-digital-readings), [CR-PEDAL-NETS](../../../docs/h7-platform/decisions.md#cr-pedal-nets), [CR-PEDAL-POPULATION](../../../docs/h7-platform/decisions.md#cr-pedal-population), [CR-PEDAL-SYMBOL-PCM3060](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-pcm3060), [CR-PEDAL-KINDS](../../../docs/h7-platform/decisions.md#cr-pedal-kinds), [CR-PEDAL-PIN-MATCH](../../../docs/h7-platform/decisions.md#cr-pedal-pin-match).
- [CR-CARRIER-LOOPBACK-FORM](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-form), [CR-CARRIER-LOOPBACK-ATTENUATOR](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-attenuator), [CR-CARRIER-UNUSED-DAC-LEG](../../../docs/h7-platform/decisions.md#cr-carrier-unused-dac-leg), [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply). On the carrier VOUTL+ and VOUTR+ feed VINL and VINR through the loopback page's attenuators (CR-CARRIER-LOOPBACK-FORM, CR-CARRIER-LOOPBACK-ATTENUATOR) and VOUTL- and VOUTR- go to the loopback page's test pads (CR-CARRIER-UNUSED-DAC-LEG); the codec stays in the pedal's hardware mode (D2). The pedal section's CR-PEDAL-CODEC-VIN-AWAITING-ERC is not used here: VINL's and VINR's entries name the loopback page's R44 and R48.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks), [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): the block is included from the pedal, unchanged, as the
  page after `codec_sup`'s in the ruled order (the fourth of six), keeping the pedal's designators.
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails), [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags), [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers), [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers), [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check), with the carrier's tables (below).

### The tables after this page

`cross-page-drivers.ts` gained **3V3_CODEC** (U6 pin 5, codec_sup, `power_out`, a PWR_FLAG stand-in), **CODEC_RST_N** (U8 pin 2, codec_sup), **XO_OUT** (U7 pin 3, codec_sup), **DIN_CODEC** (U11 pin 4, sai_iso), **VINL** and **VINR** (R44 and R48 pin 2, loopback, passive: connectivity, not drive). Before them `/codec/` reported 7 errors: `pin_not_driven` on U9's RST (15), VINL (25), VINR (26), SCKI1 (6) and DIN (12), `power_pin_not_driven` on VDD (7) and VCC (24); with them and 5V_A_CODEC's entry, 0.

### Measurements (the page is not repaired, so there is one column)

`verify.sh drafted/h7-platform/h7-carrier codec codec.kicad_sch`, with the tables as this page
leaves them. Every line but the one-block root's is a property of the bytes and equals the pedal
section's page column; the one-block root's lines read the same under the pedal's tables (re-run
2026-11-30).

| measure | page |
| --- | --- |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 |
| exported nets carrying a model net name; ports whose label is on the wrong net | 15 of 24; 0 of 15 |
| ERC, the sheet alone | 23 errors (`pin_not_connected` 15, `pin_not_driven` 5, `power_pin_not_driven` 3), 12 warnings (`isolated_pin_label` 11, `lib_symbol_issues` 1) |
| ERC under a one-block root, `/codec/` | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 0 errors, 15 warnings (`isolated_pin_label` 14, `lib_symbol_issues` 1) |
| parenthesis depth at end, lowest | 0, 0 |
| true wire crossings, T-meetings | 4, 0 |
| orphan junctions, of total | 0 of 21 |
| wire-to-wire tees without a dot; collinear overlapping pairs | 0; 0 |
| labels | 15 on 15 nets, all hierarchical |
| paper fit (US Letter) | fits |
| symbols (parts, power symbols, PWR_FLAGs) | 13 (13, 0, 0) |
| placed pins | 52 |
| wires, total length | 72, 1115.06 mm |
| wire corners; junctions | 13; 21 |

### What the page shows, as observations

The pedal section's observations hold for these bytes. One more, about this board: the title block
reads `h7-pedal: codec` and the date 2026-11-13, the pedal's; a copy does not take the carrier's
`title_block.py`.

## sai_iso: the SAI domain isolation buffers, the pedal's page (Task 5)

**Status: UNREVIEWED** on this board. sha256 `ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8`. Render: `sai_iso.svg` beside it. The
pedal's verdict on the same bytes (2026-11-13, *"approved"*, `docs/schematic/verdicts.md`) is bound to
the pedal's page; a verdict binds to a page on its own board, so this one is sent for its own.

**Copied byte for byte from `../h7-pedal/sai_iso.kicad_sch`**, with its render: the carrier's
`DrawingPage` for the block equals the pedal's (the intent and all 11 ports, parent nets
included, compared as JSON on 2026-11-30), the carrier's generated intent is byte-identical to the
pedal's committed one, and its draft to the pedal's recorded draft. No op-list is duplicated: how the
page was made is the pedal's record (`../h7-pedal/repair/sai_iso/`); `repair/sai_iso/README.md`
says so, and `repair/replay.sh` (`copy_pedal_page`) re-checks the equality on every run before it
copies. 11 parts, the pedal's designators (CR-CARRIER-DESIGNATORS). The block, its parts,
its rulings and what the page shows are in the pedal's section, *sai_iso: the SAI domain isolation buffers (Task 9c)*
(`../h7-pedal/RECORD.md`), and hold here for the same bytes.

### The rulings this page rests on

- Every ruling the pedal's section lists for this page: [CR-PEDAL-BLOCKS](../../../docs/h7-platform/decisions.md#cr-pedal-blocks), [R-10](../../../docs/h7-platform/decisions.md#r-10), [CR-PEDAL-DIGITAL-READINGS](../../../docs/h7-platform/decisions.md#cr-pedal-digital-readings), [CR-PEDAL-LOGIC-DECOUPLING](../../../docs/h7-platform/decisions.md#cr-pedal-logic-decoupling), [CR-PEDAL-NETS](../../../docs/h7-platform/decisions.md#cr-pedal-nets), [CR-PEDAL-SYMBOL-SN74LVC3G34](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-sn74lvc3g34), [CR-PEDAL-SYMBOL-SN74LVC1G34](../../../docs/h7-platform/decisions.md#cr-pedal-symbol-sn74lvc1g34), [CR-PEDAL-KINDS](../../../docs/h7-platform/decisions.md#cr-pedal-kinds), [CR-PEDAL-PIN-MATCH](../../../docs/h7-platform/decisions.md#cr-pedal-pin-match).
- [CR-CARRIER-LOOPBACK-FORM](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-form), [CR-CARRIER-DUMMY-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-dummy-loads). On the carrier the CODEC_* nets reach the module socket on the carrier page, with test points TP5-TP8 (CR-CARRIER-TEST-POINTS); U10 (U_ISO_M) on 3V3_D is the load CR-CARRIER-DUMMY-LOADS was re-applied for at Task 4.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks), [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): the block is included from the pedal, unchanged, as the
  page after `codec`'s in the ruled order (the fifth of six), keeping the pedal's designators.
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails), [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags), [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers), [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers), [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check), with the carrier's tables (below).

### The tables after this page

Nothing new: its one report under the board's tables, `power_pin_not_driven` on U11's VCC (pin 5), is cleared by the 3V3_CODEC entry the codec page added; 3V3_D's and GND's flags are on the root.

### Measurements (the page is not repaired, so there is one column)

`verify.sh drafted/h7-platform/h7-carrier sai_iso sai_iso.kicad_sch`, with the tables as this page
leaves them. Every line but the one-block root's is a property of the bytes and equals the pedal
section's page column; the one-block root's lines read the same under the pedal's tables (re-run
2026-11-30).

| measure | page |
| --- | --- |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 |
| exported nets carrying a model net name; ports whose label is on the wrong net | 11 of 15; 0 of 11 |
| ERC, the sheet alone | 12 errors (`pin_not_connected` 9, `power_pin_not_driven` 3), 9 warnings (`isolated_pin_label` 4, `lib_symbol_issues` 5) |
| ERC under a one-block root, `/sai_iso/` | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 4 errors (`label_dangling` 4), 13 warnings |
| parenthesis depth at end, lowest | 0, 0 |
| true wire crossings, T-meetings | 0, 0 |
| orphan junctions, of total | 0 of 13 |
| wire-to-wire tees without a dot; collinear overlapping pairs | 0; 0 |
| labels | 11 on 11 nets, all hierarchical |
| paper fit (US Letter) | fits |
| symbols (parts, power symbols, PWR_FLAGs) | 14 (14 instances, U10's three units; 0, 0) |
| placed pins | 31 |
| wires, total length | 36, 675.64 mm |
| wire corners; junctions | 3; 13 |

### What the page shows, as observations

The pedal section's observations hold for these bytes. One more, about this board: the title block
reads `h7-pedal: sai_iso` and the date 2026-11-13, the pedal's; a copy does not take the carrier's
`title_block.py`.

## loopback: the codec's analog loopback (Task 5)

**Status: UNREVIEWED.** sha256 `488b4acd2fe35ed5b42ce9db40aa222de6dfe62d058d0a557fec5dc8a4661de3`.
Render: `loopback.svg` beside it.

The block: `circuits/h7-platform/carrier/loopback.ts`, 12 parts, per channel x (L, R): the series
resistor R44 / R48 (10.2 k) from VOUTx+ to VINx; the shunt R45 / R49 (10.2 k) from VINx to VBIAS_x;
VBIAS_x's top resistor R46 / R50 (2 k) from 5V_A_CODEC and bottom resistor R47 / R51 (2 k) to GND,
with C48 / C49 (10 uF) to GND; and TP11 / TP12 on VOUTL- / VOUTR-. Ports VOUTL+, VOUTL-, VOUTR+,
VOUTR- (each reaching one pin), VINL, VINR, 5V_A_CODEC and GND; VBIAS_L and VBIAS_R are private.

**Drafted** by `make draw` (draft sha256 `52acc13f...`) **and repaired by the shared tools**
(`repair/loopback/`, `repair_block` in `repair/replay.sh`). Two channels side by side, drawn the same
(`repair/loopback/layout.py` says how). A drawing choice, not a transcription.

### The rulings this page rests on

- [CR-CARRIER-LOOPBACK-FORM](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-form): each
  channel's DAC output back into the same channel's ADC input through a fixed attenuator.
- [CR-CARRIER-LOOPBACK-ATTENUATOR](../../../docs/h7-platform/decisions.md#cr-carrier-loopback-attenuator):
  10.2 kOhm series, 10.2 kOhm shunt to VBIAS_x, VBIAS_x from 2 x 2.00 kOhm on 5V_A_CODEC with 10 uF;
  its gain is a quantity conditional until bring-up measures it (the ruling says so).
- [CR-CARRIER-UNUSED-DAC-LEG](../../../docs/h7-platform/decisions.md#cr-carrier-unused-dac-leg):
  VOUTL- and VOUTR- each to a test pad and nothing else.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks): `loopback` is the
  sixth page.
- [CR-CARRIER-DESIGNATORS](../../../docs/h7-platform/decisions.md#cr-carrier-designators): R44-R51,
  C48, C49, TP11, TP12, continuing the runs.
- [CR-CARRIER-CODEC-SUPPLY](../../../docs/h7-platform/decisions.md#cr-carrier-codec-supply): VBIAS_x
  hangs from 5V_A_CODEC, U12's output on the codec_5v page.
- [CR-MODULE-PAGE-RAILS](../../../docs/h7-platform/decisions.md#cr-module-page-rails): 5V_A_CODEC and
  GND are wires ending in hierarchical labels; no power symbol.
- [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags),
  [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers)
  and [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers):
  no flag here; under the one-block root 5V_A_CODEC's stand-in is U12's entry's PWR_FLAG. This page
  holds VINL's and VINR's entries' pins (R44 and R48 pin 2), which the codec page's one-block root
  stands in for.
- [CR-MODULE-PORT-LABEL-CHECK](../../../docs/h7-platform/decisions.md#cr-module-port-label-check):
  0 of 8 ports on the wrong net.

### The tables after this page

Nothing new: every pin here is passive, and `/loopback/` reads 0 errors with the tables as they were.

### Measurements, before (the draft) and after (this page)

Both columns by `verify.sh` with the tables as this page leaves them (the draft's past the model
comparison by the same steps run without stopping), the draft beside the committed `sym-lib-table`.

| measure | draft | page |
| --- | --- | --- |
| netlist export against the block's model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 | 0, 0, 0, 0 |
| footprints; footprints undeclared | 0; 12 | 0; 12 |
| exported components, nets, net members | 12, 10, 22 | 12, 10, 22 |
| exported nets carrying a model net name | 6 of 10 | 8 of 10 (the eight ports; VBIAS_L and VBIAS_R take KiCad's names) |
| ports whose label is on the wrong net | 7 of 8 (the four one-pin ports unlabelled; 5V_A_CODEC and GND global; VINR local) | 0 of 8 |
| ERC, the sheet alone | 4 errors (`pin_not_connected` 4: R44 and R48 pin 1, TP11, TP12), 0 warnings | 8 errors (`pin_not_connected` 8, each hierarchical label with no parent sheet), 4 warnings (`isolated_pin_label` 4, the one-pin ports' labels) |
| ERC under a one-block root, `/loopback/` | 4 errors (`pin_not_connected` 4), 3 warnings (`same_local_global_label` 3) | **0 errors, 0 warnings** |
| ERC under a one-block root, `/` | 14 errors (`hier_label_mismatch` 8, `label_dangling` 6), 2 warnings | 2 errors (`label_dangling` 2, the VINL and VINR stubs' labels, alone with one block; `erc_sheets.py` admits them), 8 warnings (`isolated_pin_label` 8) |
| parenthesis depth at end, lowest | 0, 0 | 0, 0 |
| true wire crossings, T-meetings | 0, 0 | 0, 0 |
| orphan junctions, of total | 0 of 0 | 0 of 10 |
| wire-to-wire tees without a dot; collinear overlapping pairs | 0; 0 | 0; 0 |
| labels | 14 on 6 nets | 8 on 8 nets, all hierarchical |
| paper fit (US Letter) | fits | fits |
| wire groups with more than one stroke | 0 of 14 | 0 of 10 |
| symbols (parts, power symbols, PWR_FLAGs) | 12 (12, 0, 0) | 12 (12, 0, 0) |
| placed pins | 22 | 22 |
| wires, total length | 22, 121.92 mm | 36, 553.72 mm |
| wire corners | 7 | 6 |
| junctions | 0 | 10 |
| no-connects | 0 | 0 |

### What the page shows, as observations

- A 5V_A_CODEC row (y 53.34 mm) and a GND row (y 104.14 mm) from their hierarchical labels at x
  53.34 mm.
- Channel L from x 66.04 mm, channel R from x 147.32 mm, the same shape. VOUTx-'s label (y 43.18 mm)
  runs east into its pad. VOUTx+'s label on the signal row (y 66.04 mm) runs into the series resistor,
  drawn horizontal, to the VINx node and on to VINx's label, pointing east; the shunt hangs from the
  node to the VBIAS_x row (y 86.36 mm), which runs east past the capacitor and bottom resistor (each
  hanging to the GND row) to the top resistor, which rises to the 5V_A_CODEC row east of VINx's label.
- The VBIAS_x rows carry copperhead's VBIAS family stroke (blue); the four one-pin ports take the
  default stroke (`layout.py`, `UNDRAWN_STROKES`, says why). TP11's and TP12's Values (`TestPoint`)
  show.

## root: the carrier's root sheet (Task 5b)

**Status: reviewed 2026-11-30** - *"good. both approved"*, recorded in `docs/schematic/verdicts.md` against this sha256. sha256 `2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd`.
Render: `h7-carrier.svg` beside it (`sh draughting/pages/render.sh h7-carrier.kicad_sch <out-dir> root`).
`verify-root.sh` exits 0: the root export agrees with `h7Carrier()`, one PWR_FLAG stands on each flagged
net, every cross-page driver entry is cleared by its real driver, the ERC has 0 errors with no
allowance and no exclusion, and every sheet symbol lies on US Letter's paper.

### How it was assembled

`repair/root/`, replayed by `repair/replay.sh` (step 5) after the six pages, as the pedal's root is
(`../h7-pedal/RECORD.md`, "root"):

1. `bun tools/draught/assemble-root.ts blank h7-carrier`: the starting text, uuid seeded by the board,
   US Letter (sha256 `89f82f895c288614ee47b7fab6ed4493922c381d447cc770947890f5d43485ee`).
2. `assemble-root.ts ops circuits/h7-platform/carrier-board.ts h7Carrier h7-carrier`, `01-assemble.json`:
   one sheet per block, placed by `tools/draught/root-arrangement.ts` (CR-MODULE-ROOT-FITS-LETTER), each
   port a sheet pin wired to a stub ending in a LOCAL label naming the parent net. 51 sheet pins, all on
   west edges.
3. `draughting/pages/root-flags.ts`, `02-pwr-flags.json`: the three root-held PWR_FLAGs
   (`repair/tools/pwr-flag-homes.ts`). 3V3_D's stands on carrier's top stub (rotation 0) and VIN_IN's
   on carrier's bottom stub (rotation 180); GND has no stub at an edge's end, so its flag stands on a GND
   label of its own in the slot above codec_5v's top pin (CR-PEDAL-ROOT-FLAG-EDGE-SLOT, the pedal's
   second rule).
4. `draughting/pages/root_flag_refs.py`: their references `#FLG01` to `#FLG03`.
5. `draughting/repair/root_pin_justify.py`: 51 west-edge sheet pin names justified left.
6. `draughting/pages/kicad-pro.ts`: `h7-carrier.kicad_pro`, no exclusion (`erc-allowances.ts` is empty).

No block sheet changed: the replay checks every block sheet byte-identical after the root's assembly.

### The rulings it rests on

- [CR-MODULE-PWR-FLAGS](../../../docs/h7-platform/decisions.md#cr-module-pwr-flags): the three flags,
  homed on the root.
- [CR-MODULE-ROOT-FITS-LETTER](../../../docs/h7-platform/decisions.md#cr-module-root-fits-letter): the
  fixed arrangement on US Letter.
- [CR-MODULE-CROSS-PAGE-DRIVERS](../../../docs/h7-platform/decisions.md#cr-module-cross-page-drivers) and
  [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS](../../../docs/h7-platform/decisions.md#cr-pedal-cross-page-power-drivers):
  each of the 8 entries cleared at the root by its real driver.
- [CR-PEDAL-ROOT-FLAG-EDGE-SLOT](../../../docs/h7-platform/decisions.md#cr-pedal-root-flag-edge-slot): GND's flag on a label of its own.
- [CR-CARRIER-BLOCKS](../../../docs/h7-platform/decisions.md#cr-carrier-blocks): the six blocks.
- The loopback plan's controller ruling 12 (the carrier section above): cut one's 7 ports. Under ruling
  5 the same root, assembled on a scratch copy, carried 84 sheet pins and 33 `label_dangling` errors on
  `/`, one per carrier-only port's stub label; with ruling 12 it carries 51 and none.

### PWR_FLAGs and cross-page drivers

- PWR_FLAGs across the hierarchy (`hierarchy_flag_probe.py`, `hierarchy-flags.ts`): 3, all on the root,
  on 3V3_D, GND and VIN_IN, one per declared net, each at its home; 3 `#` references across the 7
  sheets, none repeated.
- Cross-page drivers (`root-drivers.ts` on the root's export): 8 of 8 on their net with the real
  driver and every model pin of the net: 5V_A_CODEC U12.1 (14 pins), PF_TRIP R43.1 (3), 3V3_CODEC U6.5
  (17), CODEC_RST_N U8.2 (4), XO_OUT U7.3 (3), DIN_CODEC U11.4 (2), VINL R44.2 (3), VINR R48.2 (3).
  PF_TRIP's, VINL's and VINR's drivers are passive pins: at the root each is on the net with the input
  its page's ERC reported, and the root's ERC reports no `pin_not_driven`.
- ERC allowances: none, and none needed.

### Measurements

From `draughting/pages/verify-root.sh` (kicad-cli 10.0.5), run on the committed project. None of these
is a judgement of the page.

| measure | root |
| --- | --- |
| root export against the WHOLE model: componentIdentity, netMembership, pinIdentity, values | 0, 0, 0, 0 (`footprints` 0; `footprintsUndeclared` 88: the model declares no footprint) |
| exported components, nets, net members | 88 (the model's 88, each once), 87, 312 |
| kicad-cli annotation warning on export | none |
| ERC, every sheet, errors | **0** (`/` and each of the six block sheets) |
| ERC, excluded | 0 |
| ERC, warnings | 2, both `lib_symbol_mismatch` on `/`: U2 (USBLC6-2SC6, the flat page's, its record says why) and Q5 (AO3400A, the pedal's codec_sup page's) |
| sheets | 6 sheet symbols, 51 sheet pins (one per port of each block), all on west edges |
| wires, labels | 51 wires (259.08 mm, 0 corners); 52 local labels on 22 nets (51 stub labels and GND's flag label); 0 junctions |
| symbols (parts, power symbols, PWR_FLAGs) | 3 (0, 0, 3) |
| true crossings, T-meetings, orphan junctions, tees without a dot | 0, 0, 0, 0 |
| paper fit (US Letter), `paper_fit.py` | fits: yes (content x 31.750 to 200.660 mm, y 20.320 to 60.960 mm) |
| sheet symbols on the paper, `root_sheets_fit.py` | 6 of 6, each inside the inner frame and outside the title block |
| drawn text (`svg_stroked_text.py`, reported, never judged) | no two body text boxes overlap; two sheet names (loopback, codec_sup) cross their box's edge |
| sheet page numbers (`root_pages.py`, reported, never judged) | / 1; carrier 2; codec_5v 17; codec_sup 26; codec 39; sai_iso 70; loopback 93 |

### What the page shows, as observations

Sheet symbols in mils from the page's origin, x east, y south (`01-assemble.json`):

- Along the top row, west to east: codec (1450, 700; 1150 x 1600, 15 pins), sai_iso (3500, 700; 1250 x
  1200, 11 pins), loopback (5650, 700; 1300 x 900, 8 pins) and carrier (7850, 700; 1250 x 800, 7 pins).
- Below loopback, codec_5v (5650, 1900; 1300 x 500, 4 pins); below carrier, codec_sup (7900, 1800; 1350 x
  700, 6 pins).
- Each sheet's pins run down its west edge in port-name order, each with a wire west to a local label
  naming the parent net.
- The page's content spans y 20.32 to 60.96 mm of the sheet; no sheet symbol reaches the title block.

## The flat page: cut one on one sheet (2026-11-11), the carrier page's starting point

This is the flat page's record as it stood, moved under this heading by the loopback plan's Task 5,
with one line amended (R7's value, in the rulings list). **Its repair record moved with it, to
`repair/carrier/flat/`**: the `repair/` paths below now read `repair/carrier/flat/`. Its
`REPLAY.md` and `replay.sh` are the historical record of how this page was made and are **not
runnable as they stand**, and each now says so at its top: they were moved unchanged from two
directories higher, so `replay.sh`'s `root` resolves to `drafted/h7-platform` and its `$here/../`
paths name files that are not beside it; since the loopback plan's Task 3 `make draw` writes one
draft per block, not the flat draft it checks for; and it calls board tools deleted below. The flat
sheet's bytes are read from git by `repair/replay.sh` instead. The board copies of the tools it ran
that `draughting/pages/` now holds (`counts.py`, `depth.py`, `erc_counts.py`, `net_strokes.py`,
`pins.py`, `render.sh`, `verify.sh`, `netcompare.ts` -> `block-netcompare.ts`) and `erc-control.sh`
(a control of the deleted `erc_counts.py`) were deleted in favour of the shared ones (supersede means
delete); every op-list, generating script, intent, pin file and stroke table is kept.

**STATUS: REVIEWED, 2026-11-12.** The owner's verdict, verbatim: *"ok, approved"*.
It is recorded in `../../../docs/schematic/verdicts.md`, bound to the sha256
below, and that register is the authority over this file: change one byte of the
sheet and the page is awaiting review again. The verdict is on the drawing, not a
clearance of the circuit: the USB sense path is not cleared for physical bring-up
(VBUS-HOTPLUG). Nothing below assesses the page; every line is an observation or
a measurement another reader can check.

| | |
| --- | --- |
| Sheet | `h7-carrier.generated-do-not-edit.kicad_sch`, **deleted** by the loopback plan's ruling 11; its last commit is `7b4d26caebec5b15577b2122ce17be6edd694513` (`git show 7b4d26ca:drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch`) |
| **sha256 of the sheet - THE BINDING** | `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8` |
| Render | `h7-carrier.generated-do-not-edit.svg`, deleted with the sheet; in git at `7b4d26ca` |
| sha256 of the render, volatile `<title>` line dropped - **evidence, not a binding** | `b49ee79296e37e0aeef957ef9c473759a5e19cca16315439b219126367fe8e67` |
| Status | **reviewed 2026-11-12** - *"ok, approved"*, recorded in `docs/schematic/verdicts.md` against the sha256 above |
| Authority | model-authoritative: `circuits/h7-platform/carrier-board.ts` (`h7Carrier()`), the circuit's own transcription record |
| Drafted by | `make -C boards/h7-carrier draw`, copperhead 0.12.0, from the intent `drawingIntent()` generates from the model - **one group**, captioned `H7 bring-up carrier` (`carrier-board.drawing.ts`). At first draft the board declared no netlist, so `make draw` printed its `NO INDEPENDENT NETLIST:` block (`TOOLING.md`, design change C2): the pre-draft partition check did not run, and the binding comparison is this page's own `kicad-cli` export against the model, below and in `integration/circuits/drafted-kicad-round-trip.test.ts`. **Redrafted when the model gained C4** (commit `5dafd81`, CR-CARRIER-VBUS-SENSE-CAP): with `sch`/`netlist` declared as the previous page and its export, `make draw` refused on net partition, and the disagreement was exactly C4.1 on USB_VBUS_SENSE and C4.2 on GND, the intended model change. Per `TOOLING.md` C2 the declaration's `sch`/`netlist` were removed for that one draft (the `NO INDEPENDENT NETLIST:` block printed again), the page was repaired, and the declaration was restored with the fixture re-exported from the new page |
| Draft sha256 (as `make draw` wrote it, re-papered) | `f5c427e8c6558c2e744762890dc8dd2a24bd39ff52784d29af9e4ad89c27419f` |
| Repaired by | two akcli 0.22.0 op-lists (`repair/01-place.json`, 402 ops; `repair/02-wire.json`, 210 ops), each dry-run with `akcli plan` first, then `akcli draw --apply`; then literal text edits for what akcli has no operation for (wire stroke, fields, group rectangle and caption). `repair/REPLAY.md` replays it from a fresh `make draw` to the sha256 above; replayed 2026-11-11 and matched |
| Paper | `USLetter`. copperhead drafted on A3; `make draw` re-papered it; the draft's content then overshot Letter's inner frame by 128.863 mm east and 39.963 mm south. After repair `paper_fit.py` reports it fits |
| Toolchain | `make draught-doctor`: every pinned tool matched. kicad-cli 10.0.5, akcli 0.22.0 (protocol 2) |
| `sym-lib-table` | names one library, `h7-platform`, at `${KIPRJMOD}/../../../circuits/h7-platform/h7-platform.kicad_sym` - inside the repository, so it resolves from a fresh checkout. Every symbol is also embedded in the sheet. Measured: ERC from this directory reports no `h7-platform` library issue; the same ERC with an empty `sym-lib-table` reports one more `lib_symbol_issues` warning, naming `h7-platform` |
| Netlist fixture | `../../../tests/fixtures/h7-carrier.net` is **`kicad-cli`'s export of this drafted page**, written by `make -C boards/h7-carrier netlist-agrees`. It is not derived from the model |

### The controller rulings this page rests on

Each is a **controller ruling (the owner may override)**, not an owner decision,
and each is recorded in `docs/h7-platform/decisions.md`:

- [CR-CARRIER-BREAKOUT](../../../docs/h7-platform/decisions.md#cr-carrier-breakout) - every contract pin to two 1 × 20 breakout headers, J3 and J4, pad for pad with the sockets; a header pin is the one breakout terminal a reserved pin (16-19) has on the carrier.
- [CR-CARRIER-TEST-POINTS](../../../docs/h7-platform/decisions.md#cr-carrier-test-points) - TP1-TP4 on VIN_MOD, 3V3_D, VREF_A and GND; TP5-TP8 on the four SAI nets.
- [CR-CARRIER-USB-C](../../../docs/h7-platform/decisions.md#cr-carrier-usb-c) - the receptacle J6, R4 and R5 on CC1 and CC2, SBU1/SBU2 unconnected, and **the shield network R6 ∥ C2**, which mirrors the pedal's USB-05.
- [CR-CARRIER-ESD](../../../docs/h7-platform/decisions.md#cr-carrier-esd) - U2, wired as the pedal's USB-04 wires it, **with C_VBUS (C3)**, which mirrors the pedal's USB-04.
- [CR-CARRIER-VBUS-SENSE](../../../docs/h7-platform/decisions.md#cr-carrier-vbus-sense) - R2 over R3 from VBUS to contract pin 31.
- [CR-CARRIER-VBUS-SENSE-CAP](../../../docs/h7-platform/decisions.md#cr-carrier-vbus-sense-cap) - R-57's sense-node capacitor **C4**, 100 nF from USB_VBUS_SENSE to GND, in parallel with R3, a separate part from C3. The page shows its Value as `.1uF`, the form copperhead's intent gives it and C3.
- [CR-CARRIER-USBSW-SELECT](../../../docs/h7-platform/decisions.md#cr-carrier-usbsw-select) - **U1's S pin (9) to GND**, its second port (pins 3, 4) not connected.
- [CR-CARRIER-USBSW-SYMBOL](../../../docs/h7-platform/decisions.md#cr-carrier-usbsw-symbol) - **U1 is drawn from the project symbol** `h7-platform:TS3USB221RSER`.
- [CR-CARRIER-RAIL-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-rail-loads) and [CR-CARRIER-DUMMY-LOADS](../../../docs/h7-platform/decisions.md#cr-carrier-dummy-loads) - J7 with R7 on 3V3_D (147R on this page, the value when it was drawn; **162 Ω since the loopback plan's Task 4**, CR-CARRIER-DUMMY-LOADS re-applied with U_ISO_M on the rail, so this page's R7 now disagrees with the model, and the carrier page above carries 162R), J8 with R8 357R on VREF_A.
- [CR-CARRIER-VIN](../../../docs/h7-platform/decisions.md#cr-carrier-vin) - the VIN entry J5 and **the fuse F1, 0.75 A hold**, shown on the page as `0.75A hold`.
- [R-14](../../../docs/h7-platform/decisions.md#r-14) - the USB isolation switch U1, its 3V3_D supply with C1, and its enable pull-up R1 on USB_EN_N.

### What the repair did, by class

**copperhead's placement was replaced, not adjusted.** The repaired page keeps
copperhead's symbols, its embedded library, its title, its group rectangle and
caption, and its per-net wire colours. **Every part position, every orientation
and every wire on it is agent-authored**, written in `repair/layout.py` and
`repair/02-wire.py`.

| class | what changed | connectivity |
| --- | --- | --- |
| labels collapsed into wire | all 89 copperhead labels deleted (global and local, on 43 nets). Each socket pad is now a wire to the same breakout pad; 35 local labels added, one on each breakout-band wire that is not a rail, at x 152.4 mm, naming the contract signal. No net carries two labels | the export is unchanged against the model (table below); 8 nets that carried a label on the draft now take KiCad's own name |
| power symbols | 36 copperhead power symbols reduced to 30, all of copperhead's own: 5 3V3_D, 17 GND, 3 VBUS, 3 VIN_MOD, 2 VREF_A. On the B band, contract pins 38, 39 and 40 (3V3_D, VIN_MOD, GND) take a symbol at each connector's pin and no band wire; pin 21 (VREF_A) is a band wire with one symbol. The five PWR_FLAGs kept, one per rail | no part pin changes net |
| re-placement and re-orientation | all 31 parts moved. J1, J2, J5, J7, J8 and U1 mirrored about y; F1 at rotation 90; R2 at rotation 270; TP5-TP8 at rotation 180 | none |
| wiring | 169 copperhead wires deleted, 139 drawn; 31 junctions, one wherever three or more connections meet | none |
| fields | every part's Reference and Value and every power symbol's Value restated as literals, centred, horizontal. C4's Reference and Value sit below its GND wire, at x 222.25 mm, since TP8 is west of C4 and R3's fields east of it. **R3's Value moved when C4 was added**, from x 226.3 to x 227.4 mm (its Reference's x), because C4's lower plate ended on its first character at the old position. **The Value is hidden on 15 parts** whose Value is the KiCad symbol's own name and nothing else: TP1-TP8 (`TestPoint`), J5, J7, J8 (`Conn_01x02`), J3, J4 (`Conn_01x20`), J6 (`USB_C_Receptacle_USB2.0_16P`). A hidden field is still in the netlist | not a connectivity change |
| wire stroke | 0.254 mm and copperhead's colour for each net, read off the draft (`repair/net_strokes.py`) | not a connectivity change |
| group rectangle and caption | resized to (13.97, 15.24)-(254.00, 168.91) mm and the caption moved with it | not a connectivity change |
| title block | date 2026-11-11 (the draft carried copperhead's `2020-01-01`); `comment 1` = `generated - do not edit` | not a connectivity change |

### Measurements, before and after

Before = the sheet `make draw` wrote, measured in `build/draw/h7-carrier/`.
After = the sheet in this directory, measured here. Every number came from
`repair/verify.sh`.

| measure | before | after |
| --- | --- | --- |
| sha256 | `f5c427e8...` | `c9355a88...` |
| ERC errors (`kicad-cli sch erc --format json --severity-all`) | 0 | 0 |
| ERC warnings, same invocation, from the sheet's own directory | 0 (build directory, with copperhead's `sym-lib-cache`) | 36: 35 `lib_symbol_issues` (library `copperhead_power` not configured) and 1 `lib_symbol_mismatch` (`USBLC6-2SC6`'s embedded symbol differs from the installed `Power_Protection` copy; the measured fields are under "U2's embedded symbol" below) |
| `compareSheetToModel` on the `kicad-cli` export: componentIdentity / netMembership / pinIdentity / values / footprints | 0 / 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 / 0 |
| footprintsUndeclared (the model declares no footprint) | 31 of 31 | 31 of 31 |
| export size | 31 components, 52 nets, 153 net members | 31 components, 52 nets, 153 net members |
| exported nets carrying a model net name | 48 of 52 | 40 of 52 |
| parenthesis depth at end / minimum | 0 / 0 | 0 / 0 |
| true wire crossings (`crossings.py`) | 2 | 33 |
| T-meetings (`crossings.py`) | 0 | 0 |
| orphan junctions (`junction_audit.py`), out of total | 0 of 2 | 0 of 31 |
| wire-to-wire tees without a dot | 0 | 0 |
| pins on a wire interior without a dot | 0 | 0 |
| labels (`label_survey.py`) | 89 on 43 nets | 35 on 35 nets |
| symbols | 72 (31 parts, 36 power, 5 flags) | 66 (31 parts, 30 power, 5 flags) |
| placed pins | 194 (153 on parts) | 188 (153 on parts) |
| wires | 169 | 139 |
| total wire length | 854.71 mm | 4378.96 mm |
| wire corners (two wire ends at a right angle, no pin) | 24 | 11 |
| junctions | 2 | 31 |
| distinct wire strokes; wire groups with more than one stroke | 10; 0 | 10; 0 |
| paper fit (`paper_fit.py`) | does not fit Letter | fits Letter |

**The 33 crossings, by where they are.** 21 are on the B band: the taps for
contract pins 31-37 leave their band wire downward and cross the band wires
below them (pin 31's tap crosses 6, pin 32's 5, pin 33's 4, pin 34's 3, pin
35's 2, pin 36's 1, pin 37's 0). 10 are on the A band: USB_EN_N's tap leaves
pin 11's wire upward to U1's OE and crosses pins 1-10. 1 is where the
receptacle's D- pair, which J6 places above its D+ pair, goes down to the D-
line south of U2 and crosses the D+ line. 1 is where U1's S pin goes down to
its GND symbol and crosses the OE wire. C4's two wires cross nothing; the count
is the same as on the page before C4 was added (sha256 `dc9e93ea...`, 33).

**The symbol and pin counts changed only through the power symbols.** The 31
parts and their 153 pins are unchanged.

**What adding C4 changed against the previous page** (`dc9e93ea...`), measured
by comparing the regenerated op-lists and pin file with the previous committed
ones: op-list 01 gained C4's move and transform (and deletes five more draft
objects, because the new draft has 169 wires and 2 junctions where the previous
one had 165 and 1); op-list 02 gained two wires, (231.14, 83.82)-(222.25, 83.82)
on USB_VBUS_SENSE and (231.14, 91.44)-(222.25, 91.44) on GND, and one junction
at (231.14, 91.44), where R3's lower pin, the GND symbol and C4's GND wire meet;
every other pin point, wire, junction, label and per-net stroke is unchanged.
The one other change on the page is R3's Value, moved 1.1 mm east (fields row
above).

**An electrical fault was found and fixed during the repair, not on this page.**
The first wiring pass drew U2 in line, D+ into pin 1 and out of pin 6. The
model puts pins 1 and 6 on one net (USB_C_DP) and pins 3 and 4 on another
(USB_C_DM); KiCad treats each as a separate pin, so that pass exported six
`netMembership` disagreements and was not kept. On this page U2 sits between a
D+ line north of it and a D- line south of it, and each of its four I/O pins is
wired to its line. The table above is measured on this page.

### Choices made, and the ones not taken

- **One draft was taken.** The intent has one group (`carrier-board.drawing.ts`)
  and the repair replaced every placement, so no second group arrangement was
  drafted (`TOOLING.md` step 2 asks for the choice to be recorded).
- **Socket and breakout drawn as two bands of 20 wires.** J2 (socket, pins
  21-40) faces J4 (its breakout) across one band; J1 (pins 1-20) faces J3 below
  it. Each socket pad is a wire to the same breakout pad, which is what replaces
  the draft's 89 labels.
- **Taps cross the band; not taken: a fanned band.** A net that also reaches a
  third part leaves its band wire and crosses the wires beside it. Opening the
  band so each tapped net has room for its parts between itself and its
  neighbour would remove those crossings at the cost of four corners per tapped
  wire and a longer band; not drawn, so not measured.
- **Rails on the B band by symbol.** Pins 38-40 take a power symbol at each
  connector's pin rather than a band wire, which keeps the band taps from
  crossing three more wires each (21 more crossings). Pin 21 (VREF_A, the top
  row, which no tap crosses) is a band wire with one symbol.
- **B band above A band.** USB_EN_N's tap (A pin 11) goes up 10 rows to OE; down
  would cross 8 rows and would put OE's wire across the D+ and D- wires, which
  arrive at U1 from the B band. The two are traded here.
- **ICs upright.** U1 is mirrored about y only (VCC north, GND south, port 1
  west), U2 is at rotation 0 (VBUS north, GND south). The D-/D+ crossing at J6
  is the cost: turning both U2 and U1 over (power pins south) would remove it.
- **No label on the eight nets that are not on a band**: VIN_IN, DUMMY_3V3D,
  DUMMY_VREF_A, USB_CC1, USB_CC2, USB_C_DP, USB_C_DM, USB_SHIELD. Each is drawn
  as wire; the export names them by KiCad's own rule.

### Observations

Coordinates are sheet millimetres, x east, y south.

- The B band: J2 at (142.24, 53.34), pins east at x 147.32; J4 at (248.92,
  53.34), pins west at x 243.84. Rows y 30.48 (pin 21) to 78.74 (pin 40), 2.54 mm
  apart.
- The A band: J1 at (142.24, 137.16), J3 at (248.92, 137.16), the same columns.
  Rows y 114.3 (pin 1) to 162.56 (pin 20). Pin 20 is a band wire with one GND
  symbol at x 185.42.
- Tap columns on the B band: pin 37 (USB_DP) x 172.72 and pin 36 (USB_DM) x
  177.8, down to U1's D+ and D-; pins 32-35 (the SAI nets) x 195.58, 203.2,
  210.82, 218.44, down to TP5-TP8 at y 83.82; pin 31 (USB_VBUS_SENSE) x 231.14,
  down to R2 east (to a VBUS symbol) and R3 south (to GND).
- C4 at (222.25, 87.63), rotation 0, 8.89 mm west of R3 and level with it: its
  upper pin is wired east at y 83.82 to the sense node at (231.14, 83.82), its
  lower pin east at y 91.44 to R3's lower pin and the GND symbol there, which
  now carry a junction. TP8's circle is west of C4's plates; R3's Reference and
  Value are between C4 and R3.
- USB_EN_N: from A pin 11 at x 182.88 up to y 104.14, west to U1's OE (pin 6) and
  east to R1, whose other end has a 3V3_D symbol.
- The USB path runs west to east: J6 at (33.02, 86.36), its pins east at x
  48.26; U2 at (86.36, 106.68); U1 at (121.92, 99.06). The D+ line is at y
  93.98 from J6 to U1's 1D+ (pin 1); the D- line is at y 121.92, rising at x
  109.22 to U1's 1D- (pin 2). U2's pins 1 and 6 go up to the D+ line; pins 3 and
  4 go down to the D- line.
- J6's VBUS (all four pins share one point) runs east at y 71.12 to C3 and a
  VBUS symbol; U2's VBUS pin has its own VBUS symbol. R5 and R4 hang from CC2
  and CC1 to GND. The shell goes down to R6 ∥ C2 and GND.
- North-west, left to right at y 40.64: J5 to F1 to TP1 and a VIN_MOD symbol;
  J7 with TP2 and a 3V3_D symbol on pin 1, R7 to GND on pin 2; J8 with TP3 and a
  VREF_A symbol on pin 1, R8 to GND on pin 2; TP4 on a GND symbol.
- The title block shows `generated - do not edit` and the file name
  `h7-carrier.generated-do-not-edit.kicad_sch`.

### Left as it is, and why

- **The ERC warnings from this directory are the library-configuration kind**,
  not connectivity: `copperhead_power` is embedded in the sheet and named in no
  `sym-lib-table`, as on `../../transistor-preamp/transistor-preamp-staged/`, and
  copperhead's embedded `USBLC6-2SC6` differs from the installed copy (measured below).
- **Total wire length is about five times the draft's**, because the draft's
  labels stood in for the band wires and the taps.
- **The arrangement is agent-authored**, as is every part orientation and every
  hidden Value on it, including C4's position and its fields below its GND wire,
  the region changed since the previous page. The owner's verdict on this sheet
  is in `docs/schematic/verdicts.md`.

### U2's embedded symbol (`Power_Protection:USBLC6-2SC6`), measured against the sheet and the installed `Power_Protection.kicad_sym`

| | embedded in the sheet (and so in the netlist fixture) | installed `USBLC6-2SC6` |
| --- | --- | --- |
| pins | six, identical to the installed parent `USBLC6-2P6`'s (I/O1 1, GND 2, I/O2 3, I/O2 4, VBUS 5, I/O1 6, same positions and lengths) | `(extends "USBLC6-2P6")`: the same six |
| Value | `USBLC6-2P6` (the parent's) | `USBLC6-2SC6` |
| Footprint | `Package_TO_SOT_SMD:SOT-666` | `Package_TO_SOT_SMD:SOT-23-6` |
| footprint filter (`ki_fp_filters`) | `SOT?666*` | `SOT?23*` |
| Description | "Very low capacitance ESD protection diode, 2 data-line, SOT-666" | "... SOT-23-6" |

The pins are the same, so the difference is not electrical and the model comparison cannot see it.
The embedded copy carries the parent's fields, which is what copperhead's flattening of an
`extends` symbol produces (third-party behaviour, not changed here).

**Trap for footprint assignment in a later PCB output:** a footprint taken from this page's
symbol fields for U2 is SOT-666, and its filter is SOT-666, while the installed part is
SOT-23-6. Take U2's footprint from the part, not from the embedded symbol.

## The repair scripts' path to `draughting/pages/`: fixed here, still wrong in the pedal's copies

Found by the loopback plan's final whole-branch review (Minor 4), confirmed by this writer.
`repair/codec_5v/layout.py` and `repair/loopback/layout.py` put
`Path(__file__).resolve().parents[4] / "draughting" / "pages"` on `sys.path`. From
`drafted/h7-platform/h7-carrier/repair/<block>/layout.py`, `parents[4]` is `drafted/`, so the
inserted directory, `drafted/draughting/pages`, does not exist. The import of `page` worked only
because every caller (`draughting/pages/place.py`, or the block's `02-wire.py`, whose
`HERE.parents[4]` does reach the repository root) had already put the right directory on the path;
a standalone import of either `layout.py` failed. A path that works only through its caller's is a
silent success. **Both now use `parents[5]`**, the repository root. Checked: each imports on its own
from an unrelated working directory, and `repair/replay.sh` run into a new empty directory reached
every sha256 after the change (no layout value changed, so no page moved).

**The pedal's copies carry the same defect and are not changed here**, since no pedal file is in
this plan's scope. Every one of the pedal's `layout.py` files under
`drafted/h7-platform/h7-pedal/repair/` uses `parents[4]`: `adc_drv`, `codec`, `codec_sup`, `entry`,
`expr_ref`, `fsw_led`, `in_fe`, `jacks_byp`, `ldo_vmid`, `midi_i2c`, `modsw`, `out`, `pf`, `prail`,
`sai_iso` and `usb` (16 files). The fix for each is the same one-character change, followed by the
pedal's own `repair/replay.sh` into a new empty directory to confirm every sha256.
