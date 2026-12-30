/**
 * THE MODEL-LEVEL BOARD CHECK (`tools/pcb/board-model-check.ts`) AND THE PAD-NETTING IT EXISTS TO HOLD.
 *
 * The fixture model is four parts: a 6 mm push button (`SW_PUSH_6mm`, whose pads are numbered 1, 2, 1, 2,
 * so each number is on TWO pads) and a DIP-8 with two pins the model leaves NC, each twice - one "fitted",
 * one "not fitted". The check has no notion of fitting and must not grow one, so every negative control
 * below is run on both halves: a control that only bit on fitted parts would let a not-fitted part reach
 * fabrication unchecked (h7 Seed prototype plan 2, Task 5, Review Focus 3).
 *
 * REAL pcbnew, NO SKIP. The board is written by KiCad's own Python from the model's instructions
 * (`../support/model-board-fixture.ts`). `pcbnew`'s `FindPadByNumber` returns ONE pad, so the instruction writer
 * once netted only the first pad of each number: the first test is the one that turned red on that.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { circuit, NC } from "../../lib/model/index.ts"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { boardAgainstModel, netCorrespondence, readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import type { ModelCheck } from "../../tools/pcb/board-model-check.ts"
import type { ModelBoardContext } from "../../tools/pcb/model-board.ts"
import { modelBoardInstructions, writeBoardFromInstructions } from "../../tests/support/model-board-fixture.ts"
import { modelParts } from "../../tools/pcb/model-board.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { withTopLevelForms } from "../../tools/pcb/board-forms.ts"
import { footprintInstanceForm } from "../../tools/pcb/footprint-instance.ts"
import { EMPTY_BOARD } from "../../tests/support/pcb-update.ts"

afterAll(cleanUpTempScratch)

const BUTTON = "Button_Switch_THT:SW_PUSH_6mm"
const DIP8 = "Package_DIP:DIP-8_W7.62mm"
// A real footprint (verified on disk) that is not the model's: the wrong-footprint control.
const OTHER_BUTTON = "Button_Switch_THT:SW_PUSH_6mm_H5mm"

function fixtureNetwork() {
  const dip = (n: string) => ({ "1": `A_${n}`, "2": NC, "3": "GND", "4": "GND", "5": `B_${n}`, "6": NC, "7": `A_${n}`, "8": "VCC" })
  return circuit()
    .connector("sw_fit", { "1": "A_FIT", "2": "GND" }, { mpn: "TC-6610", footprint: BUTTON, electricallyInert: false })
    .connector("sw_nf", { "1": "A_NF", "2": "GND" }, { mpn: "TC-6610", footprint: BUTTON, electricallyInert: false })
    .ic("u_fit", dip("FIT"), { mpn: "TLC2272ACP", footprint: DIP8 })
    .ic("u_nf", dip("NF"), { mpn: "TLC2272ACP", footprint: DIP8 })
    .port("vcc", "VCC")
    .port("gnd", "GND")
    .port("b_fit", "B_FIT")
    .port("b_nf", "B_NF")
    .done()
}

const DESIGNATORS = { sw_fit: "SW1", sw_nf: "SW2", u_fit: "U1", u_nf: "U2" }
const REFS = ["SW1", "SW2", "U1", "U2"]
const CONTEXT: ModelBoardContext = {
  pinNumbers: {},
  projectLibraries: {},
  footprintDir: defaultFootprintDir(KICAD_CLI),
  mechanicalPads: {},
  boardOnlyFootprints: {},
}
/** Which of the fixture's parts stand for fitted and which for not-fitted ones. */
const HALVES = [
  { label: "fitted", sw: "SW1", u: "U1", a: "A_FIT" },
  { label: "not fitted", sw: "SW2", u: "U2", a: "A_NF" },
] as const

const EMPTY_CHECK: ModelCheck = {
  missingParts: [],
  extraParts: [],
  footprintMismatches: [],
  missingPads: [],
  extraPads: [],
  padNetMismatches: [],
  ncConnected: [],
  exemptPadsNetted: [],
}

let written: string | undefined
/** The fixture board, written once by real pcbnew and copied per control. */
function populated(): string {
  if (written !== undefined) return written
  const dir = freshTempScratch("board-model-check-")
  const board = path.join(dir, "fixture.kicad_pcb")
  writeBoardFromInstructions(EMPTY_BOARD, board, modelBoardInstructions(fixtureNetwork(), DESIGNATORS, REFS, CONTEXT))
  written = fs.readFileSync(board, "utf8")
  return written
}

function netCorrespondenceOf(text: string): ReadonlyMap<string, string> {
  const dir = freshTempScratch("board-model-check-")
  const board = path.join(dir, "corr.kicad_pcb")
  fs.writeFileSync(board, text)
  return netCorrespondence(modelParts(fixtureNetwork(), DESIGNATORS, REFS, CONTEXT), readBoardFootprints(board))
}

