# The h7 Seed stack front panel: release record

h7 Seed stack plan 3 (`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`), closed 2026-12-16.

**What was released.** A 26 HP front panel, recorded as:

- the arrangement (`circuits/h7-seed-stack/panel/arrangement.ts`);
- its board file;
- the US Letter drilling template at 1:1, with a reference DXF.

**The two owner verdicts it rests on:**

- **The criteria**, 2026-12-16: *"approved."* Recorded in `APPROVAL.md`, which binds the same input files listed below.
- **The drawing at 26 HP**, 2026-12-16: *"approved"*. Recorded in `docs/schematic/verdicts.md` and G355, which fixed the
  width.

**What this binds.** Every file below, by sha256. `tests/stack/panel-release.test.ts` recomputes each one and fails on
drift.

- **A change to an approved input** goes back through plan 3 Task 4's review and the owner's approval.
- **A change to the arrangement or to a drawing file** goes back to the owner for a verdict.
- **Re-exporting the PDF counts as a change.** Its bytes carry a creation date, so a re-export changes its sha256 even
  when its geometry does not.

| File | sha256 |
| --- | --- |
| drafted/h7-seed-stack/panel/panel-rules.json | aa547ca4de110aeb49ff17223b88c22c925eff8a68f1e5141f6242e711023b22 |
| drafted/h7-seed-stack/panel/panel-intent.json | c8481c61a6fd450cf837435fc8a85f265698e371e5d571e31ef2b6b0a0e33f0b |
| drafted/h7-seed-stack/panel/CRITERIA-NOTES.md | 4c1066e623af4bd67d987f294a79684216f9fbc93b2e9c9525f593317b61948c |
| circuits/h7-seed-stack/panel/case.ts | 268e95156ab99f65c86749d47783eaebc01169d69c047cc26f030b929c65d9b1 |
| circuits/h7-seed-stack/panel/inventory.ts | b36c373dcd41b74ee763a6277d184602c4a4ea68b902093849093d17721a340c |
| circuits/h7-seed-stack/panel/part-fronts.ts | bfee039386ba330bb2d5d3a09d7660eb34ca1a1ecc2f43cbe63c3fec9d144212 |
| circuits/h7-seed-stack/panel/geometry.ts | 1fdf196c9611e13649b5cc42175e7e9b585b528b8700311ac543ff3fa5ad08fd |
| tools/stack/panel-rules.ts | 5313bc08389133406a2bb4d3d34c884430d568faf833d2720b64772dad6fddd4 |
| tools/stack/panel-check.ts | bf2737bd067c13c285900f3a673b3d3937b1391798308218e3c6eccad691040a |
| docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-criteria-review.md | 9ff6af2ed48e5d58d774fc6e0a3d2a6802552b1ed5e21aafa3f5dbb7d00cbfba |
| docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-review-answers.md | 2a09f8713cf519174c1ecc41bebc7f6a20333a88d714ab566ff7d239e13c67e7 |
| drafted/h7-seed-stack/panel/renders/intent.png | a3e8a7ef21064e1c8bfcc106038c318598e72615d22d9f90bfb47a5b823c3cbc |
| circuits/h7-seed-stack/panel/arrangement.ts | 1b26250b4d422251377585b334b7fbd92fd26c293c9e4fe5c7c58a1cc526a48b |
| drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb | 495b1ef5250610e0b790b13277d698dd7a6ad4e8ab517fa2737340b39e809b61 |
| drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf | e0893e7f8cecac0d7f848d3307da8c862b9a7bda0dda568c048f5eb90f3a43f1 |
| drafted/h7-seed-stack/panel/h7-seed-stack-panel.dxf | 5bfcf513384009ef6a9a30f90691b028f70c26900680365c562e5b4f09212f06 |
| drafted/h7-seed-stack/panel/renders/panel.png | 978421bad7198f69b6b53e40ca1aecf308e135a5018f1ecc91bad6bc10643d9c |

**What plan 4 must establish before it accepts these poses.** The panel fixes where each part's axis passes through it,
but not how the controls board reaches those axes:

1. **Every direct item seats at a feasible board spacing.** The parts' depths behind the panel differ, so no single
   board-to-panel distance seats them all. `docs/h7-seed-stack/decisions.md`, "OPEN for the controls-board layout",
   holds the figures, and the remedy is the layout's decision:
   - spacers;
   - standoff heights;
   - a second board;
   - or parts re-chosen for depth.

   If a part is re-chosen, its part front changes, and that change comes back through this plan's criteria.
2. **The USB-C lead reaches J19 within its stated bend.**
   - `USB_CABLE` in `arrangement.ts` states the constraint: the lead starts 29.4 behind the panel face on the bulkhead's
     axis, at (66, 27.5) in the panel frame, and its plug must reach J19 within the 100 lead.
   - No saved source states the lead's bend radius, so `bendRadius` is `undefined`.
   - Plan 4 sources a bend radius, or refuses, before it accepts a pose for J19.
3. **The frame.**
   - The panel frame's origin is at the panel's top-left corner, seen from the front, in mm.
   - `panel/geometry.ts` `axisToFootprintPose` gives a footprint's pose from an axis. This assumes the board's front
     (F.Cu) faces the back of the panel; a board turned the other way mirrors x first.

**What stays open, and is the owner's:**

- the paper check (print the template, measure its three bars with a rule);
- the criteria's questions Q1-Q6 (`CRITERIA-NOTES.md` section 3);
- the two parts measured by their drilled holes alone (G354).
