/**
 * A SIZE-SEARCH CANDIDATE IS ONE COHERENT INPUT BUNDLE (h7 Seed bench board plan, Task 10, step 1).
 *
 * A scratch copy of the h7 Seed bench board directory (`./bench-board-copy.ts`) is staged at two distinct sizes
 * (`stageCandidate`; nothing is written in the committed directory), and the runner's own pre-engine
 * half (`preflightLayout`) runs on each: approval verification, staging, outline and anchor writing, locks, volumes,
 * the input set. The tests assert all of them describe the same candidate. The placement engine is not run here (a
 * pinned-engine run on the prototype board ran for more than 80 minutes; the brief, "Why the engine is not in bun
 * test"): Step 2 runs it, detached.
 *
 * Controller resolution R-b: every staged candidate copies the `.kicad_dru` with the other criteria, and KiCad's DRC in
 * the run reads the staged copy - proved by a marker rule added to the candidate directory's copy appearing in a DRC
 * run on a board the runner's own `stageBoard` staged from that candidate.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { candidateInputs } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import type { Rotation } from "../../circuits/h7-seed-bench/layout/pose.ts"
import { checkBenchSocketPair } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { APPROVAL_FILE, verifyApproval } from "../../tools/pcb/approval-record.ts"
import { readBoardBodies, type BoardBody } from "../../tools/pcb/board-bodies.ts"
import { boardPath, loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { boardGeometry } from "../../tools/pcb/board-geometry.ts"
import { stageCandidate } from "../../tools/pcb/candidate.ts"
import { canonicalJson, sha256Text } from "../../tools/pcb/input-set.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { RULE_AREA_PREFIX } from "../../tools/pcb/place-keepouts.ts"
import { preflightLayout, type LayoutPreflight } from "../../tools/pcb/run-layout.ts"
import { stageBoard } from "../../tools/pcb/run-stage.ts"
import { candidateIdentity } from "../../tools/pcb/size-search.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { BENCH, copyBenchBoard } from "../../tests/pcb/bench-board-copy.ts"
const SIZES = [{ width: 150, height: 108 }, { width: 165, height: 108 }] as const
const CRITERIA = ["floorplan-intent.json", "placement-rules.json", "placement-policy.json", "route-fab-floor.txt", "h7-seed-bench.kicad_dru"] as const

interface Staged {
  readonly width: number
  readonly height: number
  readonly config: PcbBoardConfig
  readonly pre: LayoutPreflight
}

let scratch = ""
const staged: Staged[] = []

beforeAll(async () => {
  scratch = freshTempScratch("size-search-integration-")
  const board = loadPcbBoardConfig(copyBenchBoard(path.join(scratch, "board")))
  for (const size of SIZES) {
    const config = await stageCandidate(board, size.width, size.height, path.join(scratch, `${size.width}x${size.height}`))
    staged.push({ ...size, config, pre: await preflightLayout(config, 1) })
  }
}, 300_000)

afterAll(cleanUpTempScratch)

function at(i: number): Staged {
  const s = staged[i]
  if (s === undefined) throw new Error(`size ${i} was not staged`)
  return s
}

const rotation = (r: number): Rotation => {
  if (r === 0 || r === 90 || r === 180 || r === 270) return r
  throw new Error(`rotation ${r} is not a quarter turn`)
}

function body(bodies: readonly BoardBody[], ref: string): BoardBody {
  const b = bodies.find((x) => x.ref === ref)
  if (b === undefined) throw new Error(`${ref} is not on the board`)
  return b
}

function edgeCuts(board: string): readonly { readonly x: number; readonly y: number }[] {
  const tree = parseSexpr(fs.readFileSync(board, "utf8"))
  const polys = children(tree, "gr_poly").filter((g) => child(g, "layer")?.atoms[0] === "Edge.Cuts")
  expect(polys.length).toBe(1)
  const pts = children(polys[0] ?? tree, "pts").flatMap((p) => children(p, "xy")).map((xy) => ({ x: Number(xy.atoms[0]), y: Number(xy.atoms[1]) }))
  const first = pts[0]
  if (first === undefined) throw new Error(`${board}: an Edge.Cuts polygon with no points`)
  return [...pts, first]
}

describe("a staged candidate at two sizes", () => {
  test("the staged board's Edge.Cuts, mounting holes and locked J1/J2 are that size's", () => {
    for (const i of [0, 1]) {
      const s = at(i)
      const g = candidateInputs(s.width, s.height).geometry
      for (const board of [boardPath(s.config), s.pre.seedInput]) {
        expect(edgeCuts(board)).toEqual([...g.outline])
        const bodies = readBoardBodies(board)
        const holes = bodies.filter((b) => b.boardOnly).map((b) => ({ ref: b.ref, x: b.x, y: b.y })).sort((p, q) => p.ref.localeCompare(q.ref))
        expect(holes).toEqual(g.boardOnlyFootprints.map((m) => ({ ref: m.ref, x: m.x, y: m.y })))
        for (const a of g.anchors) {
          const b = body(bodies, a.ref)
          expect({ ref: b.ref, locked: b.locked, side: b.side, rotation: b.rotation }).toEqual({ ref: a.ref, locked: true, side: a.side, rotation: a.rotation })
          expect(Math.abs(b.x - a.x)).toBeLessThan(1e-6)
          expect(Math.abs(b.y - a.y)).toBeLessThan(1e-6)
        }
        const pose = (ref: string) => {
          const b = body(bodies, ref)
          return { x: b.x, y: b.y, rotation: rotation(b.rotation), side: b.side }
        }
        expect(() => checkBenchSocketPair({ J1: pose("J1"), J2: pose("J2") }, `${board} at ${s.width} x ${s.height}`)).not.toThrow()
        // The washer keep-outs are this size's, and none of another size's is left behind.
        const zones = children(parseSexpr(fs.readFileSync(board, "utf8")), "zone").filter((z) => (child(z, "name")?.atoms[0] ?? "").startsWith(RULE_AREA_PREFIX))
        expect(zones.length).toBeGreaterThan(0)
        for (const z of zones) {
          const name = child(z, "name")?.atoms[0] ?? ""
          const k = g.keepouts.find((x) => name.startsWith(`${RULE_AREA_PREFIX}${x.name}`))
          if (k === undefined) throw new Error(`${board}: rule area "${name}" is no keep-out of ${s.width} x ${s.height}`)
          const first = children(z, "polygon").flatMap((p) => children(p, "pts")).flatMap((p) => children(p, "xy"))[0]
          expect({ name, x: Number(first?.atoms[0]), y: Number(first?.atoms[1]) }).toEqual({ name, x: k.polygon[0]?.x ?? NaN, y: k.polygon[0]?.y ?? NaN })
        }
        expect(new Set(zones.map((z) => (child(z, "name")?.atoms[0] ?? "").replace(/ \((copper|footprints)\)$/, ""))).size).toBe(g.keepouts.length)
      }
    }
    // The two sizes put the Seed's sockets in different places: the pose is the outline's.
    const j1 = (i: number) => candidateInputs(at(i).width, at(i).height).geometry.anchors.find((a) => a.ref === "J1")
    expect(j1(0)?.x).not.toBe(j1(1)?.x)
  }, 120_000)

  test("the input set's anchors, keep-outs, volumes and bench-frame roles hash that size's candidate inputs, and the two sizes' identities differ", () => {
    for (const i of [0, 1]) {
      const s = at(i)
      const raw = candidateInputs(s.width, s.height)
      const g = boardGeometry(raw.geometry, "candidateInputs.geometry")
      const data = layoutData(raw.layoutData, "candidateInputs.layoutData")
      if (!("bench" in data)) throw new Error("the bench board's candidate layout data carries no bench frame")
      const sha = (role: string): string => {
        const entry = s.pre.inputs.roles[role]
        if (entry === undefined || entry.status !== "present") throw new Error(`role ${role} is not present in the staged input set`)
        return entry.sha256
      }
      expect(sha("anchors")).toBe(sha256Text(canonicalJson({ anchors: g.anchors, ownerPlaced: g.ownerPlaced ?? [] })))
      expect(sha("keepouts")).toBe(sha256Text(canonicalJson(g.keepouts)))
      expect(sha("volumes")).toBe(sha256Text(canonicalJson(data.volumes)))
      expect(sha("bench-frame")).toBe(sha256Text(canonicalJson(data.bench)))
      expect(sha("heights")).toBe(sha256Text(canonicalJson(data.heights)))
      expect(sha("population")).toBe(sha256Text(canonicalJson(data.population)))
    }
    expect(candidateIdentity(at(0).pre.inputs)).not.toBe(candidateIdentity(at(1).pre.inputs))
    const shaOf = (i: number, role: string): string => {
      const entry = at(i).pre.inputs.roles[role]
      return entry?.status === "present" ? entry.sha256 : `${role} not present`
    }
    for (const role of ["anchors", "keepouts", "volumes"]) expect({ role, same: shaOf(0, role) === shaOf(1, role) }).toEqual({ role, same: false })
    // The size-independent roles are the same at both sizes.
    for (const role of ["intent", "rules", "policy", "fab-floor", "kicad-dru", "kicad-pro", "model-partition", "heights", "population", "bench-frame"]) {
      expect({ role, same: shaOf(0, role) === shaOf(1, role) }).toEqual({ role, same: true })
    }
  })

  test("verifyApproval passes on the staged configuration with the approval record byte-identical", () => {
    for (const i of [0, 1]) {
      const s = at(i)
      expect(fs.readFileSync(path.join(s.config.dir, APPROVAL_FILE)).equals(fs.readFileSync(path.join(BENCH, APPROVAL_FILE)))).toBe(true)
      for (const name of CRITERIA) {
        expect({ name, identical: fs.readFileSync(path.join(s.config.dir, name)).equals(fs.readFileSync(path.join(BENCH, name))) }).toEqual({ name, identical: true })
      }
      expect([...verifyApproval(s.config).keys()].sort()).toEqual([...CRITERIA].sort())
      expect(Object.keys(s.pre.approval.bound).sort()).toEqual([...CRITERIA].sort())
    }
  })

  test("a staged criterion changed by one byte is refused by verifyApproval, naming its file", () => {
    const s = at(0)
    for (const name of CRITERIA) {
      const file = path.join(s.config.dir, name)
      const original = fs.readFileSync(file)
      const edited = Buffer.from(original)
      const last = edited.length - 1
      edited[last] = (edited[last] ?? 0) ^ 1
      fs.writeFileSync(file, edited)
      try {
        expect(() => verifyApproval(s.config)).toThrow(new RegExp(name.replaceAll(".", "\\.")))
      } finally {
        fs.writeFileSync(file, original)
      }
    }
    expect(() => verifyApproval(s.config)).not.toThrow()
  })

  test("R-b: the candidate's .kicad_dru is the one KiCad's DRC reads in the run", () => {
    const s = at(1)
    const dru = path.join(s.config.dir, `${s.config.basename}.kicad_dru`)
    expect(s.config.customRules).toBe(dru)
    const role = s.pre.inputs.roles["kicad-dru"]
    expect(role?.status === "present" ? role.path : "").toBe(dru)
    // The seed input the preflight staged carries it byte for byte.
    expect(fs.readFileSync(path.join(path.dirname(s.pre.seedInput), path.basename(dru))).equals(fs.readFileSync(dru))).toBe(true)

    // A marker rule added to the CANDIDATE DIRECTORY's copy reaches a DRC run on a board the runner's own stageBoard
    // staged from that candidate (the refill and final DRC stages are made this way); the board directory's copy is untouched.
    const original = fs.readFileSync(dru)
    const marker = "candidate dru marker"
    fs.appendFileSync(dru, `\n(rule "${marker}"\n\t(constraint courtyard_clearance (min 40mm))\n\t(severity error)\n)\n`)
    try {
      const stage = path.join(scratch, "drc-stage")
      const board = stageBoard(s.config, boardPath(s.config), stage)
      const report = path.join(stage, "drc.json")
      const run = spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--output", report, board], { encoding: "utf8" })
      expect(run.error).toBeUndefined()
      expect(fs.readFileSync(report, "utf8")).toContain(marker)
      expect(fs.readFileSync(path.join(BENCH, path.basename(dru)), "utf8")).not.toContain(marker)
    } finally {
      fs.writeFileSync(dru, original)
    }
  }, 120_000)
})
