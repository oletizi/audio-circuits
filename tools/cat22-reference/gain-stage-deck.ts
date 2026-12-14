// The forced deck of the gain-stage sweep, and its unforced baseline (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 3; operator decision 1 as
// amended by controller ruling P4).
//
// The card is referenceNetwork("stock", NOMINAL): the refitted card in the encoder composition,
// record mode, rails ideal at CAT22_ENCODER_RAILS, pin 4 read at OUTPUT_LOAD_OHMS. In the forced
// deck, for band n:
// - the loop is open: the integrator feed into the control line (Rn40, Dn07, Dn08) is removed,
//   and Dn06 with it (OPENED_ROLE_SUFFIXES says why);
// - the control line is forced through the held integrator charge: Cn06 (control line to the
//   Qn06 compensation emitter) is replaced by an ideal DC source between the same two nets,
//   solved so the line's DC is the requested voltage within 1 mV. The line keeps the card's
//   Qn06 -> Cn06 bootstrap, so the FET gates still carry their share of the drain AC through
//   Rn04/Rn13. No source runs from the control line to ground;
// - the deck's source (V1, an ideal sine, or AC 1 V on a DC offset) sits on the compressor input
//   (tp78/51/32/14), at that node's own baseline DC (Review Focus 1);
// - pin 10 is held at 0 V by an ideal DC source, and carries no other source (Review Focus 2).
// The other bands are unforced and carry no signal.
//
// Every net and every removed part is read from the sheet (COMPRESSOR_BAND<n>) and checked
// against the card; nothing is taken from the plan's table.
import { NOMINAL, REFERENCE_ENVIRONMENT, referenceCard, referenceNetwork, withPerturbation } from "../../circuits/cat22/reference/network.ts"
import { COMPRESSOR_BAND1, COMPRESSOR_BAND2, COMPRESSOR_BAND3, COMPRESSOR_BAND4 } from "../../circuits/cat22/sheet/compressors.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"
import { circuit } from "../../lib/model/builder.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import type { ResolvedComponent, ResolvedNetwork, ResolvedUnit } from "../../lib/model/control-state.ts"
import { spiceElementName } from "../../lib/sim/device-lines.ts"
import { spiceNodeName, toSpiceNetlist, toSpiceOperatingPointNetlist, toSpiceTransientNetlist } from "../../lib/sim/netlist.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"

export type GainStageBand = 1 | 2 | 3 | 4
export const GAIN_STAGE_BANDS: readonly GainStageBand[] = [1, 2, 3, 4]

export interface BandNodes {
  readonly control: string // the control line to the shunt-FET gates
  readonly stimulus: string // the compressor input (the band-filter output)
  readonly output: string // the compressor output net, named by its edge pin
  readonly limiter: string // the limiter diodes' test point
  readonly fetGates: readonly [string, string] // Qn01, Qn02
  readonly fetSource: string // the Qn00 emitter line, both FETs' source
  readonly compensation: string // Qn06's emitter, Cn06's far end from the control line
}

export interface Baseline {
  readonly band: GainStageBand
  readonly controlVolts: number
  readonly stimulusDcVolts: number
  readonly vgs: readonly [number, number] // Qn01, Qn02: V(gate) - V(source)
}

// The held integrator charge: the DC source that replaces Cn06, its solved value, and the
// control-line DC it gives.
export interface HeldControl {
  readonly band: GainStageBand
  readonly controlVolts: number // requested
  readonly holdVolts: number // V(control) - V(compensation), the source's value
  readonly achievedVolts: number // the forced deck's .op of the control line
  readonly iterations: number
}

// The element that replaces Cn06: positive on the control line, negative on the compensation net.
export const HOLD_SOURCE = "VGAIN_STAGE_HOLD"
export const HOLD_TOLERANCE_VOLTS = 1e-3 // ruling P4: within 1 mV
const HOLD_MAX_ITERATIONS = 8
const PIN_10_PORT = "pin_10"

// The parts the forced network removes, by their sheet role (compressor_band<n>_<suffix>).
// Dn06 goes too: with Dn07 removed, Dn06's cathode net (compressor_band<n>_integrator_diode_mid)
// would have no other pin, which the network validator refuses. A diode to a net with nothing
// else on it carries no current, DC or AC, so removing it changes nothing electrically.
export const OPENED_ROLE_SUFFIXES: readonly string[] = [
  "rectifier_integrator_r", // Rn40
  "rectifier_integrator_diode_1", // Dn06 (see above)
  "rectifier_integrator_diode_2", // Dn07
  "rectifier_integrator_release_diode", // Dn08
  "rectifier_integrator_c", // Cn06, replaced by HOLD_SOURCE
]

