# SoundSketch

A Daisy Seed guitar pedal (neural amp models, reverbs, loopers) designed by
Keith Bloemer, published as open-source hardware and software at
<https://github.com/GuitarML/SoundSketch> under the MIT license. Its hardware
derives from bkshepherd's DaisySeedProjects 125B pedal.

**It is not our design and none of it is committed here.** We work from a fork,
<https://github.com/oletizi/SoundSketch>. `soundsketch.pin` names the fork
branch we work on, `audio-circuits`. `make soundsketch` clones the fork into
`.tools/soundsketch` (gitignored) and leaves it on that branch, fast-forwarded
to the fork. `origin` is the fork, over SSH, and `upstream` is GuitarML's
repository.

**Changing the fork:** edit in `.tools/soundsketch`, then commit and push.
`audio-circuits` is our integration branch, and the pin does not move when it
does. To offer a change upstream, cut a topic branch for it and open the pull
request from that branch. `make soundsketch` never discards work: it refuses
a checkout with uncommitted changes or a branch that has diverged from the
fork's. When the local branch is ahead it leaves it alone and says how many
commits are unpushed.

**The cost of pinning a branch rather than a commit:** an order builds from
whatever `audio-circuits` holds at the time. `make soundsketch` prints the
commit it ended on, and that commit is the record of what was ordered.

**Why we have it:** to find out whether it can be manufactured and assembled
by PCBWay. It sits alongside our own digital pedal platform (`circuits/h7-*`),
not instead of it.

## What was checked at upstream's commit

Upstream commit `93bffa7`, checked 2026-12-17 with KiCad 10.0.9. **These were one-off
checks run from a scratch directory. No tool here re-runs them yet**, so treat
them as true for that commit only. The PCBWay-package target that comes next
should re-derive them on every run, at which point this section should be cut
down to a pointer to that target.

Upstream ships `hardware/pcbway/`, which holds gerbers and drill files, a BOM
spreadsheet in PCBWay's template, and a top-side placement file. The board is
4 layers, 60 x 95 mm with a top tab. The KiCad source is in `hardware/pcb/`.

- **The PCBWay gerbers match the KiCad source.** I compared them with a fresh
  `kicad-cli` export of `Soundsketch.kicad_pcb`. Board outline: identical
  coordinates. Pads: all 316 F_Cu flashes identical, as are the 258 F_Mask,
  101 B_Mask and 157 F_Paste flashes. Tracks: all 330 F_Cu and 120 B_Cu
  segments identical, with zone fills excluded. Drills: all holes identical
  (tools 0.4/1.0/1.4/1.5 mm). The 9 slots are identical but encoded
  differently (`G00/M15` routing in the PCBWay file, `G85` in the JLCPCB
  one). The upstream PCBWay zip was made with KiCad 7.0.5, so zone-fill and
  silkscreen output differ from a KiCad 10 export in their bytes; I did not
  compare that geometry.
- **The PCBWay and JLCPCB gerbers have the same copper, outline, mask and
  paste**, byte for byte once headers are ignored.
- **DRC found 0 errors and 0 schematic-parity issues.** It reports 1
  unconnected item: J9's two sleeve lugs, which are on a net the schematic
  leaves unconnected. It also reports 101 warnings. 54 are
  `lib_footprint_mismatch` and 13 are `lib_footprint_issues`: the libraries
  named in the board (`GuitarPedal125B`, `NMJ6HCD2`, ...) are not installed
  here, and the board embeds its footprints anyway. The other 34 are
  silkscreen (28 silk over copper, 6 silk overlap).
- **The BOM, the placement file and the schematic agree.** Every BOM
  designator exists in the schematic with a matching value. Every placement
  row matches a fresh `kicad-cli pcb export pos` in position and rotation
  (within 0.01).

## Fixed on the fork

Two commits on `93bffa7`, on both `audio-circuits` and the topic branch
`fix/pcbway-order-files` (which is what a pull request upstream would come
from). Neither has been offered upstream yet.

**`84f7703`: `hardware/pcbway/` order files**, brought in line with what
`hardware/jlcpcb/` already had.

- SW1-SW3 removed from the placement file. The toggles are soldered by hand
  and have no BOM line.
- BOM line 15: U7 (MCP6002T-I/SN) changed from `thru-hole` to `SMD`. The part
  is SOIC-8.
- BOM title row: PCBWay's template placeholder replaced with the board name.

Checked by comparing every zip entry of the workbook against `93bffa7`. Only
`sheet1.xml` and `sharedStrings.xml` differ, and exactly those two cells
changed. **The workbook has not been opened in a spreadsheet application or
PCBWay's BOM upload since the edit.**

