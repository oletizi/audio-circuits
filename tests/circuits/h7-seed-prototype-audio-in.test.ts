/**
 * The Seed prototype's audio input (h7 Seed prototype plan, Task 7): the common input stage, the input
 * selectors and the Seed-side level stages (`blocks/audio-in.ts`), and the level figures and checks
 * (`levels.ts`), run on the analysis networks `input-paths.ts` builds from the block, the full design's ADC
 * drivers and each codec's input as its data sheet states it. Rulings: CR-SEED-AUDIO-IN and
 * CR-SEED-REV7-PROVISIONAL in docs/h7-seed-prototype/decisions.md.
 */
import { describe, expect, test } from "bun:test"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { block, dualOpamp, potentiometer, resistor } from "../../circuits/h7-platform/pedal/build.ts"
import { AUDIO_IN_PORTS, audioInBlock, audioInNets } from "../../circuits/h7-seed-prototype/blocks/audio-in.ts"
import {
  INPUT_CHANNELS, REV7_INPUT_OHMS, commonNet, inputAnalysis, inputPath, scaleTrimmers, seedCodecPin,
} from "../../circuits/h7-seed-prototype/input-paths.ts"
import type { SeedLoad } from "../../circuits/h7-seed-prototype/input-paths.ts"
import { PCM3060_INPUT_CURRENT_MAX_A, overdrivePinCurrent } from "../../circuits/h7-seed-prototype/overdrive.ts"
import {
  CODEC_PATHS, JACK_FULL_SCALE_VPP, levelReach, pinSafety, trimSweep,
} from "../../circuits/h7-seed-prototype/levels.ts"
import type { CheckResult, CodecPathKey, LevelPath } from "../../circuits/h7-seed-prototype/levels.ts"
import { nodeOutflow, solveAc, solveDc, stageGain, stageResponse } from "../../circuits/h7-seed-prototype/nodal.ts"
import { OPAMP_DUAL } from "../../circuits/h7-seed-prototype/parts.ts"
import { VA_ALLOCATION, stageHeadroom, vaProtoMax, vaProtoMin } from "../../circuits/h7-seed-prototype/supplies.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const CODECS: readonly CodecPathKey[] = ["seed-rev5", "seed-rev7", "board"]
const SWEEP = trimSweep(101)
const ADAPTER_9V = 9

