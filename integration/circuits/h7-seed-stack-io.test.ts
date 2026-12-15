/**
 * The h7 Seed stack's io board, drawn (plan 2 Task 7): the board's `make check` test (`boards/h7-seed-stack-io`, kind
 * "pcb"; make/board.mk runs tests/circuits/<board>.test.ts). The checks are the stack's shared set
 * (`./h7-seed-stack-drafted.ts`): every sheet against `RECORD.md`, every part once on its block's sheet, the root's export
 * against the board's drawing network, every bus net on the bus page and the root's bus sheet, and the board's
 * pass-through allowances.
 *
 * The io page is the bench's io page less J35, J36, J37 and J19 (not the bench's page with its title changed), so it has
 * no bench-page check; in its place, what the task changed: the four parts are not on the page; each of the thirteen
 * nets that reached them ends in its hierarchical label on the row of the pin (or, for the MIDI OUT ring, the wire tap)
 * it is drawn from, 200 mil from it, one wire between (`./h7-seed-stack-port-ends.ts`, shared with the bypass board);
 * the USB pair's two labels stand one above the other; the page keeps the bench's caption, and carries the stack's io
 * notes (the bench's less the pin 11 line, the ESD line's jacks on the controls board; controller ruling); and no
 * PWR_FLAG is on this page: all three of the board's are on the root (`repair/tools/pwr-flag-homes.ts`;
 * CR-MODULE-PWR-FLAGS, and CR-STACK-ROOT-FLAG-RULE-3 for V_MIDI's).
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { PAGE_GROUPS as BENCH_PAGE_GROUPS, PAGE_NOTES as BENCH_PAGE_NOTES } from "../../circuits/h7-seed-bench/board.ts"
import { h7SeedStackSeed, PAGE_NOTES as SEED_PAGE_NOTES } from "../../circuits/h7-seed-stack/drawing/seed.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { h7SeedStackIo, PAGE_NOTES } from "../../circuits/h7-seed-stack/drawing/io.ts"
import { stackPageGroups } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { registerStackBoardTests } from "../../tests/circuits/h7-seed-stack-drafted.ts"
import { at, mm, pinPoint, portEndProblem, references, type PortEnd } from "../../tests/circuits/h7-seed-stack-port-ends.ts"

registerStackBoardTests({ board: "h7-seed-stack-io", network: h7SeedStackIo, benchPages: [] })

const dir = path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", "h7-seed-stack-io")
const ours = path.join(dir, "io.kicad_sch")
const bench = path.join(moduleRepoRoot(), "drafted", "h7-seed-bench", "h7-seed-bench", "io.kicad_sch")
const MOVED = ["J35", "J36", "J37", "J19"]
/** The model ids of the four, which the stack draws on the controls board's connectors page (decision 4). */
const MOVED_IDS = ["io_j_exp", "io_j_midi_out", "io_j_midi_in", "io_j_usb"]
const CAPTION = "Expression, HW_REV, MIDI, USB and spares"
/** KiCad writes a text's line break as a backslash and an "n"; built in code, never typed as an escape. */
const LINE_BREAK = String.fromCharCode(92) + "n"

// layout.py's LABEL_RUN: each label 200 mil from the point it is drawn from, west (negative) or east (positive). The
// MIDI OUT ring is drawn from the ladder's ring vertical, 150 mil east of R124's pin 2, where the bench's J36 R pad was
// reached from.
const PORT_ENDS: readonly PortEnd[] = [
  { net: "io_EXP_TIP_J", ref: "R112", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_EXP_RING", ref: "C80", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_EXP_RN", ref: "R116", pin: "1", dx: 200, wireFrom: 0 },
  { net: "io_MIDI_OUT_RING", ref: "R124", pin: "2", dx: 350, wireFrom: 150 },
  { net: "io_MIDI_OUT_TIP", ref: "R127", pin: "1", dx: 200, wireFrom: 0 },
  { net: "io_MIDI_IN_RING", ref: "D12", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_MIDI_IN_TIP", ref: "R128", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_VBUS", ref: "R133", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_USB_CC1", ref: "R130", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_USB_CC2", ref: "R131", pin: "1", dx: -200, wireFrom: 0 },
  { net: "io_USB_C_DM", ref: "J20", pin: "2", dx: -200, wireFrom: 0 },
  { net: "io_USB_C_DP", ref: "J20", pin: "4", dx: -200, wireFrom: 0 },
  { net: "io_USB_SHIELD", ref: "C87", pin: "1", dx: 200, wireFrom: 0 },
]

