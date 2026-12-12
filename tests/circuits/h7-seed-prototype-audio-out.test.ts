/**
 * The Seed prototype's audio output (h7 Seed prototype plan, Task 8): the Seed-side output level stages, the
 * output selectors and the common output stage (`blocks/audio-out.ts`), checked on the analysis networks
 * `output-paths.ts` builds from the block, the Seed Rev5's output network as its schematic draws it, the full
 * design's difference amplifiers and a 10 kOhm jack load. Rulings CR-SEED-AUDIO-OUT, CR-SEED-SEED-OUT-COUPLING
 * and CR-SEED-AUDIO-OUT-PARTS in docs/h7-seed-prototype/decisions.md; the polarity it counts is stated in
 * docs/h7-seed-prototype/firmware-notes.md. The bypass relays are `h7-seed-prototype-bypass.test.ts`.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { AUDIO_OUT_PORTS, audioOutBlock, audioOutNets } from "../../circuits/h7-seed-prototype/blocks/audio-out.ts"
import { audioInBlock } from "../../circuits/h7-seed-prototype/blocks/audio-in.ts"
import { powerBlock } from "../../circuits/h7-seed-prototype/blocks/power.ts"
import { INPUT_CHANNELS, inputPath, scaleTrimmers } from "../../circuits/h7-seed-prototype/input-paths.ts"
import {
  JACK_LOAD_OHMS, JACK_OUTPUT_VPP, biasedFollowerVpp, outputAnalysis, powerDownStepV, outputPath, rev5CodecToHeaderGain, seedCodecOutPin, seedOutPinCurrent,
} from "../../circuits/h7-seed-prototype/output-paths.ts"
import { PCM3060_INPUT_CURRENT_MAX_A } from "../../circuits/h7-seed-prototype/overdrive.ts"
import { levelReach, pinSafety, trimSweep } from "../../circuits/h7-seed-prototype/levels.ts"
import type { CheckResult, LevelPath } from "../../circuits/h7-seed-prototype/levels.ts"
import { nodeOutflow, solveAc, solveDc, stageGain, stageResponse } from "../../circuits/h7-seed-prototype/nodal.ts"
import { OPAMP_DUAL } from "../../circuits/h7-seed-prototype/parts.ts"
import { ADAPTER, OPAMP_SWING_NEEDED, VA_ALLOCATION, VA_RESISTORS, railVaBudget, stageHeadroom, vaProtoMax, vaProtoMin } from "../../circuits/h7-seed-prototype/supplies.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const SWEEP = trimSweep(101)
const CONFIGS = ["seed-default", "board-codec"] as const

function byId(n: Network, id: string): Component {
  const c = n.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}

function unitPin(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} has no net on pin ${pin}`)
  return conn.net
}

describe("audioOutBlock", () => {
  const n = audioOutBlock()

  test("has exactly the plan's ports", () => {
    expect(Object.keys(n.ports).sort()).toEqual([...AUDIO_OUT_PORTS].sort())
    expect([...AUDIO_OUT_PORTS].sort()).toEqual(
      ["SEED_AUDIO_OUT_L", "SEED_AUDIO_OUT_R", "CODEC_OUT_L", "CODEC_OUT_R", "FX_OUT_L", "FX_OUT_R", "VA_PROTO", "VMID_PROTO", "GND"].sort(),
    )
  })

  for (const x of INPUT_CHANNELS) {
    test(`sel_out_${x.toLowerCase()}: pin 1 the Seed level stage's output, pin 2 the common stage's input, pin 3 CODEC_OUT_${x}`, () => {
      const nets = audioOutNets(x)
      const sel = byId(n, `sel_out_${x.toLowerCase()}`)
      expect(sel.kind).toBe("connector")
      expect([unitPin(sel, "1"), unitPin(sel, "2"), unitPin(sel, "3")]).toEqual([nets.seedSide, nets.common, `CODEC_OUT_${x}`])
    })
  }

  test("every part is through-hole", () => {
    for (const c of n.components) {
      const fp = c.part?.footprint
      if (fp === undefined) throw new Error(`${c.id} has no footprint`)
      expect([c.id, isThroughHole(fp, DIR)]).toEqual([c.id, true])
    }
  })

  test("the common stage carries analog.md sections 7.3-7.4 verbatim: C_DC 22 uF, R_B 100 kOhm, R_S 100 Ohm, C_O 220 pF", () => {
    for (const x of ["l", "r"]) {
      const value = (id: string): number => {
        const p = byId(n, `${id}_${x}`).parameters
        if ("ohms" in p) return p.ohms
        if ("farads" in p) return p.farads
        throw new Error(`${id}_${x} has no value`)
      }
      expect(value("c_dc")).toBeCloseTo(22e-6, 12)
      expect(value("r_b")).toBe(100e3)
      expect(value("r_s")).toBe(100)
      expect(value("c_o")).toBeCloseTo(220e-12, 18)
    }
  })
})

describe("VA_PROTO's op-amp allocation, counted over the composed audio blocks", () => {
  const onVa = (n: Network) => n.components.filter((c) => c.kind === "opamp" && c.pins["v+"]?.kind === "net" && c.pins["v+"].net === "VA_PROTO")
  const blocks = [powerBlock(), audioInBlock(), audioOutBlock()]

  test("five TLC2272 duals: u_vmid, the two Task 7 duals and this task's two", () => {
    const duals = blocks.flatMap(onVa)
    expect(duals.map((c) => c.id).sort()).toEqual(["u_in", "u_lvl", "u_ocom", "u_olvl", "u_vmid"])
    expect(duals.every((c) => c.part?.mpn === OPAMP_DUAL.mpn && c.units.length === 2)).toBe(true)
    expect(duals.length).toBe(VA_ALLOCATION.opampPackages.value)
  })

  test("VA_PROTO's budget carries VBIAS_OUT's divider as the block builds it", () => {
    const ohms = (id: string) => {
      const p = byId(audioOutBlock(), id).parameters
      return "ohms" in p ? p.ohms : NaN
    }
    expect(ohms("r_vbo_top") + ohms("r_vbo_bot")).toBe(VA_RESISTORS.outputBiasDividerOhms.value)
    expect(railVaBudget().outputBiasA).toBeGreaterThan(0)
  })

  test("the power-down step on the jack is VBIAS_OUT's highest, from the block's divider; above the full design's 4.10 V at 12.6 V (CR-SEED-BYPASS)", () => {
    const ohms = (id: string) => {
      const p = byId(audioOutBlock(), id).parameters
      return "ohms" in p ? p.ohms : NaN
    }
    const tol = VA_RESISTORS.tolerance.value
    const bound = (va: number) => {
      const b = ohms("r_vbo_bot") * (1 + tol)
      return (va * b) / (ohms("r_vbo_top") * (1 - tol) + b) + 0.0015
    }
    for (const va of [vaProtoMax(), vaProtoMin(ADAPTER.minV.value)]) expect(powerDownStepV(va)).toBeCloseTo(bound(va), 12)
    expect(powerDownStepV(vaProtoMax())).toBeGreaterThan(4.1)
    expect(powerDownStepV(vaProtoMax())).toBeLessThan(vaProtoMax() / 2)
  })

  test("eight signal channels besides u_vmid", () => {
    const channels = blocks.flatMap(onVa).filter((c) => c.id !== "u_vmid").reduce((s, c) => s + c.units.length, 0)
    expect(channels).toBe(VA_ALLOCATION.signalChannels.value)
  })
})

const VA_LIMITS = [vaProtoMin(ADAPTER.minV.value), vaProtoMax()]
const DAC_LEG_DC = 0.48 * 5.024

function dcFixed(va: number): Record<string, number> {
  // Rev5's codec output sits at the WM8731's VMID, AVDD/2 (Rev 4.0 p. 7); the board DAC's legs at 0.48 VCC (analog.md:196).
  return {
    GND: 0, VA_PROTO: va, VMID_PROTO: va / 2,
    [seedCodecOutPin("L")]: 1.65, [seedCodecOutPin("R")]: 1.65, "VOUTL+": DAC_LEG_DC, "VOUTR+": DAC_LEG_DC,
  }
}

describe("DC levels", () => {
  for (const va of VA_LIMITS) {
    for (const config of CONFIGS) {
      test(`selector outer pins sit at one DC level (${config}, VA_PROTO ${va.toFixed(3)} V)`, () => {
        for (const trim of [0, 1]) {
          const v = solveDc(outputAnalysis(config, config === "seed-default" ? "seed-rev5" : "none"), dcFixed(va), { trim })
          for (const x of INPUT_CHANNELS) {
            const nets = audioOutNets(x)
            const seedSide = v.get(nets.seedSide)
            const codecSide = v.get(nets.codecSide)
            if (seedSide === undefined || codecSide === undefined) throw new Error("selector pins missing from the DC solution")
            expect(Math.abs(seedSide - codecSide)).toBeLessThan(1e-9)
            expect(seedSide).toBeCloseTo(va / 2, 9)
          }
        }
      })
    }
    test(`the follower sits at VBIAS_OUT, C_DC's + side above its - side, the jack at 0 V (VA_PROTO ${va.toFixed(3)} V)`, () => {
      for (const config of CONFIGS) {
        const v = solveDc(outputAnalysis(config, "none"), dcFixed(va), { trim: 0.5 })
        for (const x of INPUT_CHANNELS) {
          const nets = audioOutNets(x)
          expect(v.get(nets.oa) ?? NaN).toBeCloseTo((va * 24) / 57, 9)
          expect((v.get(nets.s) ?? NaN) - (v.get(nets.fx) ?? NaN)).toBeGreaterThan(1)
          expect(Math.abs(v.get(nets.fx) ?? NaN)).toBeLessThan(1e-9)
        }
      }
    })
    test(`none of our DC reaches the Seed's output pin (VA_PROTO ${va.toFixed(3)} V, Rev5 network and no Seed)`, () => {
      for (const load of ["seed-rev5", "none"] as const) for (const trim of [0, 1]) {
        const v = solveDc(outputAnalysis("seed-default", load), dcFixed(va), { trim })
        for (const x of INPUT_CHANNELS) expect(Math.abs(v.get(audioOutNets(x).header) ?? NaN)).toBeLessThan(1e-9)
      }
    })
  }
})

describe("the Seed's output coupling (CR-SEED-SEED-OUT-COUPLING)", () => {
  for (const x of INPUT_CHANNELS) {
    test(`the corner from the Seed's codec to the level stage is below 20 Hz (${x}, Rev5 network, and the header driven directly for Rev7)`, () => {
      const cases: ReadonlyArray<readonly [Network, string]> = [
        [outputAnalysis("seed-default", "seed-rev5"), seedCodecOutPin(x)],
        [outputAnalysis("seed-default", "none"), audioOutNets(x).header],
      ]
      for (const [n, from] of cases) {
        const lo = stageGain(n, from, audioOutNets(x).seedSide, 0.5, { hz: 20 })
        const mid = stageGain(n, from, audioOutNets(x).seedSide, 0.5, { hz: 1000 })
        expect(lo / mid).toBeGreaterThan(Math.SQRT1_2)
      }
    })
    test(`the WM8731's line output sees at least its 10 kOhm rated load (${x}, 20 Hz to 20 kHz)`, () => {
      const n = outputAnalysis("seed-default", "seed-rev5")
      for (const hz of [20, 1000, 20000]) {
        const v = solveAc(n, seedCodecOutPin(x), 1, { hz, trim: 0.5 })
        const i = nodeOutflow(n, seedCodecOutPin(x), v, { hz, trim: 0.5 })
        expect([hz, 1 / Math.hypot(i.re, i.im) >= 10e3]).toEqual([hz, true])
      }
    })
  }
  test("Rev5's codec-to-header gain at 1 kHz is under 1 and within 0.1 dB of it", () => {
    const g = rev5CodecToHeaderGain()
    expect(g).toBeLessThan(1)
    expect(20 * Math.log10(g)).toBeGreaterThan(-0.1)
  })
  test("the current our side can push into the Seed's output pin: Rev7 inside the PCM3060's 10 mA, Rev5 unrated", () => {
    const r7 = seedOutPinCurrent("seed-rev7")
    // VMID_PROTO at its highest, VA_PROTO's maximum through the 1 % divider, stepped onto the pin through C_SO, R_OLIN alone limiting.
    expect(r7.amps).toBeCloseTo((vaProtoMax() * (1 + VA_RESISTORS.tolerance.value)) / 2 / r7.seriesOhms, 12)
    expect(r7.seriesOhms).toBe(20e3)
    expect(r7.amps).toBeLessThan(PCM3060_INPUT_CURRENT_MAX_A)
    expect(seedOutPinCurrent("seed-rev5").ratingA).toBeNull()
  })
})

function expectNotFail(r: CheckResult): void {
  expect(r.status).not.toBe("fail")
  if (r.status === "open") expect(r.settledBy.length).toBeGreaterThan(0)
}

describe("level reach on the output side", () => {
  for (const x of INPUT_CHANNELS) {
    test(`the Seed output level stage's gain is monotonic over the trimmer's travel (${x})`, () => {
      const p = outputPath("seed-rev5", x)
      const gains = SWEEP.map((t) => stageGain(p.network, p.from, p.to, t))
      for (let k = 1; k < gains.length; k++) expect(gains[k] ?? 0).toBeGreaterThan(gains[k - 1] ?? Infinity)
    })
    for (const codec of ["seed-rev5", "board"] as const) {
      test(`levelReach is pass for ${codec} (${x})`, () => {
        expect(levelReach(outputPath(codec, x), SWEEP)).toEqual({ status: "pass" })
      })
    }
    test(`levelReach for seed-rev7 is pass across the provisional bounds or open, never fail (${x})`, () => {
      expectNotFail(levelReach(outputPath("seed-rev7", x), SWEEP))
    })
    test(`seed-rev5 holds with the trimmer at either end of its +/-20 % tolerance (${x})`, () => {
      for (const k of [0.8, 1.2]) {
        const p = outputPath("seed-rev5", x)
        const scaled: LevelPath = { ...p, network: scaleTrimmers(p.network, k) }
        expect([k, levelReach(scaled, SWEEP).status]).toEqual([k, "pass"])
      }
    })
  }
  test("each path from its codec pin to the jack is within 0.5 dB of 1 kHz at 20 Hz and 20 kHz (analog.md:80), the codec's own response not counted", () => {
    for (const codec of ["seed-rev5", "seed-rev7", "board"] as const) for (const x of INPUT_CHANNELS) {
      const p = outputPath(codec, x)
      const mid = stageGain(p.network, p.from, p.to, 0.5)
      for (const hz of [20, 20000]) {
        const db = 20 * Math.log10(stageGain(p.network, p.from, p.to, 0.5, { hz }) / mid)
        expect([codec, x, hz, Math.abs(db) <= 0.5]).toEqual([codec, x, hz, true])
      }
    }
  })
  test("the output target is analog.md section 7.2's 7.59 Vp-p into 10 kOhm", () => {
    expect([JACK_OUTPUT_VPP.value, JACK_LOAD_OHMS]).toEqual([7.59, 10e3])
  })
  test("pinSafety refuses an output path: no codec pin is downstream of an output stage", () => {
    expect(() => pinSafety(outputPath("seed-rev5", "L"), SWEEP)).toThrow(/no pin/)
  })
})

describe("loads and swing on the output stages", () => {
  for (const x of INPUT_CHANNELS) {
    test(`the selector centre loads the stage driving it with at least 10 kOhm, the OPA1688's guaranteed-edge load (${x})`, () => {
      const n = audioOutBlock()
      const nets = audioOutNets(x)
      for (const hz of [20, 1000, 20000]) {
        // What hangs on the centre and on the codec-side pin, apart from the driving stage's own feedback.
        const zOf = (net: string): number => {
          const v = solveAc(n, net, 1, { hz, trim: 0.5 })
          const i = nodeOutflow(n, net, v, { hz, trim: 0.5 })
          return 1 / Math.hypot(i.re, i.im)
        }
        const load = 1 / (1 / zOf(nets.common) + 1 / zOf(nets.codecSide))
        expect([hz, load >= 10e3]).toEqual([hz, true])
      }
    })
  }
  for (const codec of ["seed-rev5", "board"] as const) {
    test(`at full level each output-side op-amp sources at most VA_ALLOCATION's 500 uA sink figure (${codec}, 1 kHz and 20 kHz, trim 1)`, () => {
      for (const x of INPUT_CHANNELS) {
        const p = outputPath(codec, x)
        const src = p.sourceVpp.status === "verified" ? p.sourceVpp.value : NaN
        for (const hz of [1000, 20000]) {
          const v = solveAc(p.network, p.from, src / 2, { hz, trim: 1 })
          const outs = codec === "board" ? [audioOutNets(x).oa] : [audioOutNets(x).seedSide, audioOutNets(x).oa]
          for (const out of outs) {
            const i = nodeOutflow(p.network, out, v, { hz, trim: 1 })
            expect([out, hz, Math.hypot(i.re, i.im) <= VA_ALLOCATION.outputSinkA.value]).toEqual([out, hz, true])
          }
        }
      }
    })
  }
  test("a 12 V adapter 5 % low gives the Seed level stage and the common follower 7.677 Vp-p on the guaranteed rows", () => {
    const va = vaProtoMin(ADAPTER.maxV.value * (1 - ADAPTER.tolerance.value))
    expect(stageHeadroom(va).outputVpp).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.outputVpp.value)
    expect(biasedFollowerVpp(va)).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.outputVpp.value)
  })
  test("a 9 V adapter does NOT give either of them 7.677 Vp-p on the guaranteed rows (recorded, CR-SEED-AUDIO-OUT)", () => {
    const va = vaProtoMin(ADAPTER.minV.value)
    expect(stageHeadroom(va).outputVpp).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
    expect(biasedFollowerVpp(va)).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
  })
  test("biasing the follower at VBIAS_OUT, not VMID_PROTO, wins it more than 1 Vp-p at a 9 V adapter, and costs nothing against the level stage's own limit", () => {
    const va = vaProtoMin(ADAPTER.minV.value)
    expect(biasedFollowerVpp(va) - stageHeadroom(va).followerVpp).toBeGreaterThan(1)
    expect(stageHeadroom(va).outputVpp - biasedFollowerVpp(va)).toBeLessThan(0.2)
  })
})

/** Inversions along a path at 1 kHz, from its phase. */
function inversions(p: LevelPath, trim: number): number {
  const h = stageResponse(p.network, p.from, p.to, trim)
  return Math.abs(Math.atan2(h.im, h.re)) > Math.PI / 2 ? 1 : 0
}

const NOTE = fs.readFileSync(path.join(import.meta.dir, "../../docs/h7-seed-prototype/firmware-notes.md"), "utf8")

/** The firmware note's polarity table: path name -> [inversions, negated]. */
function noteTable(): Map<string, readonly [number, boolean]> {
  const rows = new Map<string, readonly [number, boolean]>()
  for (const m of NOTE.matchAll(/^\| (Seed codec|Board codec) \| (\d+) \| (yes|no) \|$/gm)) {
    rows.set(m[1] ?? "", [Number(m[2]), m[3] === "yes"])
  }
  return rows
}

describe("polarity", () => {
  test("polarity matches the firmware note: inversions counted jack to jack, negated where odd", () => {
    const table = noteTable()
    const cases = [["Seed codec", "seed-rev5"], ["Board codec", "board"]] as const
    for (const [name, codec] of cases) {
      for (const x of INPUT_CHANNELS) for (const t of [0, 0.5, 1]) {
        const count = inversions(inputPath(codec, x), t) + inversions(outputPath(codec, x), t)
        expect([name, x, t, table.get(name)]).toEqual([name, x, t, [count, count % 2 === 1]])
      }
    }
  })
})