function unitPin(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} has no net on pin ${pin}`)
  return conn.net
}

function byId(n: Network, id: string): Component {
  const c = n.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}

describe("audioInBlock", () => {
  const n = audioInBlock()

  test("has exactly the plan's ports", () => {
    expect(Object.keys(n.ports).sort()).toEqual([...AUDIO_IN_PORTS].sort())
  })

  for (const x of INPUT_CHANNELS) {
    test(`sel_in_${x.toLowerCase()}: pin 1 the Seed level stage's input, pin 2 the common stage's output, pin 3 CODEC_IN_${x}`, () => {
      const nets = audioInNets(x)
      const sel = byId(n, `sel_in_${x.toLowerCase()}`)
      expect(sel.kind).toBe("connector")
      expect(unitPin(sel, "1")).toBe(nets.seedSide)
      expect(unitPin(sel, "2")).toBe(nets.common)
      expect(unitPin(sel, "3")).toBe(`CODEC_IN_${x}`)
    })
  }

  test("every part is through-hole", () => {
    for (const c of n.components) {
      const fp = c.part?.footprint
      if (fp === undefined) throw new Error(`${c.id} has no footprint`)
      expect([c.id, isThroughHole(fp, DIR)]).toEqual([c.id, true])
    }
  })

  test("uses two TLC2272 duals, the two VA_ALLOCATION gives Task 7, each with its decoupling", () => {
    const duals = n.components.filter((c) => c.kind === "opamp")
    expect(duals.map((c) => c.part?.mpn)).toEqual([OPAMP_DUAL.mpn, OPAMP_DUAL.mpn])
    expect(duals.every((c) => c.units.length === 2)).toBe(true)
    // The rail's total is counted over the composed blocks in h7-seed-prototype-audio-out.test.ts (Task 8).
    expect(duals.length).toBe(2)
  })
})

describe("DC levels at the selectors", () => {
  for (const va of [vaProtoMin(ADAPTER_9V), vaProtoMax()]) {
    const fixed = { GND: 0, VA_PROTO: va, VMID_PROTO: va / 2, "5V_A": 5.024 }
    for (const config of ["seed-default", "board-codec"] as const) {
      test(`selector outer pins sit at one DC level (${config}, VA_PROTO ${va.toFixed(3)} V)`, () => {
        for (const trim of [0, 1]) for (const x of INPUT_CHANNELS) {
          const v = solveDc(inputAnalysis(config, "seed-rev5"), fixed, { trim })
          const nets = audioInNets(x)
          // fittedNetwork names the joined centre after the side it joins (commonNet), so each pin has one name.
          const seedSide = v.get(nets.seedSide)
          const codecSide = v.get(nets.codecSide)
          if (seedSide === undefined || codecSide === undefined) throw new Error("selector pins missing from the DC solution")
          expect(Math.abs(seedSide - codecSide)).toBeLessThan(1e-9)
          expect(seedSide).toBeCloseTo(va / 2, 9)
        }
      })
    }
    test(`CODEC_IN_x is the + side of C_AC: above VBIAS (VA_PROTO ${va.toFixed(3)} V)`, () => {
      const v = solveDc(inputAnalysis("board-codec", "seed-rev5"), fixed, { trim: 0.5 })
      for (const x of INPUT_CHANNELS) {
        const plus = v.get(commonNet("board-codec", x))
        const minus = v.get(`adc_ADC_AC_${x}`)
        if (plus === undefined || minus === undefined) throw new Error("C_AC nets missing")
        expect(plus - minus).toBeGreaterThan(1)
      }
    })
  }
})

describe("the Seed level stages", () => {
  for (const x of INPUT_CHANNELS) {
    test(`stage gain is monotonic over the trimmer's travel (${x}, ${SWEEP.length} settings)`, () => {
      const p = inputPath("seed-rev5", x)
      const gains = SWEEP.map((t) => stageGain(p.network, p.from, p.to, t))
      for (let k = 1; k < gains.length; k++) expect(gains[k] ?? 0).toBeGreaterThan(gains[k - 1] ?? Infinity)
    })
  }
})

function expectNotFail(r: CheckResult): void {
  expect(r.status).not.toBe("fail")
  if (r.status === "open") expect(r.settledBy.length).toBeGreaterThan(0)
}

describe("level reach and pin safety", () => {
  for (const x of INPUT_CHANNELS) {
    for (const codec of ["seed-rev5", "board"] as const) {
      test(`levelReach is pass for ${codec} (${x})`, () => {
        expect(levelReach(inputPath(codec, x), SWEEP)).toEqual({ status: "pass" })
      })
      test(`pinSafety is pass for ${codec} (${x})`, () => {
        expect(pinSafety(inputPath(codec, x), SWEEP)).toEqual({ status: "pass" })
      })
    }
    test(`levelReach for seed-rev7 is pass across the provisional bounds or open, never fail (${x})`, () => {
      expectNotFail(levelReach(inputPath("seed-rev7", x), SWEEP))
    })
    test(`pinSafety for seed-rev7 is pass or open, never fail (${x})`, () => {
      expectNotFail(pinSafety(inputPath("seed-rev7", x), SWEEP))
    })
    test(`pinSafety for seed-rev7 quotes the worst corner, -1.060 V at bias 0.90 V and header gain +1 dB, not the first (${x})`, () => {
      // Final review I1: the first failing corner in corners() order is header gain 0.8912 (-0.657 V); the worst is
      // header gain 1.1220 at the same 0.90 V bias, -1.060 to 2.860 V.
      const r = pinSafety(inputPath("seed-rev7", x), SWEEP)
      expect(r.status).toBe("open")
      if (r.status === "open") {
        expect(r.detail).toContain("the pin swings -1.060 to 2.860 V (bias 0.900 V)")
        expect(r.detail).not.toContain("-0.657")
      }
    })
    test(`seed-rev5 holds with the trimmer at either end of its +/-20 % tolerance (${x})`, () => {
      for (const k of [0.8, 1.2]) {
        const p = inputPath("seed-rev5", x)
        const scaled: LevelPath = { ...p, network: scaleTrimmers(p.network, k) }
        expect([k, levelReach(scaled, SWEEP).status, pinSafety(scaled, SWEEP).status]).toEqual([k, "pass", "pass"])
      }
    })
  }

  test("the sweep must cover the whole travel: fewer than 101 settings is refused", () => {
    expect(() => levelReach(inputPath("seed-rev5", "L"), trimSweep(50))).toThrow(/101/)
  })
})

