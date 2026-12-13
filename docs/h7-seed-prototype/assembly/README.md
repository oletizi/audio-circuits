# h7 Seed prototype: STEP assembly for viewing

These scripts build one STEP assembly of the h7 Seed prototype in its 1590BB-size box, to import into Onshape (or
any CAD viewer) and look at. **It is a viewing model, not a manufacturing file.** Its purpose is to show the real
geometry: where the anchored parts, the Seed and the hung footswitch boards sit, and what lies in front of the Seed's
USB-C port. Positions, orientation and handedness are checked; detail is not the point.

## What the scripts make

One AP214 STEP file, `h7-seed-prototype-assembly.step`, holding one top assembly of named parts:

- `box` (walls and top panel) and `back plate`, both built from `BOX` (`circuits/h7-seed-prototype/layout/box.ts`),
  not from the Hammond model;
- `main board` and the two hung boards, built from `outline.ts`, with the footswitch-axis and standoff holes;
- every anchored part in `ANCHORS` (`anchors.ts`, `rear-wall.ts`), named by designator and placed by its anchor pose;
- the B3F-1000 on each hung board, centred on its footswitch axis, and the hung boards' standoffs;
- the Daisy Seed, face-down on J1/J2 at `SEED_SEATED`'s height by `seedPlacement(ownerSocketPose())`, with its USB-C
  socket as a separate part `Seed USB-C socket`;
- each mechanical volume in `clearances.ts` (`FIXED_VOLUMES` and `seedVolumes(ownerSocketPose())`), one solid each
  (named `... (volume)`), so it can be hidden or coloured on its own.

**Since plan 2's amendment (2026-12-02) the owner places the Seed by hand.** Plan 2 Task 6b read their placement back,
and `dump-layout.ts` now places the Seed at it through `ownerSocketPose()`
(`circuits/h7-seed-prototype/layout/owner-placement.ts`). The assembly this README describes was made before that,
with the Seed at layout B's socket rows and the module-outline volume of ruling 4, which is withdrawn; it has not been
re-made at the owner's pose.

**The pots RV5, RV6, RV9 and RV10 are turned a quarter turn (docs/known-gaps.md G324).** The scripts read the pots
from `ANCHORS`, so they take the turned poses with no change here: `build-pcb.py` places the four at their new
rotations (90, 90, 270, 270) and its pad check against `placeLocal` holds for them, and `assemble.py`'s pot-body
cylinders sit on the shafts, which did not move. No assembly has been re-made since the turn.

The output frame is right-handed: **X = box x, Y = -box y, Z = box z**. The rear wall's inner face is at Y = 0, the
player is toward -Y, and the top panel is up. `occ_util.py` states the map, and every rigid motion is refused unless
its determinant is +1, so no part is mirrored.

| File | Role |
| --- | --- |
| `run.sh` | Runs the whole pipeline |
| `dump-layout.ts` | Evaluates the layout modules and the board's footprint assignment to `layout.json` |
| `build-pcb.py` | Makes scratch `.kicad_pcb` files with pcbnew, and checks every pad against `pose.ts` `placeLocal` |
| `assemble.py`, `occ_util.py` | Assemble the parts in OpenCascade and write the STEP |
| `verify.py` | Reads the STEP back: per-part bounding boxes, Seed pins, the USB-C direction, plug space against J6, parts outside the box |
| `list-models.py`, `probe-step.py`, `size-probe.py` | Inspection helpers |

## Rebuilding from a fresh checkout

You need:

- Bun (for `dump-layout.ts`);
- KiCad 10 at `/Applications/KiCad/KiCad.app`, which provides its bundled Python with `pcbnew`, `kicad-cli`, and the
  footprint and 3D-model libraries;
- a Python 3.12 virtual environment with `cadquery-ocp` (OpenCascade). `Bnd_Box.Get` is unsupported in it; the scripts
  use `CornerMin` / `CornerMax`;
- the two third-party STEP files below, placed in a work directory outside the repository.

Lay the work directory (`SCRATCH`) out as `run.sh` expects:

```
$SCRATCH/occ-venv/                              the OpenCascade venv (bin/python)
$SCRATCH/seed-step/ES_Daisy_Seed_Rev7-1.step    the Electrosmith Seed model
$SCRATCH/task4-docs/nmj6step/model.stp          the Neutrik NMJ6HCD2 model
```

