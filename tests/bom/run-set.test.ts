/**
 * Tests for tools/bom/run-set.ts: `make bom` in a set's directory evaluates every member
 * board as its own `make bom` would, sums the bought parts by catalog id, and writes the
 * set's `BOM.md` (Task 4 of the plan "Parts lists for every board").
 */
import { test, expect } from "bun:test"
import path from "node:path"
import { runBomSet } from "../../tools/bom/run-set.ts"
import { fittingResistor, memoryFs, rulePick } from "./run-fixture.ts"
import { memberDir, memberFiles, resistorKey, SET_ROOT, setDeps, setJson } from "./set-fixture.ts"

const SET_DIR = path.join(SET_ROOT, "demo-set")
const SET_FILE = path.join(SET_DIR, "bom-set.json")
const SET_MD = path.join(SET_DIR, "BOM.md")

test("the same part on two boards is one line with the summed need", async () => {
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a", "board-b"]), ...memberFiles("board-a"), ...memberFiles("board-b"),
  })
  const result = await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  expect(result.exitCode).toBe(0)
  expect(fs.writes).toEqual([SET_MD, path.join(SET_DIR, "mouser-upload.csv")])
  const text = fs.files.get(SET_MD) ?? ""
  expect(text).toContain("# demo-set bill of materials")
  // need 3, cover ceil(3 x 1.1) = 4, not stock: 4 @ 0.10.
  expect(text).toContain(
    "| resistor-100k-metal-film-0207 | Mouser | board-a (2) [control]: R1, R2<br>board-b (1) [control]: R1 | 3 | 4 | 100k 1/4W metal film",
  )
  // The catalog id and the site are separate columns; the internal cost key `<id>@<site>` is not shown.
  expect(text).not.toContain("@Mouser")
  expect(text.match(/\| resistor-100k-metal-film-0207 \|/g)?.length).toBe(1)
  expect(text).toContain("| Mouser | USD | 0.40 |")
  expect(result.output).toContain(`wrote ${SET_MD}`)
})

test("one board buying one part on two lines shows each line's requirement on its Covers row, and an extra says extra", async () => {
  const pick = rulePick(fittingResistor().id)
  const extra = { part: fittingResistor().id, site: "Mouser", selected: "2026-09-30", quantity: 1, why: "a spare for the jig" }
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a"]),
    ...memberFiles("board-a", { lines: { [resistorKey()]: pick, [resistorKey("supply")]: pick }, extras: [extra] }),
  })
  await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 3, supply: 1 } }))
  expect(fs.files.get(SET_MD)).toContain(
    "| resistor-100k-metal-film-0207 | Mouser | board-a (2) [control]: R1, R2<br>board-a (1) [supply]: R3<br>board-a (1) [extra]: a spare for the jig |",
  )
})

test("sets multiplies the need", async () => {
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a", "board-b"], 2), ...memberFiles("board-a"), ...memberFiles("board-b"),
  })
  await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  // need 3 x 2 = 6, cover ceil(6 x 1.1) = 7.
  expect(fs.files.get(SET_MD)).toContain("| board-a (2) [control]: R1, R2<br>board-b (1) [control]: R1 | 6 | 7 |")
})

test("an incomplete member makes the set incomplete and is named", async () => {
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a", "board-b"]), ...memberFiles("board-a"), ...memberFiles("board-b", { lines: {} }),
  })
  const result = await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  expect(result.exitCode).toBe(1)
  expect(result.output).toContain("board-b is incomplete")
  expect(result.output).toContain("1 line(s) with no part picked")
  expect(result.output).not.toContain("board-a is incomplete")
  const text = fs.files.get(SET_MD) ?? ""
  expect(text).toContain("Incomplete: board-b")
  expect(text).toContain("## Not chosen")
  expect(text).toContain(`| board-b | R1 |`)
  expect(text).toContain("| board-a (2) [control]: R1, R2 | 2 | 3 |")
})

test("a member directory with no perfboard.json refuses, naming it, and writes nothing", async () => {
  const files = { [SET_FILE]: setJson(["board-a", "board-b"]), ...memberFiles("board-a"), ...memberFiles("board-b") }
  delete files[path.join(memberDir("board-b"), "perfboard.json")]
  const fs = memoryFs(files)
  await expect(runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 1 }, "board-b": { resistors: 1 } })))
    .rejects.toThrow(`${path.join(memberDir("board-b"), "perfboard.json")} does not exist`)
  expect(fs.writes).toEqual([])
})

test("a board listed twice refuses", async () => {
  const fs = memoryFs({ [SET_FILE]: setJson(["board-a", "board-a"]), ...memberFiles("board-a") })
  await expect(runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 1 } }))).rejects.toThrow(/already listed/)
  expect(fs.writes).toEqual([])
})

test("a directory with no bom-set.json refuses, naming the file", async () => {
  const fs = memoryFs({})
  await expect(runBomSet(SET_DIR, setDeps(fs, {}))).rejects.toThrow(`${SET_FILE}: no bom-set.json`)
})

test("excluded lines and nothing-to-buy designators are listed under their own headings, naming the board", async () => {
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a", "board-b"]),
    ...memberFiles("board-a"),
    ...memberFiles("board-b", { lines: {}, excluded: [{ line: resistorKey(), why: "the owner has these" }] }),
  })
  const result = await runBomSet(SET_DIR, setDeps(fs, {
    "board-a": { resistors: 1, pads: 2 }, "board-b": { resistors: 3 },
  }))
  expect(result.exitCode).toBe(0)
  const text = fs.files.get(SET_MD) ?? ""
  expect(text).toContain("## Not bought here")
  expect(text).toMatch(/\| board-b \| R1, R2, R3 \| [^|]+ \| the owner has these \|/)
  expect(text).toContain("## Nothing to buy")
  expect(text).toContain("| board-a | TP1, TP2 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |")
  expect(text).toContain("| board-a (1) [control]: R1 | 1 | 2 |")
})

test("a complete set with no live check in bom-set.json writes no upload file and says so", async () => {
  const fs = memoryFs({
    [SET_FILE]: setJson(["board-a", "board-b"], 1, false), ...memberFiles("board-a"), ...memberFiles("board-b"),
  })
  const result = await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  expect(result.exitCode).toBe(0)
  expect(fs.writes).toEqual([SET_MD])
  expect(result.output).toContain("no live check yet")
  expect(result.output).toContain("Upload files withheld until make select has run its live stock check")
})
