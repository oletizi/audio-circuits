/**
 * THE DECOUPLING BINDING ON THE STACK MODULE BOARDS, checked the way it can fail (plan 4 Task 5, criteria review rounds
 * 3 and 4). The engine's decap rule (groups.decap_tethers) passes a cap within 10.0 of ANY part of four or more
 * non-collinear pads on its rail, and the bus header J38 / J39 is such a part on VA_PROTO, VREF_A and V_MIDI. So the
 * binding of each cap to its own IC is made with zones (drafted/h7-seed-stack/layout-criteria/placement-rules.json
 * proximity.decoupling.binding): every zone holding a bound cap on a rail a header part carries lies past that part's
 * binding line, 11.75 beyond its outermost pad centres (round 8, G361: from J38 east of x 17.56 or south of y 48.04; from
 * J39 west of x 42.32).
 *
 * For each affected cap, on a scratch copy of its committed board, the committed intent is graded (tools/pcb/grade-cli.ts,
 * which resolves first) with the cap and its own IC moved:
 * - BY THE HEADER, north of its zone, where the engine tethers it to J38 or J39: decap_distance is silent on it and
 *   zone_containment reports it (round 3's construction);
 * - AT THE ZONE'S MOST HEADER-WARD LEGAL POSITION, its courtyard reaching the zone tolerance (0.5) past the zone's edge
 *   toward the header (its west edge beside J38, its east edge beside J39, its north edge where the zone lies south of
 *   the line), read from the resolved intent, with its own IC far off in the zone: zone_containment is silent and
 *   decap_distance names it, which holds only if the zone edge keeps it more than 10.0 from the header (round 4, finding
 *   2: a cap set only outside its zone cannot tell a zone edge moved north);
 * - BESIDE ITS OWN IC inside its zone: neither rule names it.
 * NEGATIVE CONTROL: with audio in's level_stage north edge moved from y 56 to 40, north of J38's binding line (y 48.04),
 * in a copy of the intent, the boundary case's cap tethers to J38 and decap_distance is silent, so the boundary assertion
 * fails there (round 11: level_stage is the south zone under G362's reading (b), bound by its north edge).
 * And with io's midi_out east edge moved from J39's binding line (x 42.32) to x 47, C85's boundary case tethers to J39
 * and decap_distance is silent (round 9, N1).
 * THE HEADER IS THE BOARD'S: the engine tethers to the J38 / J39 footprints on the board, so this test means what it says
 * only on boards carrying the 2 x 14 / 2 x 32 parts at the anchors' poses (the page redraws, G360).
 * The parked parts make every grade fail on other parts; only lines naming the moved cap are read.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardBasename, druPath, RULES_PATH } from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import type { LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"

const REPO = path.resolve(import.meta.dir, "../..")

type At = readonly [number, number]

interface Case {
  readonly board: LaidOutBoard
  readonly cap: string
  readonly block: string
  /** The cap's own IC, set inside its zone (KiCad origin, rotation 0). */
  readonly ic: string
  readonly icNear: At
  /** The same IC far off in its zone, more than 10.0 from the boundary position. */
  readonly icFar: At
  /** Within 10.0 of the header part's engine box (its pad centres grown 0.5), outside its zone. */
  readonly byHeader: At
  /** Beside its own IC at icNear, inside its zone. */
  readonly beside: At
  /** The zone edge the boundary position reaches past, and the other coordinate of that position. */
  readonly edge: Edge
  readonly along: number
}

type Edge = "north" | "west" | "east"


