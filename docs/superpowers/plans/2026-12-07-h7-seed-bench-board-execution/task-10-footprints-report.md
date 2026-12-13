Task 10 footprints (R30) - report

RENDERS (unreviewed; shown first):
- docs/h7-seed-bench/footprint-question/overview.png
- docs/h7-seed-bench/footprint-question/j19.png
- docs/h7-seed-bench/footprint-question/transistors-q1-q3-q4-q5.png
- docs/h7-seed-bench/footprint-question/u15.png
All of these are 2404 to 4989 px on the long side (under 8000). They are remade by docs/h7-seed-bench/footprint-question/make-renders.sh, which runs DRC, dump-pads.py (KiCad's Python) and render.py.

COMMIT: 7dc895fe (pushed to feature/digital-pedal-platform). It contains the four PNGs, make-renders.sh, dump-pads.py, render.py and FACTS.md, and nothing else. I did not touch the size-search files, the box version's .kicad_pro, build/krt or tools/krt.

FACTS (the full text is in docs/h7-seed-bench/footprint-question/FACTS.md)

DRC: KiCad 10.0.5 on the committed board (sha256 d7dfa109..., unchanged 8f29012b..cb1af90d) reports 50 clearance, 32 annular, 14 hole_to_hole (warning), 3 silk-edge (warning) and 1 courtyard (C17/MH3). Every clearance/annular/hole violation is inside one part. CORRECTION to the dispatch: only the TO-92 gaps are 0.22 mm. J19's and U15's gaps are 0.15 mm. KiCad reports each THT clearance pair twice, so J19 has 14 gaps and each transistor has 2. The 0.2 ring floor is the .kicad_pro's min_via_annular_width, which DRC applies to PTH pads.

J19 (Connector_USB:USB_C_Receptacle_GCT_USB4085, USB4085-GF-A, GCT drawing rev B):
- Pads are 0.70 on 0.40 drills at 0.85 pitch: gap 0.15, ring 0.15, hole edge-to-edge 0.45. Shield slots: ring 0.15.
- Flagged neighbours: GND/VBUS/CC/D+/D-/SBU, every adjacent pair in both rows.
- GCT's recommended layout uses 0.65 pads on 0.40 holes: ring 0.125, gap 0.20. That ring is thinner than the KiCad footprint's.
- Arithmetic: gap + 2 x ring = 0.45 at this pitch and hole. The board's figures need 0.65, and PCBWay's 0.1/0.254 need 0.608, so no footprint with a 0.40 hole fits either.
- Installed libraries: this is the only footprint for this part. That leaves option (ii) or (iii), or a different part, which would change parts.ts, io.kicad_sch and the G337 fixed place.

Q1/Q3/Q4/Q5 (Package_TO_SOT_THT:TO-92_Inline; TN0702N3-G x3, LP0701N3-G):
- Gap 0.22, ring 0.15.
- Nets: Q1 GND / Q1-G / D3-A. Q3 GND / Q3-G / D8-K. Q4 GND / Q4-G / D9-K. Q5 V_MIDI / Q5-G / Q5-D.
- Data sheets give no land pattern, only straight leads at a 1.14-1.40 mm pitch.
- Footprints swapped onto a scratch copy (nets kept) with the board's own rules:
  - TO-92_Inline_Wide (2.54 pitch, ring 0.35, gap 1.04): no DRC reports for the part.
  - TO-92_Wide (triangle): no DRC reports for the part.
  - TO-92 (molded, 1.3 pads): still 0.2268 between pin 1 and pin 2.
  - TO-92_HandSolder: ring 0.175. This is arithmetic only; I did not run DRC on it.
- On the bench, the wide footprints need the leads bent out, and the courtyard grows to 7.10 mm wide.
- Files that would change:
  - parts.ts (one TO92 constant shared by all four);
  - layout/heights.ts;
  - the hidden Footprint field on bypass, panel and io .kicad_sch. The renders would not change, but the sha256 would, so those approved pages go back to the owner per RECORD.md;
  - then the board and model-partition.json.

U15 (Package_SO:Texas_DGN0008D_VSSOP-8-1EP_..., TPS7A4901DGNR, TI SBVS121E):
- Gap 0.15 on pairs 1-2, 2-3, 3-4, 5-6, 6-7 and 7-8. Nets: 5V_A, FB, NC, GND, VIN_9V, NR/SS, DNC, VIN_9V.
- TI's land pattern is 0.45 mm pads at 0.65 pitch, giving a 0.20 gap. That is still under 0.25. TI leads are 0.25-0.38 mm.
- Installed alternative: Package_SO:MSOP-8-1EP_3x3mm_P0.65mm_EP1.68x1.88mm (0.40 pads). It gives a gap of exactly 0.25, and scratch DRC reported nothing for U15.
  - Its exposed pad is 0.01 shorter than TI's maximum.
  - It cites an ADI data sheet.
- Files that would change: codec-footprints.ts, layout/heights-smd.ts, the hidden field on supply.kicad_sch (that page goes back to the owner), then the board.

Option (ii), the DRC rule: the exact .kicad_dru text is in FACTS.md. These rules were run on a scratch copy:
- clearance min 0.15 under `A.Type == 'Pad' && B.Type == 'Pad' && A.Parent == B.Parent`;
- annular_width min 0.15 for J19/Q1/Q3/Q4/Q5 via memberOfFootprint;
- hole_to_hole min 0.45 inside J19.

Together they removed all 96 reports and changed nothing else. Controls confirmed that A.Parent == B.Parent matches only pads of one part: 505 same-part pairs and 0 cross-part pairs at 3 mm, against 345 cross-part pairs under !=. The rule changes h7-seed-bench.kicad_dru, which APPROVAL.md binds by sha256, so it goes back to the owner.

Option (iii), PCBWay: these figures come from the project standard, checked 2026-11-13; I did not re-fetch the page.
- The component-hole ring is 0.254 mm (normal) or 0.203 mm (medium), both advanced tier. The standard tier publishes none.
- 0.15 mm appears only as the standard-tier via ring.
- So 0.15 component rings are below both component figures.
- docs/standards/pcbway-fab-rules.md says footprints "must clear 0.254 mm", so accepting 0.15 would need that file changed too.
- Side measurement: U1 (RECOM R-78E) has a 0.25 ring, under 0.254, and the board's 0.2 floor does not catch it.

Not done or not known:
- I did not re-fetch PCBWay's live page.
- I did not establish the hole size the USB4085 contacts need.
- I did not DRC MSOP EP1.73x1.85 or EP1.95x2.15, or TO-92_HandSolder.
- Scratch copies showed 20 "library not included" warnings. These come from the copy (no fp-lib-table), not from the board.