export const SHEET: Readonly<Record<GainStageBand, SheetBlock>> = {
  1: COMPRESSOR_BAND1, 2: COMPRESSOR_BAND2, 3: COMPRESSOR_BAND3, 4: COMPRESSOR_BAND4,
}

export function part(block: SheetBlock, designator: string): SheetPart {
  const found = block.parts.find((p) => p.designator === designator)
  if (found === undefined) throw new Error(`${block.block}: no part ${designator} on the sheet`)
  return found
}

export function partByRole(block: SheetBlock, role: string): SheetPart {
  const found = block.parts.filter((p) => p.role === role)
  if (found.length !== 1) throw new Error(`${block.block}: expected one part with role ${role}, found ${found.length}`)
  const [only] = found
  if (only === undefined) throw new Error(`${block.block}: no part with role ${role}`)
  return only
}

export function pin(p: SheetPart, name: string): string {
  const n = p.pins[name]
  if (n === undefined) throw new Error(`${p.designator}: no pin ${name} on the sheet`)
  return n
}

// The pin of a two-terminal part that is not `other`.
export function otherEnd(p: SheetPart, other: string): string {
  const [a, b] = [pin(p, "a"), pin(p, "b")]
  if (a === other) return b
  if (b === other) return a
  throw new Error(`${p.designator}: neither end is on ${other}`)
}

export function netsOf(network: ResolvedNetwork): ReadonlySet<string> {
  return new Set(network.components.flatMap((c) => c.units.flatMap((u) => Object.values(u.pins))))
}

// Band n's nets, read from the sheet:
// - fetGates: Qn01 and Qn02 gates; fetSource: their common source (the Qn00 emitter line);
// - control: the far end of Rn04 from Qn01's gate;
// - compensation: the far end of the integrator capacitor (Cn06) from the control line;
// - stimulus: Cn00's + plate (pin a), the compressor input;
// - output: Qn05's emitter (the compressor output, named by its edge pin);
// - limiter: Rn19's end away from ground, where Dn00/Dn01 sit.
// Throws when a part or pin is missing, or when a net is not on the stock card.
export function bandNodes(band: GainStageBand): BandNodes {
  const block = SHEET[band]
  const q01 = part(block, `Q${band}01`)
  const q02 = part(block, `Q${band}02`)
  const fetSource = pin(q01, "source")
  if (pin(q02, "source") !== fetSource) {
    throw new Error(`band ${band}: Q${band}01 and Q${band}02 sources differ on the sheet ` +
      `(${fetSource}, ${pin(q02, "source")}); Vgs needs one source net`)
  }
  const fetGates: readonly [string, string] = [pin(q01, "gate"), pin(q02, "gate")]
  const control = otherEnd(part(block, `R${band}04`), fetGates[0])
  const nodes: BandNodes = {
    control,
    stimulus: pin(part(block, `C${band}00`), "a"),
    output: pin(part(block, `Q${band}05`), "emitter"),
    limiter: otherEnd(part(block, `R${band}19`), "gnd"),
    fetGates,
    fetSource,
    compensation: otherEnd(partByRole(block, `compressor_band${band}_rectifier_integrator_c`), control),
  }
  const nets = netsOf(referenceNetwork("stock", NOMINAL))
  for (const n of [nodes.control, nodes.stimulus, nodes.output, nodes.limiter, ...fetGates, fetSource, nodes.compensation]) {
    if (!nets.has(n)) throw new Error(`band ${band}: net ${n} read from the sheet is not on the stock card`)
  }
  return nodes
}

export interface DetectorNodes {
  readonly mix: string // Cn07 pin a (its + plate): the detector amplifier's input
  readonly ampCollector: string // Qn07 collector
  readonly ampLoadOther: string // Rn29's end away from the collector
  readonly splitterCollector: string // Qn08 collector
  readonly splitterEmitter: string // Qn08 emitter
  readonly rectifier: string // the shared cathode net of Dn02 and Dn03
  readonly preIntegrator: string // Qn09 base
  readonly follower: string // Qn09 emitter
  readonly loadOhms: number // Rn29, as the stock network gives it
  // Device-current vectors (ngspice's @device[quantity], the device as the deck emits it):
  readonly ampCollectorCurrent: string // Qn07 collector, positive into the collector
  readonly loadCurrent: string // Rn29
  readonly feedbackCurrent: string // Rn28
  readonly splitterBaseCurrent: string // Qn08 base, positive into the base
  readonly splitterBiasCurrent: string // Rn30, the collector node's fifth branch (to ground)
  // +1 when the resistor's ngspice current (first node to second) flows into the collector
  // node, -1 when out of it; read from the card's pin order.
  readonly loadIntoCollector: 1 | -1
  readonly feedbackIntoCollector: 1 | -1
  readonly splitterBiasIntoCollector: 1 | -1
}

