// The owner's G343 on the bench board's model (CR-BENCH-G343, rulings R37a-R37e): the board codec's path is not on the
// board, the SAI nets are socket-only ports, and no block port is left that crosses no block boundary.
import { describe, expect, test } from "bun:test"
import type { Network } from "../../lib/model/index.ts"
import { KEPT_UNCROSSED_PORTS, h7SeedBench, PAGE_GROUPS, SOCKET_ONLY_NETS, prunedNetNames } from "../../circuits/h7-seed-bench/board.ts"
import { pin38Findings, pin38NetOf } from "../../circuits/h7-seed-bench/pin38.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { MANIFEST, withControlFits, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { CONFIGURATIONS, fittedNetwork } from "../../circuits/h7-seed-bench/population.ts"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import { uncrossedPorts, withUncrossedPortsPruned } from "../../circuits/h7-seed-bench/uncrossed-ports.ts"

const BUTTONS: ControlFits = ["button", "button", "button", "button", "button", "button"]
const CODEC_BLOCKS = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]

function netsOf(network: Network, id: string): string[] {
  const c = network.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].flatMap((p) => (p.kind === "net" ? [p.net] : []))
}

function pinsOn(network: Network, net: string): string[] {
  return network.components.flatMap((c) =>
    c.units.flatMap((u) => Object.entries(u.pins).filter(([, p]) => p.kind === "net" && p.net === net).map(([pin]) => `${c.id}.${pin}`)))
}

describe("G343: the board codec's path is not on the bench board", () => {
  const board = h7SeedBench()

  test("none of the six codec-path blocks is included, and none has a page", () => {
    expect(board.blocks.map((b) => b.prefix).filter((p) => CODEC_BLOCKS.includes(p))).toEqual([])
    expect(Object.keys(PAGE_GROUPS).filter((p) => CODEC_BLOCKS.includes(p))).toEqual([])
  })

  test("229 parts, every one with a designator; the codec path's designators are not reused (R37d)", () => {
    expect(board.components.length).toBe(229)
    const refs = board.components.map((c) => DESIGNATORS[c.id])
    expect(refs.filter((r) => r === undefined)).toEqual([])
    const gaps = ["U8", "U16", "Q2", "D7", "C36", "C71", "R47", "R82", "TP24", "TP30"]
    expect(refs.filter((r) => r !== undefined && gaps.includes(r))).toEqual([])
    expect(Object.keys(DESIGNATORS).length).toBe(229)
  })

  test("one configuration, seed-default, with nothing left unfitted (R37a)", () => {
    expect([...CONFIGURATIONS]).toEqual(["seed-default"])
    expect(MANIFEST.notFitted["seed-default"]).toEqual([])
  })

  test("the Seed's SAI pins 32-35 are socket-only ports, each reaching only its socket B pad (R37c)", () => {
    const sai = { CODEC_DOUT: "12", CODEC_DIN: "13", CODEC_LRCK: "14", CODEC_BCK: "15" }
    for (const [net, pad] of Object.entries(sai)) {
      expect(SOCKET_ONLY_NETS).toContain(net)
      expect(board.ports[net]).toBe(net)
      expect(pinsOn(board, net)).toEqual([`seed_j_seed_b.${pad}`])
    }
  })

  test("the selectors and their codec-side bias resistors stay (R37b)", () => {
    for (const x of ["l", "r"]) {
      expect(netsOf(board, `audio_in_r_cbias_${x}`)).toContain(`audio_in_CODEC_IN_${x.toUpperCase()}`)
      expect(netsOf(board, `audio_out_r_cobias_${x}`)).toContain(`audio_out_CODEC_OUT_${x.toUpperCase()}`)
    }
  })
})