Then, from the repository root:

```
python3 -m venv "$SCRATCH/occ-venv"
"$SCRATCH/occ-venv/bin/pip" install cadquery-ocp
SCRATCH="$SCRATCH" bash docs/h7-seed-prototype/assembly/run.sh
```

`run.sh` runs these steps:

1. `bun dump-layout.ts` writes `$SCRATCH/assembly/layout.json`.
2. `build-pcb.py`, under KiCad's bundled Python, writes `main`, `fsw1` and `fsw2` `.kicad_pcb` files.
3. `kicad-cli pcb export step --user-origin 0x0mm` exports each board. The export is used only as a cross-check, as
   explained below.
4. `assemble.py` writes `$SCRATCH/assembly/h7-seed-prototype-assembly.step`.
5. `verify.py` reads it back and prints its checks.

Python that reads the third-party STEP files is run with `-I`, and the scripts live outside the models' directories.

**The STEP output is not committed.** Rebuild it.

## Third-party models

- **Daisy Seed Rev7:** Electrosmith's `ES_Daisy_Seed_Rev7-1.step`, **supplied by the owner and not committed**
  (third-party file). Its frame is in `docs/h7-seed-prototype/seed-measurements.md`: x across 0..18.00, y along from
  the USB end 0..51.15, z up from the board's bottom face, chips on +z. Pin 1 is at model (16.649, 1.429).
- **Neutrik NMJ6HCD2:** Neutrik's "3-D NMJ6HCD2" STEP, from
  `https://www.neutrik.com/media/15276/download/3-D%20NMJ6HCD2.stp?v=1` (linked from the product page). Not committed.
  Its frame and sha256 are recorded in `docs/h7-seed-prototype/tools/nmj6hcd2-rear-tab.txt`. It is used because
  KiCad's footprint names a model file that KiCad 10 does not ship. `assemble.py` checks that the model's six
  terminals land on the footprint's six pads.
- **KiCad's libraries:** every other model comes from the footprint's own `(model ...)` entry under
  `/Applications/KiCad/KiCad.app/Contents/SharedSupport/3dmodels`. These are the G6K-2P-Y, SW_PUSH_6mm, LED_D5.0mm,
  USB4085, SJ1-3523N and B3F-100x. `assemble.py` refuses any model entry with an offset, rotation or scale, since it
  applies none.

Parts with no usable model are drawn as plain solids, sized from `heights.ts` and the footprint's F.Fab body:

- the Seed sockets J1/J2 (4.19 Mill-Max insulator). KiCad's generic socket model is 8.5 tall and is replaced;
- the DC jack J3;
- the pot bodies RV5-RV10;
- the standoffs.

## Assumptions and departures

- **The back plate is 2.25 thick.** `BOX` gives no back-plate thickness, so the top panel's 2.25 is used: the outer face
  is at z -22.55. The other back-plate faces are BOX's (rim -19.3, lip top -17.3 within 4 of the walls, centre face
  -20.3).
- **The board bodies come from `outline.ts`, not from kicad-cli.** The `Jack_3.5mm_CUI_SJ1-3523N_Horizontal`
  footprints (J17, J18) carry Edge.Cuts lines of their own, a nose notch, that cross MAIN_OUTLINE's rear edge. On
  export, kicad-cli reports

  > `Warning: Board outline is malformed. Run DRC for a full analysis.`

  and writes the outline's bounding box as the board, which fills the corner allowances. So each board is extruded 1.6
  from its `outline.ts` polygon, less its holes.
- **KiCad's model seating is not used either.** KiCad 10's STEP export writes a 1.51 core and seats a top model 0.005
  below the top face and a bottom model 0.085 below the underside. `assemble.py` places each KiCad model file itself,
  seated on its face. It checks that every part's plan position matches KiCad's own export (`check_against_kicad_export`).
- **No openings are modelled:** no wall openings, panel holes, lid-screw bosses or wall draft. Jack bushings, the
  rear-wall parts and the USB-C plug space therefore pass into solid walls.
- **Some KiCad generic models differ from `heights.ts`:** SW_PUSH_6mm is 4.3 tall against the TC-6610-17's 17.2, and
  LED_D5.0mm is 11.6 against 9.85. They are used as they are.
- **Non-anchored parts are absent**: resistors, capacitors, ICs and headers have no placement yet.