function cardComponent(card: ResolvedNetwork, p: SheetPart): ResolvedComponent {
  const found = card.components.find((c) => c.id === p.role)
  if (found === undefined) throw new Error(`${p.designator} (${p.role}) is not on the stock card`)
  return found
}

function onlyUnit(c: ResolvedComponent): ResolvedUnit {
  const [unit] = c.units
  if (c.units.length !== 1 || unit === undefined) throw new Error(`${c.id}: expected one unit, found ${c.units.length}`)
  return unit
}

function deviceCurrent(card: ResolvedNetwork, p: SheetPart, quantity: string): string {
  const c = cardComponent(card, p)
  return `@${spiceElementName(c, onlyUnit(c)).toLowerCase()}[${quantity}]`
}

// A resistor's ngspice current runs from its first node (pin a, as the emitter orders a
// resistor) to its second (pin b).
function intoNode(card: ResolvedNetwork, p: SheetPart, net: string): 1 | -1 {
  const { a, b } = onlyUnit(cardComponent(card, p)).pins
  if (a === net && b !== net) return -1
  if (b === net && a !== net) return 1
  throw new Error(`${p.designator}: the card's pins (${a}, ${b}) do not put exactly one end on ${net}`)
}

function ohmsOf(card: ResolvedNetwork, p: SheetPart): number {
  const ohms: unknown = Reflect.get(cardComponent(card, p).parameters, "ohms")
  if (typeof ohms !== "number" || !Number.isFinite(ohms) || ohms <= 0) {
    throw new Error(`${p.designator}: the stock card gives no positive finite resistance (got ${String(ohms)})`)
  }
  return ohms
}

// Band n's detector nets and device currents, read from the sheet and checked against the
// stock card. Throws, naming the band and the relation, unless:
// - the cathodes of Dn02 and Dn03 are one net;
// - Qn08's base is on Qn07's collector;
// - Qn09's base is on an end of Rn36;
// - every net is on the stock card;
// - the collector node's card branches are exactly Qn07's collector, Rn28, Rn29, Rn30 and
//   Qn08's base, so the saved currents close its current balance.
export function detectorNodes(band: GainStageBand): DetectorNodes {
  const block = SHEET[band]
  const fail = (relation: string): never => { throw new Error(`band ${band}: ${relation}`) }
  const [q07, q08, q09] = [part(block, `Q${band}07`), part(block, `Q${band}08`), part(block, `Q${band}09`)]
  const [r28, r29, r30, r36] = [part(block, `R${band}28`), part(block, `R${band}29`), part(block, `R${band}30`), part(block, `R${band}36`)]
  const ampCollector = pin(q07, "collector")
  const rectifier = pin(part(block, `D${band}02`), "cathode")
  const d03Cathode = pin(part(block, `D${band}03`), "cathode")
  if (d03Cathode !== rectifier) fail(`the cathodes of D${band}02 (${rectifier}) and D${band}03 (${d03Cathode}) are not one net`)
  if (pin(q08, "base") !== ampCollector) {
    fail(`Q${band}08's base (${pin(q08, "base")}) is not on Q${band}07's collector (${ampCollector})`)
  }
  const preIntegrator = pin(q09, "base")
  if (pin(r36, "a") !== preIntegrator && pin(r36, "b") !== preIntegrator) {
    fail(`Q${band}09's base (${preIntegrator}) is not on an end of R${band}36`)
  }
  const card = referenceNetwork("stock", NOMINAL)
  const nodes = {
    mix: pin(part(block, `C${band}07`), "a"),
    ampCollector,
    ampLoadOther: otherEnd(r29, ampCollector),
    splitterCollector: pin(q08, "collector"),
    splitterEmitter: pin(q08, "emitter"),
    rectifier,
    preIntegrator,
    follower: pin(q09, "emitter"),
  }
  const nets = netsOf(card)
  for (const [name, n] of Object.entries(nodes)) {
    if (!nets.has(n)) fail(`the ${name} net ${n} read from the sheet is not on the stock card`)
  }
  const branches = card.components
    .filter((c) => [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].includes(ampCollector))
    .map((c) => c.id).sort()
  const expected = [q07, q08, r28, r29, r30].map((p) => p.role).sort()
  if (branches.join() !== expected.join()) {
    fail(`the collector node ${ampCollector} carries ${branches.join(", ")} on the stock card, ` +
      `not exactly ${expected.join(", ")}; the saved currents would not close its balance`)
  }
  return {
    ...nodes,
    loadOhms: ohmsOf(card, r29),
    ampCollectorCurrent: deviceCurrent(card, q07, "ic"),
    loadCurrent: deviceCurrent(card, r29, "i"),
    feedbackCurrent: deviceCurrent(card, r28, "i"),
    splitterBaseCurrent: deviceCurrent(card, q08, "ib"),
    splitterBiasCurrent: deviceCurrent(card, r30, "i"),
    loadIntoCollector: intoNode(card, r29, ampCollector),
    feedbackIntoCollector: intoNode(card, r28, ampCollector),
    splitterBiasIntoCollector: intoNode(card, r30, ampCollector),
  }
}