/** The io block's ports that reached J35, J36, J37 or J19 on the bench: its io_-prefixed ports. */
function movedPartNets(): string[] {
  const block = h7SeedStackIo().blocks.find((b) => b.prefix === "io")
  if (block === undefined) throw new Error("the io board's network has no io block")
  return Object.keys(block.ports).filter((p) => p.startsWith("io_")).sort()
}

/** The text of every top-level note on the io page, its lines joined with single spaces. */
function noteText(text: string): string {
  return [...text.matchAll(/^\t\(text "([^"]*)"/gm)].map((m) => {
    const body = m[1]
    if (body === undefined) throw new Error(`a (text ...) at offset ${m.index} matched with no quoted body; the note reader cannot read it`)
    return body.split(LINE_BREAK).join(" ")
  }).join(" ")
}

test("h7-seed-stack-io: the io page holds the bench's io page's parts less J35, J36, J37 and J19, and no flag", () => {
  const benchRefs = references(bench)
  for (const j of MOVED) expect(benchRefs).toContain(j)
  expect(references(ours).filter((r) => r.startsWith("#"))).toEqual([])
  expect(references(ours).sort()).toEqual(benchRefs.filter((r) => !MOVED.includes(r)).sort())
})

test("h7-seed-stack-io: the root carries three PWR_FLAGs, V_MIDI's below the io sheet's bottom pin (rule 3)", () => {
  const rootText = fs.readFileSync(path.join(dir, "h7-seed-stack-io.kicad_sch"), "utf8")
  const flags = children(parseSexpr(rootText), "symbol").filter((s) => s.nodes.some((n) => n.name === "lib_id" && n.atoms[0] === "power:PWR_FLAG"))
  expect(flags.length).toBe(3)
  // root-flags.ts's rule 3 slot on io's west edge: (3800, 3900) mil, rotation 180 (tests/draught/root-flags-rule-three.test.ts).
  const placed = flags.map((f) => {
    const a = f.nodes.find((n) => n.name === "at")
    if (a === undefined) throw new Error("a root PWR_FLAG has no (at ...)")
    return a.atoms.slice(0, 3).map(Number).join(",")
  })
  expect(placed).toContain(`${mm(3800)},${mm(3900)},180`)
})

test("h7-seed-stack-io: the thirteen nets checked below are the io block's ports that reached the moved parts", () => {
  expect(PORT_ENDS.map((e) => e.net).sort()).toEqual(movedPartNets())
  expect(PORT_ENDS.length).toBe(13)
})

for (const end of PORT_ENDS) {
  test(`h7-seed-stack-io: ${end.net}'s hierarchical label stands on ${end.ref} pin ${end.pin}'s row, ${Math.abs(end.dx)} mil from it, one wire to it`, () => {
    expect(portEndProblem(fs.readFileSync(ours, "utf8"), dir, "io", end)).toBeNull()
  })
}

test("h7-seed-stack-io: the USB pair's labels stand one above the other, 100 mil apart, on one column", () => {
  const labels = children(parseSexpr(fs.readFileSync(ours, "utf8")), "hierarchical_label")
  const place = (net: string): [number, number] => {
    const found = labels.filter((n) => n.atoms[0] === net)
    const [label] = found
    if (found.length !== 1 || label === undefined) throw new Error(`${net}: ${found.length} hierarchical labels, expected one`)
    return at(label)
  }
  const dm = place("io_USB_C_DM")
  const dp = place("io_USB_C_DP")
  expect(dm[0]).toBe(dp[0])
  expect(Math.round((dp[1] - dm[1]) * 100) / 100).toBe(mm(100))
})

test("h7-seed-stack-io: a label moved off its place, or its wire gone, is caught - the controls for the checks above", () => {
  const text = fs.readFileSync(ours, "utf8")
  const end = PORT_ENDS.find((e) => e.net === "io_MIDI_OUT_RING")
  if (end === undefined) throw new Error("no MIDI OUT ring end to try")
  const [px, py] = pinPoint(dir, "io", end.ref, end.pin)
  const label = `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx)} ${mm(py)} `
  expect(text).toContain(label)
  const moved = text.replace(label, `(hierarchical_label "${end.net}" (shape input) (at ${mm(px + end.dx + 100)} ${mm(py)} `)
  expect(portEndProblem(moved, dir, "io", end)).toContain("label at")
  const wire = `(wire (pts (xy ${mm(px + end.wireFrom)} ${mm(py)}) (xy ${mm(px + end.dx)} ${mm(py)}))`
  expect(text).toContain(wire)
  expect(portEndProblem(text.replace(wire, "(wire (pts (xy 0 0) (xy 1 0))"), dir, "io", end)).toContain("no wire")
})

