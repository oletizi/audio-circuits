import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { repoRoot } from "../../tools/cad/env.ts"
import { PANEL_PARTS, panelDatum } from "../../tools/cad/panel-parts.ts"

function part(tayda: string) {
  const p = PANEL_PARTS.find((x) => x.tayda === tayda)
  if (p === undefined) throw new Error(`no panel part ${tayda}`)
  return p
}

describe("panel parts (datum-only)", () => {
  test("A-660, A-661, A-2237, A-6729 and A-7904 each exist with no model and a statement of what is missing", () => {
    expect(PANEL_PARTS.map((p) => p.tayda).sort()).toEqual(["A-2237", "A-660", "A-661", "A-6729", "A-7904"])
    for (const p of PANEL_PARTS) {
      expect(p.model).toBeNull()
      expect(p.missing.trim().length).toBeGreaterThan(20)
    }
    expect(part("A-661").datums).toEqual([])
    expect(part("A-6729").datums).toEqual([])
  })

  test("every datum cite names a repository file that exists and contains the quoted text", () => {
    for (const p of PANEL_PARTS) {
      for (const d of p.datums) {
        const files = d.cite.match(/docs\/[\w./-]+\.(?:csv|md)/g) ?? []
        expect(files.length).toBeGreaterThan(0)
        for (const f of files) expect(fs.existsSync(path.join(repoRoot(), f))).toBe(true)
        for (const q of d.cite.match(/"([^"]+)"/g) ?? []) {
          const text = q.slice(1, -1)
          expect(files.some((f) => fs.readFileSync(path.join(repoRoot(), f), "utf8").includes(text))).toBe(true)
        }
      }
    }
  })

  test("panelDatum returns the value when stated and notRun naming the datum when absent", () => {
    expect(panelDatum(part("A-660"), "hole_needed")).toBe(7.7)
    expect(panelDatum(part("A-2237"), "cutout_needed")).toBe(12)
    expect(panelDatum(part("A-7904"), "thread_dia")).toBe(12)
    const r = panelDatum(part("A-6729"), "thread_dia")
    expect(typeof r).toBe("object")
    if (typeof r === "number") throw new Error("expected notRun")
    expect(r.notRun).toContain("thread_dia")
    expect(r.notRun).toContain("A-6729")
  })
})
