import { describe, expect, test } from "bun:test"
import { buildBlock, CARD_BLOCKS, CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { PIN_ALIASES } from "../../circuits/cat22/sheet/exclusions.ts"
import { LINE_AMPLIFIER, POWER_SUPPLY } from "../../circuits/cat22/sheet/line-and-power.ts"
import { METER_AMPLIFIER } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import type { Component, Network } from "../../lib/model/types.ts"
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { runTransient, toSpiceTransientNetlist, validateTrace } from "../../lib/sim/transient.ts"
import { NO_CONTROLS } from "../sim/helpers.ts"
import { abs, operatingPoint, sampleAt, sweepNets } from "../../circuits/cat22/reference/ac.ts"
import {
  encoder, ENCODER_ENV, ENCODER_INPUT, ENCODER_OUTPUT, ENCODER_SUPPLIED, ENCODER_TRAN_ENV,
  ENCODER_TRAN_SETTINGS, REFERENCE_POINT,
} from "./cat22-encoder-fixture.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"

// The encoder composition of cat22Card (src-loc-cat22-schematic, AOC441/3 Issue 4): the
// stock card less the line amplifier, the power supply and the meter amplifier, its rails
// ideal sources at CAT22_ENCODER_RAILS, and the record-mode link (mode "record").
//
// The record-mode link models S1 in its record position (sheet/exclusions.ts, the mode
// switches; src-360-manual pp. 39-40 [ed-360-manual]) as an ideal closed contact: pin_7 and
// pin_8 are merged into one net when the network is composed, exactly as resolveNetwork
// merges the two nets of a closed switch contact. No part is added for it.
//
// Structure and routing are asserted. The operating point is asserted to converge; every
// transistor's |Vbe| and |Vce| is LOGGED, NOT ASSERTED (docs/cat22/encoder-bias-diagnostic.md):
// the connected card's bias rests on placeholder AOT values and Estimated devices, and the
// isolated fixtures stay the bias gate. The full response and the transient peak are logged.

const OMITTED = [LINE_AMPLIFIER, POWER_SUPPLY, METER_AMPLIFIER]
const STOCK = cat22Card({ supplied: PLACEHOLDER, bandsOff: [], composition: "stock", mode: "none" })

function ids(network: Network): string[] {
  return network.components.map((c) => c.id).sort()
}

function netsOf(c: Component): string[] {
  return c.units.flatMap((u) => Object.values(u.pins)).flatMap((p) => (p.kind === "net" ? [p.net] : []))
}

describe("encoder composition: structure", () => {
  test("its components are the stock card's less exactly those of the three omitted blocks", () => {
    const omitted = new Set(OMITTED.flatMap((b) => b.parts.map((p) => p.role)))
    for (const mode of ["none", "record"] as const) {
      const enc = encoder(mode, [])
      console.log(`encoder (${mode}): ${enc.components.length} components; stock ${STOCK.components.length}; ` +
        `omitted ${omitted.size}`)
      expect(ids(enc)).toEqual(ids(STOCK).filter((id) => !omitted.has(id)))
    }
  })

  test("every rail net is a port with an entry in CAT22_ENCODER_RAILS", () => {
    const enc = encoder("record", [])
    const rails = [...new Set(enc.components.flatMap(netsOf).filter((n) => n.startsWith("rail_")))].sort()
    console.log(`encoder rails: ${rails.map((r) => `${r} ${CAT22_ENCODER_RAILS[r]?.volts} V`).join(", ")}`)
    expect(rails.length).toBeGreaterThan(0)
    for (const r of rails) {
      expect(enc.ports[r], r).toBe(r)
      expect(CAT22_ENCODER_RAILS[r], r).toBeDefined()
    }
    expect(Object.keys(CAT22_ENCODER_RAILS).sort()).toEqual(rails)
  })

  test("the omitted blocks' own nets are gone, and pin 7 and pin 8 are one net only in record mode", () => {
    const record = encoder("record", [])
    const none = encoder("none", [])
    for (const n of ["pin_15", "pin_12", "pin_2", "pin_11", "pin_14"]) {
      expect(record.components.flatMap(netsOf).includes(n), n).toBe(false)
    }
    expect(record.ports.pin_7).toBe(record.ports.pin_8)
    expect(none.ports.pin_7).not.toBe(none.ports.pin_8)
  })

  test("the stock composition keeps every PIN_ALIASES port; the encoder drops only pin N (pin_12, line amplifier)", () => {
    for (const alias of PIN_ALIASES) expect(STOCK.ports[alias.pin], alias.pin).toBe(alias.net)
    const enc = encoder("none", [])
    const dropped = PIN_ALIASES.filter((a) => enc.ports[a.pin] === undefined).map((a) => a.pin)
    expect(dropped).toEqual(["pin_n"])
  })

  test("the stock card is unchanged by the options: every carried block, the meter and power supply too", () => {
    // The pre-composition card is the carried blocks plus the model additions, so the expected
    // set is built independently, block by block with buildBlock, and compared in full: id,
    // kind, value parameters and model pins, not a count.
    const expected = CARD_BLOCKS.flatMap((b) => buildBlock(b, PLACEHOLDER).components)
    const stock = STOCK.components.filter((c) => !c.id.startsWith("model_"))
    const byId = (x: Component, y: Component): number => x.id.localeCompare(y.id)
    expect([...stock].sort(byId)).toEqual([...expected].sort(byId))
    expect(stock.map((c) => c.id).sort()).toEqual(Object.keys(CAT22_DESIGNATORS).sort())
  })
})

describe("encoder composition: rules", () => {
  test("stock with mode record throws: the stock card keeps its external switch open", () => {
    expect(() => cat22Card({ supplied: PLACEHOLDER, bandsOff: [], composition: "stock", mode: "record" }))
      .toThrow(/stock/)
  })

  test("an unknown composition throws, naming it", () => {
    // Reflect.apply stands in for an untyped caller (JavaScript, or options read from a file),
    // which the type checker cannot stop; cat22Card must refuse it at run time.
    expect(() => Reflect.apply(cat22Card, undefined,
      [{ supplied: PLACEHOLDER, bandsOff: [], composition: "decoder", mode: "none" }])).toThrow(/decoder/)
  })

  test("an unknown mode throws, naming it", () => {
    expect(() => Reflect.apply(cat22Card, undefined,
      [{ supplied: ENCODER_SUPPLIED, bandsOff: [], composition: "encoder", mode: "playback" }])).toThrow(/playback/)
  })
})

// |Vbe| 0.45-0.80 V and |Vce| > 0.3 V are the previous plan's bounds, used here only to flag.
const VBE_LO = 0.45
const VBE_HI = 0.8
const VCE_MIN = 0.3

function pinNet(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} has no net on pin ${pin}`)
  return conn.net
}

describe("encoder composition: operating point (bias LOGGED, NOT ASSERTED)", () => {
  test("converges; every transistor's |Vbe| and |Vce| is logged and flagged against the bounds", async () => {
    const enc = encoder("record", [])
    const bjts = enc.components.filter((c) => c.kind === "bjt")
    const jfets = enc.components.filter((c) => c.kind === "jfet")
    const nets = [...new Set([...bjts, ...jfets].flatMap(netsOf)), REFERENCE_POINT, "pin_8", "summation_common_line"]
    const op = await operatingPoint(enc, ENCODER_ENV, nets)
    const v = (n: string): number => {
      const x = op.get(n)
      if (x === undefined || !Number.isFinite(x)) throw new Error(`no finite operating-point voltage for ${n}`)
      return x
    }
    let flagged = 0
    const rows: string[] = []
    for (const q of bjts) {
      const [b, c, e] = [v(pinNet(q, "base")), v(pinNet(q, "collector")), v(pinNet(q, "emitter"))]
      const vbe = Math.abs(b - e)
      const vce = Math.abs(c - e)
      const flags = [vbe < VBE_LO || vbe > VBE_HI ? "Vbe" : "", vce <= VCE_MIN ? "Vce" : ""].filter((f) => f)
      if (flags.length > 0) flagged++
      rows.push(`| ${CAT22_DESIGNATORS[q.id]} | ${q.units[0]?.spiceModel} | ${vbe.toFixed(3)} | ${vce.toFixed(3)} | ` +
        `${flags.join(", ") || "-"} |`)
    }
    for (const j of jfets) {
      const [g, d, s] = [v(pinNet(j, "gate")), v(pinNet(j, "drain")), v(pinNet(j, "source"))]
      rows.push(`| ${CAT22_DESIGNATORS[j.id]} | ${j.units[0]?.spiceModel} | Vgs ${(g - s).toFixed(3)} | ` +
        `Vds ${(d - s).toFixed(3)} | (JFET) |`)
    }
    console.log(`encoder bias: ${bjts.length} BJTs, ${flagged} flagged; ${jfets.length} JFETs\n${rows.join("\n")}`)
    console.log(`encoder bias: tp33 ${v(REFERENCE_POINT).toFixed(3)} V, pin_8 ${v("pin_8").toFixed(3)} V, ` +
      `common line ${v("summation_common_line").toFixed(3)} V`)
    expect(bjts.length).toBeGreaterThan(0)
  }, 600_000)
})

async function gainAt(network: Network, node: string, hz: number): Promise<number> {
  const samples = await sweepNets(network, ENCODER_ENV, { pointsPerDecade: 1, startHz: hz, stopHz: hz }, [node])
  return abs(sampleAt(samples, hz).at(node))
}

// The NR signal on pin 8 and what reaches pin 7, per mode, logged beside the routing figures.
async function nrLevels(mode: "record" | "none"): Promise<string> {
  const nets = ["pin_8", "pin_7", "summation_common_line", "pin_b", "pin_h", "pin_l", "pin_r"]
  const network = encoder(mode, [])
  const s = sampleAt(await sweepNets(network, ENCODER_ENV, { pointsPerDecade: 1, startHz: 1000, stopHz: 1000 },
    nets.map((n) => network.ports[n] ?? n)), 1000)
  return nets.map((n) => `${n} ${abs(s.at(network.ports[n] ?? n)).toExponential(3)}`).join(", ")
}

describe("encoder composition: routing at 1 kHz (small signal)", () => {
  // Controller ruling (Task 6 fix round 1): the brief's "record against none > 1 dB" assumed a
  // live NR signal on pin 8, which the placeholder AOT values do not give (U36). It is replaced
  // by these two checks; the 1 dB expectation moves to the fitting plan.
  test("pin 10 to pin 4 is nonzero in record mode, and differs from mode none by more than 0.1 dB", async () => {
    const record = await gainAt(encoder("record", []), ENCODER_OUTPUT, 1000)
    const none = await gainAt(encoder("none", []), ENCODER_OUTPUT, 1000)
    const db = 20 * Math.log10(record / none)
    console.log(`routing 1 kHz: pin_4/pin_10 record ${record.toExponential(4)}, none ${none.toExponential(4)}, ` +
      `difference ${db.toFixed(3)} dB`)
    for (const mode of ["record", "none"] as const) console.log(`routing 1 kHz, ${mode}, per volt at pin_10: ${await nrLevels(mode)}`)
    expect(record).toBeGreaterThan(0)
    expect(Math.abs(db)).toBeGreaterThan(0.1)
  }, 600_000)

  test("with mode none, pin 7 is at least 20 dB below pin 8 (the open link isolates)", async () => {
    const network = encoder("none", [])
    const s = sampleAt(await sweepNets(network, ENCODER_ENV, { pointsPerDecade: 1, startHz: 1000, stopHz: 1000 },
      ["pin_7", "pin_8"]), 1000)
    const isolation = 20 * Math.log10(abs(s.at("pin_8")) / abs(s.at("pin_7")))
    console.log(`routing 1 kHz, none: pin_8 ${abs(s.at("pin_8")).toExponential(4)}, pin_7 ` +
      `${abs(s.at("pin_7")).toExponential(4)}, pin_7 ${isolation.toFixed(2)} dB below pin_8`)
    expect(isolation).toBeGreaterThanOrEqual(20)
  }, 600_000)

  test("pin 10 to tp33 (the direct path) is nonzero", async () => {
    const direct = await gainAt(encoder("record", []), REFERENCE_POINT, 1000)
    console.log(`routing 1 kHz: tp33/pin_10 ${direct.toExponential(4)}`)
    expect(direct).toBeGreaterThan(0)
  }, 600_000)

  test("the response 20 Hz-20 kHz, bandsOff [] and [1, 2], is logged (not asserted)", async () => {
    for (const off of [[], [1, 2]] satisfies BandNumber[][]) {
      const samples = await sweepNets(encoder("record", off), ENCODER_ENV,
        { pointsPerDecade: 3, startHz: 20, stopHz: 20_000 }, [ENCODER_OUTPUT, REFERENCE_POINT])
      const line = samples.map((s) => `${s.hz.toPrecision(3)} Hz ${(20 * Math.log10(abs(s.at(ENCODER_OUTPUT)))).toFixed(2)} dB`)
      console.log(`response pin_4/pin_10, bandsOff [${off.join(", ")}]: ${line.join("; ")}`)
      expect(samples.length).toBeGreaterThan(0)
    }
  }, 600_000)
})

describe("encoder composition: transient smoke run", () => {
  test("1 kHz, 0.1 V peak, 20 ms completes; pin 4 and tp33 traces pass validateTrace; peak logged", async () => {
    const resolved = resolveNetwork(encoder("record", []), NO_CONTROLS)
    const traces = await runTransient({
      netlist: toSpiceTransientNetlist(resolved, ENCODER_TRAN_ENV),
      nodes: [spiceNodeName(ENCODER_OUTPUT), spiceNodeName(REFERENCE_POINT)],
      settings: ENCODER_TRAN_SETTINGS,
    })
    expect(traces).toHaveLength(2)
    for (const t of traces) validateTrace(t, ENCODER_TRAN_SETTINGS) // before anything is computed
    for (const t of traces) {
      // Time-weighted over 10-20 ms (whole cycles); the solver's timestamps are uneven.
      const { mean, peakDeviation: peak } = measureWindow(t.time, t.volts, 0.01, 0.02, 2001)
      console.log(`transient ${t.node}: ${t.time.length} samples; 10-20 ms mean ${mean.toFixed(4)} V, ` +
        `peak about the mean ${peak.toFixed(4)} V (input 0.1 V peak at ${ENCODER_INPUT})`)
    }
  }, 600_000)
})
