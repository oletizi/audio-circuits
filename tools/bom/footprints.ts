/**
 * The footprint table: known KiCad footprints translated into the physical
 * facts a parts search needs (lead spacing, body size, package, pin order).
 * An unknown footprint throws, naming it and this table, rather than
 * guessing - a part search built on a guessed body size buys the wrong part.
 *
 * KEYED ON THE FOOTPRINT'S NAME, NEVER ITS LIBRARY. A project library that forks
 * a stock footprint keeps the stock name (`<project_lib>:C_Disc_..._LaidDown`), so
 * the library half of `<Library>:<Name>` says nothing about the body and is
 * dropped before any pattern is tried. Nothing here names a circuit, a board or
 * a library (the plan's Global Constraints).
 *
 * TO-92 PIN ORDER, FOR A BJT ONLY. Controller ruling: it comes from the circuit
 * module's PIN_NUMBERS["bjt"], as carried on BoardCircuit.pinNumbers - pin
 * number to pin name, sorted by pin number (e.g. 1 emitter, 2 base, 3
 * collector). A board that declares none is refused, naming the fix, rather
 * than assuming the 2N3904's E-B-C order for a part that might not share it.
 *
 * A TO-92 PART OF ANY OTHER KIND (controller ruling, 2026-12-25, overriding an
 * earlier one that asked PIN_NUMBERS for its own kind): its pin assignment is
 * fixed by its order code, which the circuit names in `part.mpn`, so it is
 * `to92-no-pinout` - no pinout compared (the position's envelope names the device,
 * whose pinout its datasheet fixes), and refused when the circuit names no part.
 *
 * NOTHING TO BUY. `NO_PART_FOOTPRINTS` names footprints that are features of the
 * board itself - a bare plated pad - so there is no part to buy. They are not
 * classified here; `physicalFor` refuses them, and tools/bom/needs.ts lists their
 * designators instead of deriving a line.
 */
import type { Component } from "../../lib/model/types.ts"
import type { PinNumbers } from "../../lib/kicad/from-network.ts"
import type { Mounting, Physical } from "./types.ts"

const NUMBER = "([0-9]+(?:\\.[0-9]+)?)"

const AXIAL_RESISTOR = new RegExp(`^R_Axial_DIN0207_.*_P${NUMBER}mm_.*$`)
const RADIAL_ELECTROLYTIC = new RegExp(`^CP_Radial_D${NUMBER}mm_P${NUMBER}mm$`)
// KiCad's C_Radial family: a NON-polarised radial body (a bipolar electrolytic, say),
// `D` its diameter, `H` its height, `P` the pitch. `H` is captured and DISCARDED: Specs
// has no height field, so there is nothing to compare it with (as for the disc's `W`).
const RADIAL_CAPACITOR = new RegExp(`^C_Radial_D${NUMBER}mm_H${NUMBER}mm_P${NUMBER}mm$`)
// KiCad's C_Disc family: a two-lead non-polarised capacitor body, `D` across the lead
// axis and `P` the pitch. Read off the library file rather than from memory -
// C_Disc_D5.0mm_W2.5mm_P2.50mm.kicad_mod (version 20260206) carries
// `descr "... pin pitch=2.50mm, diameter*width=5*2.5mm^2 ..."` with pads 1 and 2 at x 0
// and x 2.5. `W` is captured by the pattern and DISCARDED: it is the body's thickness,
// and tools/bom/catalog.ts has no Specs field to compare a thickness with, so there is
// nothing to check and nothing is invented. tests/bom/footprints.test.ts records this.
// Any suffix after the pitch (`_LaidDown`) is a mounting variant of the same body.
const DISC_CAPACITOR = new RegExp(`^C_Disc_D${NUMBER}mm_W${NUMBER}mm_P${NUMBER}mm(?:_(.+))?$`)
// Axial diode bodies, horizontal mount only: the JEDEC body and its SOD alias must agree.
const AXIAL_DIODE = new RegExp(`^D_(DO-35)_SOD27_P${NUMBER}mm_Horizontal$|^D_(DO-41)_SOD81_P${NUMBER}mm_Horizontal$`)
const TO92_INLINE = "TO-92_Inline"
const TO220 = /^TO-220-([0-9]+)_(Vertical|Horizontal_TabDown|Horizontal_TabUp)$/
const TRIMMER_RM065 = "Potentiometer_Runtron_RM-065_Vertical"
const PITCH_2_54_MM = 2.54
const PIN_HEADER = /^PinHeader_([0-9]+)x([0-9]+)_P2\.54mm_Vertical$/
const PIN_SOCKET = /^PinSocket_([0-9]+)x([0-9]+)_P2\.54mm_Vertical$/
const DIP = new RegExp(`^DIP-([0-9]+)_W${NUMBER}mm$`)
const TEST_LOOP = new RegExp(`^TestPoint_Loop_D${NUMBER}mm_Drill${NUMBER}mm$`)

