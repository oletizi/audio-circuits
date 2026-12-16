/**
 * The panel criteria reader (plan 3 Task 4): it refuses a figure with no source, a source that names the arrangement,
 * and a malformed zone, and it looks a front gap up by its pair, then by a class's default (the larger where both have
 * one), then by the `*`-`*` default, and otherwise returns none for the checker to refuse.
 */
import { describe, expect, test } from "bun:test"
import { frontGapFor, parseIntent, parseRules } from "../../tools/stack/panel-rules.ts"

const t = (value: number, source = "test: a synthetic figure for the reader's own test") => ({ value, source })
const BASE = {
  edgeMargin: t(3),
  frontGaps: [{ between: ["knob", "knob"], least: t(4) }],
  backGap: t(1),
  apertureMargin: t(0.5),
  ledToFootswitch: { max: t(25) },
  concentricTolerance: t(0.01),
  maxWidthHp: t(42),
  printableMargin: t(6),
  grid: t(0.5),
  alignTolerance: t(0.5),
  backEdgeMargin: t(1),
  ledNearerOwnFootswitch: t(1),
}
const ZONE = { id: "z", positions: ["pos1"], top: t(10), bottom: t(50), left: t(0), right: t(1), layout: "row", why: "test" }

describe("the panel criteria reader", () => {
  test("a well-formed rules file and intent file are read", () => {
    expect(parseRules(BASE).maxWidthHp.value).toBe(42)
    expect(parseIntent({ widthHpStart: t(26), zones: [ZONE] }).zones[0]?.id).toBe("z")
  })

  test("a figure with no source, or a blank one, is refused", () => {
    expect(() => parseRules({ ...BASE, backGap: { value: 1 } })).toThrow(/backGap has no source/)
    expect(() => parseRules({ ...BASE, grid: t(0.5, "  ") })).toThrow(/grid has no source/)
    expect(() => parseRules({ ...BASE, edgeMargin: { source: "test: no value here" } })).toThrow(/edgeMargin has no numeric value/)
    expect(() => parseRules({ ...BASE, ledNearerOwnFootswitch: t(2) })).toThrow(/1 \(required\) or 0/)
  })

  test("a source that names the arrangement is refused, in a rule or in a zone", () => {
    expect(() => parseRules({ ...BASE, edgeMargin: t(3, "measured off the arrangement.ts positions") })).toThrow(/cites the arrangement/)
    expect(() => parseRules({ ...BASE, backGap: t(1, "what the arranger found worked") })).toThrow(/cites the arrangement/)
    expect(() => parseRules({ ...BASE, grid: t(0.5, "measured on a candidate panel") })).toThrow(/cites the arrangement/)
    expect(parseRules({ ...BASE, grid: t(0.5, "plan 3 decision 7: 'The arranger is a deterministic program'") }).grid.value).toBe(0.5)
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, why: "copied from the arrangement" }] })).toThrow(/gives the arrangement as its why/)
  })

  test("a malformed zone or gap is refused", () => {
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, top: t(60) }] })).toThrow(/top at or below its bottom/)
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, right: t(1.2) }] })).toThrow(/outside 0..1/)
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, layout: "grid" }] })).toThrow(/no whole number of columns/)
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, layout: "grid", columns: 3 }] })).toThrow(/no "even": true or false/)
    expect(() => parseIntent({ widthHpStart: t(26), zones: [{ ...ZONE, even: true }] })).toThrow(/takes no "even" key/)
    expect(() => parseRules({ ...BASE, frontGaps: [{ between: ["knob", "pot"], least: t(4) }] })).toThrow(/names class "pot"/)
  })

  test("a front gap is the pair's own, else the larger class default, else the * default, else none", () => {
    const rules = parseRules({
      ...BASE,
      frontGaps: [
        { between: ["knob", "footswitch"], least: t(10) },
        { between: ["jack", "*"], least: t(6) },
        { between: ["*", "led"], least: t(2) },
      ],
    })
    expect(frontGapFor(rules, "footswitch", "knob")?.value).toBe(10)
    expect(frontGapFor(rules, "jack", "led")?.value).toBe(6)
    expect(frontGapFor(rules, "led", "dc")?.value).toBe(2)
    expect(frontGapFor(rules, "dc", "usb")).toBeUndefined()
    const withDefault = parseRules({ ...BASE, frontGaps: [...rules.frontGaps, { between: ["*", "*"], least: t(3) }] })
    expect(frontGapFor(withDefault, "dc", "usb")?.value).toBe(3)
  })
})
