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

  test("the Digi-Key set loads against the SoundSketch board and template", () => {
    const set = loadPartSet(SET, boardRefs(), holes)
    expect(Object.keys(set.board).sort()).toEqual(
      ["J2", "J4", "J5", "J6", "J7", "J9", "LED1", "LED2", "POT1", "POT2", "POT3", "POT4", "POT5", "POT6", "SW1", "SW2", "SW3"],
    )
    expect(set.stacked).toEqual([{ name: "daisy-seed", model: "daisy-seed3", source: "generated", on: ["J6", "J7"] }])
    expect(set.panel.map((p) => p.hole)).toEqual([6, 7, 9, 10, 14])
  })
})
