/** Board ownership of the h7 Seed stack's components (plan 1 Task 3). */
import { describe, expect, test } from "bun:test"
import type { Component } from "../../lib/model/index.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { isTestPad } from "../../circuits/h7-seed-bench/test-points.ts"
import { PANEL_FEEDTHROUGHS, PANEL_SUBSTITUTIONS } from "../../circuits/h7-seed-stack/panel-parts.ts"
import { BLOCK_BOARD, STACK_BOARDS, boardOf } from "../../circuits/h7-seed-stack/ownership.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"

const DEFAULT = CONTROL_FIT_COMBINATIONS[0]
const BOARDS: readonly string[] = STACK_BOARDS
const OFF_IDS = new Set(OFF_BOARD.flatMap((i) => Object.values(i.fits).map((f) => f.component.id)))

function byId(components: readonly Component[], id: string): Component {
  const c = components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}

describe("stack board ownership", () => {
  test("every component of every fit is on exactly one board", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      for (const c of h7SeedStack(fits).components) expect(BOARDS).toContain(boardOf(c))
    }
  })

  test("every block of the network has a row in the block table", () => {
    const prefixes = h7SeedStack(DEFAULT).blocks.map((b) => b.prefix)
    for (const p of prefixes) expect(Object.keys(BLOCK_BOARD)).toContain(p)
    expect(Object.keys(BLOCK_BOARD).sort()).toEqual([...prefixes].sort())
  })

  test("every board holds at least one component", () => {
    const held = new Set(h7SeedStack(DEFAULT).components.map(boardOf))
    for (const b of STACK_BOARDS) expect(held.has(b)).toBe(true)
  })

  test("the panel connectors are on controls", () => {
    const net = h7SeedStack(DEFAULT)
    const mpns = new Set(PANEL_SUBSTITUTIONS.map((s) => s.mpn))
    const named = net.components.filter((c) => mpns.has(c.part?.mpn ?? ""))
    expect(named.length).toBeGreaterThan(0)
    for (const c of named) expect(boardOf(c)).toBe("controls")
    // the kept panel parts, the off-board items and the USB receptacle
    for (const c of net.components.filter((x) => OFF_IDS.has(x.id))) expect(boardOf(c)).toBe("controls")
    for (const f of PANEL_FEEDTHROUGHS) {
      const usb = net.components.filter((c) => c.part?.mpn === f.benchMpn)
      expect(usb.length).toBe(1)
      expect(boardOf(usb[0])).toBe("controls")
    }
    expect(boardOf(byId(net.components, "power_j_dc"))).toBe("controls")
  })

  test("the connectors' circuits stay on their own boards", () => {
    const net = h7SeedStack(DEFAULT)
    for (const c of net.components) {
      if (c.id.startsWith("io_") && !OFF_IDS.has(c.id) && c.part?.mpn !== PANEL_FEEDTHROUGHS[0].benchMpn) expect(boardOf(c)).toBe("io")
    }
    expect(net.components.filter((c) => c.id.startsWith("io_") && boardOf(c) === "io").length).toBeGreaterThan(0)
    const power = net.components.filter((c) => c.id.startsWith("power_") && c.id !== "power_j_dc")
    expect(power.length).toBeGreaterThan(0)
    for (const c of power) expect(boardOf(c)).toBe("power")
    // the reverse protection is on the power board
    for (const id of ["power_d_mod", "power_d_9v"]) expect(boardOf(byId(net.components, id))).toBe("power")
  })

  test("a test pad stays on its own block's board", () => {
    const pads = h7SeedStack(DEFAULT).components.filter(isTestPad)
    expect(pads.length).toBeGreaterThan(0)
    for (const c of pads) expect(boardOf(c)).toBe(BLOCK_BOARD[Object.keys(BLOCK_BOARD).filter((p) => c.id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0]])
  })

  test("an unknown prefix refuses by id", () => {
    const base = byId(h7SeedStack(DEFAULT).components, "power_j_dc")
    expect(() => boardOf({ ...base, id: "nowhere_r1", part: undefined })).toThrow(/nowhere_r1/)
  })
})
