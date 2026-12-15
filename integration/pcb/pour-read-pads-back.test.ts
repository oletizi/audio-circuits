/**
 * BACK-SIDE PADS ARE PLACED WHERE KICAD PUTS THEM (h7 Seed bench board plan, Task 10 fix round 4, ruling R28).
 *
 * A fixture board is copied to scratch (tests/fixtures/pcb/back-side-pads/board.kicad_pcb: KiCad 10's empty board with
 * the five footprints below copied from the h7 Seed bench board at 79604731, by make.py beside it; the bench board itself
 * no longer carries them since the owner's G343 took its codec path off it). KiCad itself (pcbnew, through the runner's own `setOrientations`
 * and `setSides`) turns and flips five asymmetric surface-mount footprints - a TSSOP-28, an SSOP-8, two SOT-23 variants
 * and a SOT-23-5 - onto B.Cu at four different rotations. Every pad `readPads` reads from the saved file is then held to
 * KiCad's own absolute position, orientation and size for that pad (`tools/pcb/pad-positions.py`). Nothing here states
 * a flip transform: the reference is KiCad's.
 */
import { afterAll, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { setOrientations } from "../../tools/pcb/orientation.ts"
import { setSides } from "../../tools/pcb/place-anchors.ts"
import { readPads } from "../../tools/pcb/pour-read-pads.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const SCRIPT = path.resolve(import.meta.dir, "../../tools/pcb/pad-positions.py")
const FIXTURE = path.resolve(import.meta.dir, "../../tests/fixtures/pcb/back-side-pads/board.kicad_pcb")
const TURNS = [{ ref: "U8", rotation: 90 }, { ref: "U12", rotation: 180 }, { ref: "U11", rotation: 270 }, { ref: "Q2", rotation: 0 }, { ref: "U13", rotation: 90 }]

interface KicadPad { readonly ref: string; readonly number: string; readonly side: string; readonly fpRotation: number; readonly x: number; readonly y: number; readonly angle: number; readonly w: number; readonly h: number }

function kicadPads(board: string): readonly KicadPad[] {
  const run = spawnSync(defaultKicadPython(), [SCRIPT, board], { encoding: "utf8", maxBuffer: 1 << 28 })
  if (run.status !== 0) throw new Error(`pad-positions.py exited ${String(run.status)}: ${run.stderr}`)
  const raw: unknown = JSON.parse(run.stdout)
  const pads = typeof raw === "object" && raw !== null ? Reflect.get(raw, "pads") : undefined
  if (!Array.isArray(pads)) throw new Error("pad-positions.py printed no pads")
  return pads.map((p: unknown): KicadPad => {
    const get = (k: string): unknown => (typeof p === "object" && p !== null ? Reflect.get(p, k) : undefined)
    const n = (k: string): number => {
      const v = get(k)
      if (typeof v !== "number") throw new Error(`pad-positions.py: ${k} is not a number`)
      return v
    }
    return { ref: String(get("ref")), number: String(get("number")), side: String(get("side")), fpRotation: n("fpRotation"), x: n("x"), y: n("y"), angle: n("angle"), w: n("w"), h: n("h") }
  })
}

const mod360 = (a: number): number => ((Math.round(a * 1e6) / 1e6) % 360 + 360) % 360

test("every pad of a footprint KiCad flipped to B.Cu and turned is read at KiCad's own position, angle and size", () => {
  const dir = freshTempScratch("pour-read-pads-back-")
  const board = path.join(dir, "board.kicad_pcb")
  fs.copyFileSync(FIXTURE, board)
  setOrientations(board, TURNS)
  setSides(board, TURNS.map((t) => ({ ref: t.ref, side: "bottom" as const })))

  const refs = new Set(TURNS.map((t) => t.ref))
  const kicad = kicadPads(board).filter((p) => refs.has(p.ref))
  expect(kicad.every((p) => p.side === "B")).toBe(true)
  // Four distinct back-side rotations, so a transform that only holds at 0 cannot pass.
  expect(new Set(kicad.map((p) => mod360(p.fpRotation))).size).toBe(4)

  const read = readPads(parseSexpr(fs.readFileSync(board, "utf8")), board, ["F.Cu", "B.Cu"], (ref) => refs.has(ref))
  expect(read.length).toBe(kicad.length)
  expect(read.length).toBeGreaterThan(40)
  for (const pad of read) {
    const matches = kicad.filter((k) => k.ref === pad.ref && k.number === pad.number && Math.hypot(k.x - pad.outline.centre[0], k.y - pad.outline.centre[1]) < 1e-6)
    expect({ pad: `${pad.ref}-${pad.number}`, found: matches.length >= 1 }).toEqual({ pad: `${pad.ref}-${pad.number}`, found: true })
    const k = matches[0]
    if (k === undefined) continue
    expect({ pad: `${pad.ref}-${pad.number}`, angle: mod360(pad.outline.degrees) }).toEqual({ pad: `${pad.ref}-${pad.number}`, angle: mod360(k.angle) })
    expect(pad.outline.hx * 2).toBeCloseTo(k.w, 6)
    expect(pad.outline.hy * 2).toBeCloseTo(k.h, 6)
    expect(pad.layers.some((l) => l === "B.Cu")).toBe(true)
  }
}, 120_000)