describe("CODEC_PATHS figures", () => {
  test("Rev5 and the board are verified; nothing for Rev7 is", () => {
    for (const codec of ["seed-rev5", "board"] as const) {
      const f = CODEC_PATHS[codec]
      for (const fig of [f.inFullScaleVpp, f.outFullScaleVpp, f.headerToCodecGain, f.pinBiasV]) expect(fig.status).toBe("verified")
    }
    const r7 = CODEC_PATHS["seed-rev7"]
    for (const fig of [r7.inFullScaleVpp, r7.outFullScaleVpp, r7.headerToCodecGain, r7.pinBiasV]) {
      expect(fig.status).toBe("provisional")
      if (fig.status === "provisional") {
        expect(fig.low).toBeLessThan(fig.high)
        expect(fig.settledBy.length).toBeGreaterThan(0)
      }
    }
  })
  test("the board's header-to-codec gain is 1: no Seed between", () => {
    const g = CODEC_PATHS.board.headerToCodecGain
    expect(g.status === "verified" ? g.value : NaN).toBe(1)
  })
  test("every path's bias sits inside its pin's absolute-maximum range", () => {
    for (const codec of CODECS) {
      const { pinBiasV, pinAbsMax } = CODEC_PATHS[codec]
      const [lo, hi] = pinBiasV.status === "verified" ? [pinBiasV.value, pinBiasV.value] : [pinBiasV.low, pinBiasV.high]
      expect(lo).toBeGreaterThan(pinAbsMax.low)
      expect(hi).toBeLessThan(pinAbsMax.high)
    }
  })
})

/** A fixture: an inverting stage with a 10 kOhm trimmer, gain 1 to 2, on a verified path. */
function fixturePath(over: Partial<LevelPath>): LevelPath {
  const fp = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"
  const network = block([
    resistor("r_in", "10k", "IN", "INV", { footprint: fp }, "fixture"),
    resistor("r_f", "10k", "INV", "FB", { footprint: fp }, "fixture"),
    potentiometer("rv", "10k", { ccw: "FB", wiper: "OUT", cw: "OUT" }, { footprint: fp }, "fixture"),
    dualOpamp("u", { "in+": "GND", "in-": "INV", out: "OUT" }, { "in+": "GND", "in-": "O2", out: "O2" }, { "v+": "VA_PROTO", "v-": "GND" }, { footprint: fp }, "fixture"),
  ], ["IN", "OUT", "VA_PROTO", "GND"])
  return {
    name: "fixture", network, from: "IN", to: "OUT",
    sourceVpp: { status: "verified", value: 2, source: "fixture" },
    beyondGain: { status: "verified", value: 1, source: "fixture" },
    targetVpp: { status: "verified", value: 3, source: "fixture" },
    pin: { biasV: { status: "verified", value: 2.5, source: "fixture" }, absMax: { low: -10, high: 10, source: "fixture" } },
    ...over,
  }
}

