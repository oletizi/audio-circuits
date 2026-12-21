import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { loadPartSet } from "../../tools/cad/part-set.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"

const PCB = path.join(repoRoot(), ".tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb")
const SET = path.join(repoRoot(), "docs/soundsketch/enclosure/parts-digikey.json")
const TEMPLATE = path.join(repoRoot(), "docs/soundsketch/drill/tayda-125B-soundsketch.txt")

function boardRefs(): string[] {
  if (!fs.existsSync(PCB)) throw new Error(`${PCB} is missing; run \`make soundsketch\` to fetch the board`)
  const refs = new Set<string>()
  for (const m of fs.readFileSync(PCB, "utf8").matchAll(/\(property "Reference" "([A-Za-z0-9_]+)"/g)) refs.add(m[1])
  return [...refs]
}

const holes = parseTaydaTemplate(fs.readFileSync(TEMPLATE, "utf8"))

function variant(edit: (s: Record<string, unknown>) => void): string {
  const s: Record<string, unknown> = JSON.parse(fs.readFileSync(SET, "utf8"))
  edit(s)
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "partset-")), "set.json")
  fs.writeFileSync(f, JSON.stringify(s))
  return f
}

function board(s: Record<string, unknown>): Record<string, unknown> {
  return s["board"] as Record<string, unknown>
}

describe("part sets", () => {
  test("refuses a board ref the board does not have", () => {
    const f = variant((s) => { board(s)["POT99"] = { model: "alpha-rv16af41-15r1", source: "generated" } })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/POT99.*not on the board/)
  })

  test("refuses a model name no registry knows", () => {
    const f = variant((s) => { board(s)["POT1"] = { model: "no-such-pot", source: "generated" } })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/no generated model "no-such-pot"/)
  })

  test("refuses a template hole index that does not exist", () => {
    const f = variant((s) => { (s["panel"] as { hole: number }[])[0].hole = 99 })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/panel hole 99/)
  })

  test("refuses a rejected vendor model and the enclosure as a part", () => {
    const rejected = variant((s) => { board(s)["J2"] = { model: "daisy-seed", source: "vendor" } })
    expect(() => loadPartSet(rejected, boardRefs(), holes)).toThrow(/rejected/)
    const encl = variant((s) => { board(s)["J2"] = { model: "hammond-1590n1", source: "vendor" } })
    expect(() => loadPartSet(encl, boardRefs(), holes)).toThrow(/is the enclosure/)
  })

  test("refuses a stacked module on a ref the set does not carry", () => {
    const f = variant((s) => { (s["stacked"] as { on: string[] }[])[0].on = ["J99"] })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/J99/)
  })

  test("refuses a set that leaves a board ref unaccounted for, naming it", () => {
    const f = variant((s) => { (s["kicad"] as string[]).pop() })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/unaccounted.*U7/)
  })

  test("refuses a ref listed twice", () => {
    const f = variant((s) => { (s["kicad"] as string[]).push("POT1") })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/POT1.*more than once/)
  })

  test("refuses a none entry with no reason, and a kicad or none ref not on the board", () => {
    const noReason = variant((s) => { (s["none"] as { reason: string }[])[0].reason = "" })
    expect(() => loadPartSet(noReason, boardRefs(), holes)).toThrow(/reason/)
    const ghost = variant((s) => { (s["kicad"] as string[]).push("R99") })
    expect(() => loadPartSet(ghost, boardRefs(), holes)).toThrow(/R99.*not on the board/)
  })

  test("refuses a panel hole listed twice", () => {
    const f = variant((s) => { const p = s["panel"] as { hole: number }[]; p[1].hole = p[0].hole })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/panel hole 6.*more than once/)
  })

  test("names the part-set file when it cannot be read or parsed", () => {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "partset-")), "bad.json")
    fs.writeFileSync(f, "{ not json")
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/bad\.json/)
    expect(() => loadPartSet(f + ".missing", boardRefs(), holes)).toThrow(/bad\.json\.missing/)
  })

  test("the Digi-Key set loads against the SoundSketch board and template", () => {
    const set = loadPartSet(SET, boardRefs(), holes)
    const placed = Object.entries(set.board).filter(([, e]) => e.source !== "kicad").map(([r]) => r).sort()
    expect(placed).toEqual(
      ["J2", "J4", "J5", "J6", "J7", "J9", "LED1", "LED2", "POT1", "POT2", "POT3", "POT4", "POT5", "POT6", "SW1", "SW2", "SW3"],
    )
    expect(set.none.map((n) => n.ref).sort()).toEqual(["FS1", "FS2", "Pwr_9v1", "Pwr_Gnd1"])
    expect(set.none.every((n) => n.reason.length > 10)).toBe(true)
    expect(Object.keys(set.board).length + set.none.length).toBe(boardRefs().length)
    expect(set.stacked.map(({ plus_y_at: _, ...s }) => s)).toEqual([{ name: "daisy-seed", model: "daisy-seed3", source: "generated", on: ["J6", "J7"] }])
    expect(set.stacked[0]?.plus_y_at.ref).toBe("J6")
    expect(set.stacked[0]?.plus_y_at.pad).toBe("1")
    expect(set.panel.map((p) => p.hole)).toEqual([6, 7, 9, 10, 14])
  })

  test("refuses a stacked module with no orientation, or one oriented by a pad not on its sockets", () => {
    const stackedOf = (s: Record<string, unknown>): Record<string, unknown>[] => s["stacked"] as Record<string, unknown>[]
    const none = variant((s) => { delete stackedOf(s)[0]?.["plus_y_at"] })
    expect(() => loadPartSet(none, boardRefs(), holes)).toThrow(/plus_y_at/)
    const elsewhere = variant((s) => { const e = stackedOf(s)[0]; if (e !== undefined) e["plus_y_at"] = { ref: "POT1", pad: "1", cite: "x" } })
    expect(() => loadPartSet(elsewhere, boardRefs(), holes)).toThrow(/plus_y_at names POT1/)
  })
})
