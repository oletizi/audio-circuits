// The reference network of the CAT22 reference curves (C1-C6): the refitted card in the
// encoder composition, mode "record", in each variant, under the nominal model and the
// sensitivity perturbations; and the small-signal AC sampling every curve builds on.
//
// Fixture conventions: FET from lib/sim/models/SPF321_SHUNT.spice (VTO -3 V, IDSS 1.5 mA);
// rails ideal at CAT22_ENCODER_RAILS; pin 10 driven by an ideal source (0 ohm, 0 V offset,
// AC 1 V); pin 4 read at 1e12 ohm. Band-off rule: decision 5 (the band's mixing resistor
// Rn09 removed, its compressor still running).
import { resolveNetwork } from "../../../lib/model/control-state.ts"
import type { ResolvedNetwork } from "../../../lib/model/control-state.ts"
import type { Network } from "../../../lib/model/types.ts"
import { toSpiceNetlist, toSpiceTransientNetlist } from "../../../lib/sim/netlist.ts"
import type { TransientSettings, TransientStimulus } from "../../../lib/sim/transient-stimulus.ts"
import type { OperatingPointEnvironment, SweepModel } from "../../../lib/sim/netlist.ts"
import { CAT22_SUPPLIED } from "../fitted-values.ts"
import { OUTPUT_LOAD_OHMS } from "../fit/cat35-measure.ts"
import { withFetCandidate, modelFileFet } from "../fit/fet-candidate.ts"
import type { FetCandidate } from "../fit/fet-candidate.ts"
import { CAT22_ENCODER_RAILS, cat22CardWith } from "../index.ts"
import type { BandNumber } from "../index.ts"
import { REFINE_IDSS_MA } from "../../../tools/cat22-fit/evidence.ts"
import { scaledAdditions } from "../model-additions.ts"
import { sweepDeck } from "./ac.ts"
import type { Sample } from "./ac.ts"
import type { VariantId } from "./format.ts"

export interface Variant {
  readonly bandsOff: readonly BandNumber[]
  readonly label: string
  readonly internalCorrectnessOnly: boolean
}

export const VARIANTS: Readonly<Record<VariantId, Variant>> = {
  stock: { bandsOff: [], label: "Stock", internalCorrectnessOnly: false },
  "studio-trick": { bandsOff: [1, 2], label: "Studio trick (estimated)", internalCorrectnessOnly: false },
  "direct-path": { bandsOff: [1, 2, 3, 4], label: "Direct path (non-reference combination)", internalCorrectnessOnly: true },
  "band-1": { bandsOff: [2, 3, 4], label: "Band 1 only (non-reference combination, internal correctness)", internalCorrectnessOnly: true },
  "band-2": { bandsOff: [1, 3, 4], label: "Band 2 only (non-reference combination, internal correctness)", internalCorrectnessOnly: true },
  "band-3": { bandsOff: [1, 2, 4], label: "Band 3 only (non-reference combination, internal correctness)", internalCorrectnessOnly: true },
  "band-4": { bandsOff: [1, 2, 3], label: "Band 4 only (non-reference combination, internal correctness)", internalCorrectnessOnly: true },
}

export interface Perturbation {
  readonly id: string
  readonly fet: FetCandidate
  readonly additionsScale: number // the leakage additions' resistances are multiplied by this
}

export const NOMINAL: Perturbation = { id: "nominal", fet: modelFileFet(), additionsScale: 1 }

const REFIT_IDSS_AMPS = 0.0015
const REFIT_VTO = -3

function fetAt(vto: number, idssAmps: number): FetCandidate {
  return { vto, beta: idssAmps / (vto * vto) } // BETA = IDSS / VTO^2
}

function idssNeighbour(milliamps: number): Perturbation {
  if (!REFINE_IDSS_MA.includes(milliamps)) throw new Error(`IDSS ${milliamps} mA is not on the refinement grid`)
  return { id: `idss-${milliamps}`, fet: fetAt(REFIT_VTO, milliamps / 1000), additionsScale: 1 }
}

export const PERTURBATIONS: readonly Perturbation[] = [
  NOMINAL,
  { id: "leakage-x0.1", fet: NOMINAL.fet, additionsScale: 0.1 },
  { id: "leakage-x10", fet: NOMINAL.fet, additionsScale: 10 },
  { id: "vto-2", fet: fetAt(-2, REFIT_IDSS_AMPS), additionsScale: 1 },
  { id: "vto-4", fet: fetAt(-4, REFIT_IDSS_AMPS), additionsScale: 1 },
  idssNeighbour(1),
  idssNeighbour(2),
]

