/**
 * THE KEPT-PARTS CHECK (`tools/pcb/kept-parts-check.ts`, plan 2 Task 9, Review Focus 4): every part not fitted in
 * seed-default and every part of every alternative keeps its footprint, its nets (each netted pad joined by copper) and
 * its reserved body space, where an alternative's options may overlap each other and nothing else may.
 *
 * On pt2399-core's routed fixture with the test manifest in `../fixtures/pcb/layout-checks/` (one alternative: R5 its
 * "pot", C5 and R4 its "button"; C9 not fitted). Every board here is a scratch copy moved by pcbnew.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { keptRefs, notFittedKept, population, type Population } from "../../tools/pcb/kept-parts-check.ts"
import { movePart, ptLayoutData, ptModel, ROUTED_BOARD, ROUTED_SHA256, sha256Of, stageRouted } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const manifest = (): Population => population(ptLayoutData().population, "pt2399-layout-data.json population")
const withChoice = (m: Population, option: string): Population => ({ ...m, choices: { "seed-default": { pos_fit: option }, "board-codec": { pos_fit: option } } })
const staged = (tag: string): string => stageRouted(path.join(freshTempScratch(`kept-${tag}-`), "board"))

describe("the kept-parts check", () => {
  test("the routed fixture is the committed bytes", () => {
    expect(sha256Of(ROUTED_BOARD)).toBe(ROUTED_SHA256)
  })

  test("every not-fitted part keeps its footprint, its nets and its reserved space", () => {
    const m = manifest()
    const refs = keptRefs(m, DESIGNATORS)
    expect([...refs].sort()).toEqual(["C5", "C9", "R4", "R5"])

    // A valid pot build and a valid button build: the routed fixture keeps every listed part.
    const board = staged("valid")
    expect(notFittedKept(board, refs, ptModel(), withChoice(m, "pot"))).toEqual([])
    expect(notFittedKept(board, refs, ptModel(), withChoice(m, "button"))).toEqual([])

    // The options of one alternative may overlap each other: C5 (button) moved onto R5 (pot) costs its routing,
    // not its reserved space.
    const together = staged("together")
    movePart(together, "C5", 93, 81.6, 0, "top")
    const sameAlternative = notFittedKept(together, refs, ptModel(), withChoice(m, "pot"))
    expect(sameAlternative.some((f) => f.startsWith("C5 pad"))).toBe(true)
    expect(sameAlternative.filter((f) => f.includes("reserved space"))).toEqual([])

    // Both options of one position fitted together: C5 dropped from its option is fitted beside R5, and the two bodies
    // overlap. Refused.
    const dropped: Population = {
      ...m,
      alternatives: m.alternatives.map((a) => ({ ...a, options: { ...a.options, button: ["input_bias_resistor"] } })),
    }
    const both = notFittedKept(together, keptRefs(dropped, DESIGNATORS), ptModel(), withChoice(dropped, "pot"))
    expect(both.some((f) => f.includes("reserved space") && f.includes("R5") && f.includes("C5"))).toBe(true)

    // The button's pull-up belongs to the button option only: listed in both options, it is fitted with either.
    const twice: Population = {
      ...m,
      alternatives: m.alternatives.map((a) => ({ ...a, options: { pot: ["output_mix_resistor", "input_bias_resistor"], button: ["oscillator_cc0_bypass", "input_bias_resistor"] } })),
    }
    expect(notFittedKept(board, keptRefs(twice, DESIGNATORS), ptModel(), withChoice(twice, "pot")).some((f) => f.includes("input_bias_resistor") && f.includes("more than one option"))).toBe(true)

    // An unrelated part inside an option's reserved space: refused, for the pot option and for the button option.
    const intruder = staged("intruder")
    movePart(intruder, "C14", 93, 81.6, 0, "top")
    const intrusion = notFittedKept(intruder, refs, ptModel(), withChoice(m, "pot"))
    expect(intrusion.some((f) => f.includes("reserved space") && f.includes("R5") && f.includes("C14"))).toBe(true)
    const intoButton = staged("into-button")
    movePart(intoButton, "C14", 86, 82.8, 0, "top")
    expect(notFittedKept(intoButton, refs, ptModel(), withChoice(m, "button")).some((f) => f.includes("reserved space") && f.includes("C5") && f.includes("C14"))).toBe(true)

    // M1: two parts of ONE option are fitted together, so they may not overlap: R4 (the button option's pull-up) moved
    // over C5 (its button) is refused, while its overlap with R5 (the pot option) is not.
    const sameOption = staged("same-option")
    movePart(sameOption, "R4", 84, 82.8, 0, "top")
    const pair = notFittedKept(sameOption, refs, ptModel(), withChoice(m, "button")).filter((f) => f.includes("reserved space"))
    expect(pair.some((f) => f.startsWith("R4:") && f.includes("C5"))).toBe(true)
    expect(pair.some((f) => f.includes("R4") && f.includes("R5"))).toBe(false)

    // A not-fitted part left unrouted: C9 moved clear of its copper.
    const unrouted = staged("unrouted")
    movePart(unrouted, "C9", 40, 40, 0, "top")
    const loose = notFittedKept(unrouted, refs, ptModel(), withChoice(m, "pot"))
    expect(loose.some((f) => f.startsWith("C9 pad") && f.includes("not joined by copper"))).toBe(true)

    // A not-fitted part whose footprint is not on the board at all.
    const elsewhere = ptModel({ ...DESIGNATORS, output_node_filter_cap: "C99" })
    const missing = notFittedKept(board, keptRefs(m, elsewhere.designators), elsewhere, withChoice(m, "pot"))
    expect(missing.some((f) => f.startsWith("C99") && f.includes("not on the board"))).toBe(true)
  }, 120_000)

  test("a choice naming no option of its alternative refuses", () => {
    const m = manifest()
    expect(notFittedKept(ROUTED_BOARD, keptRefs(m, DESIGNATORS), ptModel(), withChoice(m, "both")).some((f) => f.includes('"both"'))).toBe(true)
  })

  test("a malformed manifest refuses by name", () => {
    expect(() => population({ notFitted: {}, alternatives: "none", choices: {} }, "test manifest")).toThrow("test manifest.alternatives")
    expect(() => keptRefs({ notFitted: { "seed-default": ["no_such_part"] }, alternatives: [], choices: {} }, DESIGNATORS)).toThrow("no_such_part")
  })
})