function check(text: string): ModelCheck {
  const dir = freshTempScratch("board-model-check-")
  const board = path.join(dir, "edited.kicad_pcb")
  fs.writeFileSync(board, text)
  return boardAgainstModel(board, fixtureNetwork(), DESIGNATORS, REFS, CONTEXT)
}

/** The text of one top-level footprint block, by reference, and where it sits. */
function footprintSpan(text: string, ref: string): { start: number; end: number } {
  const opener = "\n\t(footprint "
  let start = text.indexOf(opener)
  while (start !== -1) {
    const next = text.indexOf("\n\t(", start + 1)
    const end = next === -1 ? text.length : next
    if (text.slice(start, end).includes(`(property "Reference" "${ref}"`)) return { start, end }
    start = text.indexOf(opener, end)
  }
  throw new Error(`fixture board has no footprint ${ref}`)
}

function editFootprint(text: string, ref: string, edit: (block: string) => string): string {
  const { start, end } = footprintSpan(text, ref)
  const block = text.slice(start, end)
  const edited = edit(block)
  if (edited === block) throw new Error(`the edit to ${ref} changed nothing; the control would be vacuous`)
  return text.slice(0, start) + edited + text.slice(end)
}

/** The spans of a footprint block's pads numbered `pad`, in order. */
function padSpans(block: string, pad: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = []
  const opener = `\n\t\t(pad "${pad}" `
  let start = block.indexOf(opener)
  while (start !== -1) {
    const next = block.indexOf("\n\t\t(", start + 1)
    const end = next === -1 ? block.length : next
    spans.push({ start, end })
    start = block.indexOf(opener, end)
  }
  return spans
}

function editPad(block: string, pad: string, nth: number, edit: (padText: string) => string): string {
  const span = padSpans(block, pad)[nth]
  if (span === undefined) throw new Error(`no pad "${pad}" number ${nth} in the block`)
  return block.slice(0, span.start) + edit(block.slice(span.start, span.end)) + block.slice(span.end)
}

describe("the board written from the model", () => {
  test("every pad of every part carries the model's net", () => {
    const text = populated()
    // Independent of the check: each button's two pads numbered 1 both carry its net.
    const board = parseSexpr(text)
    for (const half of HALVES) {
      const footprint = children(board, "footprint").find((f) =>
        children(f, "property").some((p) => p.atoms[0] === "Reference" && p.atoms[1] === half.sw),
      )
      if (footprint === undefined) throw new Error(`no ${half.sw} on the written board`)
      const ones = children(footprint, "pad").filter((p) => p.atoms[0] === "1")
      expect(ones.length).toBe(2)
      expect(ones.map((p) => children(p, "net")[0]?.atoms[0] ?? "")).toEqual([half.a, half.a])
    }
    expect(check(text)).toEqual(EMPTY_CHECK)
  })
})

