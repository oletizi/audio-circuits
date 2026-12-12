// The forced deck of the gain-stage sweep, and its unforced baseline (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 3; operator decision 1).
//
// The card is referenceNetwork("stock", NOMINAL): the refitted card in the encoder composition,
// record mode, rails ideal at CAT22_ENCODER_RAILS, pin 4 read at OUTPUT_LOAD_OHMS. In the forced
// deck, for band n:
// - the control line (tp75/48/29/11) is held by an ideal DC source, through a port this module
//   adds to the resolved network (the control line is not a port of the card);
// - the deck's source (V1, an ideal sine, or AC 1 V on a DC offset) sits on the compressor input
//   (tp78/51/32/14), at that node's own baseline DC, so the band-filter output stage and the
//   detector pick-off Rn26 keep their bias (Review Focus 1);
// - pin 10 is held at 0 V by an ideal DC source, and carries no other source (Review Focus 2).
// The other bands are unforced and carry no signal.
//
// Every net is read from the sheet (COMPRESSOR_BAND<n>), by the part that defines it, and
// checked against the card; nothing is taken from the plan's table.
import { operatingPoint } from "../../circuits/cat22/reference/ac.ts"
import {
  NOMINAL, REFERENCE_ENVIRONMENT, referenceCard, referenceNetwork, withPerturbation,
} from "../../circuits/cat22/reference/network.ts"
import {
  COMPRESSOR_BAND1, COMPRESSOR_BAND2, COMPRESSOR_BAND3, COMPRESSOR_BAND4,
} from "../../circuits/cat22/sheet/compressors.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"
import type { ResolvedNetwork } from "../../lib/model/control-state.ts"
import { spiceNodeName, toSpiceNetlist, toSpiceTransientNetlist } from "../../lib/sim/netlist.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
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
}

export interface Baseline {
  readonly band: GainStageBand
  readonly controlVolts: number
  readonly stimulusDcVolts: number
  readonly vgs: readonly [number, number] // Qn01, Qn02: V(gate) - V(source)
}

// The port this module adds to the resolved card for the forced control line. Its DC source
// is emitted as `V<PORT>`, so the deck reads back to it.
export const CONTROL_PORT = "gain_stage_control"
const PIN_10_PORT = "pin_10"

const SHEET: Readonly<Record<GainStageBand, SheetBlock>> = {
  1: COMPRESSOR_BAND1, 2: COMPRESSOR_BAND2, 3: COMPRESSOR_BAND3, 4: COMPRESSOR_BAND4,
}

function part(block: SheetBlock, designator: string): SheetPart {
  const found = block.parts.find((p) => p.designator === designator)
  if (found === undefined) throw new Error(`${block.block}: no part ${designator} on the sheet`)
  return found
}

function pin(p: SheetPart, name: string): string {
  const n = p.pins[name]
  if (n === undefined) throw new Error(`${p.designator}: no pin ${name} on the sheet`)
  return n
}

// The pin of a two-terminal part that is not `other`.
function otherEnd(p: SheetPart, other: string): string {
  const [a, b] = [pin(p, "a"), pin(p, "b")]
  if (a === other) return b
  if (b === other) return a
  throw new Error(`${p.designator}: neither end is on ${other}`)
}

function cardNets(): ReadonlySet<string> {
  const net = referenceNetwork("stock", NOMINAL)
  return new Set(net.components.flatMap((c) => c.units.flatMap((u) => Object.values(u.pins))))
}

// Band n's nets, read from the sheet:
// - fetGates: Qn01 and Qn02 gates; fetSource: their common source (the Qn00 emitter line);
// - control: the far end of Rn04 from Qn01's gate;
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
  const nodes: BandNodes = {
    control: otherEnd(part(block, `R${band}04`), fetGates[0]),
    stimulus: pin(part(block, `C${band}00`), "a"),
    output: pin(part(block, `Q${band}05`), "emitter"),
    limiter: otherEnd(part(block, `R${band}19`), "gnd"),
    fetGates,
    fetSource,
  }
  const nets = cardNets()
  for (const n of [nodes.control, nodes.stimulus, nodes.output, nodes.limiter, ...fetGates, fetSource]) {
    if (!nets.has(n)) throw new Error(`band ${band}: net ${n} read from the sheet is not on the stock card`)
  }
  return nodes
}

function voltage(op: ReadonlyMap<string, number>, net: string): number {
  const v = op.get(net)
  if (v === undefined || !Number.isFinite(v)) throw new Error(`gain-stage baseline: no finite voltage for ${net}`)
  return v
}

// The .op of the stock card with pin 10 held at 0 V (the reference environment's DC 0 source)
// and nothing forced. operatingPoint emits the deck without withPerturbation; under NOMINAL
// that is the same deck, because NOMINAL's FET is the model file's own (modelFileFet).
export async function gainStageBaseline(band: GainStageBand): Promise<Baseline> {
  const nodes = bandNodes(band)
  const op = await operatingPoint(referenceCard("stock", NOMINAL), REFERENCE_ENVIRONMENT,
    [nodes.control, nodes.stimulus, ...nodes.fetGates, nodes.fetSource])
  const source = voltage(op, nodes.fetSource)
  return {
    band,
    controlVolts: voltage(op, nodes.control),
    stimulusDcVolts: voltage(op, nodes.stimulus),
    vgs: [voltage(op, nodes.fetGates[0]) - source, voltage(op, nodes.fetGates[1]) - source],
  }
}

