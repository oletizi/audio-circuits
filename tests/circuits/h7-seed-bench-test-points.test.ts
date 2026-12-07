/**
 * Test pads on the bench board (plan Task 4; CR-BENCH-TEST-POINTS in docs/h7-seed-bench/decisions.md).
 *
 * Held here: every supply net the model has carries exactly one pad, found by `supplyNets` from the model and not typed;
 * every audio stage output carries exactly one; four ground loops sit on GND; each pad is a one-pin through-hole connector on a
 * footprint that exists on disk; the pads are bench-only against the fork point; and the designators run TP1 upward in page order.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedBench, DESIGNATORS } from "../../circuits/h7-seed-bench/board.ts"
import { NOT_CARRIED, benchDifferences, parseCanonical } from "../../circuits/h7-seed-bench/equivalence.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { MANIFEST, withControlFits, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { GROUND_LOOP, TEST_PAD } from "../../circuits/h7-seed-bench/parts.ts"
import { benchOnlyIds } from "./h7-seed-bench-exemptions.ts"
import { fittedNetwork, type Configuration } from "../../circuits/h7-seed-bench/population.ts"
import { REGULATOR_PINS } from "../../circuits/h7-seed-bench/regulator-pins.ts"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import {
  GROUND_LOOPS, TEST_POINT_STAGES, blockIndex, isTestPad, supplyNets, testPads, testPointIds, withTestPoints,
} from "../../circuits/h7-seed-bench/test-points.ts"
import type { Component, ComponentKind, Network } from "../../lib/model/index.ts"

const KICAD_FOOTPRINTS = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints"
const FORK = path.resolve(import.meta.dir, "../fixtures/h7-seed-bench/fork-point")
const POT: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]
const BUTTON: ControlFits = ["button", "button", "button", "button", "button", "button"]
const CONFIGS: readonly Configuration[] = ["seed-default", "board-codec"]
const BOARD = h7SeedBench()

/** The fourteen CR-BENCH-TEST-POINTS expects, by the net's name inside its block. */
const EXPECTED_RAILS = [
  "VIN_9V", "VIN_MOD", "3V3_PROTO", "V_COIL", "V_LED", "V_MIDI", "3V3_PU", "VA_PROTO", "VMID_PROTO", "VREF_A", "3V3_D", "5V_A",
  "5V_A_CODEC", "3V3_CODEC",
]

function fitted(fits: ControlFits, config: Configuration): Network {
  return fittedNetwork(benchRig(fits), withControlFits(MANIFEST, fits), config)
}

const local = (net: string): string => net.replace(/^power_/, "")
const pins = (c: Component): string[] => [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].flatMap((x) => (x.kind === "net" ? [x.net] : []))
/** The rail and stage pads (not the loops) on a net, in a network. */
const padsOn = (n: Network, net: string): Component[] => n.components.filter((c) => isTestPad(c) && c.part?.footprint === TEST_PAD.footprint && pins(c).includes(net))

describe("rails", () => {
  test("every supply net the model has carries exactly one test pad, in both configurations", () => {
    for (const config of CONFIGS) {
      const n = fitted(POT, config)
      const rails = [...supplyNets(n)]
      expect(rails.length).toBeGreaterThan(0)
      for (const net of rails) expect(`${config} ${net} ${padsOn(n, net).length}`).toBe(`${config} ${net} 1`)
    }
  })

  test("supplyNets derives thirteen rails, 3V3_CODEC among them; VMID_PROTO, the fourteenth, is reached by a stage entry", () => {
    const found = [...supplyNets(fitted(POT, "board-codec"))].map(local).sort()
    expect(found.length).toBe(13)
    expect(found).toContain("3V3_CODEC")
    expect(EXPECTED_RAILS.filter((r) => !found.includes(r))).toEqual(["VMID_PROTO"])
    expect(found.filter((r) => !EXPECTED_RAILS.includes(r))).toEqual([])
  })

  test("every one of the fourteen rails CR-BENCH-TEST-POINTS names, VMID_PROTO included, carries exactly one test pad; no net carries two", () => {
    const n = fitted(POT, "board-codec")
    expect(EXPECTED_RAILS.length).toBe(14)
    for (const rail of EXPECTED_RAILS) {
      const net = rail === "3V3_PROTO" ? "power_3V3_PROTO" : rail
      expect(`${rail} ${padsOn(n, net).length}`).toBe(`${rail} 1`)
    }
    const perNet = new Map<string, number>()
    for (const c of n.components.filter((x) => isTestPad(x) && x.part?.footprint === TEST_PAD.footprint)) {
      for (const net of pins(c)) perNet.set(net, (perNet.get(net) ?? 0) + 1)
    }
    expect([...perNet].filter(([, count]) => count !== 1)).toEqual([])
    expect(perNet.size).toBe(14 + 12)
  })

  test("supplyNets is the same on the rig as on the board, and the pads do not change it", () => {
    expect([...supplyNets(benchRig(POT))].sort()).toEqual([...supplyNets(BOARD)].sort())
  })

  test("a regulator missing from REGULATOR_PINS loses its output rail: the table is what finds 3V3_CODEC", () => {
    const withoutCodecRegulator = {
      ...BOARD,
      components: BOARD.components.map((c) => (c.part?.mpn === "TPS7A2433DBVR" ? { ...c, part: { ...c.part, mpn: "TPS7A2433-UNLISTED" } } : c)),
    }
    expect(supplyNets(BOARD).has("3V3_CODEC")).toBe(true)
    expect(supplyNets(withoutCodecRegulator).has("3V3_CODEC")).toBe(false)
  })

  test("every REGULATOR_PINS entry cites its data sheet's document, revision and URL", () => {
    for (const [mpn, entry] of Object.entries(REGULATOR_PINS)) {
      expect(`${mpn} ${/https:\/\/\S+/.test(entry.source)}`).toBe(`${mpn} true`)
      expect(`${mpn} ${/REV|rev|Rev|SNVS|SBVS/.test(entry.source)}`).toBe(`${mpn} true`)
      expect(entry.inputs.length).toBeGreaterThan(0)
    }
  })

  test("every regulator on the board is in REGULATOR_PINS", () => {
    const regulators = BOARD.components.filter((c) => c.id.match(/_u_(3v3|va|cvdd|ldo)$/) !== null).map((c) => c.part?.mpn ?? c.id)
    expect(regulators.length).toBe(4)
    for (const mpn of regulators) expect(`${mpn} ${REGULATOR_PINS[mpn] !== undefined}`).toBe(`${mpn} true`)
  })
})