// Round 8 (G361), moved in round 11 (G362, G363) for the audio boards' reading-(b) zones and I/O's 65 x 100: positions on
// the per-board outlines, inside the zones of the committed intents. Each origin is KiCad's
// (pin 1) at rotation 0; the courtyards about it (U2 x -2.71 to 7.79, y -19.71 to 1.25; C5 x -2.5 to 6.0, y -4.25 to
// 4.25; the DIP-8s x -1.06 to 8.67, y -1.52 to 9.14, U18 to 16.77, U19 to 6.6; the 2.5 mm discs x -1.5 to 4.0, y -1.5
// to 1.5) were read from the parked boards, and every courtyard of icNear, icFar and beside lies in its zone.
const CASES: readonly Case[] = [
  { board: "power", cap: "C5", block: "supply", ic: "U2", icNear: [10.0, 95.0], icFar: [50.0, 95.0], byHeader: [10.0, 30.0], beside: [20.0, 92.0], edge: "north", along: 30.0 },
  { board: "power", cap: "C7", block: "vmid", ic: "U3", icNear: [20.0, 30.0], icFar: [20.0, 50.0], byHeader: [10.0, 25.0], beside: [20.0, 25.0], edge: "west", along: 22.0 },
  { board: "audio_in", cap: "C21", block: "level_stage", ic: "U5", icNear: [25.0, 65.0], icFar: [25.0, 85.0], byHeader: [10.0, 25.0], beside: [20.0, 60.0], edge: "north", along: 3.0 },
  { board: "audio_out", cap: "C31", block: "level_stage", ic: "U6", icNear: [25.0, 20.0], icFar: [33.0, 45.0], byHeader: [10.0, 25.0], beside: [20.0, 15.0], edge: "west", along: 25.0 },
  { board: "io", cap: "C85", block: "midi_out", ic: "U18", icNear: [25.0, 65.0], icFar: [22.0, 80.0], byHeader: [47.0, 75.0], beside: [36.0, 65.0], edge: "east", along: 60.0 },
]

const boardDir = (board: LaidOutBoard): string => path.dirname(druPath(board))
const pcbOf = (board: LaidOutBoard): string => path.join(boardDir(board), `${boardBasename(board)}.kicad_pcb`)
const intentOf = (board: LaidOutBoard): string => path.join(boardDir(board), "floorplan-intent.json")

