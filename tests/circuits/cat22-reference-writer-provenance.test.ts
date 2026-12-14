import { expect, test } from "bun:test"
import { LEVEL_REFERENCE } from "../../tools/cat22-reference/writer-provenance.ts"

test("LEVEL_REFERENCE states U37 closed and Dolby Level", () => {
  expect(LEVEL_REFERENCE).toContain("U37")
  expect(LEVEL_REFERENCE).toContain("closed")
  expect(LEVEL_REFERENCE).toContain("300 mV RMS at pin 10 at 850 Hz")
})
