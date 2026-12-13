/**
 * The h7 Seed prototype's page notes (plan Task 11): `PAGE_NOTES` (circuits/h7-seed-prototype/board.ts) names, per
 * block, the lines its page must carry - io's four USB notes, among them the usb_links cross-shunt hazard and the
 * pin 11 USB_EN_N note, and the pin 11 note again on the Seed sockets' page. The committed sheets carry each
 * note wrapped at word boundaries into one-line strings (`page.Wiring.note`; repair/seed/layout.py and
 * repair/io/layout.py), so each sheet's note lines are joined with single spaces and each note must appear in
 * the joined text verbatim.
 */
import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { PAGE_NOTES } from "../../circuits/h7-seed-prototype/board.ts"

const DRAFTED = join(resolve(import.meta.dir, "..", ".."), "drafted", "h7-seed-prototype", "h7-seed-prototype")
/** KiCad writes a text's line break as a backslash and an "n"; built in code, never typed as an escape. */
const LINE_BREAK = String.fromCharCode(92) + "n"

/** The text of every top-level note on a sheet, its lines joined with single spaces. */
function noteText(sheet: string): string {
  const source = readFileSync(join(DRAFTED, sheet), "utf8")
  const texts = [...source.matchAll(/^\t\(text "([^"]*)"/gm)].map((m) => m[1] ?? "")
  return texts.map((t) => t.split(LINE_BREAK).join(" ")).join(" ")
}

for (const [block, notes] of Object.entries(PAGE_NOTES)) {
  test(`the ${block} page carries each of its ${notes.length} page note(s) verbatim`, () => {
    const text = noteText(`${block}.kicad_sch`)
    expect(notes.length).toBeGreaterThan(0)
    for (const note of notes) expect(text).toContain(note)
  })
}

test("the io page carries the cross-shunt hazard and the pin 11 note", () => {
  const text = noteText("io.kicad_sch")
  expect(text).toContain("A shunt across the rows (1-3 or 2-4) would join D- to D+.")
  expect(text).toContain("Contract pin 11 USB_EN_N drives nothing on this board")
})

test("control: the power page, which has no page note, carries none of them", () => {
  const text = noteText("power.kicad_sch")
  for (const note of Object.values(PAGE_NOTES).flat()) expect(text).not.toContain(note)
})
