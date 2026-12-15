/**
 * THE h7 SEED PROTOTYPE BOARD'S CUSTOM DRC RULES (`drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_dru`,
 * written from `circuits/h7-seed-prototype/layout/drc-rules.ts`; plan 2 Task 6d fix round 1, rulings R18 and R19 and
 * CR-SEED-STANDOFF-HOLES). `tools/pcb/fab-standard.ts` does not read a `.kicad_dru`, so this file is what notices a
 * rule deleted, loosened or widened. Every control runs KiCad's real DRC on a copy of the committed board.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { customRules, POT_BUTTON_PAIRS, WALL_JACK_PAIRS } from "../../circuits/h7-seed-prototype/layout/drc-rules.ts"
import { placeAnchors, writtenPoses } from "../../tools/pcb/place-anchors.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD = path.join(DIR, "h7-seed-prototype.kicad_pcb")
const RULES = path.join(DIR, "h7-seed-prototype.kicad_dru")

interface Violation { readonly type: string; readonly description: string; readonly items: readonly string[] }

/** A copy of the board with its project, rules and library tables; `edit` runs on it, then KiCad's DRC. */
function drcOnCopy(edit: (board: string) => void): readonly Violation[] {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h7-drc-rules-"))
  try {
    for (const f of fs.readdirSync(DIR)) if (/\.(kicad_pro|kicad_pcb|kicad_dru)$|lib-table$/.test(f)) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
    const board = path.join(dir, path.basename(BOARD))
    edit(board)
    const report = path.join(dir, "drc.json")
    const run = spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "-o", report, board], { encoding: "utf8" })
    expect(run.status).toBe(0)
    const parsed: unknown = JSON.parse(fs.readFileSync(report, "utf8"))
    const list = typeof parsed === "object" && parsed !== null && "violations" in parsed && Array.isArray(parsed.violations) ? parsed.violations : []
    return list.map((v: unknown) => {
      const r = typeof v === "object" && v !== null ? v : {}
      const items = "items" in r && Array.isArray(r.items) ? r.items.map((i: unknown) => (typeof i === "object" && i !== null && "description" in i ? String(i.description) : "")) : []
      return { type: "type" in r ? String(r.type) : "?", description: "description" in r ? String(r.description) : "", items }
    })
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const overlapPairs = (v: readonly Violation[]): readonly string[] =>
  v.filter((x) => x.type === "courtyards_overlap").map((x) => x.items.map((i) => i.replace(/^Footprint /, "")).sort().join("/")).sort()

describe("the rules file", () => {
  test("the committed .kicad_dru is drc-rules.ts's text", () => {
    expect(fs.readFileSync(RULES, "utf8")).toBe(customRules())
  })
  test("the pairs are the population manifest's pot/switch pairs and the three wall-jack pairs, nothing else", () => {
    expect(POT_BUTTON_PAIRS).toEqual([["RV5", "SW1"], ["RV6", "SW2"], ["RV7", "SW3"], ["RV8", "SW4"], ["RV9", "SW5"], ["RV10", "SW6"]])
    expect(WALL_JACK_PAIRS).toEqual([["J4", "J5"], ["J6", "J7"], ["J7", "J16"]])
  })
  test("no rule is global: every condition names its parts", () => {
    const conditions = customRules().split("\n").filter((l) => l.includes("(condition"))
    expect(conditions.length).toBe(6 + 3 + 8)
    for (const c of conditions) expect(/Reference == '|memberOfFootprint\('/.test(c)).toBe(true)
  })
})

describe("KiCad's DRC under the rules", () => {
  test("the committed board: no courtyard overlaps; the allowed pairs are cleared, and G324's turn removed the pot/pot ones", () => {
    // Until G324 (the owner turned RV5, RV6, RV9 and RV10 a quarter turn) RV5/RV8, RV6/RV9 and RV7/RV10 overlapped here.
    // No rule was ever written for them, so none is removed; they are gone because the pots no longer share a column.
    expect(overlapPairs(drcOnCopy(() => undefined))).toEqual([])
  }, 120000)

  test("control: a pot and a button that are NOT a pair still fail when they overlap", () => {
    // SW2 is RV6's button, not RV5's: moved next to SW1 it overlaps RV5's courtyard, which no rule allows.
    const v = drcOnCopy((board) => {
      const sw1 = writtenPoses(fs.readFileSync(board, "utf8"), board).find((p) => p.ref === "SW1")
      if (sw1 === undefined) throw new Error("no SW1")
      placeAnchors(board, [{ ref: "SW2", x: sw1.x + 1, y: sw1.y, rotation: 0, side: "top" }])
    })
    expect(overlapPairs(v)).toContain("RV5/SW2")
  }, 120000)

  test("control: another part's pad inside a standoff hole's copper keep-out fails; the hole's own pad does not", () => {
    const v = drcOnCopy((board) => placeAnchors(board, [{ ref: "R1", x: 15.5, y: 78, rotation: 0, side: "top" }]))
    const byRule = v.filter((x) => x.type === "items_not_allowed" && x.description.includes("standoff MH1"))
    expect(byRule.some((x) => x.items.some((i) => i.includes("of R1")))).toBe(true)
    expect(v.filter((x) => x.items.some((i) => i.includes("pad of MH")) && x.type === "items_not_allowed")).toEqual([])
  }, 120000)
})
