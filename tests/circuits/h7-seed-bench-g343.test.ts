// The owner's G343 on the bench board's model (CR-BENCH-G343, rulings R37a-R37e): the board codec's path is not on the
// board, the SAI nets are socket-only ports, and no block port is left that crosses no block boundary.
import { describe, expect, test } from "bun:test"
import type { Network } from "../../lib/model/index.ts"
import { CONTRACT_SIGNALS, h7SeedBench, PAGE_GROUPS, SOCKET_ONLY_NETS } from "../../circuits/h7-seed-bench/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { MANIFEST } from "../../circuits/h7-seed-bench/manifest.ts"
import { CONFIGURATIONS } from "../../circuits/h7-seed-bench/population.ts"
import { uncrossedPorts, withUncrossedPortsPruned } from "../../circuits/h7-seed-bench/uncrossed-ports.ts"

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

  test("every block port's net is on parts of two or more blocks, is a port of the board, or is a Seed contract net", () => {
    expect([...uncrossedPorts(board, CONTRACT_SIGNALS)]).toEqual([])
  })

  test("3V3_D keeps its contract name and its seed port: on the Seed's pin 38 pad and its test pad only", () => {
    expect(Object.keys(board.blocks.find((b) => b.prefix === "seed")?.ports ?? {})).toContain("3V3_D")
    expect(pinsOn(board, "3V3_D").sort()).toEqual(["seed_j_seed_b.18", "seed_tp_3v3_d.1"])
    // Without the contract's names held fixed, the rule would rename it, which checkInterface refuses (contract rule 7).
    expect(uncrossedPorts(board, new Set()).get("3V3_D")).toBe("seed_3V3_D")
  })

  test("the four other ports G343 left uncrossed are pruned and their nets are the block's own", () => {
    const ports = (prefix: string): string[] => Object.keys(board.blocks.find((b) => b.prefix === prefix)?.ports ?? {})
    expect(ports("power")).not.toContain("VIN_9V")
    expect(ports("audio_in").filter((p) => p.startsWith("CODEC_IN_"))).toEqual([])
    expect(ports("audio_out").filter((p) => p.startsWith("CODEC_OUT_"))).toEqual([])
    expect(netsOf(board, "power_u_va")).toContain("power_VIN_9V")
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

  test("a port on one block's parts only is pruned and renamed; a crossing port, a board port and a fixed name are kept", () => {
    const pruned = withUncrossedPortsPruned(tiny, new Set())
    expect(pruned.blocks.map((b) => Object.keys(b.ports))).toEqual([["Y"], ["Y", "Z"]])
    expect(netsOf(pruned, "a_r1")).toEqual(["a_X", "Y"])
    expect(withUncrossedPortsPruned(tiny, new Set(["X"])).blocks.map((b) => Object.keys(b.ports))).toEqual([["X", "Y"], ["Y", "Z"]])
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