// The ids (sheet roles) of the parts the forced network removes for `band`.
export function openedParts(band: GainStageBand): readonly string[] {
  return OPENED_ROLE_SUFFIXES.map((s) => partByRole(SHEET[band], `compressor_band${band}_${s}`).role)
}

function at(op: Readonly<Record<string, number>>, net: string, what: string): number {
  const v = op[spiceNodeName(net)]
  if (v === undefined || !Number.isFinite(v)) throw new Error(`${what}: no finite .op voltage for ${net}`)
  return v
}

async function unforcedOp(nets: readonly string[]): Promise<Readonly<Record<string, number>>> {
  const deck = withPerturbation(toSpiceOperatingPointNetlist(referenceNetwork("stock", NOMINAL), REFERENCE_ENVIRONMENT), NOMINAL)
  return runOperatingPoint({ netlist: deck, nodes: nets.map(spiceNodeName) })
}

// The .op of the stock card with pin 10 held at 0 V (the reference environment's DC 0 source)
// and nothing forced, with the nominal perturbation applied to the deck.
export async function gainStageBaseline(band: GainStageBand): Promise<Baseline> {
  const nodes = bandNodes(band)
  const op = await unforcedOp([nodes.control, nodes.stimulus, ...nodes.fetGates, nodes.fetSource])
  const v = (n: string): number => at(op, n, `band ${band} baseline`)
  return {
    band,
    controlVolts: v(nodes.control),
    stimulusDcVolts: v(nodes.stimulus),
    vgs: [v(nodes.fetGates[0]) - v(nodes.fetSource), v(nodes.fetGates[1]) - v(nodes.fetSource)],
  }
}

export interface ForcedNetwork {
  readonly network: ResolvedNetwork
  // The source on the stimulus port (amplitude 1 for the AC deck; the transient deck swaps in
  // its sine), pin 4 load, the rails plus pin 10 held at 0 V.
  readonly environment: OperatingPointEnvironment
  readonly nodes: BandNodes
}

// The source on band n's stimulus port, pin 10 held at 0 V; the card's load and rails.
function stimulusEnvironment(card: ResolvedNetwork, nodes: BandNodes): OperatingPointEnvironment {
  const stimulusPort = Object.keys(card.ports).find((k) => card.ports[k] === nodes.stimulus)
  if (stimulusPort === undefined) throw new Error(`the stimulus net ${nodes.stimulus} is not a port of the card`)
  if (card.ports[PIN_10_PORT] === undefined) throw new Error(`the stock card has no port ${PIN_10_PORT}`)
  if (REFERENCE_ENVIRONMENT.source.port !== PIN_10_PORT) {
    throw new Error(`the reference environment's source is on ${REFERENCE_ENVIRONMENT.source.port}, not ${PIN_10_PORT}: ` +
      "the forced deck moves that source to the stimulus node and holds pin 10 by a DC source instead")
  }
  return {
    source: { port: stimulusPort, amplitude: 1, seriesOhms: 0 },
    load: REFERENCE_ENVIRONMENT.load,
    supplies: [...REFERENCE_ENVIRONMENT.supplies, { port: PIN_10_PORT, volts: 0 }],
    groundPort: REFERENCE_ENVIRONMENT.groundPort,
  }
}

