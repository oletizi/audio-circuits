/** Which nets cross between the stack's boards (plan 1 Task 4). */
import { describe, expect, test } from "bun:test"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { STACK_BOARDS, boardOf } from "../../circuits/h7-seed-stack/ownership.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { crossingNets } from "../../tools/stack/crossing-nets.ts"

const crossingFor = (k: number) => crossingNets(h7SeedStack(CONTROL_FIT_COMBINATIONS[k]), boardOf)
const names = (k: number): readonly string[] => crossingFor(k).map((c) => c.net)

describe("stack crossing nets", () => {
  test("GND crosses all seven boards for every fit", () => {
    for (let k = 0; k < CONTROL_FIT_COMBINATIONS.length; k++) {
      const gnd = crossingFor(k).find((c) => c.net === "GND")
      expect(gnd?.boards).toEqual([...STACK_BOARDS].sort())
    }
  })
  test("the review's example nets cross for every fit", () => {
    for (let k = 0; k < CONTROL_FIT_COMBINATIONS.length; k++) {
      for (const n of ["power_VIN_JACK", "bypass_IN_TIP_L", "io_USB_C_DP"]) expect(names(k)).toContain(n)
    }
  })
  test("the crossing set is the same for every fit, or the differing fits are listed", () => {
    const base = names(0)
    const differing = CONTROL_FIT_COMBINATIONS.map((_, k) => k).filter((k) => names(k).join("\n") !== base.join("\n"))
    expect(differing).toEqual([])
  })
  test("the crossing set has the expected size", () => {
    expect(crossingFor(0).length).toBe(61)
  })
})
