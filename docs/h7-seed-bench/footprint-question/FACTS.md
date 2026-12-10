# Five footprints on the h7 Seed bench board: the facts behind an owner question

The h7 Seed bench board plan, Task 10, controller ruling R30. This file holds facts and options for the owner to decide
on. It recommends nothing and decides nothing, and no option below has been applied.

## The drawings

- `overview.png` - where the five parts are on the committed board
- `j19.png` - J19, the USB-C socket
- `transistors-q1-q3-q4-q5.png` - Q1, Q3, Q4 and Q5, the four TO-92 transistors (one panel each)
- `u15.png` - U15, the 5 V regulator for the codec

All four are unreviewed. `make-renders.sh` remakes them from the committed board (it runs KiCad DRC, `dump-pads.py`
for the pad geometry, the KiCad copper export, and `render.py` for the marks and captions). The figures written on the
drawings are read from the DRC report, not typed in.

## What KiCad reports

`kicad-cli pcb drc --severity-all --format json` (KiCad 10.0.5) on
`drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb` as committed at `8f29012b` (unchanged through `cb1af90d`;
sha256 `d7dfa109cee96cb37263b564fffebdb5d96c8477ab05124d3bef2a327b587b68`): 100 violations and 499
unconnected items. The violations are 50 clearance, 32 annular width, 14 hole-to-hole (warning), 3 silkscreen-at-edge
(warning) and 1 courtyard overlap (C17 / MH3, not one of the five parts). Every clearance, annular and hole-to-hole
violation is between two pads of ONE part, or on one pad:

| part | clearance | annular | hole to hole | smallest gap | thinnest ring |
| --- | --- | --- | --- | --- | --- |
| J19 | 28 | 20 | 14 | 0.15 mm | 0.15 mm |
| Q1, Q3, Q4, Q5 (each) | 4 | 3 | 0 | 0.22 mm | 0.15 mm |
| U15 | 6 | 0 | 0 | 0.15 mm | (surface mount, no holes) |

KiCad reports every through-hole clearance pair twice (once per copper layer), so the 28 for J19 are 14 gaps and the 4
per transistor are 2 gaps. The dispatch for this task said the pad gaps were about 0.22 mm; that is true of the
transistors only. J19's and U15's gaps are 0.15 mm.

Where the board's figures come from: the 0.25 mm clearance is both net classes' `clearance` in
`h7-seed-bench.kicad_pro`; the 0.2 mm ring is that file's `min_via_annular_width` (it sets no other annular figure, and
DRC applies "min annular width 0.2000 mm" to these through-hole pads); hole to hole is its `min_hole_to_hole` 0.5 (DRC
prints 0.4995).

The geometry, read from the footprints on the board and agreeing with DRC's figures:

- **TO-92_Inline**: pads 1.05 x 1.5 mm, drill 0.75 mm, pitch 1.27 mm. Gap 1.27 - 1.05 = 0.22 mm; ring (1.05 - 0.75) / 2
  = 0.15 mm across the narrow side (0.375 mm along the long side).
- **USB4085**: 16 round pads 0.70 mm on 0.40 mm drills at 0.85 mm pitch, two rows 1.35 mm apart. Gap 0.85 - 0.70 =
  0.15 mm; ring 0.15 mm; hole edge to hole edge 0.85 - 0.40 = 0.45 mm. Four shield slots: pads 0.9 mm wide on 0.6 mm
  slots, ring 0.15 mm.
- **DGN0008D VSSOP**: eight pads 1.45 x 0.50 mm at 0.65 mm pitch: gap 0.15 mm. Exposed pad 2 x 2.94 mm.

On this committed board (before placement) Q1, Q3, Q4, Q5 and U15 are parked below the board outline, as are all
other parts except J19, the Seed sockets J1/J2 and the mounting holes. J19 is at its fixed place on the board edge
(G337).

## Part by part

### J19 - USB-C socket

- Footprint on the board: `Connector_USB:USB_C_Receptacle_GCT_USB4085`. MPN `USB4085-GF-A`
  (`circuits/h7-seed-bench/parts.ts`, `USB_C_THT`, ruling CR-SEED-USB-C). Data sheet: GCT drawing USB4085, revision B
  28/02/23, https://gct.co/files/drawings/usb4085.pdf (fetched for this task, sha256
  `39afb82c5104579e8c2db4f4e758825c48cab1c4b06d4c61c62056470ff09e9e`).
