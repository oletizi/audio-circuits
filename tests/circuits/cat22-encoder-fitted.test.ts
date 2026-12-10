import { describe, expect, test } from "bun:test"
import { CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import { CAT35_P57, CAT35_PINS } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FITTED_DC } from "../../circuits/cat22/fit/cat35-dc-fitted.ts"
import { cat35EncoderNetwork, cat35EncoderOperatingPoint } from "../../circuits/cat22/fit/cat35-encoder.ts"
import type { Cat35EncoderCandidate } from "../../circuits/cat22/fit/cat35-encoder.ts"
import type { Cat35Settled } from "../../circuits/cat22/fit/cat35-measure.ts"
import { modelFileFet } from "../../circuits/cat22/fit/fet-candidate.ts"
import { withinPrintedRanges } from "../../circuits/cat22/fit/objective.ts"
import { CAT22_FITTED_FET, CAT22_FITTED_VALUES } from "../../circuits/cat22/fitted-values.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import type { Component, Network } from "../../lib/model/types.ts"
import { abs, operatingPoint, sampleAt, sweepNets } from "./cat22-ac.ts"
import type { Sample } from "./cat22-ac.ts"
import {
  ENCODER_OUTPUT, FITTED_ENV, fittedCat35Fixture, fittedEncoder, measureFittedEncoder, PIN_10_HELD,
} from "./cat22-encoder-fitted-fixture.ts"

// The fitted card (CAT22_SUPPLIED, CAT22_FITTED_FET) in the whole encoder composition
// (fitting plan, Task 4). Asserted: the Cat. 35 gate (operator decision 4), the 1% re-check of
// the fitted card's DC record (CAT35_FITTED_DC) at the fitted values, and the deferred U36 routing check (more than 1 dB).
// Logged, not asserted (ruling R4: finite and counted only): the shunt FETs' Vgs, the pin 8 /
// pin 10 ratio, tp60 (U34) and the compressor output DCs. docs/cat22/fitting.md and
// docs/cat22/encoder-bias-diagnostic.md record the figures.

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]
const SIM_TIMEOUT_MS = 120_000 // one whole-encoder transient is about 1.85 s settled (fitting.md)
const OP_TIMEOUT_MS = 300_000
const DC_RELATIVE = 0.01 // the brief's 1%
const ROUTING_DB = 1 // the deferred U36 check
const HZ = 1000

const FITTED_AOT: Readonly<Record<string, string>> =
  Object.fromEntries(Object.entries(CAT22_FITTED_VALUES).map(([d, v]) => [d, v.value]))
const CANDIDATE: Cat35EncoderCandidate = { aot: FITTED_AOT, fet: CAT22_FITTED_FET }

const mv = (v: number): string => (v * 1000).toFixed(3)

const runs = new Map<string, Promise<Cat35Settled>>()
function atP57(band: BandNumber, condition: Cat35Condition): Promise<Cat35Settled> {
  const k = `${band}-${condition}`
  const cached = runs.get(k)
  if (cached !== undefined) return cached
  const p = measureFittedEncoder(band, condition, CAT35_P57[condition].inputRms)
  runs.set(k, p)
  return p
}

describe("the fitted encoder", () => {
  test("SPF321_SHUNT.spice carries CAT22_FITTED_FET, which the AC and operating-point decks read", () => {
    expect(modelFileFet()).toEqual(CAT22_FITTED_FET)
  })

  test("its mode-none network is Task 2's encoder composition at the fitted values, with pin 10 held at 0 V", () => {
    for (const band of BANDS) {
      const fixture = fittedCat35Fixture(band)
      expect(fixture.network).toEqual(cat35EncoderNetwork(band, CANDIDATE))
      expect(fixture.supplies).toContainEqual(PIN_10_HELD)
      expect(fixture.fet).toEqual(CAT22_FITTED_FET)
    }
  })
})

