/**
 * A REPORT WHOSE unconnected_items CHECK WAS IGNORED CANNOT GRADE CONNECTIVITY (review I-1 of R36, h7 Seed bench board
 * plan Task 10; tools/pcb/drc-policy.ts). A project that sets unconnected_items to "ignore" makes KiCad write an empty
 * unconnected_items list and name the key under ignored_checks. Read as zero, that empty list passes a routed board
 * that may have every net open. The verdict is now REFUSED, by name, under both the routed and the unrouted policy
 * (the unrouted one's left-undone count would read zero the same way), and drc-routed, drc-unrouted and
 * model-parity-drc take their status from it (checkStatusOf). Throwaway reports only.
 */
import { expect, test } from "bun:test"
import { checkStatusOf, verdictOf } from "../../tools/pcb/drc-policy.ts"
import { parseReport } from "../../tools/pcb/drc-report.ts"

const reportOf = (ignored: readonly string[], unconnected: readonly unknown[] = []) => parseReport(JSON.stringify({
  kicad_version: "10.0.5", included_severities: ["error", "warning", "exclusion"],
  ignored_checks: ignored.map((key) => ({ key, description: key })),
  schematic_parity: [], violations: [], unconnected_items: unconnected,
}), "drc.json")

const gap = { type: "unconnected_items", severity: "error", description: "Missing connection between items", items: [{ description: "Pad 1 [/A] of R1" }, { description: "Pad 2 [/A] of R2" }] }

test("an ignored unconnected_items check REFUSES the verdict under the routed and the unrouted policy alike", () => {
  for (const routed of [true, false]) {
    const verdict = verdictOf(reportOf(["unconnected_items"]), { routed })
    expect(verdict.pass).toBe(false)
    expect(verdict.refused ?? "").toMatch(/unconnected_items.*ignored_checks/s)
    expect(verdict.refused ?? "").toMatch(/\.kicad_pro/)
    expect(checkStatusOf(verdict)).toBe("refused")
  }
})

test("with the check active, the verdict is graded as before: pass with nothing open, fail with a gap; never refused", () => {
  const clean = verdictOf(reportOf([]), { routed: true })
  expect([clean.refused, checkStatusOf(clean)]).toEqual([null, "pass"])
  const open = verdictOf(reportOf([], [gap]), { routed: true })
  expect([open.refused, checkStatusOf(open)]).toEqual([null, "fail"])
  // Another ignored check that is not about connectivity does not refuse it.
  expect(verdictOf(reportOf(["silk_overlap"]), { routed: true }).refused).toBeNull()
})
