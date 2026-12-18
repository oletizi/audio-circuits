# SoundSketch

A Daisy Seed guitar pedal (neural amp models, reverbs, loopers) designed by
Keith Bloemer, published as open-source hardware and software at
<https://github.com/GuitarML/SoundSketch> under the MIT license. Its hardware
derives from bkshepherd's DaisySeedProjects 125B pedal.

**It is not our design and none of it is committed here.** We work from a fork,
<https://github.com/oletizi/SoundSketch>, pinned in `soundsketch.pin`. Changes
are made as commits on the fork, where they can be offered upstream as pull
requests. `make soundsketch` checks the pinned commit out into
`.tools/soundsketch` (gitignored), with `origin` the fork and `upstream`
GuitarML's repository.

**Why we have it:** to find out whether it can be manufactured and assembled
by PCBWay. It sits alongside our own digital pedal platform (`circuits/h7-*`),
not instead of it.

## What was checked at the pinned commit

Commit `93bffa7`, checked 2026-12-17 with KiCad 10.0.9. **These were one-off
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

## Open before ordering assembled boards

These are defects in upstream's order files, not in the design. Each is a
candidate fix on the fork and a pull request upstream.

1. **Rotation.** Upstream's README warns that some parts must be rotated by
   hand in the manufacturer's online preview, because KiCad's placement data
   uses a different orientation convention. The parts to check are U1-U7,
   D1-D4, Q1, K1 and K2. Nothing here measures this yet.
2. **SW1-SW3 are in the placement file but not the BOM.** They are toggles
   that are soldered by hand. Remove them from the placement file or mark them
   do-not-place.
3. **BOM line 15 marks U7 (MCP6002T-I/SN) as `thru-hole`.** It is SOIC-8,
   which is SMD.
4. **The BOM's title row is still PCBWay's template placeholder**
   (`xxxx xxxx xxxxx xxPCS BOM`), and the quantity needs filling in.

The following are hand-built and not part of an assembly order, as
`build-notes.txt` describes: the pots, footswitches, LEDs, toggles, power jack,
the Daisy Seed, and the enclosure. Board thickness and copper weight are
choices on PCBWay's order form, and I have not checked them against anything.
