/**
 * The bench board's bring-up notes, docs/h7-seed-bench/bring-up.md (bench plan Task 12).
 *
 * Held here: the wiring tables equal OFF_BOARD and JUNCTIONS, re-derived row by row in this file rather than through the
 * generator; every generated region of the notes equals what circuits/h7-seed-bench/bring-up.ts writes now (so a model or
 * fab-package change that is not carried into the notes fails); and the two facts about the approved board the notes state
 * in prose, read off the approved board (LAYOUT-APPROVAL.md's kicad-pcb row, refused if absent): each junction's square pad is its first pin with the rest in
 * table order along the row, and the Seed's pin 1 (its USB end) is at the right edge.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { BRING_UP_PATH, NOT_WIRED, REGIONS, fabManifestLine, regionText, terminalWords } from "../../circuits/h7-seed-bench/bring-up.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval } from "../../tools/pcb/layout-approval.ts"

const DOC = fs.readFileSync(BRING_UP_PATH, "utf8")
const BOARD_DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")

/** The approved board: LAYOUT-APPROVAL.md's kicad-pcb row, resolved as exportFab resolves it (tools/pcb/fab-export.ts). */
function approvedBoardRow(): string {
  const record = path.join(BOARD_DIR, LAYOUT_APPROVAL_FILE)
  const row = readLayoutApproval(record).rows.find((r) => r.role === "kicad-pcb")
  if (row === undefined) {
    throw new Error(`${record} has no kicad-pcb row, so it names no approved board; the notes' board facts are checked only on the board the owner's verdict binds`)
  }
  return row.path
}
const APPROVED_ROW = approvedBoardRow()
const APPROVED_PCB = path.resolve(BOARD_DIR, APPROVED_ROW)

/** The table rows (pad, net, wire-to cell) under each `### <designator>: <item>` heading, per table in order. */
function parsedTables(): ReadonlyMap<string, readonly (readonly (readonly [string, string, string])[])[]> {
  const out = new Map<string, (readonly [string, string, string])[][]>()
  let tables: (readonly [string, string, string])[][] = []
  let current: (readonly [string, string, string])[] | undefined
  for (const line of regionText(DOC, "wiring").split("\n")) {
    const heading = /^### (J\d+): /.exec(line)
    if (heading?.[1] !== undefined) {
      tables = []
      out.set(heading[1], tables)
      current = undefined
      continue
    }
    if (line.startsWith("| Pad |")) {
      current = []
      tables.push(current)
      continue
    }
    if (line.startsWith("| --- ")) continue
    if (line.startsWith("| ") && current !== undefined) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim())
      const [pad, net, to] = cells
      if (cells.length !== 3 || pad === undefined || net === undefined || to === undefined) throw new Error(`wiring row with ${cells.length} cells: ${line}`)
      current.push([pad, net, to])
    } else {
      current = undefined
    }
  }
  return out
}

