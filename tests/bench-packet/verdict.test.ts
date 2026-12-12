import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import {
  approvalQuote, assertBound, boundFiles, verdictQuote,
} from "../../tools/bench-packet/verdict.ts"

const VERDICTS = readFileSync("docs/schematic/verdicts.md", "utf8")

// The four identities verdicts.md records for the joint review.
const FOUR = [
  ["drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch",
   "f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808"],
  ["drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_pro",
   "7011de249772b66b3fa6c55daa8cb44b4310b741aec6fc81ac3e7d2620b6dfa9"],
  ["drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch",
   "d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96"],
  ["drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_pro",
   "b072128bfcdf39caf5d8a7d478b0c074ef2c0fa1bcfb317ac26b642910cdafdd"],
] as const

const HEADING =
  "## cmos-chaos-lfo and vco-current-drive, the first two off-board bench experiments, copperhead drafts repaired with akcli"

/** The line of VERDICTS that starts with `- **<label>**` inside the bench entry. */
function benchLine(label: string): string {
  const start = VERDICTS.indexOf(HEADING)
  const end = VERDICTS.indexOf("\n## ", start + HEADING.length)
  const slice = VERDICTS.slice(start, end)
  const hits = slice.split("\n").filter((l) => l.startsWith(`- **${label}**`))
  if (hits.length !== 1) throw new Error(`test fixture: ${hits.length} lines for ${label}`)
  return hits[0]
}

test("parses all four bound files out of verdicts.md", () => {
  expect(boundFiles(VERDICTS).map((f) => [f.path, f.sha256])).toEqual(FOUR.map((f) => [...f]))
})

test("the four files on disk still hash to the recorded values", () => {
  expect(() => assertBound(boundFiles(VERDICTS), readFileSync)).not.toThrow()
})

test("the quote is verbatim with its date and carries no derived status", () => {
  expect(verdictQuote(VERDICTS)).toEqual({ words: "looks good", date: "2026-12-11" })
})

test("the approval is parsed from its own line, not from a search", () => {
  expect(approvalQuote(VERDICTS)).toEqual({ words: "looks good means approved", date: "2026-12-12" })
})

// The entry holds two quoted phrases and one CONTAINS the other as a prefix, so
// a search-based parse could return either and both readings look right.
test("verdictQuote does not return the approval line's words", () => {
  expect(verdictQuote(VERDICTS).words).not.toContain("approved")
})

test.each(["Verdict, verbatim", "Approval, verbatim"])("refuses when the %s line is absent", (label) => {
  const doctored = VERDICTS.replace(benchLine(label), "- removed line")
  const fn = label.startsWith("Verdict") ? verdictQuote : approvalQuote
  expect(() => fn(doctored)).toThrow(new RegExp(`${label}.*absent|absent.*${label}`))
})

test.each(["Verdict, verbatim", "Approval, verbatim"])("refuses when the %s line is duplicated", (label) => {
  const line = benchLine(label)
  const doctored = VERDICTS.replace(line, `${line}\n${line}`)
  const fn = label.startsWith("Verdict") ? verdictQuote : approvalQuote
  expect(() => fn(doctored)).toThrow(new RegExp(`${label}.*(more than once|duplicated)`))
})

// The entries either side of this one carry their own `Verdict, verbatim` line,
// so a reworded heading must refuse rather than select a neighbour.
test.each([["verdictQuote", verdictQuote], ["approvalQuote", approvalQuote]] as const)(
  "%s refuses when the entry heading is reworded", (_n, fn) => {
    const doctored = VERDICTS.replace(HEADING, `${HEADING} (reworded)`)
    expect(() => fn(doctored)).toThrow(/heading.*absent|absent.*heading/)
  })

test.each([["verdictQuote", verdictQuote], ["approvalQuote", approvalQuote]] as const)(
  "%s refuses when the entry heading appears twice", (_n, fn) => {
    const doctored = VERDICTS.replace(HEADING, `${HEADING}\n\n${HEADING}`)
    expect(() => fn(doctored)).toThrow(/heading.*(more than once|duplicated)/)
  })

// Controls. Revision 2's check compared the cover to the file it had just
// hashed, so it could not fail at all.
test.each(FOUR.map((f) => [f[0]]))("a doctored byte in %s fails, naming it", (path) => {
  const read = (p: string): Buffer => {
    const real = readFileSync(p)
    return p === path ? Buffer.concat([real, Buffer.from(" ")]) : real
  }
  expect(() => assertBound(boundFiles(VERDICTS), read)).toThrow(path)
})

test("a doctored expectation in the parsed record fails", () => {
  const [first] = FOUR
  const flipped = first[1].replace(/^f/, "e")
  const doctored = VERDICTS.replace(first[1], flipped)
  expect(() => assertBound(boundFiles(doctored), readFileSync)).toThrow(first[0])
})

test("a changed .kicad_pro fails even though the PDF would still export", () => {
  const pro = FOUR[1][0]
  const read = (p: string): Buffer =>
    p === pro ? Buffer.from(readFileSync(p).toString("utf8") + "\n") : readFileSync(p)
  expect(() => assertBound(boundFiles(VERDICTS), read)).toThrow(/kicad_pro/)
})

test("refuses when the Sheets block does not hold exactly four path and hash pairs", () => {
  const doctored = VERDICTS.replace(FOUR[3][1], "not-a-hash")
  expect(() => boundFiles(doctored)).toThrow(/four|4/)
})

test("refuses a fifth path and hash pair rather than silently subsetting", () => {
  const fifth = `${FOUR[3][1]}\`\n  - \`drafted/third/third/third.kicad_sch\` sha256 \`${"a".repeat(64)}`
  const doctored = VERDICTS.replace(FOUR[3][1], fifth)
  expect(() => boundFiles(doctored)).toThrow(/yields 5.*four/)
})

test("refuses a bare .kicad_pro name that precedes any sheet", () => {
  const doctored = VERDICTS.replace("`" + FOUR[0][0] + "`", "`cmos-chaos-lfo.kicad_pro`")
  expect(() => boundFiles(doctored)).toThrow(/cmos-chaos-lfo\.kicad_pro.*no directory/)
})

// A level-three heading inside the entry does not end it; only a level-two one does.
test("a ### line inside the entry does not end the slice", () => {
  const doctored = VERDICTS.replace(HEADING, `${HEADING}\n\n### x`)
  expect(verdictQuote(doctored)).toEqual({ words: "looks good", date: "2026-12-11" })
  expect(approvalQuote(doctored)).toEqual({ words: "looks good means approved", date: "2026-12-12" })
  expect(boundFiles(doctored).length).toBe(4)
})

test("a ### line placed before the labelled lines would cut a #-prefix boundary", () => {
  const verdict = benchLine("Verdict, verbatim")
  const doctored = VERDICTS.replace(verdict, `### x\n${verdict}`)
  expect(verdictQuote(doctored).words).toBe("looks good")
})
