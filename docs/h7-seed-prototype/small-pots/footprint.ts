/**
 * Writes the h7 Seed prototype's project footprint Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod
 * (circuits/h7-seed-prototype/footprints.pretty/, CR-SEED-POT-PTV09 in docs/h7-seed-prototype/decisions.md) from
 * ./ptv09.ts (the datasheet's RECOMMENDED PCB LAYOUT, DS p. 1), in the KiCad library's frame for
 * Potentiometer_Bourns_PTV09A-1_Single_Vertical so the two compare pad by pad: pad 1 at the origin, pins 2 and 3 at
 * -2.5 and -5 in y, the shaft axis 7.0 in +x from the pin row. The small-pots round drew it here for review; the owner
 * adopted that round's layout (docs/known-gaps.md G331), and the file moved into the project library, where it is
 * written now.
 * Run: bun docs/h7-seed-prototype/small-pots/footprint.ts
 */
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { readFootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { BODY, LAYOUT, LUG_PAD, LUG_T, PIN_PAD, PIN_PITCH, PIN_R, RING } from "./ptv09.ts"

export const NAME = "Potentiometer_Bourns_PTV09A-6_Single_Vertical"
export const FILE = path.join(import.meta.dir, "..", "..", "..", "circuits", "h7-seed-prototype", "footprints.pretty", `${NAME}.kicad_mod`)
const SHAFT = { x: PIN_R, y: -PIN_PITCH }
const n = (v: number): string => String(Math.round(v * 10000) / 10000)
export interface MyPad { readonly n: string; readonly x: number; readonly y: number; readonly shape: string; readonly sx: number; readonly sy: number; readonly dx: number; readonly dy: number }
export const PADS: readonly MyPad[] = [
  ...[0, 1, 2].map((i): MyPad => ({ n: String(i + 1), x: 0, y: -i * PIN_PITCH, shape: "circle", sx: PIN_PAD, sy: PIN_PAD, dx: LAYOUT.pinHole.value, dy: LAYOUT.pinHole.value })),
  ...[-1, 1].map((s): MyPad => ({ n: "MP", x: SHAFT.x, y: SHAFT.y + s * LUG_T, shape: "oval", sx: LUG_PAD.along, sy: LUG_PAD.across, dx: LAYOUT.slotAlong.value, dy: LAYOUT.slotAcross.value })),
]
const pad = (p: MyPad): string => {
  const drill = p.dx === p.dy ? `(drill ${n(p.dx)})` : `(drill oval ${n(p.dx)} ${n(p.dy)})`
  return `\t(pad "${p.n}" thru_hole ${p.shape}\n\t\t(at ${n(p.x)} ${n(p.y)})\n\t\t(size ${n(p.sx)} ${n(p.sy)})\n\t\t${drill}\n\t\t(layers "*.Cu" "*.Mask")\n\t\t(remove_unused_layers no)\n\t)`
}
const line = (layer: string, w: number, x1: number, y1: number, x2: number, y2: number): string =>
  `\t(fp_line\n\t\t(start ${n(x1)} ${n(y1)})\n\t\t(end ${n(x2)} ${n(y2)})\n\t\t(stroke\n\t\t\t(width ${w})\n\t\t\t(type solid)\n\t\t)\n\t\t(layer "${layer}")\n\t)`
const rect = (layer: string, w: number, x1: number, y1: number, x2: number, y2: number): string =>
  [line(layer, w, x1, y1, x2, y1), line(layer, w, x2, y1, x2, y2), line(layer, w, x2, y2, x1, y2), line(layer, w, x1, y2, x1, y1)].join("\n")
const circle = (layer: string, cx: number, cy: number, r: number): string =>
  `\t(fp_circle\n\t\t(center ${n(cx)} ${n(cy)})\n\t\t(end ${n(cx + r)} ${n(cy)})\n\t\t(stroke\n\t\t\t(width 0.1)\n\t\t\t(type solid)\n\t\t)\n\t\t(fill no)\n\t\t(layer "${layer}")\n\t)`
const text = (kind: string, value: string, x: number, y: number, layer: string): string =>
  `\t(property "${kind}" "${value}"\n\t\t(at ${n(x)} ${n(y)} 0)\n\t\t(layer "${layer}")\n\t\t(effects\n\t\t\t(font\n\t\t\t\t(size 1 1)\n\t\t\t\t(thickness 0.15)\n\t\t\t)\n\t\t)\n\t)`
/** Body plan in this frame: r (toward the pins) is -x, so far side x = shaft + 5.5, pin side x = shaft - 6.5. */
export const BODY_RECT = { xMin: SHAFT.x - BODY.pinSide.value, xMax: SHAFT.x + BODY.farSide.value, yMin: SHAFT.y - BODY.width.value / 2, yMax: SHAFT.y + BODY.width.value / 2 }
const CRT = 0.25
const crt = {
  xMin: Math.min(BODY_RECT.xMin, -PIN_PAD / 2) - CRT, xMax: BODY_RECT.xMax + CRT,
  yMin: Math.min(BODY_RECT.yMin, SHAFT.y - LUG_T - LUG_PAD.across / 2) - CRT, yMax: Math.max(BODY_RECT.yMax, SHAFT.y + LUG_T + LUG_PAD.across / 2) - 0 + CRT,
}
const DESCR = `Potentiometer, Bourns PTV09A-6 (horizontal/rear mount, metal threaded M9 x 0.75 bushing), shaft perpendicular to the board. Holes from the datasheet's RECOMMENDED PCB LAYOUT (HORIZONTAL/REAR MOUNT), PTV09 Series REV. 01/25 p. 1: pins 3 x ${LAYOUT.pinHole.value} +0.2/-0 at ${PIN_PITCH} pitch, ${PIN_R} from the lug line; lug slots ${LAYOUT.slotAlong.value} x ${LAYOUT.slotAcross.value} +0.2/-0, ${LAYOUT.slotOuterSpan.value} over their outer edges (centres +-${n(LUG_T)}), the shaft on the lug line. Pad copper: the ${RING} component-hole ring of docs/standards/pcbway-fab-rules.md (not printed on the datasheet). The slots are plated, ${(LAYOUT.slotAlong.value / LAYOUT.slotAcross.value).toFixed(2)}:1, under PCBWay's 2:1 normal-process ratio (medium difficulty). Body 10.0 x 12.0 (5.5 / 6.5 about the axis, p. 3). A boss Ø${BODY.bossDia.value} on the axis, ${BODY.boss.value} +-0.3 behind the rear plane, is drawn on p. 3 and has no hole in the layout: drawn here on F.Fab only, OPEN. Pin numbering as KiCad's PTV09A-1. https://www.mouser.com/datasheet/3/40/1/ptv09.pdf`
export function write(): void {
  const body = [
    `(footprint "${NAME}"`, "\t(version 20260206)", '\t(generator "h7_seed_prototype_small_pots")', '\t(layer "F.Cu")',
    `\t(descr "${DESCR}")`, '\t(tags "potentiometer bourns PTV09 9mm vertical threaded bushing")',
    text("Reference", "REF**", SHAFT.x, crt.yMin - 1, "F.SilkS"), text("Value", NAME, SHAFT.x, crt.yMax + 1, "F.Fab"),
    "\t(attr through_hole)",
    rect("F.Fab", 0.1, BODY_RECT.xMin, BODY_RECT.yMin, BODY_RECT.xMax, BODY_RECT.yMax),
    circle("F.Fab", SHAFT.x, SHAFT.y, 4.5), circle("F.Fab", SHAFT.x, SHAFT.y, BODY.bossDia.value / 2),
    rect("F.SilkS", 0.12, BODY_RECT.xMin - 0.11, BODY_RECT.yMin - 0.11, BODY_RECT.xMax + 0.11, BODY_RECT.yMax + 0.11),
    rect("F.CrtYd", 0.05, crt.xMin, crt.yMin, crt.xMax, crt.yMax),
    ...PADS.map(pad), "\t(embedded_fonts no)", ")", "",
  ]
  fs.writeFileSync(FILE, body.join("\n"))
}
/** Pad by pad against the KiCad library footprint. */
export function compare(): readonly string[] {
  const lib = readFootprintGeometry(path.join(defaultFootprintDir(defaultKicadCli()), "Potentiometer_THT.pretty", "Potentiometer_Bourns_PTV09A-1_Single_Vertical.kicad_mod"))
  return PADS.map((p) => {
    const q = lib.pads.find((k) => k.number === p.n && Math.hypot(k.x - p.x, k.y - p.y) < 0.6)
    const mine = `${p.n} at (${n(p.x)}, ${n(p.y)}) ${p.shape} ${n(p.sx)} x ${n(p.sy)}, drill ${n(p.dx)}${p.dx === p.dy ? "" : ` x ${n(p.dy)}`}`
    return q === undefined ? `${mine} | KiCad: no pad there` : `${mine} | KiCad: ${q.number} at (${n(q.x)}, ${n(q.y)}) ${n(q.width)} x ${n(q.height)}, offset ${n(Math.hypot(q.x - p.x, q.y - p.y))}`
  })
}
if (import.meta.main) {
  write()
  console.log(`wrote ${FILE}`)
  for (const l of compare()) console.log(l)
}