for (const half of HALVES) describe(`negative controls on the ${half.label} part`, () => {
  test("a wrong footprint whose pad nets all still match is reported, and only that", () => {
    const text = editFootprint(populated(), half.sw, (b) => b.replace(`(footprint "${BUTTON}"`, `(footprint "${OTHER_BUTTON}"`))
    expect(check(text)).toEqual({ ...EMPTY_CHECK, footprintMismatches: [{ ref: half.sw, board: OTHER_BUTTON, model: BUTTON }] })
  })
  test("an expected pad deleted is reported", () => {
    const text = editFootprint(populated(), half.sw, (b) => {
      const span = padSpans(b, "2")[1]
      if (span === undefined) throw new Error("no second pad 2")
      return b.slice(0, span.start) + b.slice(span.end)
    })
    expect(check(text)).toEqual({ ...EMPTY_CHECK, missingPads: [{ ref: half.sw, pad: "2" }] })
  })
  test("one of two pads numbered alike on the wrong net is reported", () => {
    const text = editFootprint(populated(), half.sw, (b) =>
      editPad(b, "1", 1, (p) => p.replace(`(net "${half.a}")`, '(net "GND")')),
    )
    expect(check(text)).toEqual({
      ...EMPTY_CHECK,
      padNetMismatches: [{ ref: half.sw, pad: "1", board: "GND", model: half.a }],
    })
  })
  test("a pad the model leaves NC, given a net, is reported", () => {
    const text = editFootprint(populated(), half.u, (b) =>
      editPad(b, "2", 0, (p) => p.replace(/\n\t\t\t\(uuid /, `\n\t\t\t(net "${half.a}")\n\t\t\t(uuid `)),
    )
    expect(check(text)).toEqual({ ...EMPTY_CHECK, ncConnected: [{ ref: half.u, pad: "2", net: half.a }] })
  })
})

/**
 * NETS ARE COMPARED BY CONNECTIVITY, NOT BY NAME (plan 2 Task 6d). A board populated from the SCHEMATIC carries the
 * schematic's net names (`/GND`, `Net-(U1-OUT)`), the model its own, and the two name sets do not meet; KiCad's own
 * schematic parity compares the names. So the model check pairs each model net with the board net most of its pads
 * carry, one to one, and reports every pad that breaks the pairing: a split, a merge, a pad on the wrong net.
 */
describe("nets by connectivity", () => {
  const renamed = (text: string): string => text.replaceAll('(net "A_FIT")', '(net "/A_FIT_RENAMED")').replaceAll('(net "GND")', '(net "Net-(SW1-Pad2)")')
  test("a board whose nets carry other names, the same pads on each, agrees", () => {
    const text = renamed(populated())
    expect(text).toContain('(net "/A_FIT_RENAMED")')
    expect(check(text)).toEqual(EMPTY_CHECK)
    expect(netCorrespondenceOf(text).get("A_FIT")).toBe("/A_FIT_RENAMED")
  })
  test("two model nets merged into one board net are reported, pad by pad, against the smaller", () => {
    // B_FIT is U1 pad 5 alone; putting it on the renamed A_FIT net merges the two.
    const text = editFootprint(renamed(populated()), "U1", (b) => editPad(b, "5", 0, (p) => p.replace('(net "B_FIT")', '(net "/A_FIT_RENAMED")')))
    expect(check(text)).toEqual({ ...EMPTY_CHECK, padNetMismatches: [{ ref: "U1", pad: "5", board: "/A_FIT_RENAMED", model: "B_FIT" }] })
  })
  test("a pad the model leaves NC may sit alone on KiCad's own unconnected-(...) net, and on no other", () => {
    const alone = editFootprint(populated(), "U1", (b) =>
      editPad(b, "2", 0, (p) => p.replace(/\n\t\t\t\(uuid /, '\n\t\t\t(net "unconnected-(U1-Pad2)")\n\t\t\t(uuid ')))
    expect(check(alone)).toEqual(EMPTY_CHECK)
    const shared = editFootprint(alone, "U2", (b) =>
      editPad(b, "2", 0, (p) => p.replace(/\n\t\t\t\(uuid /, '\n\t\t\t(net "unconnected-(U1-Pad2)")\n\t\t\t(uuid ')))
    expect(check(shared)).toEqual({
      ...EMPTY_CHECK,
      ncConnected: [{ ref: "U1", pad: "2", net: "unconnected-(U1-Pad2)" }, { ref: "U2", pad: "2", net: "unconnected-(U1-Pad2)" }],
    })
  })
})

describe("board-only footprints", () => {
  const HOLE = "MountingHole_3.2mm_M3_Washer7.0mm"
  const holeFile = path.resolve(import.meta.dir, "../../circuits/pt2399-core/pt2399-core.pretty", `${HOLE}.kicad_mod`)
  const withHole = (boardOnly: boolean): string => withTopLevelForms(populated(), "fixture", [footprintInstanceForm(fs.readFileSync(holeFile, "utf8"), holeFile, {
    library: "pt2399-core", name: HOLE, reference: "MH1", x: 5, y: 5, uuid: "00000000-0000-4000-8000-0000000000aa", locked: true, boardOnly,
  })])
  const listed: ModelBoardContext = { ...CONTEXT, boardOnlyFootprints: { [HOLE]: "a drilled standoff hole, no symbol" } }
  const checkWith = (text: string, context: ModelBoardContext): ModelCheck => {
    const dir = freshTempScratch("board-model-check-")
    const board = path.join(dir, "holes.kicad_pcb")
    fs.writeFileSync(board, text)
    return boardAgainstModel(board, fixtureNetwork(), DESIGNATORS, REFS, context)
  }
  test("a footprint named in boardOnlyFootprints AND carrying KiCad's board_only attribute is exempt", () => {
    expect(checkWith(withHole(true), listed)).toEqual(EMPTY_CHECK)
  })
  test("without the attribute, or unnamed, it is an extra part", () => {
    expect(checkWith(withHole(false), listed)).toEqual({ ...EMPTY_CHECK, extraParts: ["MH1"] })
    expect(checkWith(withHole(true), CONTEXT)).toEqual({ ...EMPTY_CHECK, extraParts: ["MH1"] })
  })
})

describe("parts on the wrong board", () => {
  test("a part the refs do not name is extra, and a named part absent is missing", () => {
    const text = populated()
    const dir = freshTempScratch("board-model-check-")
    const board = path.join(dir, "fixture.kicad_pcb")
    fs.writeFileSync(board, text)
    const result = boardAgainstModel(board, fixtureNetwork(), DESIGNATORS, ["SW1", "U1", "U2"], CONTEXT)
    expect(result).toEqual({ ...EMPTY_CHECK, extraParts: ["SW2"] })
    const removed = editFootprint(text, "U2", () => "")
    expect(check(removed)).toEqual({ ...EMPTY_CHECK, missingParts: ["U2"] })
  })
})

/**
 * THE TWO EXEMPTIONS R3 ALLOWS, AND THAT THEY EXEMPT A PAD FROM NEEDING A PIN BUT NOT FROM COPPER
 * (fix round 1: review M2 and M3). J1 is the SJ1-3523N, whose five locating holes are UNNUMBERED; U9 is a
 * DIP-8 whose model declares pins 1 to 7 only, so its pad 8 is a numbered pad no pin reaches. The fixture
 * table `{ DIP-8: ["8"] }` stands for a footprint's own MECHANICAL_PADS entry.
 */
const JACK = "Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal"
const EXEMPT_DESIGNATORS = { j_jack: "J1", u_mech: "U9" }
const EXEMPT_REFS = ["J1", "U9"]
const EXEMPT_CONTEXT: ModelBoardContext = {
  ...CONTEXT,
  pinNumbers: { connector: { T: "T", R: "R", S: "S" } },
  mechanicalPads: { [DIP8]: ["8"] },
}

function exemptNetwork() {
  return circuit()
    .connector("j_jack", { T: "SIG", R: NC, S: "GND" }, { mpn: "SJ1-3523N", footprint: JACK, electricallyInert: false })
    .ic("u_mech", { "1": "SIG", "2": NC, "3": "GND", "4": "GND", "5": "OUT", "6": NC, "7": "SIG" }, { mpn: "TLC2272ACP", footprint: DIP8 })
    .port("out", "OUT")
    .port("gnd", "GND")
    .done()
}

let exemptWritten: string | undefined
function exemptPopulated(): string {
  if (exemptWritten !== undefined) return exemptWritten
  const dir = freshTempScratch("board-model-check-")
  const board = path.join(dir, "exempt.kicad_pcb")
  writeBoardFromInstructions(EMPTY_BOARD, board, modelBoardInstructions(exemptNetwork(), EXEMPT_DESIGNATORS, EXEMPT_REFS, EXEMPT_CONTEXT))
  exemptWritten = fs.readFileSync(board, "utf8")
  return exemptWritten
}

function exemptCheck(text: string): ModelCheck {
  const dir = freshTempScratch("board-model-check-")
  const board = path.join(dir, "exempt-edited.kicad_pcb")
  fs.writeFileSync(board, text)
  return boardAgainstModel(board, exemptNetwork(), EXEMPT_DESIGNATORS, EXEMPT_REFS, EXEMPT_CONTEXT)
}

describe("R3's exemptions", () => {
  test("a mechanical pad listed in its footprint's entry is excused, and so are unnumbered pads", () => {
    expect(exemptCheck(exemptPopulated())).toEqual(EMPTY_CHECK)
  })
  test("a numbered pad no model pin reaches, unlisted, is refused before any board is read", () => {
    const unlisted = { ...EXEMPT_CONTEXT, mechanicalPads: {} }
    expect(() => modelParts(exemptNetwork(), EXEMPT_DESIGNATORS, EXEMPT_REFS, unlisted)).toThrow(/pad\(s\) 8 that no model pin reaches/)
    // A listing for another footprint does not reach this one: the entry is per footprint, not a blanket rule.
    const elsewhere = { ...EXEMPT_CONTEXT, mechanicalPads: { [BUTTON]: ["8"] } }
    expect(() => modelParts(exemptNetwork(), EXEMPT_DESIGNATORS, EXEMPT_REFS, elsewhere)).toThrow(/pad\(s\) 8 that no model pin reaches/)
  })
  test("an excused mechanical pad given a net is reported", () => {
    const text = editFootprint(exemptPopulated(), "U9", (b) =>
      editPad(b, "8", 0, (p) => p.replace(/\n\t\t\t\(uuid /, '\n\t\t\t(net "GND")\n\t\t\t(uuid ')),
    )
    expect(exemptCheck(text)).toEqual({ ...EMPTY_CHECK, exemptPadsNetted: [{ ref: "U9", pad: "8", net: "GND" }] })
  })
  test("an unnumbered pad given a net is reported", () => {
    const text = editFootprint(exemptPopulated(), "J1", (b) =>
      editPad(b, "", 0, (p) => p.replace(/\n\t\t\t\(uuid /, '\n\t\t\t(net "GND")\n\t\t\t(uuid ')),
    )
    expect(exemptCheck(text)).toEqual({ ...EMPTY_CHECK, exemptPadsNetted: [{ ref: "J1", pad: "", net: "GND" }] })
  })
})
