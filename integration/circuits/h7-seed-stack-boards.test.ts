/** One network per board of the h7 Seed stack, each with its bus header parts, and the bus extender (plan 1 Task 6). */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { canonicalNetwork } from "../../circuits/h7-seed-bench/equivalence.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { BUS_HEADER, BUS_HEADER_PARTS, BUS_PINS, busPinPlacement } from "../../circuits/h7-seed-stack/bus.ts"
import { boardNetwork, busExtender, danglingNets } from "../../circuits/h7-seed-stack/boards.ts"
import { STACK_BOARDS, boardOf } from "../../circuits/h7-seed-stack/ownership.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { crossingNets } from "../../tools/stack/crossing-nets.ts"
import { headerPinCount } from "../../tools/stack/bus-rules.ts"
import { validateNetwork } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { FOOTPRINT_LIBRARY_ROOT } from "../../tests/kicad/footprint-library.ts"

const isHeader = (c: Component): boolean => /^bus_[a-z_]+_[12]$/.test(c.id)
const pinNets = (c: Component): Record<string, string> =>
  Object.fromEntries(c.units.flatMap((u) => Object.entries(u.pins)).map(([p, k]) => [p, k.kind === "net" ? k.net : "NC"]))
const nonHeader = (n: Network): Component[] => n.components.filter((c) => !isHeader(c))
const header = (n: Network, id: string): Component => {
  const c = n.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}
const partIds = (board: string): string[] => BUS_HEADER_PARTS.map((_, i) => `bus_${board}_${i + 1}`)

describe("stack board networks", () => {
  test("the boards joined by net name are the stack, for every fit", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const joined = STACK_BOARDS.flatMap((b) => nonHeader(boardNetwork(fits, b)))
      expect(canonicalNetwork({ components: joined, ports: {}, blocks: [] })).toEqual(canonicalNetwork(h7SeedStack(fits)))
    }
  })

  test("every board's header parts carry the bus file pin for pin, through the one mapping", () => {
    const fits = CONTROL_FIT_COMBINATIONS[0]
    for (const b of STACK_BOARDS) {
      const net = boardNetwork(fits, b)
      const expected: Record<string, string>[] = partIds(b).map(() => ({}))
      for (const bp of BUS_PINS) {
        const at = busPinPlacement(bp.pin)
        expected[at.part - 1][String(at.pin)] = bp.net ?? "NC"
      }
      partIds(b).forEach((id, i) => expect(pinNets(header(net, id))).toEqual(expected[i]))
      expect(net.components.filter(isHeader).length).toBe(BUS_HEADER_PARTS.length)
    }
  })

  test("the mapping covers every bus pin once and fills each part's own numbering", () => {
    const seen = new Set<string>()
    for (const bp of BUS_PINS) {
      const at = busPinPlacement(bp.pin)
      seen.add(`${at.part}:${at.pin}`)
    }
    expect(seen.size).toBe(headerPinCount(BUS_HEADER))
    BUS_HEADER_PARTS.forEach((p, i) => {
      for (let n = 1; n <= BUS_HEADER.rows * p.columns; n++) expect(seen.has(`${i + 1}:${n}`)).toBe(true)
    })
  })

  test("a board's own nets reach the bus only through its header parts, for every fit", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const crossing = new Set(crossingNets(h7SeedStack(fits), boardOf).map((c) => c.net))
      for (const b of STACK_BOARDS) {
        const net = boardNetwork(fits, b)
        const onHeader = new Set(net.components.filter(isHeader).flatMap((c) => Object.values(pinNets(c))))
        const own = new Set(nonHeader(net).flatMap((c) => Object.values(pinNets(c))))
        own.delete("NC")
        for (const n of own) expect(onHeader.has(n)).toBe(crossing.has(n))
      }
    }
  })

  test("each board network validates, and the header parts use library footprints that exist", () => {
    for (const b of STACK_BOARDS) {
      const net = boardNetwork(CONTROL_FIT_COMBINATIONS[0], b)
      validateNetwork(net)
      for (const c of net.components.filter(isHeader)) {
        expect(c.part?.electricallyInert).toBe(true)
        const fp = c.part?.footprint ?? ""
        const [lib, name] = fp.split(":")
        expect(fs.existsSync(path.join(FOOTPRINT_LIBRARY_ROOT, `${lib}.pretty`, `${name}.kicad_mod`))).toBe(true)
      }
    }
  })

  test("a name that is not a stack board refuses", () => {
    const unknown: string = "nonesuch"
    expect(() => boardNetwork(CONTROL_FIT_COMBINATIONS[0], unknown)).toThrow()
  })
})

describe("the bus extender", () => {
  test("it has the header's parts at each end, validates, and joins each position at end a to the same at end b and nothing else", () => {
    const ext = busExtender()
    validateNetwork(ext)
    const ids = ["bus_a_1", "bus_a_2", "bus_b_1", "bus_b_2"]
    expect(ext.components.map((c) => c.id).sort()).toEqual(ids)
    const netOfPosition = new Map<number, Set<string>>()
    const positionsOfNet = new Map<string, Set<string>>()
    for (const end of ["a", "b"]) {
      for (const bp of BUS_PINS) {
        const at = busPinPlacement(bp.pin)
        const k = pinNets(header(ext, `bus_${end}_${at.part}`))[String(at.pin)]
        expect(k).toBeDefined()
        netOfPosition.set(bp.pin, (netOfPosition.get(bp.pin) ?? new Set()).add(k))
        positionsOfNet.set(k, (positionsOfNet.get(k) ?? new Set()).add(String(bp.pin)))
      }
    }
    for (const nets of netOfPosition.values()) expect(nets.size).toBe(1)
    for (const positions of positionsOfNet.values()) expect(positions.size).toBe(1)
  })
})

describe("the nets a board network declares a port without the bus", () => {
  test("the single-pin nets are exactly the known set, for every fit", () => {
    const always = ["CODEC_BCK", "CODEC_DIN", "CODEC_DOUT", "CODEC_LRCK", "USB_EN_N"]
    const buttons = [1, 2, 3, 4, 5, 6].map((n) => `panel_POS${n}_BTN`)
    const fitsWith = new Map<string, number>()
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const found = [...danglingNets(h7SeedStack(fits))].sort()
      expect(found.filter((n) => always.includes(n))).toEqual(always)
      for (const n of found.filter((x) => !always.includes(x))) fitsWith.set(n, (fitsWith.get(n) ?? 0) + 1)
    }
    expect([...fitsWith.keys()].sort()).toEqual(buttons)
    for (const count of fitsWith.values()) expect(count).toBe(CONTROL_FIT_COMBINATIONS.length / 2)
  })
})
