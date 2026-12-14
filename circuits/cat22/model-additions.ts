// Parts the CAT22 card model adds that are not on the sheet (src-loc-cat22-schematic,
// AOC441/3 Issue 4): U33 in docs/cat22/unresolved-card-model.md, recorded in
// docs/cat22/model-additions.md. Kept apart from the sheet data (circuits/cat22/sheet/),
// which they never touch; every id is prefixed `model_` so no addition can be mistaken for
// a sheet part, and cat22Card (index.ts) applies them.
//
// Why: series pairs of electrolytics leave their junction with no DC path, so a whole-card
// operating point or transient is singular there. Each addition is a leakage resistor in
// parallel with one capacitor of such a pair, between that capacitor's own two terminals,
// which is where real leakage flows. A shunt from the junction to ground would add a path
// the circuit does not have.
//
// Value: the resistance at a cited leakage-current limit for the capacitor's class, at its
// rated voltage (LEAKAGE_BASIS). A limit bounds the leakage from above and so the
// resistance from below; it says nothing of the real conductance at the operating bias.
// Every addition is therefore labelled "numerical stabilization" and classed Estimated,
// and no result may be read as depending on the exact value. The sensitivity record
// (docs/cat22/transcription-simulated.md, "Model additions: sensitivity") is what shows
// whether one does.
import { circuit } from "../../lib/model/builder.ts"
import { parseValue } from "../../lib/model/units.ts"
import type { Network } from "../../lib/model/types.ts"
import { CARD_BLOCKS } from "./build.ts"
import type { EvidenceClass, SheetBlock, SheetPart } from "./sheet/types.ts"

export interface ModelAddition {
  readonly role: string // e.g. "model_leakage_summation_clipper_coupling_c1"
  readonly kind: "resistor"
  readonly value: string
  readonly pins: Readonly<Record<string, string>>
  readonly evidence: EvidenceClass // Estimated
  readonly label: "numerical stabilization" // stated on every addition
  readonly across: string // designator of the capacitor it parallels
  readonly basis: string // why this magnitude, with its source
}

// The cited limit: Panasonic, Aluminum Electrolytic Capacitors, Radial Lead Type, M-A
// series (general purpose, 85 °C 2000 h, 6.3 V to 100 V), datasheet dated 1-Sep-25,
// https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf,
// Specifications, "Leakage current" (6.3 V to 100 V): I <= 0.01 CV or 3 µA (the greater),
// 2 minutes after reaching rated voltage, 20 °C, with C in µF and V the rated voltage in V.
// The M-A series is a present-day part, not what Dolby fitted; it stands for the class
// (general-purpose aluminium electrolytic).
const LIMIT_PER_CV_UA = 0.01 // µA per µF·V
const LIMIT_FLOOR_UA = 3 // µA
export const LEAKAGE_SOURCE = "Panasonic M-A series datasheet (1-Sep-25), Specifications, Leakage current: " +
  "I <= 0.01 CV or 3 µA, the greater, 2 min after reaching rated voltage, 20 °C " +
  "(https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf)"

// The series-electrolytic pairs whose junctions have no DC path (U33), one designator per
// capacitor: C532/C531 on summation_clipper_coupling_mid; each compressor's Cn00/Cn01 on
// compressor_band<n>_input_coupling_mid; and each compressor's Cn05/Cn04 (the limiter's
// coupling pair) on compressor_band<n>_limiter_coupling_mid. Nine junctions, eighteen
// additions: a census of the carried sheet for nets reached only by capacitors finds these
// nine and no others (tests/circuits/cat22-model-additions.test.ts logs it).
export const LEAKAGE_ACROSS: readonly string[] = [
  "C531", "C532",
  "C100", "C101", "C200", "C201", "C300", "C301", "C400", "C401",
  "C104", "C105", "C204", "C205", "C304", "C305", "C404", "C405",
]

const CARD_PARTS: ReadonlyMap<string, SheetPart> = new Map(
  CARD_BLOCKS.flatMap((b) => b.parts).map((p) => [p.designator, p]))