- Nets on the too-close pads: A1/A12/B1/B12 GND; A4/A9/B4/B9 `Net-(J19-VBUS-PadA4)`; A5 CC1; B5 CC2; A6/B7
  `Net-(J20-Pin_4)` and A7/B6 `Net-(J20-Pin_2)` (the USB data pair); A8/B8 SBU, unconnected. Every adjacent pair in each
  row is flagged, so the 0.15 mm gaps sit between GND and VBUS, VBUS and CC, CC and data, data and data, data and SBU.
  Shield slots: `Net-(J19-SHIELD)`.
- GCT's recommended PCB layout (sheet 2): 16x pad 0.65 mm on 16x hole 0.40 mm, pitch 0.85 mm, slots 0.60 mm with
  0.90 mm pads. That gives a ring of 0.125 mm and a gap of 0.20 mm: a THINNER ring than the KiCad footprint (0.15) and a
  wider gap (0.20 against 0.15). Hole to hole is 0.45 mm either way. Slot rings are 0.15 mm in both.
- **Arithmetic that holds for any footprint of this part with a 0.40 mm hole**: at 0.85 mm pitch, gap + 2 x ring =
  0.85 - 0.40 = 0.45 mm. The board's figures need 0.25 + 2 x 0.2 = 0.65; PCBWay's published figures (0.1 clearance,
  0.254 component ring) need 0.608; PCBWay's medium-difficulty ring (0.203) needs 0.506. None fits in 0.45. Only a
  smaller hole changes the sum, and this task did not establish what hole the contacts need.

Options:
- (i) Alternative footprint: none. The installed KiCad 10 libraries hold one footprint for this part,
  `Connector_USB:USB_C_Receptacle_GCT_USB4085` (`Connector_USB.pretty`; the other GCT USB-C footprints there are other
  parts). A different connector part would change the model (`parts.ts`), the io page (`io.kicad_sch`) and J19's fixed
  place (G337).
- (ii) DRC rule: see "The rule option" below. It is the only option found that changes J19's DRC result without
  changing the part.
- (iii) PCBWay: see below; 0.15 mm component rings are under both of PCBWay's published component-ring figures.

### Q1, Q3, Q4, Q5 - TO-92 transistors

- Footprint on the board: `Package_TO_SOT_THT:TO-92_Inline` (the `TO92` constant in `circuits/h7-seed-bench/parts.ts`,
  used by both `NFET_LOGIC` and `PFET_LOGIC`).
- Q1 TN0702N3-G, bypass relay switch: pin 1 GND, pin 2 `Net-(Q1-G)`, pin 3 `Net-(D3-A)`.
  Q3 TN0702N3-G, LED 1 switch: GND, `Net-(Q3-G)`, `Net-(D8-K)`.
  Q4 TN0702N3-G, LED 2 switch: GND, `Net-(Q4-G)`, `Net-(D9-K)`.
  Q5 LP0701N3-G, MIDI OUT switch: `/V_MIDI`, `Net-(Q5-G)`, `Net-(Q5-D)`.
  The 0.22 mm gaps are pin 1 to pin 2 and pin 2 to pin 3.
- Data sheets: Supertex DSFP-TN0702 C080813 (sha256 `aba2e101...c1e5935`), Microchip DS20005447A (sha256
  `3da64875...a1f16`), both fetched from the URLs in `circuits/h7-seed-bench/layout/sources.ts`. Neither gives a
  recommended land pattern. Both give the same TO-92 outline: straight leads, lead pitch e1 0.045-0.055 in
  (1.14-1.40 mm), lead width b 0.014-0.022 in (0.36-0.56 mm). So the data sheets neither allow nor forbid larger pads.

Option (i), alternative footprints in the installed library (`Package_TO_SOT_THT.pretty`), each checked by swapping it
onto a scratch copy of the committed board with the nets kept and running KiCad DRC with the board's own rules:

| footprint | pads, drill | pin spacing | gap | ring | DRC on the scratch copy |
| --- | --- | --- | --- | --- | --- |
| `TO-92_Inline` (now) | 1.05 x 1.5, 0.75 | 1.27 in line | 0.22 | 0.15 | 4 clearance, 3 annular |
| `TO-92_Inline_Wide` | 1.5 round (pin 1 square), 0.8 | 2.54 in line | 1.04 | 0.35 | none for the part |
| `TO-92_Wide` | 1.5 round (pin 1 square), 0.8 | 5.08 span, middle pin 2.54 back | 1.78 | 0.35 | none for the part |
| `TO-92` | 1.3 round (pin 1 square), 0.75 | 2.54 span, middle pin 1.27 back | 0.227 (pin 1 corner to pin 2) | 0.275 | 2 clearance, 0.2268 mm |
| `TO-92_HandSolder` | 1.1 x 1.8, 0.75 | as `TO-92` | not run | 0.175 (arithmetic) | not run |

The rings of `TO-92_Inline_Wide` and `TO-92_Wide` (0.35 mm) are above PCBWay's 0.254 mm. What changes on the bench
with either wide footprint: the leads come out of the body straight at about 1.27 mm and must be bent outward to
2.54 mm (or into a triangle for `TO-92_Wide`) before they go in the holes; the courtyard grows from 5.46 x 4.74 mm to
7.10 x 4.74 mm (`TO-92_Inline_Wide`) or 7.10 x 5.56 mm (`TO-92_Wide`). On the scratch copy, Q1 widened at its parked
spot came 0.06 mm from Q2's courtyard against the board's 2 mm hand-assembly courtyard rule; parked spots are not
placements, so this says only that the part takes more room.

Files a footprint change touches: `circuits/h7-seed-bench/parts.ts` (one constant for all four, or two if the N and P
parts are split), the footprint-keyed entry in `circuits/h7-seed-bench/layout/heights.ts`, and the hidden Footprint
field of Q1 on `bypass.kicad_sch`, Q3 and Q4 on `panel.kicad_sch`, Q5 on `io.kicad_sch`. The field is hidden, so the
rendered pages would look the same, but their bytes change, and `RECORD.md` says a changed sheet has no verdict until
the owner gives a new one: those three approved pages would go back to the owner. Then the board itself (through the
pcb-update step) and the derived `model-partition.json`. Pad numbers 1, 2, 3 are the same in every footprint above,
so the pin tables (CR-SEED-RELAY-DRIVER-PINS) do not change.

### U15 - 5 V regulator for the codec

- Footprint on the board:
  `Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm` (`ldoDgn8` in
  `circuits/h7-seed-bench/codec-footprints.ts`). MPN TPS7A4901DGNR. Data sheet TI SBVS121E,
  https://www.ti.com/lit/ds/symlink/tps7a49.pdf.
- Pins and nets: 1 `/5V_A`, 2 `Net-(U15-FB)`, 3 NC (unconnected), 4 GND, 5 `/VIN_9V`, 6 `Net-(U15-NR/SS)`, 7 DNC
  (unconnected), 8 `/VIN_9V`, 9 (exposed pad) GND. Flagged pairs: 1-2, 2-3, 3-4, 5-6, 6-7, 7-8, all 0.15 mm. Two of
  the six involve an unconnected pin on one side only (2-3 and 3-4 have pin 3; 6-7 and 7-8 have pin 7).
- TI's land pattern example for DGN0008D: 8X pad 0.45 mm wide by 1.4 mm at 0.65 mm pitch, so a 0.20 mm gap - wider
  than the footprint's 0.15 mm, still under the board's 0.25 mm. TI's outline: lead width 0.25-0.38 mm; exposed pad
  1.28-1.57 x 1.63-1.89 mm. TI's note 6: "Publication IPC-7351 may have alternate designs."

Option (i): `Package_SO:MSOP-8-1EP_3x3mm_P0.65mm_EP1.68x1.88mm` (pads 1.45 x 0.40 mm at x = 2.15, exposed pad
1.68 x 1.88 mm) gives a 0.25 mm gap, exactly the board's figure; swapped onto the scratch copy, DRC reported nothing for
U15. Its pads (0.40 mm) are wider than TI's widest lead (0.38 mm) and narrower than TI's example (0.45 mm); its exposed
pad is 0.01 mm shorter than TI's longest (1.89 mm). It cites an Analog Devices data sheet, not TI's. Two more installed
footprints have 0.40 mm pads at 0.65 mm pitch, `..._EP1.73x1.85mm` and `..._EP1.95x2.15mm`; they were not run.
`HVSSOP-8-1EP_3x3mm_P0.65mm_EP1.57x1.89mm` and the other `Texas_DGN0008*` footprints have 0.50 mm pads (0.15 mm gap).
Files a change touches: `codec-footprints.ts`, the footprint-keyed entry in `layout/heights-smd.ts`, the hidden
Footprint field of U15 on `supply.kicad_sch` (the approved page goes back to the owner, as above), then the board.