/** Footprints drawn for one manufacturer's own body, whose part the circuit names by `part.mpn`. */
const MODULE_FOOTPRINTS: readonly { readonly pattern: RegExp; readonly what: string }[] = [
  { pattern: /^Relay_/, what: "Relay_* (relay)" },
  { pattern: /^Converter_DCDC_/, what: "Converter_DCDC_* (DC-DC converter)" },
  { pattern: /^SW_/, what: "SW_* (switch)" },
  { pattern: /^Jack_/, what: "Jack_* (jack)" },
  { pattern: /^R_LDR_/, what: "R_LDR_* (photoresistor)" },
  { pattern: /^L_Axial_/, what: "L_Axial_* (wound inductor)" },
]

/** A footprint that is a feature of the board itself, with no part to buy. */
export interface NoPartRule {
  readonly pattern: RegExp
  /** What it is, in words, for `BOM.md`. */
  readonly what: string
}

export const NO_PART_FOOTPRINTS: readonly NoPartRule[] = [
  // A plated through-hole pad a probe touches: the board's own copper, nothing fitted.
  { pattern: /^TestPoint_THTPad_/, what: "bare test pad" },
]

const KNOWN_FOOTPRINTS = [
  "R_Axial_DIN0207_*_P<p>mm_* (axial resistor)",
  "CP_Radial_D<d>mm_P<p>mm (radial electrolytic)",
  "C_Radial_D<d>mm_H<h>mm_P<p>mm (non-polarised radial capacitor)",
  "C_Disc_D<d>mm_W<w>mm_P<p>mm[_<variant>] (non-polarised two-lead capacitor)",
  "D_DO-35_SOD27_P<p>mm_Horizontal, D_DO-41_SOD81_P<p>mm_Horizontal (axial diode)",
  `${TO92_INLINE} (TO-92)`,
  "TO-220-<n>_{Vertical,Horizontal_TabDown,Horizontal_TabUp} (TO-220)",
  `${TRIMMER_RM065} (trimmer)`,
  "PinHeader_<r>x<n>_P2.54mm_Vertical (pin header)",
  "PinSocket_<r>x<n>_P2.54mm_Vertical (socket strip)",
  "DIP-<n>_W<w>mm (dual-in-line package)",
  "TestPoint_Loop_D<d>mm_Drill<d>mm (test loop)",
  ...MODULE_FOOTPRINTS.map((rule) => `${rule.what} named by part.mpn`),
].join(", ")

/** "Resistor_THT:R_Axial_DIN0207_..." -> "R_Axial_DIN0207_...": the footprint's name, without its library. */
export function footprintName(footprint: string): string {
  const colon = footprint.indexOf(":")
  return colon === -1 ? footprint : footprint.slice(colon + 1)
}

/** The no-part rule a footprint falls under, or undefined when it is a part to buy. */
export function noPartRuleFor(footprint: string): NoPartRule | undefined {
  const name = footprintName(footprint)
  return NO_PART_FOOTPRINTS.find((rule) => rule.pattern.test(name))
}

function parseMm(text: string, footprint: string, what: string): number {
  const value = Number(text)
  if (!Number.isFinite(value)) {
    throw new Error(`footprint "${footprint}": could not parse ${what} "${text}mm" as a number`)
  }
  return value
}

/** Pin number (as PIN_NUMBERS spells it) -> pin name, for a bjt, sorted ascending by pin number. */
function to92PinOrder(component: Component, pinNumbers: PinNumbers): readonly string[] {
  const kind = "bjt"
  const kindPins = pinNumbers[kind]
  if (kindPins === undefined || Object.keys(kindPins).length === 0) {
    throw new Error(
      `component "${component.id}" uses the TO-92 footprint, but the circuit declares no ` +
        'PIN_NUMBERS["bjt"], so its pin order (which lead is emitter, base or collector) is ' +
        'unknown. Add PIN_NUMBERS["bjt"] (canonical pin name -> footprint pin number) to the ' +
        "circuit module.",
    )
  }
  const nameByNumber = new Map<string, string>()
  for (const [name, number] of Object.entries(kindPins)) {
    const clash = nameByNumber.get(number)
    if (clash !== undefined) {
      throw new Error(
        `component "${component.id}": PIN_NUMBERS["${kind}"] maps both "${clash}" and "${name}" to pin ` +
          `${number}, so the TO-92 pin order is ambiguous.`,
      )
    }
    nameByNumber.set(number, name)
  }
  return [...nameByNumber.entries()]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, name]) => name)
}

/** A footprint that fixes no part by itself: the circuit must name one, or the line would match anything. */
function requireNamedPart(component: Component, footprint: string, what: string): void {
  if (component.part?.mpn === undefined) {
    throw new Error(
      `component "${component.id}": footprint "${footprint}" is a ${what}, which fixes no part by itself - ` +
        "its line is matched on the part's type alone - but the circuit names none. Add part.mpn to " +
        "the component's PartSpec.",
    )
  }
}

function rowsAndPins(match: RegExpExecArray): { readonly rows: number; readonly pins: number } {
  const rows = Number(match[1])
  return { rows, pins: rows * Number(match[2]) }
}