// The reference card in `variant` as an unresolved Network, with the perturbation's leakage
// scale applied (for callers such as operatingPoint, which resolve it themselves).
export function referenceCard(variant: VariantId, perturbation: Perturbation): Network {
  return cat22CardWith(
    { supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record", bandsOff: VARIANTS[variant].bandsOff },
    scaledAdditions(perturbation.additionsScale),
  )
}

// The reference card in `variant`, with the perturbation's leakage scale applied. It does NOT
// carry the perturbation's FET (a deck property): use referenceDeck to emit a deck.
export function referenceNetwork(variant: VariantId, perturbation: Perturbation): ResolvedNetwork {
  return resolveNetwork(referenceCard(variant, perturbation),{ potPositions: {}, switchPositions: {} })
}

// `netlist` with the perturbation's FET on the SPF321_SHUNT model line. The additions are
// already in the network.
export function withPerturbation(netlist: string, perturbation: Perturbation): string {
  return withFetCandidate(netlist, perturbation.fet)
}

// Pin 10 held at 0 V by the deck's source (DC 0, AC 1 V), pin 4 read at OUTPUT_LOAD_OHMS,
// the rails ideal at CAT22_ENCODER_RAILS.
export const REFERENCE_ENVIRONMENT: OperatingPointEnvironment = {
  source: { port: "pin_10", amplitude: 1, seriesOhms: 0 },
  load: { port: "pin_4", ohms: OUTPUT_LOAD_OHMS },
  supplies: Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts })),
  groundPort: "ground",
}

// The fixtures' grid: 20 x 10^(k/10) Hz, k = 0..30 (31 points; index 17 is 20 x 10^1.7 =
// 1002.37 Hz, which the records label "1000").
export const FIXTURE_SWEEP = { pointsPerDecade: 10, startHz: 20, stopHz: 20_000 }

// The AC deck of the reference network with the perturbation fully applied: leakage scale in
// the network, FET on the SPF321_SHUNT model line. Any caller that needs a deck must use
// this, not referenceNetwork + toSpiceNetlist, which would carry the nominal FET.
export function referenceDeck(variant: VariantId, perturbation: Perturbation, sweep: SweepModel): string {
  const resolved = referenceNetwork(variant, perturbation)
  return withPerturbation(toSpiceNetlist(resolved, { ...REFERENCE_ENVIRONMENT, sweep }), perturbation)
}

// A transient deck of the reference network with the perturbation fully applied (as
// referenceDeck, for transients), and the nodes to read: pin 10 (the source side) and pin 4.
export interface ReferenceTransientDeck {
  readonly netlist: string
  readonly inputNode: string
  readonly outputNode: string
}

export function referenceTransientDeck(variant: VariantId, perturbation: Perturbation,
  stimulus: TransientStimulus, settings: TransientSettings): ReferenceTransientDeck {
  const resolved = referenceNetwork(variant, perturbation)
  const inputNode = resolved.ports[REFERENCE_ENVIRONMENT.source.port]
  const outputNode = resolved.ports[REFERENCE_ENVIRONMENT.load.port]
  if (inputNode === undefined) throw new Error(`reference network has no port ${REFERENCE_ENVIRONMENT.source.port}`)
  if (outputNode === undefined) throw new Error(`reference network has no port ${REFERENCE_ENVIRONMENT.load.port}`)
  const netlist = toSpiceTransientNetlist(resolved, {
    source: { port: REFERENCE_ENVIRONMENT.source.port, seriesOhms: REFERENCE_ENVIRONMENT.source.seriesOhms, stimulus },
    load: REFERENCE_ENVIRONMENT.load,
    supplies: REFERENCE_ENVIRONMENT.supplies,
    groundPort: REFERENCE_ENVIRONMENT.groundPort,
    settings,
  })
  return { netlist: withPerturbation(netlist, perturbation), inputNode, outputNode }
}

// Complex voltages at `nets`: on the fixture grid, or at exactly `frequenciesHz`.
export async function acSamples(variant: VariantId, perturbation: Perturbation, nets: readonly string[],
  frequenciesHz?: readonly number[]): Promise<readonly Sample[]> {
  if (frequenciesHz === undefined) return sweepDeck(referenceDeck(variant, perturbation, FIXTURE_SWEEP), nets)
  const out: Sample[] = []
  for (const hz of frequenciesHz) {
    const one = await sweepDeck(
      referenceDeck(variant, perturbation, { pointsPerDecade: 1, startHz: hz, stopHz: hz }), nets)
    if (one.length !== 1) throw new Error(`expected one sweep point at ${hz} Hz, got ${one.length}`)
    out.push(...one)
  }
  return out
}