describe("stage outputs", () => {
  test("thirteen entries, the VMID buffer among them with its reason, and every stage output carries exactly one test pad", () => {
    expect(TEST_POINT_STAGES.length).toBe(13)
    expect(TEST_POINT_STAGES.filter((s) => s.reason !== undefined).map((s) => s.component)).toEqual(["power_u_vmid"])
    const n = fitted(POT, "board-codec")
    for (const { component, unit } of TEST_POINT_STAGES) {
      const c = n.components.find((x) => x.id === component)
      const out = c?.units.find((u) => u.name === unit)?.pins.out
      expect(`${component} ${unit} ${out?.kind}`).toBe(`${component} ${unit} net`)
      const net = out?.kind === "net" ? out.net : ""
      expect(`${component} ${unit} ${padsOn(n, net).length}`).toBe(`${component} ${unit} 1`)
    }
  })

  test("a stage naming a component that is not an op-amp is refused", () => {
    const resistor: ComponentKind = "resistor"
    const broken = { ...BOARD, components: BOARD.components.map((c) => (c.id === "diff_u_out" ? { ...c, kind: resistor } : c)) }
    expect(() => testPads(broken)).toThrow(/not an op-amp/)
  })
})

describe("ground loops", () => {
  test("four ground loops on GND", () => {
    const loops = BOARD.components.filter((c) => c.part?.footprint === GROUND_LOOP.footprint)
    expect(GROUND_LOOPS).toBe(4)
    expect(loops.map((c) => c.id).sort()).toEqual([1, 2, 3, 4].map((i) => `power_tp_gnd${i}`))
    for (const c of loops) expect(pins(c)).toEqual(["GND"])
  })
})

describe("the pads", () => {
  const pads = BOARD.components.filter(isTestPad)

  test("every test pad is a one-pin connector, through-hole", () => {
    expect(pads.length).toBe(testPointIds(BOARD).length)
    for (const c of pads) {
      expect(`${c.id} ${c.kind} ${c.units.length} ${Object.keys(c.units[0]?.pins ?? {}).join(",")}`).toBe(`${c.id} connector 1 1`)
      const fp = c.part?.footprint ?? ""
      const file = path.join(KICAD_FOOTPRINTS, `${fp.split(":")[0]}.pretty`, `${fp.split(":")[1]}.kicad_mod`)
      expect(`${c.id} ${fs.readFileSync(file, "utf8").includes('(pad "1" thru_hole')}`).toBe(`${c.id} true`)
    }
  })

  test("the footprint names exist on disk", () => {
    for (const spec of [TEST_PAD, GROUND_LOOP]) {
      const fp = spec.footprint ?? ""
      expect(fs.existsSync(path.join(KICAD_FOOTPRINTS, "TestPoint.pretty", `${fp.replace("TestPoint:", "")}.kicad_mod`))).toBe(true)
    }
    expect(TEST_PAD.footprint).toBe("TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm")
    expect(GROUND_LOOP.footprint).toBe("TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm")
  })

  test("each pad is in the block its id names, and the designators run TP1 upward in page order", () => {
    const ordered = testPads(BOARD)
    for (const p of ordered) {
      expect(`${p.id} ${BOARD.blocks.find((b) => b.prefix === p.block)?.componentIds.includes(p.id)}`).toBe(`${p.id} true`)
      expect(p.id.startsWith(`${p.block}_tp_`)).toBe(true)
    }
    expect(ordered.map((p) => DESIGNATORS[p.id])).toEqual(ordered.map((_, i) => `TP${i + 1}`))
  })

  test("pads are added once: a board that already has them is refused", () => {
    expect(() => withTestPoints(BOARD)).toThrow(/already on the board/)
  })
})