## The rule option (ii)

These rules, appended to a scratch copy of `h7-seed-bench.kicad_dru` and run against a scratch copy of the committed
board, removed all 50 clearance, 32 annular and 14 hole-to-hole reports and nothing else changed (the C17 / MH3
courtyard overlap and the three silkscreen warnings remain):

```
(rule "pads inside one part may sit 0.15 mm apart"
	(constraint clearance (min 0.15mm))
	(condition "A.Type == 'Pad' && B.Type == 'Pad' && A.Parent == B.Parent")
)

(rule "component-hole rings of the USB-C receptacle and the TO-92 transistors"
	(constraint annular_width (min 0.15mm))
	(condition "A.Type == 'Pad' && (A.memberOfFootprint('J19') || A.memberOfFootprint('Q1') || A.memberOfFootprint('Q3') || A.memberOfFootprint('Q4') || A.memberOfFootprint('Q5'))")
)

(rule "holes inside the USB-C receptacle"
	(constraint hole_to_hole (min 0.45mm))
	(condition "A.Parent == B.Parent && A.memberOfFootprint('J19')")
)
```

- The first rule alone removed the 50 clearance reports and left the annular and hole-to-hole ones. It applies to the
  pads of every part on the board, not only the five; a version limited to the five parts would add the same
  `memberOfFootprint` test the second rule uses.
- That `A.Parent == B.Parent` means "both pads belong to the same part" was checked both ways on the scratch copy: a 3 mm
  rule under it reported 505 pad pairs, every one inside a single part and none between parts; the same 3 mm rule under
  `A.Parent != B.Parent` reported 345 pairs between parts.
- The ring rule names the parts. Changing the board-wide ring floor instead would be an edit to `h7-seed-bench.kicad_pro`.
- File it changes: `drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru`, one of the five files `APPROVAL.md`
  binds by sha256 (`4bb0d6ec...`), so the edit would void that approval for that file and the file goes back to the
  owner. `route-fab-floor.txt` and the net classes are not touched by it.
- The rule lets copper sit that close; it does not change what is fabricated. The figures stay above PCBWay's
  published standard-tier clearance (0.1 mm) and its component hole-to-hole figure (0.406 mm, advanced normal process).

## What PCBWay's figures say about 0.15 mm component rings (iii)

From `docs/standards/pcbway-fab-rules.md` (figures checked against PCBWay's page on 2026-11-13; that file warns the tiers
were read from a page that renders with garbled columns, and this task did not re-fetch the page):

- Component-hole ring (PTH pads), 1 oz outer copper: advanced tier, >= 10 mil (0.254 mm) normal process, >= 8 mil
  (0.203 mm) medium difficulty. The standard tier publishes no component-hole figure.
- 0.15 mm (6 mil) appears only as the standard-tier VIA ring, "for pads with vias in the middle"; the advanced via
  ring is >= 5 mil. The project standard says plainly that the via figure does not cover part holes.
- So a 0.15 mm component ring is below both of PCBWay's published component-ring figures. PCBWay's page, as recorded,
  does not say what happens to an order below them.
- The project standard says each footprint's component ring "must clear 0.254 mm". Accepting 0.15 mm rings would
  depart from that line, so `docs/standards/pcbway-fab-rules.md` would change with option (ii)'s ring rule.
- Side measurement: with a scratch rule of 0.254 mm applied to every pad, the only other part under 0.254 mm is U1
  (`Converter_DCDC_RECOM_R-78E-0.5_THT`), at 0.25 mm. The board's own 0.2 mm floor does not catch it.

## How each fact was checked

- DRC counts and figures: the KiCad JSON report on the committed board; the scratch copies were made by copying the
  board, `.kicad_pro` and `.kicad_dru` into a scratch directory (rules appended there, or footprints swapped there with
  KiCad's own Python, nets kept). The scratch copies reported 20 extra "footprint library not included" warnings because
  the project library table was not copied; they are an artefact of the copy, not of the board.
- Footprint names and pad sizes: read from `/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints`
  (KiCad 10.0.5), not written from memory.
- Data sheet figures: pdftotext and page renders of the fetched PDFs. All of this is this writer's own measurement.
