/**
 * THE TEXT-ANGLE CHANGE LEAVES THE CRITERIA APPROVED BEFORE IT AS THEY WERE (G345; Task 10 text-angle review m-3 and
 * m-4).
 *
 * The runner now sets a required silkscreen text angle (`setOrientations`, `tools/pcb/footprint-orientations.py`), where
 * before it only cleared KiCad's keep-upright and turned the part. Under the rules approved before the compact revision
 * (every junction at rotation 270 with text 270; the orientations block at git commit 1b50009c, copied into
 * tests/fixtures/pcb/orientation-rules-1b50009c/) the turn alone already draws the text at 270, so the new step must
 * write exactly what the old one wrote. "The old one" is the script driven with the spec the runner sent at 1b50009c:
 * `textUpright` false and no `textAngle` (orientation.ts at that commit), which is the script path the change left
 * alone.
 *
 * Held here, on a scratch copy of the committed bench board (the orientation test's pattern):
 * - each required junction's silkscreen texts: the same position (the footprint-local `(at x y ...)`) and the same angle
 *   as the old step wrote, and the same position as on the board before the turn ("about its own anchor");
 * - the whole board: equal to the old step's output once each `(uuid "...")` is masked (pcbnew writes fresh uuids on
 *   every save, so two runs of the same code differ there and nowhere else).
 *
 * And m-4: the script refuses a text angle unless keep-upright is cleared in the same spec entry.
 */
import { expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { declaredOrientations, orientationFindings, setOrientations } from "../../tools/pcb/orientation.ts"
import { writtenPoses } from "../../tools/pcb/place-anchors.ts"
import { defaultKicadPython } from "../../lib/kicad/install.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const BENCH = path.join(ROOT, "drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb")
const SCRIPT = path.join(ROOT, "tools/pcb/footprint-orientations.py")
const RULES_PATH = path.join(ROOT, "tests/fixtures/pcb/orientation-rules-1b50009c/placement-rules.json")
const REQUIRED = declaredOrientations(JSON.parse(fs.readFileSync(RULES_PATH, "utf8")), RULES_PATH)

function scratch<T>(body: (dir: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orientation-approved-"))
  try {
    return body(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/** Runs the script's write; returns its exit status and stderr. */
function scriptWrite(boardIn: string, boardOut: string, spec: unknown, dir: string): { readonly status: number | null; readonly stderr: string } {
  const specPath = path.join(dir, `spec-${path.basename(boardOut)}.json`)
  fs.writeFileSync(specPath, JSON.stringify(spec))
  const run = spawnSync(defaultKicadPython(), [SCRIPT, "write", boardIn, boardOut, specPath], { encoding: "utf8" })
  if (run.error !== undefined) throw new Error(`${SCRIPT} did not start: ${run.error.message}`)
  return { status: run.status, stderr: run.stderr }
}

/** One footprint's block of the board text, from its `(footprint` line to the line closing it, found by its Reference. */
function footprintBlock(text: string, ref: string): string {
  const lines = text.split("\n")
  const at = lines.findIndex((l) => l.includes(`(property "Reference" "${ref}"`))
  if (at < 0) throw new Error(`${ref} has no Reference property on the board`)
  let start = at
  while (start >= 0 && !lines[start]?.trimStart().startsWith("(footprint ")) start--
  if (start < 0) throw new Error(`${ref}: no (footprint line above its Reference`)
  const indent = (lines[start]?.length ?? 0) - (lines[start]?.trimStart().length ?? 0)
  let end = start + 1
  while (end < lines.length && !(lines[end]?.trim() === ")" && (lines[end]?.length ?? 0) - (lines[end]?.trimStart().length ?? 0) === indent)) end++
  if (end >= lines.length) throw new Error(`${ref}: its footprint block never closes`)
  return lines.slice(start, end + 1).join("\n")
}

/** Each silkscreen-capable text of a footprint block: its kind and string, and the `(at ...)` line that follows it. */
function textPlacements(block: string): readonly { readonly text: string; readonly at: string }[] {
  const lines = block.split("\n")
  const out: { text: string; at: string }[] = []
  lines.forEach((l, i) => {
    const head = l.trim()
    if (!head.startsWith("(property ") && !head.startsWith("(fp_text ")) return
    const at = lines[i + 1]?.trim()
    if (at === undefined || !at.startsWith("(at ")) throw new Error(`text "${head}" is not followed by its (at ...)`)
    out.push({ text: head, at })
  })
  return out
}

const positionOf = (at: string): string => at.replace(/^\(at\s+(\S+)\s+(\S+).*$/, "$1 $2")
const maskUuids = (text: string): string => text.replace(/\(uuid "[^"]*"\)/g, '(uuid "-")')

test("the fixture is the approved-at-1b50009c rule: sixteen junctions at 270 with text 270, J19 at 90 with none", () => {
  const junctions = REQUIRED.filter((o) => o.ref !== "J19")
  expect(junctions.length).toBe(16)
  for (const o of junctions) expect({ rotation: o.rotation, textAngle: o.textAngle }).toEqual({ rotation: 270, textAngle: 270 })
  expect(REQUIRED.find((o) => o.ref === "J19")).toEqual({ ref: "J19", rotation: 90 })
})

test("on the approved-at-1b50009c rules the runner's orientation step writes each junction's text where and at the angle the old step did", () => {
  scratch((dir) => {
    const original = fs.readFileSync(BENCH, "utf8")
    const poses = writtenPoses(original, BENCH)
    const unlocked = REQUIRED.filter((o) => poses.find((p) => p.ref === o.ref)?.locked === false)
    // every junction is unlocked on the committed board, so each one is turned by both steps
    expect(unlocked.map((o) => o.ref).sort()).toEqual(REQUIRED.filter((o) => o.ref !== "J19").map((o) => o.ref).sort())

    const now = path.join(dir, "now.kicad_pcb")
    fs.copyFileSync(BENCH, now)
    setOrientations(now, REQUIRED)
    expect(orientationFindings(now, REQUIRED)).toEqual([])

    const old = path.join(dir, "old.kicad_pcb")
    const oldSpec = unlocked.map((o) => ({ ref: o.ref, rotation: o.rotation, textUpright: false }))
    const run = scriptWrite(BENCH, old, oldSpec, dir)
    // pcbnew prints a wxApp assertion on stderr on a clean run, so the exit status is the test; stderr rides along to name a failure
    expect({ status: run.status, stderr: run.status === 0 ? "" : run.stderr }).toEqual({ status: 0, stderr: "" })

    const nowText = fs.readFileSync(now, "utf8")
    const oldText = fs.readFileSync(old, "utf8")
    for (const o of unlocked) {
      const nowTexts = textPlacements(footprintBlock(nowText, o.ref))
      const oldTexts = textPlacements(footprintBlock(oldText, o.ref))
      const before = textPlacements(footprintBlock(original, o.ref))
      expect(nowTexts.length).toBeGreaterThan(0)
      expect({ ref: o.ref, texts: nowTexts }).toEqual({ ref: o.ref, texts: oldTexts })
      // pcbnew may write a footprint's texts in another order on save, so each text is matched to itself by its head line
      const positions = (ts: readonly { readonly text: string; readonly at: string }[]): readonly string[] => ts.map((t) => `${t.text} @ ${positionOf(t.at)}`).sort()
      expect({ ref: o.ref, positions: positions(nowTexts) }).toEqual({ ref: o.ref, positions: positions(before) })
    }
    expect(maskUuids(nowText)).toBe(maskUuids(oldText))
  })
}, 120_000)

test("the script refuses a text angle unless keep-upright is cleared in the same entry, and writes nothing", () => {
  scratch((dir) => {
    for (const textUpright of [null, true]) {
      const out = path.join(dir, `refused-${String(textUpright)}.kicad_pcb`)
      const run = scriptWrite(BENCH, out, [{ ref: "J27", rotation: 0, textUpright, textAngle: 270 }], dir)
      expect(run.status).not.toBe(0)
      expect(run.stderr).toMatch(/J27: textAngle 270 asked with textUpright (null|true); a text angle is set only with keep-upright cleared/)
      expect(fs.existsSync(out)).toBe(false)
    }
  })
}, 60_000)