function sheetCapacitor(designator: string): SheetPart {
  const part = CARD_PARTS.get(designator)
  if (part === undefined) throw new Error(`model addition across ${designator}: no such part on the card`)
  if (part.kind !== "capacitor") throw new Error(`model addition across ${designator}: it is a ${part.kind}, not a capacitor`)
  return part
}

// Rounds to three significant figures and writes ohms in exponent form, which parseValue
// reads exactly.
function ohms(value: number): string {
  return Number(value.toPrecision(3)).toExponential()
}

// The leakage resistor across one sheet electrolytic, from its print and rating.
function leakageAcross(designator: string): ModelAddition {
  const part = sheetCapacitor(designator)
  if (!("printed" in part.value)) throw new Error(`model addition across ${designator}: the capacitor has no printed value`)
  if (part.rating === undefined) throw new Error(`model addition across ${designator}: the capacitor has no rated voltage`)
  const microfarads = Number((parseValue(part.value.printed) * 1e6).toPrecision(6))
  const volts = parseValue(part.rating.replace(/V$/, ""))
  const proportional = LIMIT_PER_CV_UA * microfarads * volts
  const limit = Math.max(proportional, LIMIT_FLOOR_UA)
  const resistance = volts / (limit * 1e-6)
  const which = proportional > LIMIT_FLOOR_UA ? `> ${LIMIT_FLOOR_UA} µA` : `< ${LIMIT_FLOOR_UA} µA`
  return {
    role: `model_leakage_${part.role}`,
    kind: "resistor",
    value: ohms(resistance),
    pins: { a: part.pins.a, b: part.pins.b },
    evidence: "Estimated",
    label: "numerical stabilization",
    across: designator,
    basis: `Leakage at the cited limit for a ${part.value.printed}/${part.rating} general-purpose aluminium ` +
      `electrolytic: 0.01 x ${microfarads} µF x ${volts} V = ${proportional.toPrecision(3)} µA ${which}, so ` +
      `${limit.toPrecision(3)} µA; ${volts} V / ${limit.toPrecision(3)} µA = ${(resistance / 1e6).toPrecision(3)} Mohm. ` +
      LEAKAGE_SOURCE,
  }
}

export const CAT22_MODEL_ADDITIONS: readonly ModelAddition[] = LEAKAGE_ACROSS.map(leakageAcross)

/** Test and sensitivity hook: every addition's resistance multiplied by `scale`. */
export function scaledAdditions(scale: number): readonly ModelAddition[] {
  if (!Number.isFinite(scale) || scale <= 0) throw new Error(`addition scale must be finite and positive, got ${scale}`)
  return CAT22_MODEL_ADDITIONS.map((a) => ({ ...a, value: ohms(parseValue(a.value) * scale) }))
}

// The additions whose capacitor is a part of `block`: for a network built from a subset of
// the sheet.
export function additionsWithin(additions: readonly ModelAddition[], block: SheetBlock): readonly ModelAddition[] {
  const carried = new Set(block.parts.map((p) => p.designator))
  return additions.filter((a) => carried.has(a.across))
}

// `network` with `additions` added. Each addition's capacitor must be in the network, under
// its sheet role, and no addition may reuse an existing id.
export function applyModelAdditions(network: Network, additions: readonly ModelAddition[]): Network {
  const ids = new Set(network.components.map((c) => c.id))
  const b = circuit()
  for (const component of network.components) b.add(component)
  for (const addition of additions) {
    if (!addition.role.startsWith("model_")) throw new Error(`model addition ${addition.role} is not prefixed model_`)
    if (ids.has(addition.role)) throw new Error(`model addition ${addition.role} collides with a component of the network`)
    const capacitor = sheetCapacitor(addition.across)
    if (!ids.has(capacitor.role)) {
      throw new Error(`model addition ${addition.role}: its capacitor ${addition.across} (${capacitor.role}) is not in the network`)
    }
    b.resistor(addition.role, addition.value, addition.pins)
    ids.add(addition.role)
  }
  for (const [port, n] of Object.entries(network.ports)) b.port(port, n)
  return b.done()
}