/** The patterns that need more than a name test, tried in turn; undefined when none matches. */
function parsedPhysical(name: string, footprint: string): Physical | undefined {
  const axial = AXIAL_RESISTOR.exec(name)
  if (axial !== null) {
    return { kind: "axial-resistor", body: "0207", leadSpacingMm: parseMm(axial[1], footprint, "lead spacing") }
  }
  const electrolytic = RADIAL_ELECTROLYTIC.exec(name)
  if (electrolytic !== null) {
    return {
      kind: "radial-electrolytic",
      maxDiameterMm: parseMm(electrolytic[1], footprint, "body diameter"),
      leadSpacingMm: parseMm(electrolytic[2], footprint, "lead spacing"),
    }
  }
  const radial = RADIAL_CAPACITOR.exec(name)
  if (radial !== null) {
    return {
      kind: "radial-capacitor",
      maxDiameterMm: parseMm(radial[1], footprint, "body diameter"),
      leadSpacingMm: parseMm(radial[3], footprint, "lead spacing"),
    }
  }
  const disc = DISC_CAPACITOR.exec(name)
  if (disc !== null) {
    return {
      kind: "disc-capacitor",
      maxDiameterMm: parseMm(disc[1], footprint, "body diameter"),
      leadSpacingMm: parseMm(disc[3], footprint, "lead spacing"),
      mounting: discMounting(disc[4], footprint),
    }
  }
  const diode = AXIAL_DIODE.exec(name)
  if (diode !== null) {
    return diode[1] === "DO-35"
      ? { kind: "axial-diode", body: "DO-35", leadSpacingMm: parseMm(diode[2], footprint, "lead spacing") }
      : { kind: "axial-diode", body: "DO-41", leadSpacingMm: parseMm(diode[4], footprint, "lead spacing") }
  }
  const to220 = TO220.exec(name)
  if (to220 !== null) {
    return { kind: "to220", pins: Number(to220[1]), mounting: to220[2] === "Vertical" ? "upright" : "laid-down" }
  }
  const header = PIN_HEADER.exec(name)
  if (header !== null) return { kind: "pin-header", ...rowsAndPins(header), pitchMm: PITCH_2_54_MM }
  const socket = PIN_SOCKET.exec(name)
  if (socket !== null) return { kind: "socket-strip", ...rowsAndPins(socket), pitchMm: PITCH_2_54_MM }
  const dip = DIP.exec(name)
  if (dip !== null) {
    return {
      kind: "dip",
      pins: Number(dip[1]),
      rowSpacingMm: parseMm(dip[2], footprint, "row spacing"),
      pitchMm: PITCH_2_54_MM,
    }
  }
  return undefined
}

/** A C_Disc variant's mounting: none is upright, `LaidDown` lies on the board. Any other variant
 * refuses: whether it stands up decides whether a height bound applies, and is not guessed. */
function discMounting(variant: string | undefined, footprint: string): Mounting {
  if (variant === undefined) return "upright"
  if (variant === "LaidDown") return "laid-down"
  throw new Error(
    `footprint "${footprint}" is a C_Disc body with the variant "_${variant}", which tools/bom/footprints.ts does ` +
      'not know. Only no variant (upright) and "_LaidDown" are read; add the new one deliberately, with a test.',
  )
}

/**
 * The physical facts a footprint implies. Throws on any footprint this table
 * does not recognise, naming it and the recognised set, and on a footprint with
 * nothing to buy (`NO_PART_FOOTPRINTS`), which has no physical facts to give.
 */
export function physicalFor(footprint: string, component: Component, pinNumbers: PinNumbers): Physical {
  const name = footprintName(footprint)
  const noPart = noPartRuleFor(footprint)
  if (noPart !== undefined) {
    throw new Error(
      `component "${component.id}": footprint "${footprint}" is a ${noPart.what}, which has nothing to buy, ` +
        "so it has no physical facts for a parts line. tools/bom/needs.ts lists it under \"nothing to " +
        "buy\" instead; ask nothingToBuy(), not physicalFor().",
    )
  }
  if (name === TO92_INLINE) {
    if (component.kind === "bjt") return { kind: "to92", pinOrder: to92PinOrder(component, pinNumbers) }
    requireNamedPart(component, footprint, "TO-92 part whose pinout its order code fixes")
    return { kind: "to92-no-pinout" }
  }
  if (name === TRIMMER_RM065) {
    return { kind: "trimmer", package: "RM-065" }
  }
  if (TEST_LOOP.test(name)) {
    requireNamedPart(component, footprint, "test loop")
    return { kind: "test-loop" }
  }
  const module = MODULE_FOOTPRINTS.find((rule) => rule.pattern.test(name))
  if (module !== undefined) {
    requireNamedPart(component, footprint, module.what)
    return { kind: "module", footprintName: name }
  }
  const parsed = parsedPhysical(name, footprint)
  if (parsed !== undefined) return parsed
  throw new Error(
    `component "${component.id}": footprint "${footprint}" is not one of the footprints ` +
      `tools/bom/footprints.ts recognises, by name in any library (${KNOWN_FOOTPRINTS}). Add it there, ` +
      "with a test, before deriving parts-list needs from it.",
  )
}