describe("Cat. 35 gate in the whole encoder (operator decision 4)", () => {
  for (const band of BANDS) {
    for (const condition of CONDITIONS) {
      test(`band ${band} ${condition}`, async () => {
        const { measure: m, stopSeconds, wallSeconds } = await atP57(band, condition)
        const t = CAT35_P57[condition]
        console.log(`encoder gate band ${band} ${condition}: AC ${mv(m.outputAcRms)} mV ` +
          `[${mv(t.outputAcRms.low)}-${mv(t.outputAcRms.high)}], output DC ${m.outputDc.toFixed(4)} V ` +
          `[${t.outputDc.low}-${t.outputDc.high}], control ${m.controlDc.toFixed(4)} V (target ${t.controlDc}); ` +
          `settled at ${stopSeconds} s, ${wallSeconds.toFixed(2)} s wall`)
        expect({ outputAcRms: m.outputAcRms, outputDc: m.outputDc, within: withinPrintedRanges(m, t) })
          .toEqual({ outputAcRms: m.outputAcRms, outputDc: m.outputDc, within: true })
      }, SIM_TIMEOUT_MS)
    }
  }
})

const DC_NETS: readonly string[] = [
  ...BANDS.flatMap((b) => [CAT35_PINS[b].drive, CAT35_PINS[b].output]), "summation_common_line",
]
let dcRun: Promise<Readonly<Record<string, number>>> | undefined
function fittedDc(): Promise<Readonly<Record<string, number>>> {
  dcRun ??= cat35EncoderOperatingPoint(CANDIDATE, DC_NETS)
  return dcRun
}

interface Recheck { readonly label: string; readonly net: string; readonly recorded: number }

// Every figure is logged before any is asserted, so a failure reports them all.
function within1Percent(checks: readonly Recheck[], op: Readonly<Record<string, number>>): void {
  const rows = checks.map(({ label, net, recorded }) => {
    const v = op[net]
    if (v === undefined) throw new Error(`fitted operating point: no ${net}`)
    const rel = Math.abs(v - recorded) / Math.abs(recorded)
    console.log(`pin DC re-check ${label} (${net}): recorded ${recorded.toFixed(6)} V, fitted ${v.toFixed(6)} V, ` +
      `difference ${(rel * 100).toFixed(4)}%`)
    return { net, rel, within: rel <= DC_RELATIVE }
  })
  expect(rows).toEqual(rows.map((r) => ({ ...r, within: true })))
}

// Controller ruling (Task 4 fix round 1): the re-check targets the fitted card's record
// (CAT35_FITTED_DC, cat35-dc-fitted.ts). The stage-a record (cat35-dc.ts) is superseded for
// the fitted card; its drift at the fitted values (outputs 1.23 / 1.59 / 1.65% for bands 1,
// 3, 4; common line 1.21%) is recorded in docs/cat22/fitting.md, "Task 4", and it stays the
// basis of Task 2's checks and of the fit.
describe("pin DC re-check (CAT35_FITTED_DC against the fitted operating point, within 1%)", () => {
  test("pin DC", async () => {
    within1Percent(BANDS.map((b) => ({ label: `band ${b} drive`, net: CAT35_PINS[b].drive, recorded: CAT35_FITTED_DC.pin[b] })),
      await fittedDc())
  }, OP_TIMEOUT_MS)

  test("output DC", async () => {
    within1Percent(BANDS.map((b) => ({ label: `band ${b} output`, net: CAT35_PINS[b].output, recorded: CAT35_FITTED_DC.output[b] })),
      await fittedDc())
  }, OP_TIMEOUT_MS)

  test("summing DC", async () => {
    within1Percent([{ label: "common line", net: "summation_common_line", recorded: CAT35_FITTED_DC.summing }], await fittedDc())
  }, OP_TIMEOUT_MS)
})