// The stock card with band n's loop opened (Rn40, Dn07, Dn08 and Cn06 removed, rebuilt through
// the builder so the result is validated), and the stimulus environment. The hold source that
// takes Cn06's place is added to the emitted deck (withHoldSource): the emitter has no floating
// DC source.
export function forcedNetwork(band: GainStageBand): ForcedNetwork {
  const nodes = bandNodes(band)
  const card = referenceCard("stock", NOMINAL)
  const removed = new Set(openedParts(band))
  const kept = card.components.filter((c) => !removed.has(c.id))
  if (card.components.length - kept.length !== removed.size) {
    throw new Error(`band ${band}: expected to remove ${[...removed].join(", ")} from the card; ` +
      `${card.components.length - kept.length} of them were on it`)
  }
  const b = circuit()
  for (const c of kept) b.add(c)
  for (const [port, n] of Object.entries(card.ports)) b.port(port, n)
  const network = resolveNetwork(b.done(), { potPositions: {}, switchPositions: {} })
  return { network, environment: stimulusEnvironment(network, nodes), nodes }
}

// `netlist` with the hold source added before its analysis line. Refuses a deck that already
// has an element of that name, or does not have exactly one analysis line.
export function withHoldSource(netlist: string, nodes: BandNodes, holdVolts: number): string {
  if (!Number.isFinite(holdVolts)) throw new Error(`hold source value must be finite, got ${holdVolts}`)
  const lines = netlist.split("\n")
  if (lines.some((l) => l.split(/\s+/)[0]?.toUpperCase() === HOLD_SOURCE)) {
    throw new Error(`deck already has an element ${HOLD_SOURCE}`)
  }
  const analysis = lines.flatMap((l, i) => (/^\.(op|ac|tran)\b/i.test(l) ? [i] : []))
  const [i] = analysis
  if (analysis.length !== 1 || i === undefined) throw new Error(`expected one analysis line, found ${analysis.length}`)
  const line = `${HOLD_SOURCE} ${spiceNodeName(nodes.control)} ${spiceNodeName(nodes.compensation)} DC ${holdVolts.toExponential(12)}`
  return [...lines.slice(0, i), line, ...lines.slice(i)].join("\n")
}

// The emitter writes the AC source as `V1 <node> 0 DC 0 AC <amplitude>`; it has no DC offset
// for an AC source, and DC 0 on the stimulus node would pull the band-filter output stage off
// its bias. So that one line's DC is set to the baseline, and anything else is refused.
function withSourceDc(netlist: string, node: string, dcVolts: number): string {
  const lines = netlist.split("\n")
  const prefix = `V1 ${node} 0 DC 0 AC `
  const found = lines.flatMap((l, i) => (l.startsWith(prefix) ? [i] : []))
  const [i] = found
  if (found.length !== 1 || i === undefined) {
    throw new Error(`expected exactly one source line "${prefix}...", found ${found.length}; ` +
      "the emitter's AC source format has changed")
  }
  lines[i] = `V1 ${node} 0 DC ${dcVolts.toExponential(12)} AC ${lines[i]?.slice(prefix.length)}`
  return lines.join("\n")
}

function checkBaseline(band: GainStageBand, baseline: Baseline): void {
  if (baseline.band !== band) throw new Error(`a deck for band ${band} was given the baseline of band ${baseline.band}`)
  if (!Number.isFinite(baseline.stimulusDcVolts)) {
    throw new Error(`band ${band}: baseline stimulus DC must be finite, got ${baseline.stimulusDcVolts}`)
  }
}

function forcedOpDeck(forced: ForcedNetwork, baseline: Baseline, holdVolts: number): string {
  const stimulusNode = spiceNodeName(forced.nodes.stimulus)
  const deck = withSourceDc(toSpiceOperatingPointNetlist(forced.network, forced.environment), stimulusNode, baseline.stimulusDcVolts)
  return withPerturbation(withHoldSource(deck, forced.nodes, holdVolts), NOMINAL)
}