/** The block's resolved zone [x0, y0, x1, y1], from `intentPath` resolved against the committed board. */
function zoneOf(board: LaidOutBoard, intentPath: string, block: string): readonly [number, number, number, number] {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-zone-"))
  try {
    const resolved: unknown = JSON.parse(fs.readFileSync(resolveToFile(pcbOf(board), intentPath, path.join(tmp, "r.json"), RULES_PATH), "utf8"))
    const blocks = typeof resolved === "object" && resolved !== null && "blocks" in resolved && Array.isArray(resolved.blocks) ? resolved.blocks : []
    for (const b of blocks) {
      if (typeof b !== "object" || b === null || !("name" in b) || b.name !== block || !("zone" in b) || !Array.isArray(b.zone)) continue
      const z: unknown[] = b.zone
      const [x0, y0, x1, y1] = z
      if (typeof x0 === "number" && typeof y0 === "number" && typeof x1 === "number" && typeof y1 === "number") return [x0, y0, x1, y1]
    }
    throw new Error(`${intentPath}: no zone for block ${block}`)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

/**
 * The cap's origin that puts its courtyard's edge 0.49 past the zone's `c.edge` (inside the 0.5 tolerance), at `c.along`
 * on the other axis. The cap is parked at rotation 0 and is moved at rotation 0, so its origin-to-courtyard offset is
 * read from the parked board.
 */
function boundaryAt(c: Case, intentPath: string): At {
  const text = fs.readFileSync(pcbOf(c.board), "utf8")
  const box = placedCourtyards(text, pcbOf(c.board)).find((p) => p.ref === c.cap)?.box
  const i = text.indexOf(`"Reference" "${c.cap}"`)
  const at = /\n\t\t\(at ([-\d.]+) ([-\d.]+)( [-\d.]+)?\)/.exec(text.slice(text.lastIndexOf("(footprint ", i), i))
  if (box === undefined || at === null) throw new Error(`${c.board}: no parked ${c.cap}`)
  if (at[3] !== undefined && Number(at[3]) !== 0) throw new Error(`${c.board}: ${c.cap} is parked at rotation ${at[3]}, not 0`)
  const [ox, oy] = [Number(at[1]), Number(at[2])]
  const z = zoneOf(c.board, intentPath, c.block)
  if (c.edge === "north") return [c.along, z[1] - 0.49 + (oy - box.y0)]
  if (c.edge === "west") return [z[0] - 0.49 + (ox - box.x0), c.along]
  return [z[2] + 0.49 - (box.x1 - ox), c.along]
}

/** The grade's [ERROR] lines naming the cap, with the cap and its IC moved on a scratch copy of the committed board. */
function gradeLines(c: Case, cap: At, ic: At, intentPath: string = intentOf(c.board)): readonly string[] {
  const base = boardBasename(c.board)
  const src = boardDir(c.board)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-"))
  try {
    for (const f of [`${base}.kicad_pcb`, `${base}.kicad_pro`, `${base}.kicad_dru`]) fs.copyFileSync(path.join(src, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(src, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(src))
    const pcb = path.join(dir, `${base}.kicad_pcb`)
    const script = path.join(dir, "move.py")
    fs.writeFileSync(script, [
      "import sys, pcbnew",
      "b = pcbnew.LoadBoard(sys.argv[1])",
      "f = {p.GetReference(): p for p in b.GetFootprints()}",
      "for ref, x, y in ((sys.argv[2], sys.argv[3], sys.argv[4]), (sys.argv[5], sys.argv[6], sys.argv[7])):",
      "    f[ref].SetOrientationDegrees(0)",
      "    f[ref].SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(float(x)), pcbnew.FromMM(float(y))))",
      "b.Save(sys.argv[1])",
      "",
    ].join("\n"))
    const move = spawnSync(defaultKicadPython(), ["-I", script, pcb, c.ic, String(ic[0]), String(ic[1]), c.cap, String(cap[0]), String(cap[1])], { encoding: "utf8" })
    if (move.status !== 0) throw new Error(`moving ${c.ic} and ${c.cap} failed: ${move.stderr}`)
    const grade = spawnSync(process.execPath, [path.join(REPO, "tools/pcb/grade-cli.ts"), pcb, intentPath, RULES_PATH, path.join(dir, "build")], { encoding: "utf8", cwd: REPO })
    const out = `${grade.stdout}\n${grade.stderr}`
    // 4 is "graded, error-severity violations found"; anything else is a grade that did not run, never a pass
    if (grade.status !== 4) throw new Error(`grade-cli exited ${grade.status} on ${c.board}, not 4:\n${out}`)
    if (!out.includes("JSON_SUMMARY:")) throw new Error(`grade-cli printed no JSON_SUMMARY on ${c.board}:\n${out}`)
    const named = new RegExp(`\\] (zone_containment|decap_distance): ${c.cap} `)
    return out.split("\n").filter((l) => l.includes("[ERROR]") && named.test(l)).map((l) => l.trim())
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const rule = (lines: readonly string[], name: string): readonly string[] => lines.filter((l) => l.includes(`] ${name}: `))

describe("a bound decoupling cap is reported by the header and at its zone's edge; beside its own IC, it is not", () => {
  for (const c of CASES) {
    test(`${c.board} ${c.cap} (its IC ${c.ic}, block ${c.block})`, () => {
      const byHeader = gradeLines(c, c.byHeader, c.icNear)
      expect(rule(byHeader, "zone_containment").length).toBe(1)
      // the engine's tether takes the header there, so the decap rule alone would have passed it
      expect(rule(byHeader, "decap_distance")).toEqual([])

      const edge = gradeLines(c, boundaryAt(c, intentOf(c.board)), c.icFar)
      expect(rule(edge, "zone_containment")).toEqual([])
      expect(rule(edge, "decap_distance").length).toBe(1)

      expect(gradeLines(c, c.beside, c.icNear)).toEqual([])
    }, 180_000)
  }
})

/**
 * G375: C86 and U19 share midi_in_opto, at most 17.14 deep, so the zone's-edge case above cannot be built for C86 (no
 * position in the zone is more than 10.0 from the other end). Instead the same three positions test G375's bound: by J39
 * the zone reports C86 and the decap rule is silent (the tether takes J39); at the extremes, C86 0.49 past the zone's
 * north edge and U19 0.49 past its south edge, NEITHER rule names it (the engine measures at most H - 7.60, 9.54 here);
 * beside U19, nothing. NEGATIVE CONTROL: with the zone stretched to 18.08 deep (y1 68.5), the same extremes put C86 10.48
 * from U19's box and decap_distance names it.
 */
describe("G375: C86 cannot be more than 10.0 from U19 anywhere in midi_in_opto", () => {
  const c: Case = { board: "io", cap: "C86", block: "midi_in_opto", ic: "U19", icNear: [1.6, 52.5], icFar: [1.6, 0], byHeader: [47.0, 75.0], beside: [3.0, 62.0], edge: "north", along: 3.0 }
  // U19's courtyard is y -1.52 to 6.6 about its origin (the parked board), so its south edge 0.49 past the zone's y1:
  const farSouth = (intentPath: string): At => [1.6, zoneOf("io", intentPath, "midi_in_opto")[3] + 0.49 - 6.6]

  test("by J39, at the zone's two extremes, and beside U19", () => {
    expect(zoneOf("io", intentOf("io"), "midi_in_opto")).toEqual([0, 50.42, 10, 67.56])
    const byHeader = gradeLines(c, c.byHeader, c.icNear)
    expect(rule(byHeader, "zone_containment").length).toBe(1)
    expect(rule(byHeader, "decap_distance")).toEqual([])
    expect(gradeLines(c, boundaryAt(c, intentOf("io")), farSouth(intentOf("io")))).toEqual([])
    expect(gradeLines(c, c.beside, c.icNear)).toEqual([])
  }, 180_000)

  test("NEGATIVE CONTROL: midi_in_opto stretched to y1 68.5, the extremes put C86 beyond 10.0 and decap_distance names it", () => {
    const text = fs.readFileSync(intentOf("io"), "utf8")
    const moved = text.replace(/("midi_in_opto": \{\s*"x0": [^,]*,\s*"y0": \{[^}]*\},\s*"x1": \{[^}]*\},\s*"y1": \{\s*"from": "north",\s*"mm": )67\.56/, "$168.5")
    expect(moved).not.toBe(text)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-g375-"))
    try {
      const intent = path.join(tmp, "floorplan-intent.json")
      fs.writeFileSync(intent, moved)
      expect(zoneOf("io", intent, "midi_in_opto")[3]).toBe(68.5)
      const edge = gradeLines(c, boundaryAt(c, intent), farSouth(intent), intent)
      expect(rule(edge, "zone_containment")).toEqual([])
      expect(rule(edge, "decap_distance").length).toBe(1)
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  }, 180_000)
})

test("NEGATIVE CONTROL: level_stage's north edge moved from y 56 to 40, the boundary case's C21 tethers to J38 and decap_distance is silent", () => {
  // At y0 40 the cap's courtyard reaches 39.51 at x 1.5 to 7, its pad centroid about (4.25, 41), 4.2 from J38's engine box
  // (y to 36.79): the engine takes J38 (VA_PROTO, column 14) for its IC and passes it, with U5 far off.
  const c = CASES.find((k) => k.cap === "C21")
  if (c === undefined) throw new Error("no C21 case")
  const text = fs.readFileSync(intentOf("audio_in"), "utf8")
  const moved = text.replace(/("level_stage": \{\s*"x0": [^,]*,\s*"y0": \{\s*"from": "north",\s*"mm": )56\.0/, "$140.0")
  expect(moved).not.toBe(text)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-moved-"))
  try {
    const intent = path.join(tmp, "floorplan-intent.json")
    fs.writeFileSync(intent, moved)
    expect(zoneOf("audio_in", intent, "level_stage")[1]).toBe(40)
    const edge = gradeLines(c, boundaryAt(c, intent), c.icFar, intent)
    expect(rule(edge, "zone_containment")).toEqual([])
    expect(rule(edge, "decap_distance")).toEqual([])
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}, 180_000)

test("NEGATIVE CONTROL (round 9, N1): midi_out's east edge moved from J39's binding line x 42.32 to x 47, the boundary case's C85 tethers to J39 and decap_distance is silent", () => {
  // At x1 47 the cap's courtyard reaches 47.49, its pad centroid about 44.7, 8.8 from J39's engine box (x 53.57): the
  // engine takes J39 (V_MIDI, column 14) for its IC and passes it, with U18 far off. At 42.32 the same case is reported.
  const c = CASES.find((k) => k.cap === "C85")
  if (c === undefined) throw new Error("no C85 case")
  const text = fs.readFileSync(intentOf("io"), "utf8")
  const moved = text.replace(/("midi_out": \{\s*"x0": \{[^}]*\},\s*"y0": \{[^}]*\},\s*"x1": \{\s*"from": "west",\s*"mm": )42\.32/, "$147.0")
  expect(moved).not.toBe(text)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-moved-"))
  try {
    const intent = path.join(tmp, "floorplan-intent.json")
    fs.writeFileSync(intent, moved)
    expect(zoneOf("io", intent, "midi_out")[2]).toBe(47)
    const edge = gradeLines(c, boundaryAt(c, intent), c.icFar, intent)
    expect(rule(edge, "zone_containment")).toEqual([])
    expect(rule(edge, "decap_distance")).toEqual([])
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}, 180_000)