// The fitted record's producer (tools/cat22-cat35-dc-run.ts --fitted) is re-run here.
describe("the fitted card's DC record (CAT35_FITTED_DC)", () => {
  test("reproduces the fitted operating point to 1 microvolt", async () => {
    const op = await fittedDc()
    const rows = [
      ...BANDS.flatMap((b) => [
        { net: CAT35_PINS[b].drive, recorded: CAT35_FITTED_DC.pin[b] },
        { net: CAT35_PINS[b].output, recorded: CAT35_FITTED_DC.output[b] },
      ]),
      { net: "summation_common_line", recorded: CAT35_FITTED_DC.summing },
    ].map(({ net, recorded }) => {
      const v = op[net]
      if (v === undefined) throw new Error(`fitted operating point: no ${net}`)
      return { net, within: Math.abs(v - recorded) < 1e-6 }
    })
    expect(rows).toEqual(rows.map((r) => ({ ...r, within: true })))
  }, OP_TIMEOUT_MS)
})

// One 1 kHz small-signal AC point per mode (cat22-ac.ts sweepNets, lib/sim/ac.ts), every net
// the routing check and the diagnostics read.
const AC_PORTS = ["pin_4", "pin_8", "pin_7", "pin_b", "pin_h", "pin_l", "pin_r"]
function netOf(network: Network, port: string): string {
  const n = network.ports[port]
  if (n === undefined) throw new Error(`fitted encoder has no port ${port}`)
  return n
}
const acRuns = new Map<string, Promise<{ network: Network; sample: Sample }>>()
function acAt1k(mode: "record" | "none"): Promise<{ network: Network; sample: Sample }> {
  const cached = acRuns.get(mode)
  if (cached !== undefined) return cached
  const network = fittedEncoder(mode)
  const nets = [...new Set([...AC_PORTS.map((p) => netOf(network, p)), "summation_common_line"])]
  const p = sweepNets(network, FITTED_ENV, { pointsPerDecade: 1, startHz: HZ, stopHz: HZ }, nets)
    .then((samples) => ({ network, sample: sampleAt(samples, HZ) }))
  acRuns.set(mode, p)
  return p
}
async function perVolt(mode: "record" | "none", port: string): Promise<number> {
  const { network, sample } = await acAt1k(mode)
  return abs(sample.at(port === "summation_common_line" ? port : netOf(network, port)))
}

describe("routing at 1 kHz, small signal (U36, the deferred 1 dB check)", () => {
  test("pin 10 to pin 4 with mode record differs from mode none by more than 1 dB", async () => {
    const record = await perVolt("record", ENCODER_OUTPUT)
    const none = await perVolt("none", ENCODER_OUTPUT)
    const db = 20 * Math.log10(record / none)
    console.log(`routing 1 kHz (fitted): pin_4/pin_10 record ${record.toExponential(4)}, none ${none.toExponential(4)}, ` +
      `difference ${db.toFixed(3)} dB`)
    for (const mode of ["record", "none"] as const) {
      const levels = await Promise.all([...AC_PORTS, "summation_common_line"].map(async (p) => `${p} ${(await perVolt(mode, p)).toExponential(4)}`))
      console.log(`routing 1 kHz (fitted), ${mode}, per volt at pin_10: ${levels.join(", ")}`)
    }
    expect({ db, beyond: Math.abs(db) > ROUTING_DB }).toEqual({ db, beyond: true })
  }, OP_TIMEOUT_MS)
})

