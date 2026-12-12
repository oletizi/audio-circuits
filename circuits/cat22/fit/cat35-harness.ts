// The per-band Cat. 35 harness: one band's compressor, the emitter follower its drive pin
// feeds, and the common line loaded as on the card, driven at the drive pin and read at the
// output pin (src-360-manual pp. 57-58 [ed-360-manual]; docs/cat22/fitting.md).
//
// Modelling choices, each stated:
// - Network: the band's compressor block (COMPRESSORS), with its five AOT values from the
//   candidate; the emitter follower whose base is the drive pin, with the parts on its
//   emitter net from its filter block (rail and ground nets are ideal sources, so no part is
//   taken for them):
//     band 1: Q182 (BC168, pin F), R186; band 2: Q283 (BC168, pin J), R289;
//     band 3: Q381 (2N4058, pin M), R385; band 4: Q481 (2N4058, pin S), R485.
//   Not carried from the card on the follower's emitter: R288 (band 1, tp78) and R287
//   (band 3, tp32), the band 2 derivation's summing resistors; the termination check
//   measures what leaving them out costs.
// - The common line, loaded as on the card and not clamped: the summation block and the
//   tone switch on it (SUMMATION_BLOCKS, as transcribed), and the other three bands' Rn09,
//   each returned to an ideal DC source at that band's output DC from a DC record. Only the
//   band under test is driven, so the other outputs carry no signal: their output impedance
//   is the approximation.
// - The DC record (drive offset and the Rn09 returns) is named by the caller:
//   - CAT35_R5_DC (cat35-dc.ts: stage-a start values, stand-in FET): Task 2's checks and the
//     fit (cat35HarnessFixture, measureCat35Settled, measureCat35With, measureCat35);
//   - CAT35_FITTED_DC (cat35-dc-fitted.ts: the fitted card), for the fitted card's gate
//     (cat35HarnessFixtureAt, measureCat35At), since Task 4's 1% re-check of the R5 record
//     failed at the fitted values (docs/cat22/fitting.md, "Task 4").
// - The model additions (U33) that lie in these parts: Cn00/Cn01, Cn04/Cn05 and C531/C532.
// - Rails: ideal, at CAT22_ENCODER_RAILS (those the parts use).
// - Drive and output: cat35-measure.ts (ideal source at the drive pin, offset the record's
//   pin DC; output pin at 1e12 ohm).
import type { Network } from "../../../lib/model/types.ts"
import type { SupplyModel } from "../../../lib/sim/netlist.ts"
import { buildNetwork, joinBlocks } from "../build.ts"
import { BAND_NUMBERS, mixResistor } from "../blocks/compressors.ts"
import { FILTER_BLOCKS } from "../blocks/filters.ts"
import { SUMMATION_BLOCKS } from "../blocks/summation.ts"
import { CAT22_ENCODER_RAILS } from "../index.ts"
import type { BandNumber } from "../index.ts"
import { additionsWithin, applyModelAdditions, CAT22_MODEL_ADDITIONS } from "../model-additions.ts"
import { COMPRESSORS } from "../sheet/compressors.ts"
import type { SheetBlock, SheetPart } from "../sheet/types.ts"
import { BAND_AOT, CAT35_PINS } from "./cat35.ts"
import type { Cat35Condition } from "./cat35.ts"
import { CAT35_OUTPUT_DC, CAT35_PIN_DC, CAT35_SUMMING_DC } from "./cat35-dc.ts"
import type { Cat35DcRecord } from "./cat35-dc-fitted.ts"
import { CAT35_RUN, measureSettled } from "./cat35-measure.ts"
import type { Cat35Fixture, Cat35RunOptions, Cat35Settled } from "./cat35-measure.ts"
import { aotSupplied, checkAotKeys } from "./cat35-supplied.ts"
import type { FetCandidate } from "./fet-candidate.ts"
import type { Cat35Measure } from "./objective.ts"

export { CAT35_OUTPUT_DC, CAT35_PIN_DC, CAT35_SUMMING_DC } from "./cat35-dc.ts"
export { CAT35_FITTED_DC } from "./cat35-dc-fitted.ts"
export type { Cat35DcRecord } from "./cat35-dc-fitted.ts"

// The R5 record (cat35-dc.ts) as a DC record: what Task 2's checks and the fit used.
export const CAT35_R5_DC: Cat35DcRecord = { pin: CAT35_PIN_DC, output: CAT35_OUTPUT_DC, summing: CAT35_SUMMING_DC }
export { CAT35_RUN } from "./cat35-measure.ts"
export type { Cat35RunOptions } from "./cat35-measure.ts"

export interface Cat35Candidate { readonly aot: Readonly<Record<string, string>>; readonly fet: FetCandidate } // the band's five designators -> value

// Which fixture Task 3 fits in (controller ruling R3), from the termination check and the
// measured cost per measurement: docs/cat22/fitting.md, "Fixture choice".
export const CAT35_FIT_FIXTURE: "harness" | "encoder" = "harness"

const isRailOrGround = (n: string): boolean => n === "gnd" || n.startsWith("rail_")

