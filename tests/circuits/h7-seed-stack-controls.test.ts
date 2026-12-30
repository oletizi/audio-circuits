/**
 * The h7 Seed stack's controls board, drawn (plan 2 Task 8): the board's `make check` test (`boards/h7-seed-stack-controls`,
 * kind "pcb"; make/board.mk runs tests/circuits/<board>.test.ts). The checks are the stack's shared set
 * (`./h7-seed-stack-drafted.ts`): every sheet against `RECORD.md`, every part once on its block's sheet, the root's export
 * against the board's drawing network, every bus net on the bus page and the root's bus sheet, and the board's
 * pass-through allowances.
 *
 * Neither block page is a bench page (panel is the box version's panel page less its footswitch headers, connectors is
 * laid out fresh), so there is no bench-page check; in its place, what the task drew:
 * - both fits at every control position: each position's pot and button on the panel page (Review Focus 5), with a
 *   control that a page missing one is caught;
 * - the panel page's parts are the box version's panel page's less J12-J15;
 * - every MB2011 (SW1-SW8) is `Switch:SW_SPDT` with a no-connect marker on its pin 3 (decision 11), with a control;
 * - the one-fit note: it names every position's pot and button designator, cites nothing plan-internal, and the page
 *   carries each line; with a control;
 * - the connectors page holds the nine moved jacks and sockets, one hierarchical label per port, the USB pair's labels
 *   one above the other;
 * - the three captions are the stack's (STACK_PAGE_GROUPS) and each page carries its own;
 * - no PWR_FLAG anywhere (`repair/tools/pwr-flag-homes.ts`: no power input on the board);
 * - the board's fp-lib-table names the stack's footprint library, h7_seed_stack, in place.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { h7SeedStackControls, PAGE_NOTES } from "../../circuits/h7-seed-stack/drawing/controls.ts"
import { stackPageGroups } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { CONTROL_POSITIONS, controlsPageNote } from "../../circuits/h7-seed-stack/drawing/page-notes.ts"
import { H7_SEED_STACK_LIBRARY } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"
import { hierarchicalLabels, registerStackBoardTests } from "./h7-seed-stack-drafted.ts"
import { at, mm, pinPoint, references } from "./h7-seed-stack-port-ends.ts"

const BOARD = "h7-seed-stack-controls"
registerStackBoardTests({ board: BOARD, network: h7SeedStackControls, benchPages: [] })

const dir = path.join(moduleRepoRoot(), "drafted", "h7-seed-stack", BOARD)
const panel = path.join(dir, "panel.kicad_sch")
const connectors = path.join(dir, "connectors.kicad_sch")
const boxPanel = path.join(moduleRepoRoot(), "drafted", "h7-seed-prototype", "h7-seed-prototype", "panel.kicad_sch")
const HEADERS = ["J12", "J13", "J14", "J15"]
const MOVED = ["J3", "J4", "J5", "J6", "J7", "J16", "J17", "J18", "J19"]
const SWITCHES = ["SW1", "SW2", "SW3", "SW4", "SW5", "SW6", "SW7", "SW8"]
/** KiCad writes a text's line break as a backslash and an "n"; built in code, never typed as an escape. */
const LINE_BREAK = String.fromCharCode(92) + "n"

function designator(id: string): string {
  const d = STACK_DESIGNATORS[id]
  if (d === undefined) throw new Error(`no stack designator for ${id}`)
  return d
}

/** Each control position's pot and button designators, from the model's ids. */
const FITS = CONTROL_POSITIONS.map((n) => ({ n, pot: designator(`panel_rv_pos${n}`), button: designator(`panel_sw_btn${n}`) }))

/** The positions whose pot or button is not among `refs`. */
function missingFits(refs: readonly string[]): string[] {
  return FITS.flatMap((f) => [f.pot, f.button].filter((r) => !refs.includes(r)).map((r) => `POS${f.n}: ${r}`))
}

