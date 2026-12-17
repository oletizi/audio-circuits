/**
 * The h7 Seed stack's project footprints (plan 1 Task 2; CR-STACK-PANEL-PARTS in docs/h7-seed-stack/decisions.md), for the
 * panel-mount parts KiCad's library has no footprint for. Each figure is read from the part's data sheet and cited beside
 * it; nothing is from memory. `footprintText` draws a footprint; `bun circuits/h7-seed-stack/footprints.ts` writes the
 * `.kicad_mod` files into `./footprints.pretty/`, and a test holds the committed files to what this file draws.
 *
 * Every coordinate is in the KiCad frame: mm, seen from the component side, y down. Hole sizes are the data sheet's
 * recommended holes; pad copper is the hole plus the 0.254 component-hole ring of docs/standards/pcbway-fab-rules.md (the
 * same ring the prototype's footprints use), rounded up to 0.01. The courtyard is the body and pads plus 0.5.
 */
import fs from "node:fs"
import path from "node:path"

/** A plated hole: round (`drill` a diameter) or a slot (`drill` its x and y extents). */
export interface DrawnPad {
  readonly number: string
  readonly x: number
  readonly y: number
  readonly drill: number | readonly [number, number]
}

export interface DrawnFootprint {
  readonly name: string
  /** Where every figure came from; written into the footprint's descr. */
  readonly descr: string
  readonly tags: string
  readonly pads: readonly DrawnPad[]
  /** The body in plan, centred on the origin: a circle (diameter) or a rectangle (x, y). */
  readonly body: { readonly kind: "circle"; readonly d: number } | { readonly kind: "rect"; readonly w: number; readonly h: number }
}

const RING = 0.254
const COURTYARD = 0.5
const up = (v: number): number => Math.ceil(v * 100 - 1e-9) / 100
const n = (v: number): string => String(Number(v.toFixed(3)))

/**
 * The PCB FOOTPRINT box shared by Amphenol's ACJS-MV and ACJS-MV35 series (Amphenol Australia, Entertainment Interconnect
 * Catalogue, p. 135, connector side of the PCB), about the panel cut-out's centre line: pins 1, 3 and 4 in 2.0 holes, 2
 * and 5 in 1.0 holes. 4 sits 6.38 above and 0.56 right of the centre, 3 6.38 left and 0.56 below it, 5 6.38 right and 2.40
 * above, 2 2.40 left and 6.38 below, 1 4.67 right and 4.67 below; the drawing is symmetric about its diagonal (4 to 3, 5
 * to 2, 1 on it), which the reading was checked against.
 */
const AMPHENOL_MV_PADS: Readonly<Record<string, DrawnPad>> = {
  "1": { number: "1", x: 4.67, y: 4.67, drill: 2.0 },
  "2": { number: "2", x: -2.4, y: 6.38, drill: 1.0 },
  "3": { number: "3", x: -6.38, y: 0.56, drill: 2.0 },
  "4": { number: "4", x: 0.56, y: -6.38, drill: 2.0 },
  "5": { number: "5", x: 6.38, y: -2.4, drill: 1.0 },
}

/**
 * The p. 135 positions for the catalogue pins `names` maps, each pad named by its symbol pin (plan 2 decision 8: pad names
 * follow the symbol, so a board made from a page's netlist finds every pad). `names` is symbol pin to catalogue pin, read
 * from the p. 134 schematic.
 */
function amphenolPads(names: Readonly<Record<string, string>>): DrawnPad[] {
  return Object.entries(names).map(([name, k]) => {
    const pad = AMPHENOL_MV_PADS[k]
    if (pad === undefined) throw new Error(`footprints.ts: Amphenol MV footprint has no pin ${k} (it has 1-5, catalogue p. 135)`)
    return { ...pad, number: name }
  })
}

const AMPHENOL = "Amphenol Australia Entertainment Interconnect Catalogue (Jacks Technical Data Rev 7 - 04/2023, p. 137)"

