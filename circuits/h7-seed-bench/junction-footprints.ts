/**
 * Junction footprints of the h7 Seed bench board (plan Task 2; CR-BENCH-JUNCTION-FOOTPRINTS, CR-BENCH-WIRE-HOLE,
 * CR-BENCH-PIN-NAMES in docs/h7-seed-bench/decisions.md).
 *
 * A junction is a labelled row of through-hole pads a lab wire is soldered to. Each footprint is generated here into the
 * bench's project library (`footprints.pretty`, nickname `h7_seed_bench`):
 *
 * - its pads are the installed `Connector_PinHeader_2.54mm:PinHeader_1x0N_P2.54mm_Vertical`'s, read from the KiCad install
 *   when the library is written (position, shape, size, drill, layers), with the pad NUMBER replaced by the pin name;
 * - each pin name is on F.SilkS beside its pad, and the Value field (the item name) is on F.SilkS above the row;
 * - the pad drill is the header's 1.0 mm, which exceeds the 22 AWG stranded conductor by more than 0.2 mm.
 *
 * `bun circuits/h7-seed-bench/junction-footprints.ts` rewrites the committed library; a test compares it byte for byte.
 */
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import { H7_SEED_BENCH_LIBRARY } from "./footprint-library.ts"

/**
 * Conductor diameter of 22 AWG 7/30 stranded tinned copper: .030 in = 0.762 mm. Quabbin 7535, REVISION 03 (revised
 * 3/9/05), section 1 CONSTRUCTION, https://www.quabbin.com/sites/default/files/datasheets/7535-1.pdf (CR-BENCH-WIRE-HOLE).
 */
export const WIRE_22AWG_CONDUCTOR_MM = 0.762

/** The least a junction hole must exceed the conductor by (CR-BENCH-WIRE-HOLE). */
export const WIRE_HOLE_MARGIN_MM = 0.2

const TEXT_SIZE_MM = 1
const TEXT_STROKE_MM = 0.15
const PIN_TEXT_X_MM = 1.3
const VALUE_TEXT_Y_MM = -2.4

export interface JunctionFootprintSpec {
  readonly name: string
  readonly pins: readonly string[]
}

function spec(pins: readonly string[]): JunctionFootprintSpec {
  const label = pins.map((pin) => (pin === "+9V" ? "9V" : pin)).join("-")
  return { name: `Junction_1x0${pins.length}_P2.54mm_${label}`, pins }
}

/** CR-BENCH-PIN-NAMES, in pad order. */
export const JUNCTION_SPECS: readonly JunctionFootprintSpec[] = [
  spec(["GND", "NODE", "VREF", "BTN"]),
  spec(["T", "S"]),
  spec(["T", "S", "TN"]),
  spec(["T", "R", "S", "RN"]),
  spec(["T", "R", "S"]),
  spec(["T", "R"]),
  spec(["SW", "GND"]),
  spec(["+9V", "GND"]),
]

/** Pin list (joined by "-", `+9V` as written) to fpid. */
export const JUNCTION_FOOTPRINTS: Readonly<Record<string, string>> = Object.fromEntries(
  JUNCTION_SPECS.map((entry) => [entry.pins.join("-"), `h7_seed_bench:${entry.name}`]),
)

function need(node: SNode, name: string): SNode {
  const found = child(node, name)
  if (found === undefined) {
    throw new Error(`installed footprint form (${node.name}) has no (${name}) child; the KiCad library changed, re-verify the pad copy`)
  }
  return found
}

function installedHeaderPads(count: number): readonly SNode[] {
  const root = process.env["KICAD_FOOTPRINTS"] ?? defaultFootprintDir(KICAD_CLI)
  const file = path.join(root, "Connector_PinHeader_2.54mm.pretty", `PinHeader_1x0${count}_P2.54mm_Vertical.kicad_mod`)
  if (!fs.existsSync(file)) {
    throw new Error(`installed footprint ${file} is missing; install KiCad or set KICAD_FOOTPRINTS. Pads are copied from it, never typed`)
  }
  const pads = children(parseSexpr(fs.readFileSync(file, "utf8")), "pad")
  if (pads.length !== count) throw new Error(`${file} has ${pads.length} pads, expected ${count}`)
  return pads
}

function textForm(text: string, x: number, y: number, justify: string): string {
  const justifyLine = justify === "" ? "" : `\n\t\t\t(justify ${justify})`
  return `\t(fp_text user "${text}"
\t\t(at ${x} ${y})
\t\t(layer "F.SilkS")
\t\t(effects
\t\t\t(font
\t\t\t\t(size ${TEXT_SIZE_MM} ${TEXT_SIZE_MM})
\t\t\t\t(thickness ${TEXT_STROKE_MM})
\t\t\t)${justifyLine}
\t\t)
\t)
`
}

