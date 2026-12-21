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

function isRec(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** The object itself (narrowed, not copied, so an edit lands in the fixture). */
function rec(v: unknown, what: string): Record<string, unknown> {
  if (!isRec(v)) throw new Error(`test fixture: ${what} is not an object in ${SET}`)
  return v
}

function list(v: unknown, what: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`test fixture: ${what} is not an array in ${SET}`)
  return v
}

function variant(edit: (s: Record<string, unknown>) => void): string {
  const s = rec(JSON.parse(fs.readFileSync(SET, "utf8")), "the part set")
  edit(s)
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "partset-")), "set.json")
  fs.writeFileSync(f, JSON.stringify(s))
  return f
}

const board = (s: Record<string, unknown>): Record<string, unknown> => rec(s["board"], "board")
const panel = (s: Record<string, unknown>, i: number): Record<string, unknown> => rec(list(s["panel"], "panel")[i], `panel[${i}]`)
const stacked = (s: Record<string, unknown>): Record<string, unknown> => rec(list(s["stacked"], "stacked")[0], "stacked[0]")
const kicad = (s: Record<string, unknown>): unknown[] => list(s["kicad"], "kicad")

describe("part sets", () => {
  test("refuses a board ref the board does not have", () => {
    const f = variant((s) => { board(s)["POT99"] = { model: "alpha-rv16af41-15r1", source: "generated", build: ["G351", "G353"] } })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/POT99.*not on the board/)
  })

  test("refuses a model name no registry knows", () => {
    const f = variant((s) => { board(s)["POT1"] = { model: "no-such-pot", source: "generated" } })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/no generated model "no-such-pot"/)
  })

  test("refuses a template hole index that does not exist", () => {
    const f = variant((s) => { panel(s, 0)["hole"] = 99 })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/panel hole 99/)
  })

  test("refuses a rejected vendor model and the enclosure as a part", () => {
    const rejected = variant((s) => { board(s)["J2"] = { model: "daisy-seed", source: "vendor" } })
    expect(() => loadPartSet(rejected, boardRefs(), holes)).toThrow(/rejected/)
    const encl = variant((s) => { board(s)["J2"] = { model: "hammond-1590n1", source: "vendor" } })
    expect(() => loadPartSet(encl, boardRefs(), holes)).toThrow(/is the enclosure/)
  })

  test("refuses a stacked module on a ref the set does not carry", () => {
    const f = variant((s) => { stacked(s)["on"] = ["J99"] })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/J99/)
  })

  test("refuses a set that leaves a board ref unaccounted for, naming it", () => {
    const f = variant((s) => { kicad(s).pop() })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/unaccounted.*U7/)
  })

  test("refuses a ref listed twice", () => {
    const f = variant((s) => { kicad(s).push("POT1") })
    expect(() => loadPartSet(f, boardRefs(), holes)).toThrow(/POT1.*more than once/)
  })

  test("refuses a none entry with no reason, and a kicad or none ref not on the board", () => {
    const noReason = variant((s) => { rec(list(s["none"], "none")[0], "none[0]")["reason"] = "" })
    expect(() => loadPartSet(noReason, boardRefs(), holes)).toThrow(/reason/)
    const ghost = variant((s) => { kicad(s).push("R99") })
    expect(() => loadPartSet(ghost, boardRefs(), holes)).toThrow(/R99.*not on the board/)
  })

  test("refuses a panel hole listed twice", () => {
    const f = variant((s) => { panel(s, 1)["hole"] = panel(s, 0)["hole"] })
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
    const none = variant((s) => { delete stacked(s)["plus_y_at"] })
    expect(() => loadPartSet(none, boardRefs(), holes)).toThrow(/plus_y_at/)
    const elsewhere = variant((s) => { stacked(s)["plus_y_at"] = { ref: "POT1", pad: "1", cite: "x" } })
    expect(() => loadPartSet(elsewhere, boardRefs(), holes)).toThrow(/plus_y_at names POT1/)
  })

  test("G353: the pots are seated by their pins on their pads only under the owner's recorded decision, quoted", () => {
    const set = loadPartSet(SET, boardRefs(), holes)
    expect(set.board["POT1"]?.build).toEqual(["G351", "G353"])
    expect(set.decisions.find((d) => d.id === "G353")?.owner).toBe("I would rather adjust the drill spec to fit the pot data sheet rather than fudge the parts to force them to fit")
    const uncited = variant((s) => { board(s)["POT2"] = { model: "alpha-rv16af41-15r1", source: "generated", build: ["G351"] } })
    expect(() => loadPartSet(uncited, boardRefs(), holes)).toThrow(/POT2.*G353/)
    const unrecorded = variant((s) => { s["decisions"] = list(s["decisions"], "decisions").filter((d) => rec(d, "decision")["id"] !== "G353") })
    expect(() => loadPartSet(unrecorded, boardRefs(), holes)).toThrow(/G353.*decisions/)
  })

  test("G351: the pots are built without their tab only under the owner's recorded decision, quoted", () => {
    const set = loadPartSet(SET, boardRefs(), holes)
    expect(set.board["POT1"]?.build).toContain("G351")
    const g351 = set.decisions.find((d) => d.id === "G351")
    expect(g351?.owner).toBe("I'll remove the pot alignment tabs. dont worry about them")
    // a model built to an owner decision is refused where the set does not cite it
    const uncited = variant((s) => { board(s)["POT1"] = { model: "alpha-rv16af41-15r1", source: "generated" } })
    expect(() => loadPartSet(uncited, boardRefs(), holes)).toThrow(/POT1.*G351/)
    // and a cited decision the set does not record is refused
    const unrecorded = variant((s) => { s["decisions"] = [] })
    expect(() => loadPartSet(unrecorded, boardRefs(), holes)).toThrow(/G351.*decisions/)
    // a decision cited on a model that is not built to it is refused
    const stray = variant((s) => { board(s)["SW1"] = { model: "dailywell-1ms3t2b1m1", source: "generated", build: ["G351"] } })
    expect(() => loadPartSet(stray, boardRefs(), holes)).toThrow(/SW1.*G351/)
  })
})