export const STACK_FOOTPRINTS: readonly DrawnFootprint[] = [
  {
    name: "Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical",
    descr:
      `6.35 mm stereo jack, vertical PCB mount, metal nut and insert, tip and ring normals (Amphenol ACJS-MV-5). ${AMPHENOL}: ` +
      "p. 132 drawing (16 x 16 body, 24 long, 7 of thread), p. 133 panel cut-out 9.5, p. 134 schematic (1 sleeve, 3 tip, " +
      "2 tip normal, 4 ring, 5 ring normal), p. 135 PCB footprint (holes 2.0 for 1, 3, 4 and 1.0 for 2, 5). Origin on the " +
      "panel cut-out centre line. https://www.amphenol-sine.com/pdf/catalog/CAT-AUDIO.pdf",
    tags: "jack 6.35mm stereo vertical switched amphenol ACJS",
    pads: amphenolPads({ S: "1", TN: "2", T: "3", R: "4", RN: "5" }),
    body: { kind: "rect", w: 16, h: 16 },
  },
  {
    name: "Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical",
    descr:
      `3.5 mm stereo jack, vertical PCB mount, metal thread, M6 x 0.5 nut, no switch (Amphenol ACJS-MV35-3). ${AMPHENOL}: ` +
      "p. 129 drawing (16 x 16 body, M6 x 0.5 metal nut 2.5 thick, metal washer), p. 133 panel cut-out more than 6, p. 134 " +
      "schematic (1 sleeve, 3 tip, 4 ring), p. 135 PCB footprint shared with the ACJS-MV (holes 2.0 for 1, 3, 4). Origin on " +
      "the panel cut-out centre line. https://www.amphenol-sine.com/pdf/catalog/CAT-AUDIO.pdf",
    tags: "jack 3.5mm stereo TRS vertical amphenol ACJS MIDI",
    pads: amphenolPads({ S: "1", T: "3", R: "4" }),
    body: { kind: "rect", w: 16, h: 16 },
  },
  {
    name: "BarrelJack_SameSky_PJ-011A_Vertical",
    descr:
      "DC power jack, vertical, threaded M13 x 1.0 panel mount with nut, 2.0 mm centre pin, switched (Same Sky PJ-011A). Same " +
      "Sky PJ-011A data sheet, date 08/10/2026, rev 1.09: p. 1 features, p. 2 mechanical drawing (flange 15.80; Recommended PCB " +
      "Layout, BOTTOM VIEW, mirrored here to the top view: slot 1 1.30 x 4.00 at 4.50 beside the axis, running 4.00 from the " +
      "axis line; slot 3 4.00 x 1.30 at 1.52 beside and 1.25 off the axis; slot 2 4.00 x 1.10 at 1.88 beside and 3.40 off it; " +
      "schematic 1 centre pin, 2 sleeve spring, 3 switch). Origin on the M13 thread axis, the housing's centre, which is " +
      "where the panel hole is drilled. The plug opening and centre pin are NOT on it: the front view puts them 2.00 +-0.15 " +
      "off the housing centre, away from the housing's flat, read here as (0, -2.00). " +
      "https://www.sameskydevices.com/product/resource/pj-011a.pdf",
    tags: "barrel jack DC power panel threaded vertical same sky cui",
    pads: [
      { number: "1", x: -4.5, y: -2.0, drill: [1.3, 4.0] },
      { number: "2", x: -1.88, y: 3.4, drill: [4.0, 1.1] },
      { number: "3", x: 1.52, y: 1.25, drill: [4.0, 1.3] },
    ],
    body: { kind: "circle", d: 15.8 },
  },
  {
    name: "SW_NKK_MB2011_StraightPC",
    descr:
      "Pushbutton, NKK MB2000 series single pole (MB2011, ON-(ON)), .335 threaded bushing with two nuts, terminal code 03 " +
      "straight PC. NKK Series MB2000 catalogue (05/07/21): C75 poles and circuits (2 COM; 2-3 at rest, 2-1 pressed), C76 " +
      "bushing S1 (1/4-40, panel cut-out 6.5, panel up to 3.9 with the standard hardware), C77 terminals 03 single pole (3, 2, " +
      "1 in line at 4.7, holes 1.8), C78 body 7.9 x 13.0. Origin on terminal 2, the body's centre line. " +
      "https://www.nkkswitches.com/pdf/MB2000Bushing.pdf",
    tags: "pushbutton momentary threaded bushing nkk MB2011 PC",
    pads: [
      { number: "3", x: 0, y: -4.7, drill: 1.8 },
      { number: "2", x: 0, y: 0, drill: 1.8 },
      { number: "1", x: 0, y: 4.7, drill: 1.8 },
    ],
    body: { kind: "rect", w: 7.9, h: 13.0 },
  },
  {
    // G357: io C87 laid flat, so it stands its thickness rather than its seated diameter.
    name: "C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown",
    descr:
      "Ceramic disc capacitor laid flat on the board, leads bent 90 degrees into the holes (Vishay BCcomponents S series, " +
      "S472M47Z5UP63K7R, the h7 Seed stack's io C87, owner decision G357). Vishay Document 28515, revision 08-Sep-2025: p. 4 " +
      "S472#47Z5UP6###R diameter 12.0 max., thickness 4.5 max.; p. 2 lead configuration K, SH 4.8 max. from the disc to the " +
      "seating plane, lead spacing code 7 = 7.5 mm, lead diameter code 6 = 0.60 mm. Laid flat, the disc lies 4.8 beyond the " +
      "pad row and stands 4.5. Holes 1.0, the hole of KiCad's Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm for the same " +
      "leads (the data sheet gives none). Origin on the disc's centre. https://www.vishay.com/docs/28515/sseries.pdf",
    tags: "capacitor ceramic disc laid down horizontal vishay S series",
    pads: [
      { number: "1", x: -3.75, y: -10.8, drill: 1.0 },
      { number: "2", x: 3.75, y: -10.8, drill: 1.0 },
    ],
    body: { kind: "circle", d: 12.0 },
  },
]