describe("negative controls", () => {
  test("a provisional figure that passes at one bound and fails at the other is open, not pass", () => {
    // Gain reaches 1 to 2 from 2 Vp-p: 2 to 4 Vp-p. A target of 3 is reachable; 8 is not.
    const p = fixturePath({ targetVpp: { status: "provisional", low: 3, high: 8, basis: "fixture", settledBy: "fixture measurement" } })
    const r = levelReach(p, SWEEP)
    expect(r.status).toBe("open")
    if (r.status === "open") expect(r.settledBy).toContain("fixture measurement")
  })
  test("a stage whose extreme trim puts the pin 0.1 V past its absolute maximum fails", () => {
    // At trim 1 the pin peaks at 2.5 + 4/2 = 4.5 V; put the maximum 0.1 V below it.
    const r = pinSafety(fixturePath({ pin: { biasV: { status: "verified", value: 2.5, source: "fixture" }, absMax: { low: -10, high: 4.4, source: "fixture" } } }), SWEEP)
    expect(r.status).toBe("fail")
  })
  test("when every corner fails, the detail quotes the corner furthest past the maximum, whatever its order", () => {
    // Bias provisional 2.6 to 3.0 V: peaks 4.6 and 5.0 V against 4.4 V. corners() lists 2.6 first; 3.0 is worse.
    const r = pinSafety(fixturePath({ pin: { biasV: { status: "provisional", low: 2.6, high: 3.0, basis: "fixture", settledBy: "fixture" }, absMax: { low: -10, high: 4.4, source: "fixture" } } }), SWEEP)
    expect(r.status).toBe("fail")
    if (r.status === "fail") expect(r.detail).toContain("swings 1.000 to 5.000 V")
  })
  test("the same stage 0.1 V inside its maximum passes", () => {
    const r = pinSafety(fixturePath({ pin: { biasV: { status: "verified", value: 2.5, source: "fixture" }, absMax: { low: -10, high: 4.6, source: "fixture" } } }), SWEEP)
    expect(r.status).toBe("pass")
  })
})

/** Inversions from the jack to the codec pin, counted from the phase at 1 kHz. */
function inversions(p: LevelPath, trim: number): number {
  const h = stageResponse(p.network, p.from, p.to, trim)
  return Math.abs(Math.atan2(h.im, h.re)) > Math.PI / 2 ? 1 : 0
}

describe("polarity", () => {
  for (const x of INPUT_CHANNELS) {
    test(`jack to codec, each path inverts once (${x}): the board path in U_ADC, the Seed path in its level stage`, () => {
      expect(inversions(inputPath("board", x), 0)).toBe(1)
      for (const t of [0, 0.5, 1]) expect(inversions(inputPath("seed-rev5", x), t)).toBe(1)
    })
  }
})

const LOADS: readonly SeedLoad[] = ["seed-rev5", "seed-rev7-low", "seed-rev7-high"]

