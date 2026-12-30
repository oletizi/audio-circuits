# h7-seed-bench: the Seed through-hole bench board, drawn one page per block

The circuit: `circuits/h7-seed-bench/board.ts` (`h7SeedBench()`, `DESIGNATORS`, `PIN_NUMBERS`, `PAGE_GROUPS`,
`PAGE_NOTES`, `drawingPages()`, `PROJECT_SYMBOL_LIBRARIES`), seven `include()`d blocks (thirteen until the owner's G343). Model-authoritative
(`TOOLING.md` step 0): every page is derived from the model. The board is `boards/h7-seed-bench/perfboard.json`, kind
`pcb`; its `sch` is the root, `h7-seed-bench.kicad_sch`, and its `netlist` the root's export,
`tests/fixtures/h7-seed-bench.net`. h7 Seed bench plan, Task 5.

The bench is the lab-test fork of the h7 Seed prototype (the box version, `drafted/h7-seed-prototype/h7-seed-prototype/`,
whose `RECORD.md` is the worked example this record follows). Its panel parts are off the board and wired to junction pad
groups J22-J37, and it carries twenty-three test pads TP1-TP23 (thirty, TP1-TP30, until G343; `docs/h7-seed-bench/decisions.md`,
CR-BENCH-JUNCTION-IDS, CR-BENCH-TEST-POINTS, CR-BENCH-G343).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's
ports drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of that root is the evidence of
how the pages connect (`integration/circuits/drafted-kicad-round-trip.test.ts`, the `h7-seed-bench` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-bench/h7-seed-bench`). Each block page is checked against its own
block of the model by `sh draughting/pages/verify.sh drafted/h7-seed-bench/h7-seed-bench <block> <sheet>` (all seven:
`sh repair/tools/verify-all.sh <out-dir>`). The board's tables for those tools are in `repair/tools/`:
`pwr-flag-homes.ts` (four nets flagged on the root; six until G343),
`cross-page-drivers.ts` (one entry; eight until G343), `erc-allowances.ts` (none) and `title_block.py`, each copied from
the box version's.

**Every page here carried the owner's verdict, 2026-12-08, verbatim: *"schematics approved"*,** read as covering all
fourteen sheets shown, bound to their sha256s. **Since G343 (below) power, bypass, panel and io still carry it, at the
sha256s below (unchanged bytes); the root, seed, audio_in and audio_out were redrawn and carry the owner's verdict of
2026-12-11, *"yes"* on each (`docs/schematic/verdicts.md`, the h7-seed-bench entry, "After G343"), and the six
codec-path pages are gone.** A page's status changes only when the owner records a verdict on its
sha256 (`EVALUATING-DRAWINGS.md` §5); `docs/schematic/verdicts.md` (the h7-seed-bench entry) is the authority for it. A
change to any sheet's bytes leaves that sheet without a verdict until the owner gives a new one.

**The relay's names, 2026-12-14 (owner decision G351, `docs/known-gaps.md`), and the one change since.** K1 and K2's
symbol is `h7-platform:G6K-2` and their footprint `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`: KiCad 10.0.5's `Relay:G6K-2`
and `Relay_THT:Relay_DPDT_Omron_G6K-2P-Y`, copied into the h7-platform libraries because later KiCad libraries renamed
the one and renumbered the other's pads. The owner lifted plan 2's freeze on this board for that change alone. The new
bypass draft (`8f717eb6...`) and page (`cd529458...`) each equal the recorded ones (`adcd1309...`, `ff2ea0db...`) with
the old names put back and the relay's embedded library symbol moved back to where copperhead's case-ignoring order put
the old name; checked by sha256, and every op-list is byte-identical. The `fp-lib-table` gained the `h7_platform` row
(`repair/tools/fp-lib-table.sh`). The board's two relay footprints (the `(footprint ...)` header lines of
`h7-seed-bench.kicad_pcb`) carry the new name, and `make pcb-model-partition` then rewrote `model-partition.json` with
exactly the two `footprint` values changed. `bypass.svg` and `renders/bypass.png` were rendered by KiCad 10.0.9; the
other pages' renders are 10.0.5's, of unchanged bytes.

## G343: the board codec's path taken off the board (h7 Seed bench plan, Task 10)

The owner's decision G343 (`docs/known-gaps.md`, 2026-12-11) leaves the board codec's path off the bench board. Recorded in
`docs/h7-seed-bench/decisions.md` CR-BENCH-G343, with the controller's rulings R37a-R37k. What it did to the pages:

- **Six pages left the project**: codec, codec_sup, sai_iso, adc_drv, supply and diff, each with its `.svg`, its
  `renders/<page>.png` and its `repair/<page>/`. Each carried the 2026-12-08 verdict; deleting a page is not a new drawing,
  but the owner is told the set shrank, with the new root.
- **The root is redrawn** by the same fixed rule (`assemble-root.ts`), with seven sheet symbols, and four root-held
  PWR_FLAGs (GND, VIN_9V, VREF_A, V_MIDI) where it had six. VIN_9V now reaches the power sheet alone, whose slot GND's
  flag took under rule 2 of `draughting/pages/root-flags.ts`; that rule now seats a net with fewer candidate edges first
  (VIN_9V on the power sheet's slot, GND on the seed sheet's), which leaves every other board's root flags unchanged
  (checked: the module, pedal, carrier and box version regenerate byte-identical op-lists).
- **Three block pages change** because five of their ports no longer cross a block boundary and were pruned (ruling R37e,
  `circuits/h7-seed-bench/uncrossed-ports.ts`): seed (3V3_D), audio_in (CODEC_IN_L, CODEC_IN_R) and audio_out
  (CODEC_OUT_L, CODEC_OUT_R). Each such net is now its page's own, drawn as wire with no label:
  - audio_in, audio_out: each selector's pin 3 runs to its bias resistor and ends there (R15, R24; R32, R40); the run on to a
    label is gone.
  - seed: J2.18's stub runs west to TP14's column and turns up into TP14; the run on to a label is gone.
  The make-draw drafts and intents of every remaining page are byte-identical to the ones recorded before G343; only the
  repair differs.
- **VIN_9V keeps its port** (a departure from R37e, `circuits/h7-seed-bench/board.ts` KEPT_UNCROSSED_PORTS): pruned, its
  PWR_FLAG had to move onto the power page's own unlabelled net, and KiCad 10.0.5's DRC schematic parity then named that
  net after the flag ("unconnected-(#PWR01-Pad1)") where the netlist export the board is populated from names it
  Net-(D2-K), failing parity on all six of its pads. Kept, the power page is byte-identical to the approved one.
- power, bypass, panel and io are unchanged, byte for byte, and keep their verdict.

**Each changed sheet's previous owner verdict did not carry over.** The owner was shown the root, seed, audio_in and
audio_out one page per message on 2026-12-11 and answered *"yes"* to each; the verdict is recorded in
`docs/schematic/verdicts.md` (the h7-seed-bench entry, "After G343") against the sha256s in the table below.

The pages' `.kicad_pro` from `kicad-pro.ts` is unchanged (`b114d7ad...`). The committed `.kicad_pro` with the board's settings
is regenerated (`63d5fe4a...`): its Power patterns lose `/3V3_D`, `/5V_A`, `/5V_A_CODEC` and `/3V3_CODEC`
(`circuits/h7-seed-bench/layout/net-classes.ts`). The board's netlist `tests/fixtures/h7-seed-bench.net` is regenerated
(`make -C boards/h7-seed-bench netlist-agrees`).

## Sheets

| sheet | role | sha256 | status |
| --- | --- | --- | --- |
| `h7-seed-bench.kicad_sch` | root | `96bed0c8a80afd7679784ca6d26b0c3b33ca0d68ebf1d50d4b42b6a160d14934` | drawn after G343; approved 2026-12-11 (*"yes"*) (the 2026-12-08 sha256 was `51e9023df2180a5f...`) |
| `power.kicad_sch` | block power | `5e14eb3498f4e8df948c5178887f400978590dedba80df3d523c59b5e6d2b0a3` | approved 2026-12-08 (*"schematics approved"*); unchanged by G343 |
| `seed.kicad_sch` | block seed | `b11ef0787ae1cb1f8a74439c2112a809a7c4c103436bb25467f756218bcc36d0` | drawn after G343; approved 2026-12-11 (*"yes"*) (the 2026-12-08 sha256 was `95b74408f80253b3...`) |
| `bypass.kicad_sch` | block bypass | `cd5294586397ca1d497b3980629c38b6bd1987c7ae3f4af98eab4acad6994a64` | relay rename (2026-12-14, G351) approved 2026-12-15, *"all sheets approved"* (`docs/schematic/verdicts.md`); approved 2026-12-08 (*"schematics approved"*) on `ff2ea0db...` |
| `audio_in.kicad_sch` | block audio_in | `719ad34828050959fd102ff5dcb9254230d5c9a5d905541e45de17d0ceb101fb` | drawn after G343; approved 2026-12-11 (*"yes"*) (the 2026-12-08 sha256 was `50bbf04eb309d4a8...`) |
| `audio_out.kicad_sch` | block audio_out | `389e7a42c6127bc4277bf13dfd6b74e9692643f6c10d9248e340509fadf0683a` | drawn after G343; approved 2026-12-11 (*"yes"*) (the 2026-12-08 sha256 was `fd1c0753084fba2e...`) |
| `panel.kicad_sch` | block panel | `f52ee74bf6f905b6044253c580642c175e1af0924c276bac9e40773e802e828b` | approved 2026-12-08 (*"schematics approved"*) |
| `io.kicad_sch` | block io | `fca26b4e9478a64946b4dcfdf41edabb931c1deaddba9ac8646f6e0c5830f8d0` | approved 2026-12-08 (*"schematics approved"*) |

The root's blank text, `assemble-root.ts blank h7-seed-bench`, is sha256
`78afd36225d2776f8ed638552b1a74ed89ecfd0b4f802d149da37e456b4c59ac`. The pages' `.kicad_pro`, `kicad-pro.ts`'s output
for `h7-seed-bench` (sha256 `b114d7ad32fc7e41be5eeda3fd7c8ae07e81335dbc094f587dbe4aa7a9de300a`, no ERC exclusion), is the
project file the owner's verdict cites; it is not a sheet, and it is no longer the committed file: the committed
`h7-seed-bench.kicad_pro` is that file with the board's settings added (sha256 `974f3f02...65eb8ec`, below). `sym-lib-table` names both project symbol libraries in place (`h7-platform` and `h7_seed_bench`;
design change C4, which the bench's Task 5 generalised to several libraries), and `fp-lib-table` the junctions'
footprint library `h7_seed_bench`, which the pages' Footprint fields resolve through.

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT: the `.kicad_pro` is now sha256
`974f3f0265465dc85bbfb16284c443600c785caa9133c4d14353f095f60eb8ec`** (plan Task 7). The 2026-12-08 verdict in
`docs/schematic/verdicts.md` cites the pages' project file, `b114d7ad...`, above, and is not edited; it says nothing about
this change, as the box version's re-approval said nothing about its own (its entry's "Not covered: the project file"). The
board now lives beside the pages as `h7-seed-bench.kicad_pcb` (KiCad allows one board per project), so the project file gained
the board's settings: `board.design_settings` (the fab standard's rules and rule severities, `tools/pcb/fab-standard.ts`) and
`net_settings` (the Default and Power net classes, and the Power class's 16 patterns: the netlist names of the bench's
`POWER_NETS`, `circuits/h7-seed-bench/layout/net-classes.ts`). Its `erc` and `meta` blocks are unchanged, and no sheet's
bytes changed (all fourteen sha256s above, measured before and after `make pcb-update`). It is written by
`repair/tools/board-settings.ts` from `kicad-pro.ts`'s output, and `repair/replay.sh` now reaches both: `b114d7ad...` after
`kicad-pro.ts`, then this one. The result is byte-identical to the box version's project file but for its `filename`.

**The change reaches the pages' own netlist export**, as it did on the box version: with the Power patterns in the project,
`kicad-cli sch export netlist` writes `(class "Power,Default")` on those 16 nets in place of `(class "Default")` and lists 2
multi-unit symbols' tstamps in another order, so the board's committed netlist `tests/fixtures/h7-seed-bench.net` changed with
it (`make -C boards/h7-seed-bench netlist-agrees`; components, nodes and net names unchanged). If the owner rejects the board
settings, the fixture reverts with them.

**The board files beside the pages are the PCB's, not the drawing's** (plan Task 7): `h7-seed-bench.kicad_pcb`,
`pcb-board.json`, `Makefile` and `model-partition.json`. The board was populated by `make pcb-update` from these pages' netlist,
on an empty board whose bytes are `tests/fixtures/pcb/pt2399-core-empty/pt2399-core.kicad_pcb` (sha256
`493c8ffff6512d05c3c2ea1232ed542e45b8e9886e6d4a1401962374d766365b`, KiCad 10's empty board: layers and setup, no board-specific
content; its provenance is pinned by `tests/pcb/empty-board-fixture.test.ts`): 319 components, 821 nodes, 319 footprints, 824
netted pads. Then `make pcb-model-partition` wrote `model-partition.json`, and `make pcb-model-check` reports no finding.
Then (plan Task 8) `make pcb-geometry` wrote the fixed geometry from `circuits/h7-seed-bench/layout/board-geometry.ts`'s
`BOARD_GEOMETRY_SOURCE.bench`: the rectangular outline at `OUTLINE_SIZE` (provisional, the size search's lower bound, until Task 10
sets it), J1 and J2 locked at the Seed's pose (CR-BENCH-SEED-POSE), the board-only mounting holes MH1-MH4 (CR-BENCH-MOUNTING) each
with its 7.0 mm washer keep-out (G312; eight rule areas, a copper half and a bottom-footprint half per hole), and every other part
parked below the board for the engine. A second run writes the same bytes. To re-populate, put the empty board back
first (`make pcb-update` refuses a board that holds footprints):

    cp tests/fixtures/pcb/pt2399-core-empty/pt2399-core.kicad_pcb drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb
    make -C drafted/h7-seed-bench/h7-seed-bench pcb-update
    make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry

**After G343 (plan Task 10) the board was repopulated the same way** from the redrawn pages' netlist (229 components,
587 nodes, 229 footprints, 590 netted pads), `make pcb-model-partition` rewrote `model-partition.json`, `make pcb-model-check`
reports no finding, and `make pcb-geometry` wrote the geometry at `OUTLINE_SIZE`, still 140 x 108 (the intent's first fit,
137.3; `docs/h7-seed-bench/decisions.md` CR-BENCH-G343).

**The pages carry the model's footprints from the start.** Each block's last repair step writes `part.footprint` into
the Footprint field of every placed symbol (`repair/tools/write-footprints.ts`, the box version's step 5 less its two
Value writes), so the board can be populated from these pages (plan Task 7) without a second pass over approved bytes.

Each `<page>.svg` beside a sheet is `kicad-cli sch export svg`'s render of that sheet's committed bytes, and each
`renders/<page>.png` is that SVG rasterised by `magick` at 600 dpi, 6600 x 5100 px (`repair/tools/render-all.sh`).

## Where each page came from

| page | intent against the box version's | repair |
| --- | --- | --- |
| codec, sai_iso | the same intent; make draw writes the box version's draft byte for byte | the box version's `layout.py` and `02-wire.py`, copied unchanged but for the title. The committed page differs from the box version's committed page in the title, the date and nothing else (4 lines of `diff`) |
| seed, audio_in, audio_out, codec_sup, adc_drv, supply, diff | the box version's parts plus the block's test pads | the box version's scripts, copied, each test pad added on a branch from the net it probes |
| power | J22 (the 9V junction) for the DC jack, and thirteen test pads | the box version's scripts, copied; J22 mirrored left to right in the jack's place, eight rail pads, TP9 on VMID_PROTO, four ground loops under the GND row |
| bypass | J23-J26 (the audio junctions) for the four jacks | the relays, suppressors and driver as the box version places them; the four junction ends rearranged (below) |
| panel | J27-J34 for the pots, buttons and footswitch headers | a new arrangement (below); the LED drivers as the box version places them |
| io | J35-J37 for the expression and MIDI jacks | the box version's scripts, copied; J36 and J37 in the MIDI jacks' places with the same pin points, J35 in the expression jack's with the ring-normal run moved under it |

**bypass.** J24 (IN R: T, S, TN) is turned 270, its pads facing up, because its pad order puts S between the two tip
nets: S rises outside them to a GND row over the jacks, T rises to K1's COM 6 row, TN rises and runs west to the
IN_TIP_L vertical, which runs down past J24 and east into K1's COM 3 from below. J23 (IN L) is turned 90 under it.

**panel.** The six position junctions stand side by side, each turned 270 (pads up: BTN, VREF, NODE, GND from the
west). VREF rises to a VREF_A row across the top, NODE to the position's node row (R_PU up to a 3V3_PU row, R_POS east
to POSn's label, C_POS down to the GND row), BTN and GND turn out west and east and drop to the GND row. The 3V3_PU row
crosses each position's VREF riser: six true crossings on this page, one per position.

## The verification set, before (the make-draw draft) and after (the committed page)

Measured with `repair/tools/measure-draft.sh` (before) and `draughting/pages/verify.sh` (after). "ERC alone" is
`kicad-cli sch erc --severity-all` on the sheet by itself, where every hierarchical label reports a missing parent;
"ERC one-block root" is the block under a root holding it alone, with the stand-ins of `cross-page-drivers.ts`. Netlist
vs model is `block-netcompare.ts`'s four lists (component identity, net membership, pin identity, values). Parenthesis
depth is 0 on every draft and every page. Symbol and pin counts are unchanged by every repair. No figure here is a
judgement of a page.

| page | stage | netlist vs model (comp/net/pin/value) | ERC alone (err, warn) | ERC one-block root | true crossings | T-meetings (no dot) | orphan dots / junctions | labels on nets | wires / length mm | symbols / pins | wire strokes | fits US Letter | sha256 (first 16) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| power | before | 0/0/0/0 | 2, 0 | - | 1 | 6 (6) | 0 / 11 | 30 on 14 | 119 / 687.07 | 37 / 65 | 5 | no | `4a58fc3493222083` |
| power | after | 0/0/0/0 | 11, 9 | 0, 0 | 0 | 0 (0) | 0 / 46 | 9 on 9 | 112 / 1300.48 | 37 / 65 | 5 | yes | `5e14eb3498f4e8df` |
| seed | before | 0/0/0/0 | 36, 0 | - | 0 | 0 (0) | 0 / 0 | 4 on 3 | 8 / 26.67 | 4 / 42 | 1 | yes | `4a21723cda42b518` |
| seed | after | 0/0/0/0 | 39, 36 | 0, 0 | 0 | 0 (0) | 0 / 3 | 39 on 39 | 48 / 415.29 | 4 / 42 | 1 | yes | `95b74408f80253b3` |
| bypass | before | 0/0/0/0 | 5, 0 | - | 1 | 1 (1) | 0 / 1 | 27 on 12 | 47 / 259.08 | 13 / 40 | 6 | yes | `adcd1309e3c9f862` |
| bypass | after | 0/0/0/0 | 7, 15 | 0, 0 | 0 | 0 (0) | 0 / 13 | 7 on 7 | 57 / 1177.29 | 13 / 40 | 6 | yes | `ff2ea0db53beabca` |
| audio_in | before | 0/0/0/0 | 4, 0 | - | 3 | 0 (0) | 0 / 17 | 53 on 25 | 163 / 1167.13 | 46 / 96 | 6 | no | `05c75e5d81bf2a18` |
| audio_in | after | 0/0/0/0 | 11, 8 | 0, 0 | 3 | 0 (0) | 0 / 51 | 9 on 9 | 149 / 1973.58 | 46 / 96 | 6 | yes | `50bbf04eb309d4a8` |
| audio_out | before | 0/0/0/0 | 2, 0 | - | 1 | 1 (1) | 0 / 15 | 59 on 26 | 150 / 863.60 | 45 / 94 | 8 | no | `def20cad90f7d69a` |
| audio_out | after | 0/0/0/0 | 11, 6 | 0, 0 | 5 | 0 (0) | 0 / 51 | 9 on 9 | 145 / 2509.52 | 45 / 94 | 8 | yes | `fd1c0753084fba2e` |
| codec | before | 0/0/0/0 | 19, 0 | - | 10 | 0 (0) | 0 / 11 | 15 on 11 | 74 / 1338.58 | 13 / 52 | 2 | no | `9c71ebe3d7e0f0e0` |
| codec | after | 0/0/0/0 | 23, 12 | 0, 0 | 4 | 0 (0) | 0 / 21 | 15 on 15 | 72 / 1115.06 | 13 / 52 | 2 | yes | `23b521877f5996ab` |
| codec_sup | before | 0/0/0/0 | 3, 0 | - | 0 | 0 (0) | 0 / 5 | 17 on 4 | 44 / 245.11 | 12 / 30 | 1 | yes | `0b5ae49f8b24b522` |
| codec_sup | after | 0/0/0/0 | 7, 4 | 0, 0 | 0 | 0 (0) | 0 / 24 | 5 on 5 | 48 / 604.52 | 12 / 30 | 1 | yes | `c125a9faf3fd4d2c` |
| sai_iso | before | 0/0/0/0 | 7, 0 | - | 0 | 0 (0) | 0 / 0 | 16 on 10 | 39 / 191.77 | 14 / 31 | 3 | yes | `fbae0fd1b4522b6a` |
| sai_iso | after | 0/0/0/0 | 14, 9 | 0, 0 | 0 | 0 (0) | 0 / 13 | 11 on 11 | 36 / 675.64 | 14 / 31 | 3 | yes | `73b6f59f3185ef09` |
| adc_drv | before | 0/0/0/0 | 4, 0 | - | 0 | 0 (0) | 0 / 10 | 25 on 12 | 79 / 577.85 | 25 / 50 | 3 | yes | `d1ab73ae00926e03` |
| adc_drv | after | 0/0/0/0 | 8, 5 | 0, 0 | 0 | 0 (0) | 0 / 28 | 6 on 6 | 78 / 1295.40 | 25 / 50 | 3 | yes | `5b17a0a4d8f74921` |
| supply | before | 0/0/0/0 | 2, 0 | - | 6 | 0 (0) | 0 / 8 | 7 on 6 | 44 / 499.11 | 10 / 25 | 3 | yes | `f67d3da9e18b575b` |
| supply | after | 0/0/0/0 | 6, 1 | 0, 0 | 1 | 0 (0) | 0 / 13 | 4 on 4 | 40 / 435.61 | 10 / 25 | 3 | yes | `941d0129bdcbd209` |
| diff | before | 0/0/0/0 | 6, 0 | - | 0 | 2 (2) | 0 / 10 | 17 on 13 | 79 / 527.05 | 23 / 46 | 3 | yes | `7863c707c3252ecc` |
| diff | after | 0/0/0/0 | 11, 7 | 0, 0 | 0 | 0 (0) | 0 / 21 | 9 on 9 | 62 / 756.92 | 23 / 46 | 3 | yes | `4c45f29586114e9d` |
| panel | before | 0/0/0/0 | 4, 0 | - | 15 | 0 (0) | 0 / 16 | 67 on 30 | 158 / 1083.31 | 48 / 110 | 9 | no | `34c2d7cab4141687` |
| panel | after | 0/0/0/0 | 14, 20 | 0, 0 | 6 | 0 (0) | 0 / 56 | 14 on 14 | 172 / 2216.15 | 48 / 110 | 9 | yes | `f52ee74bf6f905b6` |
| io | before | 0/0/0/0 | 13, 0 | - | 5 | 8 (8) | 0 / 20 | 64 on 30 | 203 / 1836.42 | 52 / 140 | 5 | no | `e05a72befc2127f8` |
| io | after | 0/0/0/0 | 21, 22 | 0, 0 | 3 | 0 (0) | 0 / 65 | 18 on 18 | 189 / 2663.19 | 52 / 140 | 5 | yes | `fca26b4e9478a649` |

Every committed page has one label per port and no duplicate on-page label (labels equal nets in every "after" row).

**The root** (`verify-root.sh` exits 0): the root's export against the whole model, 0/0/0/0; six PWR_FLAGs, one on
each flagged net at its declared home; every one of the eight cross-page drivers on its net; ERC 0 errors on the root
and on every sheet, the root sheet 30 warnings (28 `lib_symbol_mismatch`, 2 `isolated_pin_label`), every block sheet 0;
every sheet symbol on the paper; 0 true crossings, 155 wires.

**After G343** (`draughting/pages/verify.sh` through `repair/tools/verify-all.sh`, and `verify-root.sh`), the changed pages,
committed bytes; no figure here is a judgement of a page:

| page | netlist vs model | ERC alone (err, warn) | ERC one-block root, the block's sheet | true crossings | T-meetings (no dot) | orphan dots / junctions | labels on nets | wires / length mm | symbols | fits US Letter | sha256 (first 16) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed | 0/0/0/0 | 38, 36 | 0, 0 | 0 | 0 (0) | 0 / 2 | 38 on 38 | 47 / 410.21 | 4 | yes | `b11ef0787ae1cb1f` |
| audio_in | 0/0/0/0 | 9, 8 | 0, 0 | 3 | 0 (0) | 0 / 49 | 7 on 7 | 147 / 1955.80 | 46 | yes | `719ad34828050959` |
| audio_out | 0/0/0/0 | 9, 6 | 0, 0 | 3 | 0 (0) | 0 / 49 | 7 on 7 | 143 / 2473.96 | 45 | yes | `389e7a42c6127bc4` |

The root after G343: the root's export against the whole model, 0/0/0/0; four root PWR_FLAGs (#FLG01-#FLG04), one on each
flagged net at its declared home; the one
cross-page driver (VA_PROTO, U2.3) on its net; ERC 0 errors on the root and on every sheet, the root sheet 37 warnings (27
`lib_symbol_mismatch`, 10 `isolated_pin_label`: USB_EN_N and the four SAI nets, each a label and a hierarchical label on a
one-pin net), every block sheet 0; 0 true crossings. `verify-root.sh` exits 1 on one check, `kicad-pro`: the committed
`.kicad_pro` carries the board's settings since plan Task 7 (above), so it differs from `kicad-pro.ts`'s regeneration. That
check failed the same way before G343; it is not a change here.

## Replay

`repair/REPLAY.md` says how the committed bytes are made from a fresh `make draw`, and `repair/replay.sh` reaches every
sha256 above.