/** A footprint copied byte for byte into the stack's library, not drawn here: its bytes are held to `sha256` by a test. */
export interface CopiedFootprint {
  readonly name: string
  readonly sha256: string
  readonly from: string
}

/**
 * Controller ruling (Task 2 review, fix round 1): the stack does not read the paused box version's library, so the PTV09A-6
 * footprint is copied from it unchanged. It was drawn for CR-SEED-POT-PTV09 by docs/h7-seed-prototype/small-pots/footprint.ts
 * from Bourns PTV09 REV. 01/25 p. 1; its open axis-boss question comes with it.
 */
export const COPIED_FOOTPRINTS: readonly CopiedFootprint[] = [
  {
    name: "Potentiometer_Bourns_PTV09A-6_Single_Vertical",
    sha256: "99e786f5c02f355c886402f35dec446973fb6b055f0cda8e84234443f14dc8ab",
    from: "circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod as of 1b41307e",
  },
]

function padSize(drill: DrawnPad["drill"]): readonly [number, number] {
  return typeof drill === "number" ? [up(drill + 2 * RING), up(drill + 2 * RING)] : [up(drill[0] + 2 * RING), up(drill[1] + 2 * RING)]
}

function padText(p: DrawnPad): string {
  const [w, h] = padSize(p.drill)
  const shape = typeof p.drill === "number" ? "circle" : "oval"
  const drill = typeof p.drill === "number" ? n(p.drill) : `oval ${n(p.drill[0])} ${n(p.drill[1])}`
  return `\t(pad "${p.number}" thru_hole ${shape}\n\t\t(at ${n(p.x)} ${n(p.y)})\n\t\t(size ${n(w)} ${n(h)})\n\t\t(drill ${drill})\n\t\t(layers "*.Cu" "*.Mask")\n\t)\n`
}

const stroke = "\t\t(stroke\n\t\t\t(width 0.1)\n\t\t\t(type solid)\n\t\t)\n\t\t(fill no)\n"

function rect(x0: number, y0: number, x1: number, y1: number, layer: string, width: number): string {
  return `\t(fp_rect\n\t\t(start ${n(x0)} ${n(y0)})\n\t\t(end ${n(x1)} ${n(y1)})\n${stroke.replace("0.1", n(width))}\t\t(layer "${layer}")\n\t)\n`
}

function text(kind: string, value: string, y: number, layer: string): string {
  return `\t(property "${kind}" "${value}"\n\t\t(at 0 ${n(y)} 0)\n\t\t(layer "${layer}")\n\t\t(effects\n\t\t\t(font\n\t\t\t\t(size 1 1)\n\t\t\t\t(thickness 0.15)\n\t\t\t)\n\t\t)\n\t)\n`
}

/** The `.kicad_mod` text of one footprint. */
export function footprintText(f: DrawnFootprint): string {
  if (f.descr.includes("\"")) throw new Error(`footprints.ts: ${f.name}'s descr holds a double quote, which would end the s-expression string; reword it`)
  const half = f.body.kind === "circle" ? [f.body.d / 2, f.body.d / 2] : [f.body.w / 2, f.body.h / 2]
  const [bx, by] = half
  const xs = [-bx, bx, ...f.pads.flatMap((p) => [p.x - padSize(p.drill)[0] / 2, p.x + padSize(p.drill)[0] / 2])]
  const ys = [-by, by, ...f.pads.flatMap((p) => [p.y - padSize(p.drill)[1] / 2, p.y + padSize(p.drill)[1] / 2])]
  const [cx0, cy0] = [up(-Math.min(...xs) + COURTYARD), up(-Math.min(...ys) + COURTYARD)]
  const [cx1, cy1] = [up(Math.max(...xs) + COURTYARD), up(Math.max(...ys) + COURTYARD)]
  const body = f.body.kind === "circle"
    ? `\t(fp_circle\n\t\t(center 0 0)\n\t\t(end ${n(bx)} 0)\n${stroke}\t\t(layer "F.Fab")\n\t)\n`
    : rect(-bx, -by, bx, by, "F.Fab", 0.1)
  return (
    `(footprint "${f.name}"\n\t(version 20260206)\n\t(generator "h7_seed_stack_footprints")\n\t(layer "F.Cu")\n` +
    `\t(descr "${f.descr}")\n\t(tags "${f.tags}")\n` +
    text("Reference", "REF**", -cy0 - 1, "F.SilkS") +
    text("Value", f.name, cy1 + 1, "F.Fab") +
    "\t(attr through_hole)\n" +
    body +
    rect(-cx0, -cy0, cx1, cy1, "F.CrtYd", 0.05) +
    f.pads.map(padText).join("") +
    ")\n"
  )
}

if (import.meta.main) {
  const dir = path.join(import.meta.dir, "footprints.pretty")
  fs.mkdirSync(dir, { recursive: true })
  for (const f of STACK_FOOTPRINTS) fs.writeFileSync(path.join(dir, `${f.name}.kicad_mod`), footprintText(f))
}