export interface ForcedNetwork {
  readonly network: ResolvedNetwork
  // The source on the stimulus port (amplitude 1 for the AC deck; the transient deck swaps in
  // its sine), pin 4 load, the rails plus the forced control line and pin 10 at 0 V.
  readonly environment: OperatingPointEnvironment
}

// The stock card with a port on band n's control line, and the forced environment.
export function forcedNetwork(band: GainStageBand, controlVolts: number): ForcedNetwork {
  if (!Number.isFinite(controlVolts)) throw new Error(`forcedNetwork: control voltage must be finite, got ${controlVolts}`)
  const nodes = bandNodes(band)
  const card = referenceNetwork("stock", NOMINAL)
  if (card.ports[CONTROL_PORT] !== undefined) throw new Error(`the stock card already has a port ${CONTROL_PORT}`)
  const stimulusPort = Object.keys(card.ports).find((k) => card.ports[k] === nodes.stimulus)
  if (stimulusPort === undefined) throw new Error(`band ${band}: the stimulus net ${nodes.stimulus} is not a port of the card`)
  if (card.ports[PIN_10_PORT] === undefined) throw new Error(`the stock card has no port ${PIN_10_PORT}`)
  if (REFERENCE_ENVIRONMENT.source.port !== PIN_10_PORT) {
    throw new Error(`the reference environment's source is on ${REFERENCE_ENVIRONMENT.source.port}, not ${PIN_10_PORT}: ` +
      "the forced deck moves that source to the stimulus node and holds pin 10 by a DC source instead")
  }
  return {
    network: { ...card, ports: { ...card.ports, [CONTROL_PORT]: nodes.control } },
    environment: {
      source: { port: stimulusPort, amplitude: 1, seriesOhms: 0 },
      load: REFERENCE_ENVIRONMENT.load,
      supplies: [
        ...REFERENCE_ENVIRONMENT.supplies,
        { port: CONTROL_PORT, volts: controlVolts },
        { port: PIN_10_PORT, volts: 0 },
      ],
      groundPort: REFERENCE_ENVIRONMENT.groundPort,
    },
  }
}

function checkBaseline(band: GainStageBand, baseline: Baseline): void {
  if (baseline.band !== band) {
    throw new Error(`a deck for band ${band} was given the baseline of band ${baseline.band}`)
  }
  if (!Number.isFinite(baseline.stimulusDcVolts)) {
    throw new Error(`band ${band}: baseline stimulus DC must be finite, got ${baseline.stimulusDcVolts}`)
  }
}

// The transient deck: a sine of `rmsVolts` (peak = sqrt(2) x RMS) at `frequencyHz` on the
// stimulus node, offset by the node's baseline DC.
export function forcedTransientDeck(band: GainStageBand, baseline: Baseline, controlVolts: number,
  rmsVolts: number, frequencyHz: number, settings: TransientSettings): string {
  checkBaseline(band, baseline)
  const { network, environment } = forcedNetwork(band, controlVolts)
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
  return withPerturbation(netlist, NOMINAL)
}

// The emitter writes the AC source as `V1 <node> 0 DC 0 AC <amplitude>`; it has no DC offset
// for an AC source, and DC 0 on the stimulus node would pull the band-filter output stage off
// its bias. So that one line's DC is set to the baseline, and anything else is refused.
function withSourceDc(netlist: string, node: string, dcVolts: number): string {
  const lines = netlist.split("\n")
  const prefix = `V1 ${node} 0 DC 0 AC `
  const at = lines.flatMap((l, i) => (l.startsWith(prefix) ? [i] : []))
  if (at.length !== 1) {
    throw new Error(`forced AC deck: expected exactly one source line "${prefix}...", found ${at.length}; ` +
      "the emitter's AC source format has changed")
  }
  const i = at[0]
  if (i === undefined) throw new Error("forced AC deck: source line index missing")
  const line = lines[i]
  if (line === undefined) throw new Error("forced AC deck: source line missing")
  lines[i] = `V1 ${node} 0 DC ${dcVolts.toExponential(12)} AC ${line.slice(prefix.length)}`
  return lines.join("\n")
}

// The small-signal AC deck at the single frequency `frequencyHz`: AC 1 V on the stimulus node,
// which sits at its baseline DC.
export function forcedAcDeck(band: GainStageBand, baseline: Baseline, controlVolts: number, frequencyHz: number): string {
  checkBaseline(band, baseline)
  const { network, environment } = forcedNetwork(band, controlVolts)
  const stimulusNet = network.ports[environment.source.port]
  if (stimulusNet === undefined) throw new Error(`forced network has no port ${environment.source.port}`)
  const netlist = toSpiceNetlist(network, {
    ...environment, sweep: { pointsPerDecade: 1, startHz: frequencyHz, stopHz: frequencyHz },
  })
  return withPerturbation(withSourceDc(netlist, spiceNodeName(stimulusNet), baseline.stimulusDcVolts), NOMINAL)
}
