/**
 * The panel arranger (plan 3 Task 5): deterministic, held to checkPanel, every narrower width refused by name, no width
 * past the approved maximum, no rule changed by a run, and refused when an approved input has changed.
 */
import { describe, expect, test } from "bun:test"
import { approvedInputs, arrange, arrangeAt } from "../../tools/stack/panel-arrange.ts"
import type { ArrangeInputs } from "../../tools/stack/panel-arrange.ts"
import { changedSinceApproval, sha256Of } from "../../tools/stack/panel-approval.ts"
import { checkPanel } from "../../tools/stack/panel-check.ts"

const INPUTS = approvedInputs()

describe("the panel arranger on the approved inputs", () => {
  test("is deterministic", () => {
    expect(arrange(INPUTS)).toEqual(arrange(INPUTS))
  })

  test("places at a width where checkPanel finds nothing, and every narrower width tried has a named refusal", () => {
    const o = arrange(INPUTS)
    if (o.kind !== "placed") throw new Error(`no width placed: ${JSON.stringify(o.tried[0])}`)
    const report = checkPanel(o.arrangement, INPUTS.rules, INPUTS.intent, INPUTS.inventory, INPUTS.fronts, INPUTS.panelCase, INPUTS.courtyards)
    expect(report.findings).toEqual([])
    expect(o.notices).toEqual(report.notices)
    const start = INPUTS.intent.widthHpStart.value
    expect(o.refusedBelow.map((r) => r.hp)).toEqual(Array.from({ length: o.hp - start }, (_, k) => start + k))
    for (const r of o.refusedBelow) expect(r.detail.length).toBeGreaterThan(0)
  })

  test("changes no approved input by running", () => {
    const before = INPUTS.rules
    arrange(INPUTS)
    expect(INPUTS.rules).toBe(before)
    expect(changedSinceApproval()).toEqual([])
  })
})

describe("the panel arranger on synthetic rules", () => {
  const crowded: ArrangeInputs = { ...INPUTS, rules: { ...INPUTS.rules, edgeMargin: { ...INPUTS.rules.edgeMargin, value: 30 } } }

  test("a crowded rule refuses each narrower width by name and places only where it fits", () => {
    const o = arrange(crowded)
    if (o.kind !== "placed") throw new Error("expected a placed width")
    expect(o.hp).toBeGreaterThan(INPUTS.intent.widthHpStart.value)
    expect(o.refusedBelow.map((r) => r.hp)).toEqual(Array.from({ length: o.hp - INPUTS.intent.widthHpStart.value }, (_, k) => INPUTS.intent.widthHpStart.value + k))
    // The narrowest are refused for want of room in the inputs zone itself, before any part is placed.
    expect(o.refusedBelow[0]).toMatchObject({ rule: "zone-capacity", zone: "inputs" })
    // A zone with room but no grid point inside it is the arranger's own named refusal, never a front placed outside.
    expect(o.refusedBelow.filter((r) => r.rule === "zone")).toEqual([])
    expect(o.refusedBelow.some((r) => /no point on the 0.5 grid/.test(r.detail))).toBe(true)
  })

  test("an impossible zone gives none-found, every width to the maximum listed, none past it", () => {
    const impossible: ArrangeInputs = { ...INPUTS, rules: { ...INPUTS.rules, edgeMargin: { ...INPUTS.rules.edgeMargin, value: 200 } } }
    const o = arrange(impossible)
    expect(o.kind).toBe("none-found")
    if (o.kind !== "none-found") return
    const start = INPUTS.intent.widthHpStart.value
    const max = INPUTS.rules.maxWidthHp.value
    expect(o.tried.map((r) => r.hp)).toEqual(Array.from({ length: max - start + 1 }, (_, k) => start + k))
  })

  test("a width with room but a broken rule is refused by checkPanel's finding, not placed", () => {
    const strict: ArrangeInputs = { ...INPUTS, rules: { ...INPUTS.rules, ledToFootswitch: { ...INPUTS.rules.ledToFootswitch, max: { ...INPUTS.rules.ledToFootswitch.max, value: 1 } } } }
    const r = arrangeAt(INPUTS.intent.widthHpStart.value, strict)
    expect("rule" in r).toBe(false)
    if ("rule" in r) return
    expect(r.findings.map((f) => f.rule)).toContain("ledToFootswitch")
    expect(arrange(strict).kind).toBe("none-found")
  })
})

describe("the approval guard", () => {
  test("names a bound file whose bytes differ", () => {
    const file = "drafted/h7-seed-stack/panel/panel-rules.json"
    expect(changedSinceApproval([{ file, sha256: sha256Of(file) }])).toEqual([])
    expect(changedSinceApproval([{ file, sha256: "0".repeat(64) }])).toEqual([file])
  })
})
