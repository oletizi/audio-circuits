import { describe, expect, test } from "bun:test"
import { CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import { modelFileFet } from "../../circuits/cat22/fit/fet-candidate.ts"
import { abs, sweepDeck } from "../../circuits/cat22/reference/ac.ts"
import { NOMINAL, REFERENCE_ENVIRONMENT, referenceNetwork, withPerturbation } from "../../circuits/cat22/reference/network.ts"
import { spiceNodeName, toSpiceOperatingPointNetlist } from "../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"
import {
  bandNodes, forcedAcDeck, forcedOperatingPointDeck, forcedTransientDeck, gainStageBaseline, GAIN_STAGE_BANDS,
  HOLD_SOURCE, openedParts, solveHold, unforcedAcDeck,
} from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { Baseline, BandNodes, GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"

// The forced deck and the unforced baseline of the gain-stage sweep (plan Task 3; operator
// decision 1 as amended by ruling P4; Review Focus 1 and 2).

const TIMEOUT_MS = 300_000

// The Global Constraints table of the plan. bandNodes reads the sheet; this is what it must say.
const TABLE: Readonly<Record<GainStageBand, { control: string; stimulus: string; output: string; limiter: string }>> = {
  1: { control: "tp75", stimulus: "tp78", output: "pin_b", limiter: "tp71" },
  2: { control: "tp48", stimulus: "tp51", output: "pin_h", limiter: "tp44" },
  3: { control: "tp29", stimulus: "tp32", output: "pin_l", limiter: "tp25" },
  4: { control: "tp11", stimulus: "tp14", output: "pin_r", limiter: "tp7" },
}

// The parts ruling P4 removes, by designator, and Dn06 (whose net would otherwise dangle).
const OPENED_DESIGNATORS = (band: GainStageBand): readonly string[] =>
  [`R${band}40`, `D${band}06`, `D${band}07`, `D${band}08`, `C${band}06`]

const SETTINGS: TransientSettings = { stepSeconds: 1e-5, stopSeconds: 0.01, saveFromSeconds: 0, maxStepSeconds: 1e-5 }

const baselines = new Map<GainStageBand, Promise<Baseline>>()
function baselineOf(band: GainStageBand): Promise<Baseline> {
  const cached = baselines.get(band)
  if (cached !== undefined) return cached
  const p = gainStageBaseline(band)
  baselines.set(band, p)
  return p
}

interface Element { readonly name: string; readonly nodes: readonly string[]; readonly clause: string }

// Every element line of a deck: its name, its node tokens (at most three, never the last
// token, which is a value or model), and the rest.
function elements(deck: string): readonly Element[] {
  return deck.split("\n").filter((l) => /^[A-Za-z]/.test(l)).map((l) => {
    const tokens = l.trim().split(/\s+/)
    const [name] = tokens
    if (name === undefined) throw new Error(`malformed line: ${l}`)
    const count = Math.min(3, tokens.length - 2)
    return { name, nodes: tokens.slice(1, 1 + count), clause: tokens.slice(3).join(" ") }
  })
}

function vLines(deck: string): readonly Element[] {
  return elements(deck).filter((e) => /^V/i.test(e.name))
}

function dcOf(clause: string): number {
  const m = /^DC\s+(\S+)$/i.exec(clause)
  if (m?.[1] === undefined) throw new Error(`not a pure DC clause: ${clause}`)
  return Number(m[1])
}

function cardNets(): ReadonlySet<string> {
  const net = referenceNetwork("stock", NOMINAL)
  return new Set(net.components.flatMap((c) => c.units.flatMap((u) => Object.values(u.pins))))
}

// The forcing every forced deck must carry (Review Focus 2, ruling P4).
function expectForcing(deck: string, nodes: BandNodes, holdVolts: number): void {
  const ctl = spiceNodeName(nodes.control)
  const all = elements(deck)
  // No element from the control line to ground.
  expect(all.filter((e) => e.nodes.slice(0, 2).includes(ctl) && e.nodes.slice(0, 2).includes("0")).map((e) => e.name)).toEqual([])
  // One DC source between the control line and the compensation net, and no other V on the line.
  const onControl = vLines(deck).filter((v) => v.nodes.slice(0, 2).includes(ctl))
  expect(onControl.map((v) => [v.name, v.nodes[0], v.nodes[1]]))
    .toEqual([[HOLD_SOURCE, ctl, spiceNodeName(nodes.compensation)]])
  expect(dcOf(onControl[0]?.clause ?? "")).toBe(Number(holdVolts.toExponential(12)))
  // Pin 10 held at 0 V by one source.
  const pin10 = vLines(deck).filter((v) => v.nodes[0] === spiceNodeName("pin_10"))
  expect(pin10.length).toBe(1)
  expect(dcOf(pin10[0]?.clause ?? "")).toBe(0)
}

function expectOpened(deck: string, band: GainStageBand): void {
  const names = elements(deck).map((e) => e.name.toLowerCase())
  const ids = openedParts(band)
  expect(ids.length).toBe(OPENED_DESIGNATORS(band).length)
  for (const id of ids) expect(names.filter((n) => n.endsWith(id.toLowerCase()))).toEqual([])
}

describe("bandNodes", () => {
  test("bandNodes matches the sheet for every band", () => {
    const nets = cardNets()
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      expect({ control: nodes.control, stimulus: nodes.stimulus, output: nodes.output, limiter: nodes.limiter })
        .toEqual(TABLE[band])
      for (const n of [nodes.control, nodes.stimulus, nodes.output, nodes.limiter, ...nodes.fetGates, nodes.fetSource, nodes.compensation]) {
        expect(nets.has(n)).toBe(true)
      }
    }
  })

  test("the opened parts are Rn40, Dn06, Dn07, Dn08 and Cn06, on the stock card", () => {
    const ids = new Set(referenceNetwork("stock", NOMINAL).components.map((c) => c.id))
    for (const band of GAIN_STAGE_BANDS) {
      const opened = openedParts(band)
      expect(opened.map((id) => CAT22_DESIGNATORS[id]).sort()).toEqual([...OPENED_DESIGNATORS(band)].sort())
      for (const id of opened) expect(ids.has(id)).toBe(true)
    }
  })
})

describe("forced decks", () => {
  test("transient deck: the line held through Cn06's place, pin 10 at 0 V, the sine on the stimulus node", async () => {
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      const baseline = await baselineOf(band)
      const held = await solveHold(band, baseline, baseline.controlVolts)
      const deck = await forcedTransientDeck(band, baseline, baseline.controlVolts, 0.001, 1000, SETTINGS)
      expectForcing(deck, nodes, held.holdVolts)
      expectOpened(deck, band)
      const sines = vLines(deck).filter((v) => /^SIN\(/i.test(v.clause))
      expect(sines.map((v) => [v.nodes[0], v.nodes[1]])).toEqual([[spiceNodeName(nodes.stimulus), "0"]])
      // Every other V line is a rail to ground.
      const special = new Set([HOLD_SOURCE, "VPIN_10", "V1"])
      for (const v of vLines(deck).filter((x) => !special.has(x.name))) {
        expect(v.nodes[0]?.startsWith("rail_")).toBe(true)
        expect(v.nodes[1]).toBe("0")
      }
    }
  }, TIMEOUT_MS)

  test("sine offset equals the baseline stimulus DC", async () => {
    const baseline = await baselineOf(1)
    const deck = await forcedTransientDeck(1, baseline, baseline.controlVolts, 0.001, 1000, SETTINGS)
    const sine = vLines(deck).find((v) => /^SIN\(/i.test(v.clause))
    const args = /^SIN\((\S+)\s+(\S+)\s+(\S+)/i.exec(sine?.clause ?? "")
    expect(Number(args?.[1])).toBe(Number(baseline.stimulusDcVolts.toExponential(12)))
    expect(Number(args?.[2])).toBeCloseTo(0.001 * Math.SQRT2, 12)
    expect(Number(args?.[3])).toBe(1000)
  }, TIMEOUT_MS)

  test("AC deck, every band: the source at the baseline stimulus DC, the line held, pin 10 at 0 V", async () => {
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      const baseline = await baselineOf(band)
      const held = await solveHold(band, baseline, baseline.controlVolts)
      const deck = await forcedAcDeck(band, baseline, baseline.controlVolts, 1000)
      expectForcing(deck, nodes, held.holdVolts)
      expectOpened(deck, band)
      const source = vLines(deck).filter((v) => /\bAC\b/i.test(v.clause))
      expect(source.map((v) => [v.nodes[0], v.nodes[1]])).toEqual([[spiceNodeName(nodes.stimulus), "0"]])
      const m = /^DC\s+(\S+)\s+AC\s+(\S+)$/i.exec(source[0]?.clause ?? "")
      expect(Number(m?.[1])).toBe(Number(baseline.stimulusDcVolts.toExponential(12)))
      expect(Number(m?.[2])).toBe(1)
      expect(deck).toContain(".ac dec 1 1000 1000")
    }
  }, TIMEOUT_MS)

  test("a baseline of another band is refused", async () => {
    const baseline = await baselineOf(1)
    await expect(forcedTransientDeck(2, baseline, 3, 0.001, 1000, SETTINGS)).rejects.toThrow(/band 1/)
    await expect(forcedAcDeck(2, baseline, 3, 1000)).rejects.toThrow(/band 1/)
  }, TIMEOUT_MS)

  test("the forced .op puts the control line at the requested voltage within 1 mV (band 1)", async () => {
    const nodes = bandNodes(1)
    const baseline = await baselineOf(1)
    for (const requested of [baseline.controlVolts, baseline.controlVolts + 0.5]) {
      const held = await solveHold(1, baseline, requested)
      const op = await runOperatingPoint({
        netlist: forcedOperatingPointDeck(1, baseline, held), nodes: [spiceNodeName(nodes.control)],
      })
      const v = op[spiceNodeName(nodes.control)]
      if (v === undefined) throw new Error("no control-line voltage")
      console.log(`band 1 requested ${requested.toFixed(6)} V: hold ${held.holdVolts.toFixed(6)} V, ` +
        `control ${v.toFixed(6)} V after ${held.iterations} iteration(s)`)
      expect(Math.abs(v - requested)).toBeLessThanOrEqual(1e-3)
    }
  }, TIMEOUT_MS)

  test("bootstrap preserved: |V(control)/V(output)| within 1% of the unforced card's, every band", async () => {
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      const baseline = await baselineOf(band)
      for (const hz of [100, 1000]) {
        const nets = [nodes.control, nodes.output]
        const [forced] = await sweepDeck(await forcedAcDeck(band, baseline, baseline.controlVolts, hz), nets)
        const [unforced] = await sweepDeck(unforcedAcDeck(band, baseline, hz), nets)
        if (forced === undefined || unforced === undefined) throw new Error(`band ${band} ${hz} Hz: no AC sample`)
        const f = abs(forced.at(nodes.control)) / abs(forced.at(nodes.output))
        const u = abs(unforced.at(nodes.control)) / abs(unforced.at(nodes.output))
        console.log(`band ${band} ${hz} Hz: |V(control)/V(output)| forced ${f.toFixed(6)}, unforced ${u.toFixed(6)}`)
        expect(f).toBeGreaterThan(0)
        expect(Math.abs(f / u - 1)).toBeLessThanOrEqual(0.01)
      }
    }
  }, TIMEOUT_MS)
})

describe("baseline", () => {
  test("baseline is the unforced operating point", async () => {
    const nodes = bandNodes(1)
    const baseline = await baselineOf(1)
    // The unforced deck, emitted independently: the reference environment (pin 10 held at 0 V
    // by its DC 0 source), the nominal perturbation applied.
    const deck = withPerturbation(toSpiceOperatingPointNetlist(referenceNetwork("stock", NOMINAL), REFERENCE_ENVIRONMENT), NOMINAL)
    const nets = [nodes.control, nodes.stimulus, ...nodes.fetGates, nodes.fetSource]
    const op = await runOperatingPoint({ netlist: deck, nodes: nets.map(spiceNodeName) })
    const at = (n: string): number => {
      const v = op[spiceNodeName(n)]
      if (v === undefined) throw new Error(`no .op voltage for ${n}`)
      return v
    }
    expect(baseline.band).toBe(1)
    expect(baseline.controlVolts).toBeCloseTo(at(nodes.control), 9)
    expect(baseline.stimulusDcVolts).toBeCloseTo(at(nodes.stimulus), 9)
    expect(baseline.vgs[0]).toBeCloseTo(at(nodes.fetGates[0]) - at(nodes.fetSource), 9)
    expect(baseline.vgs[1]).toBeCloseTo(at(nodes.fetGates[1]) - at(nodes.fetSource), 9)
    const vto = modelFileFet().vto
    expect(baseline.vgs[0]).toBeLessThan(vto)
    expect(baseline.vgs[1]).toBeLessThan(vto)
  }, TIMEOUT_MS)
})