/** The text of every top-level note on a page, its lines joined with single spaces. */
function noteText(text: string): string {
  return [...text.matchAll(/^\t\(text "([^"]*)"/gm)].map((m) => {
    const body = m[1]
    if (body === undefined) throw new Error(`a (text ...) at offset ${m.index} matched with no quoted body; the note reader cannot read it`)
    return body.split(LINE_BREAK).join(" ")
  }).join(" ")
}

/** The positions whose pot or button designator a note's lines do not name, each as its own word. */
function unnamedFits(lines: readonly string[]): string[] {
  const named = (ref: string): boolean => lines.some((l) => new RegExp(`\\b${ref}\\b`).test(l))
  return FITS.flatMap((f) => [f.pot, f.button].filter((r) => !named(r)).map((r) => `POS${f.n}: ${r}`))
}

/** The no-connect markers on a sheet, each as "x,y" in mm. */
function noConnects(text: string): string[] {
  return children(parseSexpr(text), "no_connect").map((n) => at(n).join(","))
}

/** The switches whose pin 3 carries no no-connect marker on the panel page. */
function switchesWithoutRestMarker(text: string): string[] {
  const marks = new Set(noConnects(text))
  return SWITCHES.filter((sw) => {
    const [x, y] = pinPoint(dir, "panel", sw, "3")
    return !marks.has(`${mm(x)},${mm(y)}`)
  })
}

test("h7-seed-stack-controls: the panel page draws both fits at every control position", () => {
  expect(FITS.length).toBe(6)
  expect(missingFits(references(panel))).toEqual([])
})

test("h7-seed-stack-controls: a panel page missing a position's button is caught - the control for the check above", () => {
  const refs = references(panel).filter((r) => r !== "SW4")
  expect(missingFits(refs)).toEqual(["POS4: SW4"])
})

test("h7-seed-stack-controls: the panel page holds the box version's panel page's parts less J12-J15, and no flag", () => {
  const boxRefs = references(boxPanel)
  for (const j of HEADERS) expect(boxRefs).toContain(j)
  expect(references(panel).filter((r) => r.startsWith("#"))).toEqual([])
  expect(references(panel).sort()).toEqual(boxRefs.filter((r) => !HEADERS.includes(r)).sort())
})

test("h7-seed-stack-controls: every MB2011 is drawn as Switch:SW_SPDT, its pin 3 with a no-connect marker", () => {
  const text = fs.readFileSync(panel, "utf8")
  const spdt = children(parseSexpr(text), "symbol").filter((s) => s.nodes.some((n) => n.name === "lib_id" && n.atoms[0] === "Switch:SW_SPDT"))
  expect(spdt.length).toBe(SWITCHES.length)
  expect(text).not.toContain('(lib_id "Switch:SW_Push")')
  expect(switchesWithoutRestMarker(text)).toEqual([])
})

test("h7-seed-stack-controls: a switch whose pin 3 marker is gone is caught - the control for the check above", () => {
  const text = fs.readFileSync(panel, "utf8")
  const [x, y] = pinPoint(dir, "panel", "SW7", "3")
  const marker = new RegExp(`\\t\\(no_connect \\(at ${mm(x)} ${mm(y)}\\) \\(uuid "[^"]*"\\)\\)\\n`)
  expect(text).toMatch(marker)
  expect(switchesWithoutRestMarker(text.replace(marker, ""))).toEqual(["SW7"])
})

test("h7-seed-stack-controls: the one-fit note names every position's pot and button, and cites nothing plan-internal", () => {
  const note = PAGE_NOTES["panel"]
  if (note === undefined) throw new Error("the controls board's PAGE_NOTES has no panel entry")
  expect(Object.keys(PAGE_NOTES)).toEqual(["panel"])
  expect(note[0]).toBe("Each control position is fitted per effect with a pot or a button: exactly one fit is placed per position.")
  expect(unnamedFits(note)).toEqual([])
  for (const f of FITS) {
    expect(note).toContain(`- POS${f.n}: pot fit ${f.pot}; button fit ${f.button} with its pull-up ${designator(`panel_r_pu${f.n}`)}; ` +
      `always fitted ${designator(`panel_r_btn${f.n}`)}, ${designator(`panel_r_pos${f.n}`)}, ${designator(`panel_c_pos${f.n}`)}.`)
  }
  for (const line of note) expect(line).not.toMatch(/\bplan\b|\bdecision\b/)
})