function padForm(pad: SNode, pin: string): string {
  const at = need(pad, "at").atoms
  const size = need(pad, "size").atoms
  const drill = need(pad, "drill").atoms
  const layers = need(pad, "layers").atoms.map((layer) => `"${layer}"`).join(" ")
  const shape = pad.atoms[2]
  if (shape === undefined) throw new Error(`installed pad ${pad.atoms[0] ?? "?"} has no shape`)
  const hole = Number(drill[0])
  if (hole - WIRE_22AWG_CONDUCTOR_MM < WIRE_HOLE_MARGIN_MM) {
    throw new Error(`header drill ${hole} mm is under the 22 AWG conductor ${WIRE_22AWG_CONDUCTOR_MM} mm plus ${WIRE_HOLE_MARGIN_MM} mm (CR-BENCH-WIRE-HOLE)`)
  }
  return `\t(pad "${pin}" thru_hole ${shape}
\t\t(at ${at[0]} ${at[1]})
\t\t(size ${size[0]} ${size[1]})
\t\t(drill ${drill[0]})
\t\t(layers ${layers})
\t\t(remove_unused_layers no)
\t)
`
}

/** The `.kicad_mod` text of one junction. */
export function junctionFootprint(entry: JunctionFootprintSpec): string {
  const pads = installedHeaderPads(entry.pins.length)
  const lastPad = pads.at(-1)
  if (lastPad === undefined) throw new Error(`no installed pads for ${entry.name}`)
  const lastY = Number(need(lastPad, "at").atoms[1])
  const longest = Math.max(...entry.pins.map((pin) => pin.length))
  const right = Math.round((PIN_TEXT_X_MM + longest * TEXT_SIZE_MM + 0.25) * 100) / 100
  const fabRight = 1.27
  const body = entry.pins
    .map((pin, index) => {
      const pad = pads[index]
      if (pad === undefined) throw new Error(`no installed pad ${index}`)
      return padForm(pad, pin) + textForm(pin, PIN_TEXT_X_MM, Number(need(pad, "at").atoms[1]), "left")
    })
    .join("")
  return `(footprint "${entry.name}"
\t(version 20260206)
\t(generator "h7_seed_bench_junction")
\t(generator_version "10.0")
\t(layer "F.Cu")
\t(descr "Junction: ${entry.pins.length} through-hole pads for lab wires, named ${entry.pins.join(" ")}. Pads copied from Connector_PinHeader_2.54mm:PinHeader_1x0${entry.pins.length}_P2.54mm_Vertical (1.0 mm drill, over the 22 AWG 7/30 conductor .030 in = 0.762 mm by 0.238 mm; Quabbin 7535 rev 03). CR-BENCH-JUNCTION-FOOTPRINTS.")
\t(tags "junction wire pads THT 2.54mm")
\t(property "Reference" "REF**"
\t\t(at 0 ${lastY + 2.38} 0)
\t\t(layer "F.Fab")
\t\t(effects
\t\t\t(font
\t\t\t\t(size ${TEXT_SIZE_MM} ${TEXT_SIZE_MM})
\t\t\t\t(thickness ${TEXT_STROKE_MM})
\t\t\t)
\t\t)
\t)
\t(property "Value" "${entry.name}"
\t\t(at 0 ${VALUE_TEXT_Y_MM} 0)
\t\t(layer "F.SilkS")
\t\t(effects
\t\t\t(font
\t\t\t\t(size ${TEXT_SIZE_MM} ${TEXT_SIZE_MM})
\t\t\t\t(thickness ${TEXT_STROKE_MM})
\t\t\t)
\t\t)
\t)
\t(attr through_hole)
\t(duplicate_pad_numbers_are_jumpers no)
\t(fp_rect
\t\t(start -1.77 -3.1)
\t\t(end ${right} ${lastY + 1.77})
\t\t(stroke
\t\t\t(width 0.05)
\t\t\t(type solid)
\t\t)
\t\t(fill no)
\t\t(layer "F.CrtYd")
\t)
\t(fp_rect
\t\t(start -1.27 -1.27)
\t\t(end ${fabRight} ${lastY + 1.27})
\t\t(stroke
\t\t\t(width 0.1)
\t\t\t(type solid)
\t\t)
\t\t(fill no)
\t\t(layer "F.Fab")
\t)
${body}\t(embedded_fonts no)
)
`
}

export function writeJunctionLibrary(dir: string): void {
  fs.mkdirSync(dir, { recursive: true })
  for (const entry of JUNCTION_SPECS) {
    fs.writeFileSync(path.join(dir, `${entry.name}.kicad_mod`), junctionFootprint(entry))
  }
}

if (import.meta.main) writeJunctionLibrary(H7_SEED_BENCH_LIBRARY)