describe("block ports cross a block boundary (R37e)", () => {
  const board = h7SeedBench()
  const ports = (prefix: string): string[] => Object.keys(board.blocks.find((b) => b.prefix === prefix)?.ports ?? {})

  test("the pin 38 guard reads Seed pin 38's net from its pad, so the rename cannot blind it", () => {
    // On the rig, the buttons fitted, as the guard requires (pin38.ts); the rig keeps the board's net names.
    const rig = fittedNetwork(benchRig(BUTTONS), withControlFits(MANIFEST, BUTTONS), "seed-default")
    expect(pin38NetOf(rig)).toBe("seed_3V3_D")
    expect(pin38Findings(rig).findings).toEqual([])
    const loaded: Network = {
      ...rig,
      components: rig.components.map((c) => c.id !== "panel_r_pu1" ? c : { ...c, units: c.units.map((u) => ({ ...u, pins: { ...u.pins, a: { kind: "net", net: "seed_3V3_D" } } })) }),
    }
    expect(pin38Findings(loaded).findings).toContain("panel_r_pu1.a is on seed_3V3_D, Seed pin 38 (contract S-2)")
  })

  test("every block port's net is on parts of two or more blocks, is a port of the board, or is a kept port with its reason", () => {
    expect([...uncrossedPorts(board, KEPT_UNCROSSED_PORTS)]).toEqual([])
    // the one kept: VIN_9V, which without the exemption would be pruned
    expect([...KEPT_UNCROSSED_PORTS]).toEqual(["VIN_9V"])
    expect([...uncrossedPorts(board, new Set())]).toEqual([["VIN_9V", "power_VIN_9V"]])
  })

  test("five of the six ports G343 left uncrossed are pruned and their nets are the block's own, named back for the fork; VIN_9V is kept", () => {
    expect(ports("seed")).not.toContain("3V3_D")
    expect(pinsOn(board, "seed_3V3_D").sort()).toEqual(["seed_j_seed_b.18", "seed_tp_3v3_d.1"])
    expect([...prunedNetNames()].sort()).toEqual([
      ["audio_in_CODEC_IN_L", "CODEC_IN_L"], ["audio_in_CODEC_IN_R", "CODEC_IN_R"], ["audio_out_CODEC_OUT_L", "CODEC_OUT_L"],
      ["audio_out_CODEC_OUT_R", "CODEC_OUT_R"], ["seed_3V3_D", "3V3_D"],
    ])
    expect(ports("power")).toContain("VIN_9V")
    expect(ports("audio_in").filter((p) => p.startsWith("CODEC_IN_"))).toEqual([])
    expect(ports("audio_out").filter((p) => p.startsWith("CODEC_OUT_"))).toEqual([])
    expect(netsOf(board, "power_u_va")).toContain("VIN_9V")
  })

  const tiny: Network = {
    components: [
      { id: "a_r1", kind: "resistor", parameters: { ohms: 1 }, pins: {}, units: [{ name: "MAIN", pins: { a: { kind: "net", net: "X" }, b: { kind: "net", net: "Y" } } }] },
      { id: "a_r2", kind: "resistor", parameters: { ohms: 1 }, pins: {}, units: [{ name: "MAIN", pins: { a: { kind: "net", net: "X" }, b: { kind: "net", net: "Y" } } }] },
      { id: "b_r1", kind: "resistor", parameters: { ohms: 1 }, pins: {}, units: [{ name: "MAIN", pins: { a: { kind: "net", net: "Y" }, b: { kind: "net", net: "Z" } } }] },
    ],
    ports: { Z: "Z" },
    blocks: [
      { prefix: "a", componentIds: ["a_r1", "a_r2"], ports: { X: "X", Y: "Y" } },
      { prefix: "b", componentIds: ["b_r1"], ports: { Y: "Y", Z: "Z" } },
    ],
  }

  test("a port on one block's parts only is pruned and renamed; a crossing port and a board port are kept", () => {
    const pruned = withUncrossedPortsPruned(tiny, new Set())
    expect(pruned.blocks.map((b) => Object.keys(b.ports))).toEqual([["Y"], ["Y", "Z"]])
    expect(withUncrossedPortsPruned(tiny, new Set(["X"])).blocks.map((b) => Object.keys(b.ports))).toEqual([["X", "Y"], ["Y", "Z"]])
    expect(netsOf(pruned, "a_r1")).toEqual(["a_X", "Y"])
  })

  test("a rename that would merge two nets is refused", () => {
    const clash: Network = {
      ...tiny,
      components: [
        ...tiny.components,
        { id: "a_r3", kind: "resistor", parameters: { ohms: 1 }, pins: {}, units: [{ name: "MAIN", pins: { a: { kind: "net", net: "a_X" }, b: { kind: "net", net: "Y" } } }] },
      ],
      blocks: tiny.blocks.map((blk) => (blk.prefix === "a" ? { ...blk, componentIds: [...blk.componentIds, "a_r3"] } : blk)),
    }
    expect(() => uncrossedPorts(clash, new Set())).toThrow(/would rename it "a_X", which is already a net/)
  })
})