describe("the rig still equals the fork point, with the pads bench-only", () => {
  const read = (config: Configuration, fit: "pot" | "button") => parseCanonical(fs.readFileSync(path.join(FORK, `${config}-${fit}.json`), "utf8"))

  test("each configuration and fit: no difference once the pads are bench-only", () => {
    for (const config of CONFIGS) {
      const choices: readonly (readonly ["pot" | "button", ControlFits])[] = [["pot", POT], ["button", BUTTON]]
      for (const [fit, fits] of choices) {
        const n = fitted(fits, config)
        const benchOnly = benchOnlyIds(config)
        expect(benchDifferences(n, read(config, fit), { benchOnly, notCarried: NOT_CARRIED.map((x) => x.id) })).toEqual([])
      }
    }
  })

  test("negative control: without the pads exempted, each is reported as present on the bench only", () => {
    const n = fitted(POT, "board-codec")
    const out = benchDifferences(n, read("board-codec", "pot"), { benchOnly: JUNCTIONS.map(junctionBoardId), notCarried: NOT_CARRIED.map((x) => x.id) })
    expect(out.length).toBe(testPointIds(BOARD).length)
    expect(out.every((line) => line.includes("_tp_") && line.includes("bench present"))).toBe(true)
  })
})

describe("every op-amp output is probed (independent of TEST_POINT_STAGES)", () => {
  /** Op-amp unit outputs that carry no pad, each with its reason: not an audio stage and not a rail. */
  const NOT_PROBED: Readonly<Record<string, string>> = {
    "power_u_vmid B": "the VMID buffer's spare unit, a follower on its own spare node, driving nothing",
    "io_u_exp A": "the expression follower: a control voltage, not an audio stage or a rail",
    "io_u_exp B": "the expression buffer's spare unit, driving nothing",
  }

  /** Every op-amp unit output in `n` that has neither exactly one pad nor a reasoned exclusion. */
  function unprobed(n: Network): string[] {
    return n.components.filter((c) => c.kind === "opamp").flatMap((c) => c.units.map((u) => {
      const out = u.pins.out
      const key = `${c.id} ${u.name}`
      if (out === undefined || out.kind !== "net") return `${key} (no out net)`
      const count = padsOn(n, out.net).length
      if (key in NOT_PROBED) return count === 0 ? [] : `${key} (excluded but carries ${count} pads)`
      return count === 1 ? [] : `${key} (${count} pads)`
    }).flat())
  }

  test("every op-amp unit output in the rig carries exactly one pad or is named in the reasoned exclusion list, in both configurations", () => {
    for (const config of CONFIGS) expect(unprobed(fitted(POT, config))).toEqual([])
    for (const reason of Object.values(NOT_PROBED)) expect(reason.length).toBeGreaterThan(10)
  })

  test("an op-amp driven rail is caught: the VMID buffer's output carries a pad, and dropping it is reported", () => {
    const n = fitted(POT, "board-codec")
    expect(padsOn(n, "VMID_PROTO").length).toBe(1)
    expect(unprobed({ ...n, components: n.components.filter((c) => c.id !== "power_tp_u_vmid_a") })).toEqual(["power_u_vmid A (0 pads)"])
  })

  test("a new op-amp unit with no pad and no exclusion is reported", () => {
    const n = fitted(POT, "board-codec")
    const source = n.components.find((c) => c.id === "diff_u_out")
    if (source === undefined) throw new Error("diff_u_out is not in the rig")
    const extra: Component = { ...source, id: "diff_u_extra", units: source.units.map((u) => ({ ...u, pins: { ...u.pins, out: { kind: "net", net: `X_${u.name}` } } })) }
    expect(unprobed({ ...n, components: [...n.components, extra] })).toEqual(["diff_u_extra A (0 pads)", "diff_u_extra B (0 pads)"])
  })
})

describe("refusals and typing in test-points.ts", () => {
  test("an op-amp with no supply net is refused, not skipped", () => {
    const broken = { ...BOARD, components: BOARD.components.map((c) => (c.id === "audio_in_u_in" ? { ...c, pins: {} } : c)) }
    expect(() => supplyNets(broken)).toThrow(/audio_in_u_in.*v\+/)
  })

  test("a block missing from the page order is refused, naming it", () => {
    expect(() => blockIndex(BOARD, "no_such_block")).toThrow(/no_such_block/)
    expect(blockIndex(BOARD, "power")).toBe(0)
  })

  test("no const assertion in the test-point source or its tests", () => {
    const here = import.meta.dir
    const files = [
      path.join(here, "../../circuits/h7-seed-bench/test-points.ts"), path.join(here, "../../circuits/h7-seed-bench/regulator-pins.ts"),
      path.join(here, "h7-seed-bench-test-points.test.ts"), path.join(here, "h7-seed-bench-equivalence.test.ts"),
    ]
    const found = files.filter((f) => /\bas const\b/.test(fs.readFileSync(f, "utf8").split("\n").filter((l) => !l.includes("no const assertion")).join("\n")))
    expect(found.map((f) => path.basename(f))).toEqual([])
  })
})
