/**
 * THE SIZE SEARCH CLI'S EXIT MAPPING (`tools/pcb/size-search-exit.ts`): what each outcome prints and exits with, with no
 * layout run. The CLI is a thin script over `closing`, `listing` and `refusal`.
 */
import { describe, expect, test } from "bun:test"
import { EXIT_EXHAUSTED, EXIT_FOUND, EXIT_REFUSED, EXIT_RULE_UNMET, closing, listing, refusal } from "../../tools/pcb/size-search-exit.ts"
import { SEARCH_STOPPED, type SizeRecord } from "../../tools/pcb/size-search.ts"

const candidates = [{ width: 150, height: 108 }, { width: 155, height: 108 }, { width: 160, height: 108 }]
const failed: SizeRecord = { width: 160, height: 108, identity: "abc", seeds: [{ seed: 1, verdict: "fail", failing: ["drc", "volumes (refused)"] }] }

describe("the exit mapping", () => {
  test("found exits 0 and names the size", () => {
    expect(closing({ kind: "found", answer: 1, records: [] }, candidates)).toEqual({ lines: ["DONE: the smallest passing candidate is 155x108"], code: EXIT_FOUND })
    expect(EXIT_FOUND).toBe(0)
  })

  test("largest-fails exits 3, says it is not for want of room, and the listing carries each seed's failing checks", () => {
    const end = closing({ kind: "largest-fails", records: [failed] }, candidates)
    expect(end.code).toBe(EXIT_EXHAUSTED)
    expect(EXIT_EXHAUSTED).toBe(3)
    expect(end.lines.join("\n")).toMatch(/160x108[\s\S]*no seed passed[\s\S]*not for want of room/)
    expect(listing([failed])).toEqual(["160x108  identity abc", "  seed 1: fail - drc; volumes (refused)"])
  })

  test("an unmet end-to-end rule exits 4, neither 0 nor 2, and says so", () => {
    const end = closing({ kind: "found-unmet", answer: 2, endToEndSizes: 1, records: [] }, candidates)
    expect(end.code).toBe(EXIT_RULE_UNMET)
    expect([0, 2]).not.toContain(end.code)
    expect(end.lines[0]).toMatch(/END-TO-END RULE IS UNMET[\s\S]*160x108[\s\S]*1 size/)
  })

  test("SEARCH STOPPED exits 2 and is printed as is; any other error exits 2 as REFUSED", () => {
    expect(refusal(new Error(`${SEARCH_STOPPED} at 305x108: 1 of 1 seed(s) refused`))).toEqual({ line: `${SEARCH_STOPPED} at 305x108: 1 of 1 seed(s) refused`, code: EXIT_REFUSED })
    expect(refusal(new Error("no stamp"))).toEqual({ line: "REFUSED: no stamp", code: 2 })
  })

  test("an answer index outside the candidates is refused, not made up", () => {
    expect(() => closing({ kind: "found", answer: 9, records: [] }, candidates)).toThrow(/no candidate at index 9/)
  })
})