**`55d02e6`: part numbers and exclusions on the board itself, for the PCBWay
KiCad plug-in.** The plug-in builds its BOM and placement file from the
board's footprints, never from the spreadsheet. Before this commit no
footprint carried a part number, and every hand-soldered part was listed for
assembly.

- Hidden `MPN` and `Manufacturer` fields on the 61 assembled parts, on both
  the schematic symbols and the board footprints, copied from the PCBWay BOM
  spreadsheet. They are on the symbols too so that Update PCB from Schematic
  keeps them.
- The hand-built parts are marked out of the BOM and the placement file:
  SW1-SW3, POT1-POT6, FS1-FS2, LED1-LED2, Pwr_9v1 and Pwr_Gnd1. On the
  schematic that is `in_bom no`; on the board it is `exclude_from_bom` plus
  `exclude_from_pos_files`. **Cost: the schematic's own BOM export no longer
  lists the pots and toggles,** so a hand-builder's shopping list has to come
  from `build-notes.txt` or the board.
- Made by `scripts/annotate-mpn.py` (with `scripts/xlsx-rows.py`) as text
  edits, so the files stay in KiCad 9 format and are not re-saved by KiCad 10.

Checks:
- Undoing exactly the intended edits reproduces the original files byte for
  byte.
- The plug-in's own `process.py` (v1.0.5), run headlessly on the board,
  gives 61 placements and BOM rows whose part numbers match the spreadsheet,
  with no hand-built part included. It has 27 rows, not 23, because the four
  jacks have different Value text.
- DRC, schematic parity and ERC results are identical before and after. That
  is 101 DRC warnings, 1 unconnected pad, and 4 parity warnings that exist
  upstream (the jacks' Description field), plus 180 ERC warnings and 0 errors.

## Ordering with the PCBWay KiCad plug-in

The plug-in is "PCBWay Plug-in for KiCad" v1.0.5
(`com.github.pcbway.PCBWay-Plug-in-for-Kicad`, MIT), from KiCad's official
package repository; its checksum matched the index. On this machine it was
installed by hand into `~/.local/share/kicad/10.0/scripting/plugins/`, so it
works in pcbnew but the Plugin and Content Manager does not list it. **Its
toolbar button has not been seen working in the KiCad editor yet.**

1. `make soundsketch`, then open
   `.tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb` in KiCad.
2. Click the PCBWay button. It exports gerbers, drill files, an IPC netlist,
   the BOM and the placement file, uploads them, and opens PCBWay's order page.
3. On that page, choose quantity, thickness, copper weight and assembly. Then
   check rotation for U1-U7, D1-D4, Q1, K1 and K2 in the placement preview.
   Upstream warns that some need turning by hand.

**Do not save the board in KiCad 10** unless you mean to commit the format
upgrade. Saving dirties the checkout, and `make soundsketch` then refuses to
touch it.

**Record the commit `make soundsketch` prints** with the order. The branch
moves, and that commit is what was built.

## Buying parts for a self-build

`bom/` holds the parts lists for building from bare boards. There are two
per-pedal source lists with stock read from distributor pages: the Digi-Key
electronics and the mostly-Tayda hand-built parts. `bun tools/soundsketch/bom.ts
<pedals>` turns them into Digi-Key, Mouser and Tayda upload files under
`bom/order-<pedals>/`. `bom/README.md` lists what is open.

**Superseded:** the fork's `hardware/distributors/` (`audio-circuits` commit
`28f6fce`) is an earlier, unverified BOM for the same build. Several of its
parts are out of stock at Digi-Key. It should be reverted on the fork; until
then, ignore it.

## The enclosure and its drill template

`drill/` holds upstream's Tayda 125B drill template. Whether each of its holes
is right is answered by the 3D fit model, `make soundsketch-enclosure
PARTS=digikey` (`../cad.md`): its report, `enclosure/fit-report-digikey.md`,
opens with one row per template line (kept, changed or undecided) and the
questions only the owner can answer. `enclosure/README.md` says what else is
in that directory, and `drill/README.md` what the proposed template is.

## Still open

- **Rotation**, as above. Nothing here measures it.
- **The four jacks' SnapEDA fields go into the plug-in's BOM as extra
  columns,** including `Package` = `None`. These are upstream's fields and
  were left alone.

The following are hand-built and not part of an assembly order, as
`build-notes.txt` describes: the pots, footswitches, LEDs, toggles, power jack,
the Daisy Seed, and the enclosure.