// The emitter follower whose base is the band's drive pin, and the parts of its own filter
// block on its emitter and collector nets (rail and ground nets excepted).
export function followerParts(band: BandNumber): readonly SheetPart[] {
  const drive = CAT35_PINS[band].drive
  const found = FILTER_BLOCKS.flatMap((block) => block.parts.filter((p) => p.kind === "bjt" && p.pins.base === drive)
    .map((q) => ({ block, q })))
  const only = found[0]
  if (found.length !== 1 || only === undefined) {
    throw new Error(`band ${band}: expected one transistor with its base on ${drive}, found ${found.length}`)
  }
  const { block, q } = only
  if (q.pins.emitter !== CAT35_PINS[band].follower) {
    throw new Error(`band ${band}: ${q.designator}'s emitter is ${q.pins.emitter}, CAT35_PINS names ${CAT35_PINS[band].follower}`)
  }
  const nets = [q.pins.emitter, q.pins.collector].filter((n): n is string => n !== undefined && !isRailOrGround(n))
  const loads = block.parts.filter((p) => p !== q && Object.values(p.pins).some((n) => nets.includes(n)))
  const touchesDrive = loads.filter((p) => Object.values(p.pins).includes(drive))
  if (touchesDrive.length > 0) {
    throw new Error(`band ${band}: follower load ${touchesDrive.map((p) => p.designator).join(", ")} is on the drive pin`)
  }
  return [q, ...loads]
}

const returnPort = (band: BandNumber): string => `return_band${band}`

function harnessBlock(band: BandNumber): SheetBlock {
  const compressor = COMPRESSORS[band - 1]
  const pins = CAT35_PINS[band]
  const follower: SheetBlock = {
    block: `cat35_band${band}_follower`, parts: followerParts(band), testPoints: [],
    ports: [pins.drive, pins.follower, "rail_18v", "gnd"],
  }
  const others = BAND_NUMBERS.filter((b) => b !== band)
  const mixes: SheetBlock = {
    block: `cat35_band${band}_other_mix`, parts: others.map(mixResistor), testPoints: [],
    ports: ["summation_common_line", ...others.map((b) => CAT35_PINS[b].output)],
  }
  return joinBlocks(`cat35_band${band}_harness`, [compressor, follower, ...SUMMATION_BLOCKS, mixes])
}

function railsOf(block: SheetBlock): readonly string[] {
  return [...new Set(block.parts.flatMap((p) => Object.values(p.pins)).filter((n) => n.startsWith("rail_")))].sort()
}

export function cat35BandNetwork(band: BandNumber, candidate: Cat35Candidate): Network {
  checkAotKeys(candidate.aot, BAND_AOT[band], `Cat. 35 harness band ${band}`)
  const block = harnessBlock(band)
  const pins = CAT35_PINS[band]
  // Every port of the joined blocks under its own name (pin 8, pin D and pin 3 lead off the
  // card and stay open), then the harness's own names.
  const ports: Record<string, string> = Object.fromEntries(block.ports.map((n) => [n, n]))
  Object.assign(ports, { drive: pins.drive, output: pins.output, ground: "gnd" })
  for (const b of BAND_NUMBERS) if (b !== band) ports[returnPort(b)] = CAT35_PINS[b].output
  const sheet = buildNetwork(block, aotSupplied(candidate.aot), ports)
  return applyModelAdditions(sheet, additionsWithin(CAT22_MODEL_ADDITIONS, block))
}

function supplies(band: BandNumber, dc: Cat35DcRecord): readonly SupplyModel[] {
  const rails = railsOf(harnessBlock(band)).map((port) => {
    const rail = CAT22_ENCODER_RAILS[port]
    if (rail === undefined) throw new Error(`Cat. 35 harness band ${band}: rail ${port} has no voltage in CAT22_ENCODER_RAILS`)
    return { port, volts: rail.volts }
  })
  const returns = BAND_NUMBERS.filter((b) => b !== band).map((b) => ({ port: returnPort(b), volts: dc.output[b] }))
  return [...rails, ...returns]
}

// The harness with the drive offset and the Rn09 returns from `dc`.
export function cat35HarnessFixtureAt(band: BandNumber, candidate: Cat35Candidate, dc: Cat35DcRecord): Cat35Fixture {
  return {
    band, network: cat35BandNetwork(band, candidate), drivePort: "drive", driveDc: dc.pin[band],
    outputPort: "output", controlNet: CAT35_PINS[band].control, supplies: supplies(band, dc), fet: candidate.fet,
  }
}

// The harness at the R5 record: Task 2's checks and the fit.
export function cat35HarnessFixture(band: BandNumber, candidate: Cat35Candidate): Cat35Fixture {
  return cat35HarnessFixtureAt(band, candidate, CAT35_R5_DC)
}

// One settled measurement at CAT35_RUN with the DC record `dc`: the fitted card's gate uses
// CAT35_FITTED_DC.
export async function measureCat35At(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35Candidate, dc: Cat35DcRecord): Promise<Cat35Measure> {
  return (await measureSettled(cat35HarnessFixtureAt(band, candidate, dc), condition, inputRms, CAT35_RUN)).measure
}

export async function measureCat35Settled(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35Candidate, run: Cat35RunOptions): Promise<Cat35Settled> {
  return measureSettled(cat35HarnessFixture(band, candidate), condition, inputRms, run)
}

export async function measureCat35With(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35Candidate, run: Cat35RunOptions): Promise<Cat35Measure> {
  return (await measureCat35Settled(band, condition, inputRms, candidate, run)).measure
}

export async function measureCat35(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35Candidate): Promise<Cat35Measure> {
  return measureCat35With(band, condition, inputRms, candidate, CAT35_RUN)
}
