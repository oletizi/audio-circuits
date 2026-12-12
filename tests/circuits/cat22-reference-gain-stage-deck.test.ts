import { describe, expect, test } from "bun:test"
import { modelFileFet } from "../../circuits/cat22/fit/fet-candidate.ts"
import { NOMINAL, REFERENCE_ENVIRONMENT, referenceNetwork, withPerturbation } from "../../circuits/cat22/reference/network.ts"
import { spiceNodeName, toSpiceOperatingPointNetlist } from "../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"
import {
  bandNodes, forcedAcDeck, forcedTransientDeck, gainStageBaseline, GAIN_STAGE_BANDS,
} from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"

// The forced deck and the unforced baseline of the gain-stage sweep (plan Task 3; operator
// decision 1; Review Focus 1 and 2).

const OP_TIMEOUT_MS = 300_000

// The Global Constraints table of the plan. bandNodes reads the sheet; this is what it must say.
const TABLE: Readonly<Record<GainStageBand, { control: string; stimulus: string; output: string; limiter: string }>> = {
  1: { control: "tp75", stimulus: "tp78", output: "pin_b", limiter: "tp71" },
  2: { control: "tp48", stimulus: "tp51", output: "pin_h", limiter: "tp44" },
  3: { control: "tp29", stimulus: "tp32", output: "pin_l", limiter: "tp25" },
  4: { control: "tp11", stimulus: "tp14", output: "pin_r", limiter: "tp7" },
}

const SETTINGS: TransientSettings = { stepSeconds: 1e-5, stopSeconds: 0.01, saveFromSeconds: 0, maxStepSeconds: 1e-5 }

// A baseline written by hand: the deck tests check the deck's text, not the .op.
const HAND_BASELINE: Baseline = { band: 1, controlVolts: -7.25, stimulusDcVolts: 4.125, vgs: [-4, -4] }

interface VLine { readonly name: string; readonly node: string; readonly ref: string; readonly clause: string }

function vLines(deck: string): readonly VLine[] {
  return deck.split("\n").filter((l) => /^V/i.test(l)).map((l) => {
    const [name, node, ref, ...rest] = l.trim().split(/\s+/)
    if (name === undefined || node === undefined || ref === undefined) throw new Error(`malformed V line: ${l}`)
    return { name, node, ref, clause: rest.join(" ") }
  })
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

describe("bandNodes", () => {
  test("bandNodes matches the sheet for every band", () => {
    const nets = cardNets()
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      expect({ control: nodes.control, stimulus: nodes.stimulus, output: nodes.output, limiter: nodes.limiter })
        .toEqual(TABLE[band])
      for (const n of [nodes.control, nodes.stimulus, nodes.output, nodes.limiter, ...nodes.fetGates, nodes.fetSource]) {
        expect(nets.has(n)).toBe(true)
      }
    }
  })
})

describe("forced decks", () => {
  test("transient deck holds one forced source, pin 10 at 0 V, and the sine on the stimulus node", () => {
    for (const band of GAIN_STAGE_BANDS) {
      const nodes = bandNodes(band)
      const deck = forcedTransientDeck(band, { ...HAND_BASELINE, band }, 2.5, 0.001, 1000, SETTINGS)
      const lines = vLines(deck)
      const control = lines.filter((l) => l.node === spiceNodeName(nodes.control))
      expect(control.length).toBe(1)
      expect(dcOf(control[0]?.clause ?? "")).toBe(2.5)
      const pin10 = lines.filter((l) => l.node === spiceNodeName("pin_10"))
      expect(pin10.length).toBe(1)
      expect(dcOf(pin10[0]?.clause ?? "")).toBe(0)
      const sines = lines.filter((l) => /^SIN\(/i.test(l.clause))
      expect(sines.map((l) => l.node)).toEqual([spiceNodeName(nodes.stimulus)])
      // Every other V line is a rail; none sits on the control, pin 10 or the stimulus node.
      const rails = lines.filter((l) => !control.includes(l) && !pin10.includes(l) && !sines.includes(l))
      for (const r of rails) {
        expect([nodes.control, "pin_10", nodes.stimulus].map(spiceNodeName)).not.toContain(r.node)
        expect(r.node.startsWith("rail_")).toBe(true)
      }
      for (const l of lines) expect(l.ref).toBe("0")
    }
  })

  test("sine offset equals the baseline stimulus DC", () => {
    const deck = forcedTransientDeck(1, HAND_BASELINE, 2.5, 0.001, 1000, SETTINGS)
    const sine = vLines(deck).find((l) => /^SIN\(/i.test(l.clause))
    const args = /^SIN\((\S+)\s+(\S+)\s+(\S+)/i.exec(sine?.clause ?? "")
    expect(Number(args?.[1])).toBe(HAND_BASELINE.stimulusDcVolts)
    expect(Number(args?.[2])).toBeCloseTo(0.001 * Math.SQRT2, 15)
    expect(Number(args?.[3])).toBe(1000)
  })

  test("AC deck: the source sits at the baseline stimulus DC, the control line is forced, pin 10 at 0 V", () => {
    const nodes = bandNodes(1)
    const deck = forcedAcDeck(1, HAND_BASELINE, 2.5, 1000)
    const lines = vLines(deck)
    const source = lines.filter((l) => /\bAC\b/i.test(l.clause))
    expect(source.map((l) => l.node)).toEqual([spiceNodeName(nodes.stimulus)])
    const m = /^DC\s+(\S+)\s+AC\s+(\S+)$/i.exec(source[0]?.clause ?? "")
    expect(Number(m?.[1])).toBe(HAND_BASELINE.stimulusDcVolts)
    expect(Number(m?.[2])).toBe(1)
    expect(lines.filter((l) => l.node === spiceNodeName(nodes.control)).map((l) => dcOf(l.clause))).toEqual([2.5])
    expect(lines.filter((l) => l.node === spiceNodeName("pin_10")).map((l) => dcOf(l.clause))).toEqual([0])
    expect(deck).toContain(".ac dec 1 1000 1000")
  })

  test("a baseline of another band is refused", () => {
    expect(() => forcedTransientDeck(2, HAND_BASELINE, 2.5, 0.001, 1000, SETTINGS)).toThrow(/band 1/)
    expect(() => forcedAcDeck(2, HAND_BASELINE, 2.5, 1000)).toThrow(/band 1/)
  })
})

describe("baseline", () => {
  test("baseline is the unforced operating point", async () => {
    const nodes = bandNodes(1)
    const baseline = await gainStageBaseline(1)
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
  }, OP_TIMEOUT_MS)
})