test("h7-seed-stack-controls: a note missing a position's line is caught - the control for the check above", () => {
  const note = controlsPageNote(STACK_DESIGNATORS).filter((l) => !l.startsWith("- POS3:"))
  expect(unnamedFits(note)).toEqual(["POS3: RV7", "POS3: SW3"])
  expect(() => controlsPageNote({})).toThrow("has no designator")
})

test("h7-seed-stack-controls: the panel page carries each line of the one-fit note", () => {
  const note = PAGE_NOTES["panel"]
  if (note === undefined) throw new Error("the controls board's PAGE_NOTES has no panel entry")
  const text = noteText(fs.readFileSync(panel, "utf8"))
  for (const line of note) expect(text).toContain(line)
})

test("h7-seed-stack-controls: the connectors page holds the nine moved jacks and sockets, one hierarchical label per port", () => {
  expect(references(connectors).sort()).toEqual([...MOVED].sort())
  const block = h7SeedStackControls().blocks.find((b) => b.prefix === "connectors")
  if (block === undefined) throw new Error("the controls board's network has no connectors block")
  expect(hierarchicalLabels(connectors)).toEqual(Object.keys(block.ports).sort())
  const labels = children(parseSexpr(fs.readFileSync(connectors, "utf8")), "hierarchical_label")
  expect(labels.length).toBe(Object.keys(block.ports).length)
})

test("h7-seed-stack-controls: the USB pair's labels stand one above the other, 100 mil apart, on one column", () => {
  const labels = children(parseSexpr(fs.readFileSync(connectors, "utf8")), "hierarchical_label")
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

test("h7-seed-stack-controls: each page carries the stack's caption for its block", () => {
  const captions = stackPageGroups(h7SeedStackControls())
  expect(captions).toEqual({ panel: "Control positions, footswitches and LEDs", connectors: "Panel jacks and sockets", bus: "Stack bus header" })
  for (const [block, caption] of Object.entries(captions)) {
    expect(fs.readFileSync(path.join(dir, `${block}.kicad_sch`), "utf8")).toContain(`(text "${caption}"`)
  }
})

test("h7-seed-stack-controls: no page and not the root carries a PWR_FLAG", () => {
  for (const sheet of ["panel", "connectors", "bus", BOARD]) {
    expect(fs.readFileSync(path.join(dir, `${sheet}.kicad_sch`), "utf8")).not.toContain("power:PWR_FLAG")
  }
})

test("h7-seed-stack-controls: the fp-lib-table names h7_seed_stack, in place, and nothing else", () => {
  const table = parseSexpr(fs.readFileSync(path.join(dir, "fp-lib-table"), "utf8"))
  const libs = children(table, "lib").map((lib) => {
    const field = (name: string): string => {
      const value = lib.nodes.find((n) => n.name === name)?.atoms[0]
      if (value === undefined) throw new Error(`an fp-lib-table lib has no ${name}`)
      return value
    }
    return { name: field("name"), uri: field("uri") }
  })
  expect(libs.map((l) => l.name)).toEqual(["h7_seed_stack"])
  const [lib] = libs
  if (lib === undefined) throw new Error("the fp-lib-table names no library")
  expect(lib.uri.startsWith("${KIPRJMOD}/")).toBe(true)
  expect(path.resolve(dir, lib.uri.slice("${KIPRJMOD}/".length))).toBe(path.resolve(H7_SEED_STACK_LIBRARY))
  const used = [...fs.readFileSync(connectors, "utf8").matchAll(/\(property "Footprint" "h7_seed_stack:([^"]+)"/g)]
  expect(used.length).toBeGreaterThan(0)
})