// Solves the hold source so the forced deck's .op puts the control line at `controlVolts`
// within HOLD_TOLERANCE_VOLTS. Starts from controlVolts - V(compensation) of the unforced card,
// then sets hold = controlVolts - V(compensation) of the last forced .op until it is within
// tolerance; throws if it does not converge in HOLD_MAX_ITERATIONS.
export async function solveHold(band: GainStageBand, baseline: Baseline, controlVolts: number): Promise<HeldControl> {
  checkBaseline(band, baseline)
  if (!Number.isFinite(controlVolts)) throw new Error(`band ${band}: control voltage must be finite, got ${controlVolts}`)
  const forced = forcedNetwork(band)
  const { control, compensation } = forced.nodes
  let comp = at(await unforcedOp([compensation]), compensation, `band ${band} unforced`)
  for (let k = 1; k <= HOLD_MAX_ITERATIONS; k++) {
    const holdVolts = controlVolts - comp
    const op = await runOperatingPoint({ netlist: forcedOpDeck(forced, baseline, holdVolts), nodes: [control, compensation].map(spiceNodeName) })
    const achievedVolts = at(op, control, `band ${band} forced`)
    comp = at(op, compensation, `band ${band} forced`)
    if (Math.abs(achievedVolts - controlVolts) <= HOLD_TOLERANCE_VOLTS) {
      return { band, controlVolts, holdVolts, achievedVolts, iterations: k }
    }
  }
  throw new Error(`band ${band}: the hold source did not put the control line within ${HOLD_TOLERANCE_VOLTS} V ` +
    `of ${controlVolts} V in ${HOLD_MAX_ITERATIONS} .op iterations`)
}

// The forced .op deck at a solved hold (for checks of the forced operating point).
export function forcedOperatingPointDeck(band: GainStageBand, baseline: Baseline, held: HeldControl): string {
  checkBaseline(band, baseline)
  if (held.band !== band) throw new Error(`a deck for band ${band} was given the hold of band ${held.band}`)
  return forcedOpDeck(forcedNetwork(band), baseline, held.holdVolts)
}

// The transient deck: the control line forced to `controlVolts` (hold solved), a sine of
// `rmsVolts` (peak = sqrt(2) x RMS) at `frequencyHz` on the stimulus node, offset by the node's
// baseline DC.
export async function forcedTransientDeck(band: GainStageBand, baseline: Baseline, controlVolts: number,
  rmsVolts: number, frequencyHz: number, settings: TransientSettings): Promise<string> {
  const held = await solveHold(band, baseline, controlVolts)
  const { network, environment, nodes } = forcedNetwork(band)
  const netlist = toSpiceTransientNetlist(network, {
    source: {
      port: environment.source.port, seriesOhms: environment.source.seriesOhms,
      stimulus: { kind: "sine", amplitude: rmsVolts * Math.SQRT2, frequencyHz, offset: baseline.stimulusDcVolts },
    },
    load: environment.load,
    supplies: environment.supplies,
    groundPort: environment.groundPort,
    settings,
  })
  return withPerturbation(withHoldSource(netlist, nodes, held.holdVolts), NOMINAL)
}

function singleFrequencyAcDeck(network: ResolvedNetwork, environment: OperatingPointEnvironment, nodes: BandNodes,
  baseline: Baseline, frequencyHz: number): string {
  const netlist = toSpiceNetlist(network, { ...environment, sweep: { pointsPerDecade: 1, startHz: frequencyHz, stopHz: frequencyHz } })
  return withSourceDc(netlist, spiceNodeName(nodes.stimulus), baseline.stimulusDcVolts)
}

// The small-signal AC deck at the single frequency `frequencyHz`: the control line forced to
// `controlVolts` (hold solved), AC 1 V on the stimulus node, which sits at its baseline DC.
export async function forcedAcDeck(band: GainStageBand, baseline: Baseline, controlVolts: number, frequencyHz: number): Promise<string> {
  const held = await solveHold(band, baseline, controlVolts)
  const { network, environment, nodes } = forcedNetwork(band)
  const deck = singleFrequencyAcDeck(network, environment, nodes, baseline, frequencyHz)
  return withPerturbation(withHoldSource(deck, nodes, held.holdVolts), NOMINAL)
}

// The unforced card driven as the forced AC deck is (AC 1 V on the stimulus node at its
// baseline DC, pin 10 held at 0 V), with its loop closed and Cn06 in place: the comparison for
// the bootstrap check.
export function unforcedAcDeck(band: GainStageBand, baseline: Baseline, frequencyHz: number): string {
  checkBaseline(band, baseline)
  const nodes = bandNodes(band)
  const card = referenceNetwork("stock", NOMINAL)
  return withPerturbation(singleFrequencyAcDeck(card, stimulusEnvironment(card, nodes), nodes, baseline, frequencyHz), NOMINAL)
}
