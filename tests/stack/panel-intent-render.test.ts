/**
 * The criteria picture's SVG (plan 3 Task 4, Step 5) carries every zone, every rule's figure, every estimate and every
 * owner question from the criteria files; the PNG is made from it by headless Chrome outside this unit test.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { intentSvg, notesForOwner } from "../../tools/stack/panel-intent-render.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { PANEL_CRITERIA_DIR, loadIntent, loadRules } from "../../tools/stack/panel-rules.ts"

const NOTES = fs.readFileSync(path.join(PANEL_CRITERIA_DIR, "CRITERIA-NOTES.md"), "utf8")
const unescape = (s: string): string => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")

describe("the criteria picture", () => {
  test("carries every zone and its positions, every rule's figure, every estimate and every owner question", () => {
    const rules = loadRules()
    const intent = loadIntent()
    const owner = notesForOwner(NOTES)
    const svg = intentSvg(rules, intent, PANEL_CASE, owner)
    const texts = unescape([...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(" "))
    for (const z of intent.zones) for (const p of [z.id, ...z.positions]) expect(texts).toContain(p)
    for (const figure of [rules.edgeMargin, rules.backGap, rules.apertureMargin, rules.ledToFootswitch.max, rules.alignTolerance, rules.backEdgeMargin]) {
      expect(texts).toContain(`${figure.value} mm`)
    }
    expect(texts).toContain(`${rules.maxWidthHp.value} HP`)
    for (const g of rules.frontGaps) expect(texts).toContain(`${g.least.value} [`)
    expect(owner.estimates.length).toBeGreaterThan(0)
    expect(owner.questions.length).toBeGreaterThan(0)
    for (const id of [...owner.estimates, ...owner.questions].map((s) => /^([EQ]\d+)/.exec(s)?.[1] ?? "")) expect(texts).toContain(id)
    expect(texts).toMatch(/measured by the drilled hole alone/i)
  })

  test("a notes file with no estimates or no questions is refused", () => {
    expect(() => notesForOwner("# notes\n\nnothing here\n")).toThrow(/no E-numbered estimates table or no Q-numbered owner questions/)
  })
})