// The controller's ruling for Task 7: the expression, HW_REV, MIDI, USB and spare circuits remain on this board, so the
// bench's caption stands.
test("h7-seed-stack-io: the io block's caption is the bench's, and the page carries it", () => {
  const network = h7SeedStackIo()
  expect(stackPageGroups(network)["io"]).toBe(CAPTION)
  expect(BENCH_PAGE_GROUPS["io"]).toBe(CAPTION)
  expect(fs.readFileSync(ours, "utf8")).toContain(`(text "${CAPTION}"`)
})

test("h7-seed-stack-io: the io page carries each of its page notes verbatim, and none names a moved part", () => {
  const notes = PAGE_NOTES["io"]
  if (notes === undefined) throw new Error("the io board's PAGE_NOTES has no io entry")
  expect(notes.length).toBeGreaterThan(0)
  const text = noteText(fs.readFileSync(ours, "utf8"))
  for (const note of notes) expect(text).toContain(note)
  // The moved parts by the bench's designators (J35-J37, J19) and by the stack's (decision 5: the jacks on controls).
  const designators: Readonly<Record<string, string>> = STACK_DESIGNATORS
  const stackRefs = MOVED_IDS.map((id) => {
    const ref = designators[id]
    if (ref === undefined) throw new Error(`no stack designator for ${id}`)
    return ref
  })
  expect(stackRefs).toContain("J19")
  for (const j of new Set([...MOVED, ...stackRefs])) {
    for (const note of notes) expect(note).not.toMatch(new RegExp(`\\b${j}\\b`))
  }
})

// The plan 2 controller's ruling (Task 7 follow-up): the io notes must not misstate where things are. The bench's pin 11
// line says USB_EN_N "drives nothing on this board" and its Seed socket pad is the only thing on the net; on the stack
// USB_EN_N is not a net of the io board (it is on the seed board, whose page carries that line), so the io page drops it.
// The bench's ESD line places the open question on "this board's jacks"; the stack's jacks are on the controls board.
test("h7-seed-stack-io: the io notes name nothing absent from the io board: no pin 11 line, the ESD line's jacks on controls", () => {
  const notes = PAGE_NOTES["io"]
  if (notes === undefined) throw new Error("the io board's PAGE_NOTES has no io entry")
  const benchNotes = BENCH_PAGE_NOTES["io"]
  if (benchNotes === undefined) throw new Error("the bench's PAGE_NOTES has no io entry")
  // USB_EN_N is on no pin of the io board, and on the seed board's network and page.
  const netsOf = (n: ReturnType<typeof h7SeedStackIo>): Set<string> => new Set(n.components.flatMap((c) =>
    [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].flatMap((k) => (k.kind === "net" ? [k.net] : []))))
  expect(netsOf(h7SeedStackIo()).has("USB_EN_N")).toBe(false)
  expect(netsOf(h7SeedStackSeed()).has("USB_EN_N")).toBe(true)
  const pin11 = benchNotes.find((n) => n.startsWith("Contract pin 11 USB_EN_N"))
  if (pin11 === undefined) throw new Error("the bench's io notes have no pin 11 line")
  expect(SEED_PAGE_NOTES["seed"]).toContain(pin11)
  expect(noteText(fs.readFileSync(path.join(dir, "..", "h7-seed-stack-seed", "seed.kicad_sch"), "utf8"))).toContain(pin11)
  // The io notes and the io page carry neither old phrase; the bench's lines are kept otherwise.
  const pageText = noteText(fs.readFileSync(ours, "utf8"))
  for (const old of ["USB_EN_N", "this board's jacks"]) {
    for (const note of notes) expect(note).not.toContain(old)
    expect(pageText).not.toContain(old)
  }
  expect(benchNotes.some((n) => n.includes("this board's jacks"))).toBe(true)
  expect(pageText).toContain("is open for the stack's panel jacks, on the controls board.")
  expect(notes.length).toBe(benchNotes.length - 1)
  for (const note of notes) {
    expect(benchNotes).toContain(note.replace("the stack's panel jacks, on the controls board", "this board's jacks"))
  }
})