describe("h7 Seed bench bring-up notes", () => {
  test("the wiring tables equal OFF_BOARD", () => {
    const tables = parsedTables()
    expect([...tables.keys()]).toEqual(JUNCTIONS.map((g) => DESIGNATORS[junctionBoardId(g)] ?? `no designator for ${junctionBoardId(g)}`))
    for (const g of JUNCTIONS) {
      const item = OFF_BOARD.find((i) => i.junction === junctionBoardId(g))
      if (item === undefined) throw new Error(`${junctionBoardId(g)} has no OFF_BOARD item`)
      const fits = Object.values(item.fits)
      const got = tables.get(DESIGNATORS[junctionBoardId(g)] ?? "")
      if (got === undefined) throw new Error(`no wiring table for ${junctionBoardId(g)}`)
      expect(got.length).toBe(fits.length)
      fits.forEach((fit, k) => {
        const expected = Object.entries(g.pins).map(([pad, net]) => {
          const terminal = Object.entries(fit.wiring).find(([, p]) => p === pad)?.[0]
          return [pad, net, terminal === undefined ? NOT_WIRED : `\`${terminal}\``] as const
        })
        const rows = (got[k] ?? []).map(([pad, net, to]) => [pad, net, to === NOT_WIRED ? to : to.split(":")[0] ?? to] as const)
        expect(rows).toEqual(expected)
      })
      // every terminal the fit wires appears once: a wire with no pad would be a part pin left off the notes
      for (const fit of fits) for (const pad of Object.values(fit.wiring)) expect(Object.keys(g.pins)).toContain(pad)
    }
  })

  test("every generated region equals what the model and the fab package give now", () => {
    for (const [name, make] of Object.entries(REGIONS)) expect({ name, text: regionText(DOC, name) }).toEqual({ name, text: make() })
  })

  test("terminal words are refused, not borrowed, for an unknown junction, fit or terminal", () => {
    expect(() => terminalWords("io_jn_new_jack", "always", "T")).toThrow(/JUNCTION_KIND/)
    expect(() => terminalWords("panel_jn_pos1", "slider", "1")).toThrow(/"slider" fit/)
    expect(() => terminalWords("bypass_jn_in_l", "always", "SN")).toThrow(/terminal "SN"/)
    expect(terminalWords("panel_jn_pos1", "pot", "wiper")).toContain("wiper")
  })

  test("the fab package was exported from the approved board, so its size is that board's", () => {
    expect(fabManifestLine("board: ").startsWith(`board: ${APPROVED_ROW} `)).toBe(true)
  })

  test("the size and price-break lines are the fab manifest's own", () => {
    expect(regionText(DOC, "size")).toContain(fabManifestLine("size: "))
    expect(regionText(DOC, "size")).toContain(fabManifestLine("100 x 100 mm price break: "))
  })

  describe("the approved board (LAYOUT-APPROVAL.md's kicad-pcb row) agrees with the prose", () => {
    const root = parseSexpr(fs.readFileSync(APPROVED_PCB, "utf8"))
    const footprints = new Map<string, SNode>()
    for (const fp of children(root, "footprint")) {
      const ref = children(fp, "property").find((p) => p.atoms[0] === "Reference")?.atoms[1]
      if (ref !== undefined) footprints.set(ref, fp)
    }
    const fp = (ref: string): SNode => {
      const found = footprints.get(ref)
      if (found === undefined) throw new Error(`${APPROVED_PCB} has no footprint ${ref}`)
      return found
    }
    /** A pad's board position: KiCad turns the local offset by the footprint's angle, y down. */
    const padAt = (f: SNode, pad: SNode): readonly [number, number] => {
      const at = child(f, "at"); const local = child(pad, "at")
      const rad = (Number(at?.atoms[2] ?? "0") * Math.PI) / 180
      const lx = Number(local?.atoms[0]); const ly = Number(local?.atoms[1])
      return [Number(at?.atoms[0]) + lx * Math.cos(rad) + ly * Math.sin(rad), Number(at?.atoms[1]) - lx * Math.sin(rad) + ly * Math.cos(rad)]
    }

    test("each junction's square pad is its first pin, and its pads run in table order along the row", () => {
      for (const g of JUNCTIONS) {
        const f = fp(DESIGNATORS[junctionBoardId(g)] ?? "")
        const pads = children(f, "pad")
        const order = Object.keys(g.pins)
        const square = pads.filter((p) => p.atoms[2] === "rect").map((p) => p.atoms[0])
        expect({ junction: g.item, square }).toEqual({ junction: g.item, square: [order[0]] })
        const first = pads.find((p) => p.atoms[0] === order[0])
        if (first === undefined) throw new Error(`${g.item} has no pad ${order[0]}`)
        const origin = padAt(f, first)
        const distance = (name: string): number => {
          const p = pads.find((x) => x.atoms[0] === name)
          if (p === undefined) throw new Error(`${g.item} has no pad ${name}`)
          const [x, y] = padAt(f, p)
          return Math.hypot(x - origin[0], y - origin[1])
        }
        order.forEach((name, i) => expect(distance(name)).toBeCloseTo(2.54 * i, 2))
      }
    })

    test("the Seed's pin 1, at its USB end, is at the right edge, and its pin 20 toward the middle", () => {
      const size = /^size: (\d+) x (\d+) mm/.exec(fabManifestLine("size: "))
      const width = Number(size?.[1])
      const j1 = fp("J1")
      const pad = (n: string): readonly [number, number] => {
        const p = children(j1, "pad").find((x) => x.atoms[0] === n)
        if (p === undefined) throw new Error(`J1 has no pad ${n}`)
        return padAt(j1, p)
      }
      expect(width).toBeGreaterThan(0)
      expect(width - pad("1")[0]).toBeLessThan(2.54)
      expect(pad("20")[0]).toBeLessThan(pad("1")[0] - 40)
      expect(child(j1, "layer")?.atoms[0]).toBe("F.Cu")
    })
  })
})