describe("C_SEED: the Seed pin is AC-coupled (CR-SEED-SEED-COUPLING)", () => {
  for (const load of LOADS) {
    test(`none of our DC reaches the Seed pin (${load} load, both configurations, trim 0 and 1, VA_PROTO at both limits)`, () => {
      for (const va of [vaProtoMin(ADAPTER_9V), vaProtoMax()]) {
        for (const config of ["seed-default", "board-codec"] as const) for (const trim of [0, 1]) {
          const v = solveDc(inputAnalysis(config, load), { GND: 0, VA_PROTO: va, VMID_PROTO: va / 2, "5V_A": 5.024 }, { trim })
          for (const x of INPUT_CHANNELS) {
            expect(Math.abs(v.get(audioInNets(x).header) ?? NaN)).toBeLessThan(1e-9)
            expect(v.get(audioInNets(x).sense) ?? NaN).toBeCloseTo(va / 2, 9)
          }
        }
      }
    })
    test(`C_SEED's corner into the Seed's input is below 20 Hz (${load})`, () => {
      const n = inputAnalysis("seed-default", load)
      for (const x of INPUT_CHANNELS) {
        // Driven from the jack; C_SEED and the Seed's input are the ratio of the pin's voltage to LVL_SENSE's.
        const v = solveAc(n, `FX_IN_${x}`, 1, { hz: 20, trim: 0.5 })
        const pin = v.get(seedCodecPin(load, x))
        const sense = v.get(audioInNets(x).sense)
        if (pin === undefined || sense === undefined) throw new Error("C_SEED nets missing from the solution")
        expect(Math.hypot(pin.re, pin.im) / Math.hypot(sense.re, sense.im)).toBeGreaterThan(Math.SQRT1_2)
      }
    })
  }
  test("the Rev7 stand-in spans the full design's 7-13 kOhm codec input spread", () => {
    expect([REV7_INPUT_OHMS.low, REV7_INPUT_OHMS.high]).toEqual([7e3, 13e3])
  })
})

describe("overdrive into the Seed's codec pin (CR-SEED-SEED-OVERDRIVE)", () => {
  test("worst-case pin current through R_S with the stage at its rails: Rev5 unrated, Rev7 inside the PCM3060's 10 mA", () => {
    const swing = vaProtoMax()
    const r5 = overdrivePinCurrent("seed-rev5")
    expect(r5.seriesOhms).toBe(2200)
    // WM8731: bias 1.65 V, clamp at 0 and 3.3 V.
    expect(r5.amps).toBeCloseTo(Math.max(1.65 + swing - 3.3, swing - 1.65) / 2200, 12)
    expect(r5.ratingA).toBeNull()
    const r7 = overdrivePinCurrent("seed-rev7")
    // PCM3060: bias 0.90-2.40 V, clamp at 0 and the ruled low VCC 4.275 V; the low bias is the worst.
    expect(r7.amps).toBeCloseTo((swing - 0.9) / 2200, 12)
    expect(r7.amps).toBeLessThan(PCM3060_INPUT_CURRENT_MAX_A)
  })
})

describe("op-amp load and swing", () => {
  const peak = JACK_FULL_SCALE_VPP.value / 2
  for (const seedLoad of ["seed-rev5", "seed-rev7-low"] as const) {
    for (const config of ["seed-default", "board-codec"] as const) {
      test(`every Task 7 op-amp output carries at most VA_ALLOCATION's 1 mA at full scale (${config}, ${seedLoad} load, trim 1)`, () => {
        const n = inputAnalysis(config, seedLoad)
        for (const x of INPUT_CHANNELS) {
          const v = solveAc(n, `FX_IN_${x}`, peak, { hz: 1000, trim: 1 })
          for (const out of [commonNet(config, x), audioInNets(x).levelOut]) {
            const i = nodeOutflow(n, out, v, { hz: 1000, trim: 1 })
            expect([out, Math.hypot(i.re, i.im) <= VA_ALLOCATION.channelOutputA.value]).toEqual([out, true])
          }
        }
      })
    }
  }
  test("at a 9 V adapter the follower and the level stage at full trim swing inside the TLC2272's guaranteed rows", () => {
    const room = stageHeadroom(vaProtoMin(ADAPTER_9V))
    const n = inputAnalysis("seed-default", "seed-rev5")
    const follower = JACK_FULL_SCALE_VPP.value * stageGain(n, "FX_IN_L", commonNet("seed-default", "L"), 1)
    const level = JACK_FULL_SCALE_VPP.value * stageGain(n, "FX_IN_L", audioInNets("L").levelOut, 1)
    expect(follower).toBeLessThan(room.followerVpp)
    expect(level).toBeLessThan(room.outputVpp)
  })
})
