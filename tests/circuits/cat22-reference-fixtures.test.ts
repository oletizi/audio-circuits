import { describe, expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import { CURVE_IDS, validateFixture } from "../../circuits/cat22/reference/format.ts"

const DIR = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")

describe("written fixtures", () => {
  for (const curve of CURVE_IDS) {
    test(`${curve}.json validates as a ${curve} fixture`, () => {
      const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, `${curve}.json`), "utf8")))
      expect(fixture.curve).toBe(curve)
      expect(fixture.provenance.validationClass).toBe("Reconstruction agreement")
    })
  }

  test("C5 carries its C3 check, not the pending note", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "C5.json"), "utf8")))
    expect(fixture.notes).not.toContain("C3 check pending")
    expect(fixture.notes.filter((n) => n.startsWith("C5 against C3 boost"))).toHaveLength(2)
  })

  test("C4's approved tolerance names stock and studio trick only", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "C4.json"), "utf8")))
    expect(fixture.tolerances.map((t) => t.appliesTo)).toEqual(["20 Hz-20 kHz; stock and studio trick"])
  })
})