function byDesignator(network: Network, designator: string): Component {
  const c = network.components.find((x) => CAT22_DESIGNATORS[x.id] === designator)
  if (c === undefined) throw new Error(`no component for ${designator}`)
  return c
}
function pinNet(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} has no net on pin ${pin}`)
  return conn.net
}

const SHUNT_FETS = BANDS.flatMap((n) => [`Q${n}01`, `Q${n}02`])
const OUTPUT_PORTS = ["pin_b", "pin_h", "pin_l", "pin_r"]
let restRun: Promise<{ network: Network; op: ReadonlyMap<string, number> }> | undefined
function atRest(): Promise<{ network: Network; op: ReadonlyMap<string, number> }> {
  if (restRun !== undefined) return restRun
  const network = fittedEncoder("record")
  const fets = SHUNT_FETS.map((d) => byDesignator(network, d))
  const nets = [...new Set([...fets.flatMap((f) => [pinNet(f, "gate"), pinNet(f, "source"), pinNet(f, "drain")]),
    "tp60", "tp59", "tp58", "summation_common_line", ...OUTPUT_PORTS.map((p) => netOf(network, p))])]
  restRun = operatingPoint(network, FITTED_ENV, nets).then((op) => ({ network, op }))
  return restRun
}
function at(op: ReadonlyMap<string, number>, net: string): number {
  const v = op.get(net)
  if (v === undefined) throw new Error(`fitted operating point: no ${net}`)
  return v
}

describe("diagnostics (logged, not asserted; mode record, pin 10 at 0 V)", () => {
  test("Qn01/Qn02 Vgs at rest against the fitted VTO", async () => {
    const { network, op } = await atRest()
    const vto = CAT22_FITTED_FET.vto
    const rows = SHUNT_FETS.map((d) => {
      const f = byDesignator(network, d)
      const vgs = at(op, pinNet(f, "gate")) - at(op, pinNet(f, "source"))
      const vds = at(op, pinNet(f, "drain")) - at(op, pinNet(f, "source"))
      return { d, vgs, vds, source: at(op, pinNet(f, "source")) }
    })
    for (const r of rows) {
      console.log(`diagnostic ${r.d}: Vgs ${r.vgs.toFixed(3)} V, Vds ${r.vds.toFixed(3)} V, source ${r.source.toFixed(3)} V, ` +
        `${r.vgs < vto ? "below" : "above"} VTO ${vto} V`)
    }
    const figures = rows.flatMap((r) => [r.vgs, r.vds, r.source])
    expect(figures.length).toBe(24)
    expect(figures.every(Number.isFinite)).toBe(true)
  }, OP_TIMEOUT_MS)

  test("the pin 8 / pin 10 ratio at 1 kHz", async () => {
    const figures: number[] = []
    for (const mode of ["record", "none"] as const) {
      const r = await perVolt(mode, "pin_8")
      figures.push(r)
      console.log(`diagnostic pin_8/pin_10 at 1 kHz, ${mode}: ${r.toExponential(4)} (${(20 * Math.log10(r)).toFixed(2)} dB)`)
    }
    expect(figures.length).toBe(2)
    expect(figures.every(Number.isFinite)).toBe(true)
  }, OP_TIMEOUT_MS)

  test("tp60 against 3.0 V +/- 0.5 V (U34)", async () => {
    const { op } = await atRest()
    const figures = ["tp60", "tp59", "tp58"].map((n) => at(op, n))
    console.log(`diagnostic tp60 ${figures[0]?.toFixed(3)} V (p. 61: 3.0 V +/- 0.5 V), tp59 ${figures[1]?.toFixed(3)} V ` +
      `(p. 61: 6.6 V), tp58 ${figures[2]?.toFixed(3)} V`)
    expect(figures.length).toBe(3)
    expect(figures.every(Number.isFinite)).toBe(true)
  }, OP_TIMEOUT_MS)

  test("the four compressor output DCs against 6.8 V (p. 61)", async () => {
    const { network, op } = await atRest()
    const figures = OUTPUT_PORTS.map((p) => at(op, netOf(network, p)))
    const common = at(op, "summation_common_line")
    console.log(`diagnostic compressor outputs (p. 61: 6.8 V): ` +
      `${OUTPUT_PORTS.map((p, i) => `${p} ${figures[i]?.toFixed(3)} V`).join(", ")}; common line ${common.toFixed(3)} V`)
    expect(figures.length).toBe(4)
    expect([...figures, common].every(Number.isFinite)).toBe(true)
  }, OP_TIMEOUT_MS)
})
