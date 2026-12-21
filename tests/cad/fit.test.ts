import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { assemble, TEMPLATE } from "../../tools/cad/assemble.ts"
import { readFootprints, readForkBoard } from "../../tools/cad/board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec } from "../../tools/cad/enclosure.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { judge, loadEnclosureRules, measureOverlaps, type EnclosureRules, type FitMeasurement, type FitResult } from "../../tools/cad/fit.ts"
import { datumOf } from "../../tools/cad/fit-checks.ts"
import { minimaxFit } from "../../tools/cad/fit-face.ts"
import { FINDINGS } from "../../tools/cad/fit-findings.ts"
import { judgeFit, measureFit, resultsTable } from "../../tools/cad/fit-run.ts"
import { loadPartSet } from "../../tools/cad/part-set.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"
import { overlapStep, tmpDir } from "./fixtures.ts"

const NO_RULES: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [] }

function clearance(measured: number, stack: string[], value: number | null = 0): FitMeasurement {
  return {
    check: 7,
    subject: "test clearance",
    measured_mm: measured,
    unit: "mm",
    note: "",
    limit: { kind: "at least", value_mm: value, valueSource: value === null ? "" : "zero: a clearance", ...(value === null ? { valueMissing: "test part has no datum \"x\"" } : {}), stack },
  }
}

function overlap(a: string, b: string, volume: number): FitMeasurement {
  return { check: 1, subject: `${a} x ${b}`, measured_mm: volume, unit: "mm3", note: "", overlap: { a, b, volume_mm3: volume } }
}

describe("judge: limits are published tolerance stack-ups or owner-set values, never chosen here", () => {
  test("a clearance of 0.3 with a 0.4 stack fails", () => {
    const stack = ["a5165-general-0.0", "iso2768m:10", "iso2768m:3"]
    const [r] = judge([clearance(0.3, stack)], NO_RULES)
    expect(r?.limit_mm).toBeCloseTo(0.4, 9)
    expect(r?.verdict).toBe("fail")
    expect(r?.limitSource).toContain("iso2768m:10")
    const [ok] = judge([clearance(0.5, stack)], NO_RULES)
    expect(ok?.verdict).toBe("pass")
  })

  test("a stack with a missing contributor judges not run", () => {
    const [r] = judge([clearance(2, ["pcbway-hole-position", "tayda-drill-diameter"])], NO_RULES)
    expect(r?.verdict).toBe("not run")
    expect(r?.limitSource).toContain("tayda-drill-diameter")
  })

  test("a missing contributor cannot rescue a fit that fails on the known ones: it only adds to the stack", () => {
    const [r] = judge([clearance(-1.7, ["pcbway-hole-position", "tayda-drill-diameter"])], NO_RULES)
    expect(r?.verdict).toBe("fail")
    expect(r?.limitSource).toContain("tayda-drill-diameter")
  })

  test("a missing limit value judges not run unless the measurement fails for any non-negative minimum", () => {
    const [notRun] = judge([clearance(2, ["pcbway-hole-position"], null)], NO_RULES)
    expect(notRun?.verdict).toBe("not run")
    expect(notRun?.limitSource).toContain("no datum")
    const [fail] = judge([clearance(-0.01, ["pcbway-hole-position"], null)], NO_RULES)
    expect(fail?.verdict).toBe("fail")
  })

  test("an overlap not in allowed_overlaps fails, naming both bodies", () => {
    const [r] = judge([overlap("POT1", "enclosure-body", 3)], NO_RULES)
    expect(r?.verdict).toBe("fail")
    expect(`${r?.subject} ${r?.limitSource}`).toContain("POT1")
    expect(`${r?.subject} ${r?.limitSource}`).toContain("enclosure-body")
  })

  test("an allowed overlap over its max_mm3 fails, and the verdict is provisional until the owner confirms the list", () => {
    const rules: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [{ ref: "daisy-seed", other: "J6", feature: "header pins in the socket", max_mm3: 10, note: "test" }] }
    const [over] = judge([overlap("J6", "daisy-seed", 12)], rules)
    expect(over?.verdict).toBe("fail")
    const [under] = judge([overlap("J6", "daisy-seed", 8)], rules)
    expect(under?.verdict).toBe("provisional")
    expect(under?.limitSource).toMatch(/PROVISIONAL/)
    const [confirmed] = judge([overlap("J6", "daisy-seed", 8)], { ...rules, status: "confirmed" })
    expect(confirmed?.verdict).toBe("pass")
  })

  test("an overlap allowed only by a PROPOSED entry is provisional, never pass and never fail, even in a confirmed list", () => {
    const rules: EnclosureRules = { status: "confirmed", allowed_overlaps: [{ ref: "LED1", other: "enclosure-lid", feature: "leads", max_mm3: 13.5, note: "test", status: "proposed" }] }
    expect(judge([overlap("LED1", "enclosure-lid", 2)], rules)[0]?.verdict).toBe("provisional")
    expect(judge([overlap("LED1", "enclosure-lid", 20)], rules)[0]?.verdict).toBe("fail")
  })

  test("the rule at exactly zero margin: a clearance of exactly the stack fails (above zero is strict), an offset of exactly the play passes (covers)", () => {
    const stack = ["a5165-general-0.0", "iso2768m:3"]
    expect(judge([clearance(0.2, stack)], NO_RULES)[0]?.verdict).toBe("fail")
    const play: FitMeasurement = { check: 2, subject: "offset", measured_mm: 0.3, unit: "mm", note: "", limit: { kind: "at most", value_mm: 0.5, valueSource: "play", stack } }
    expect(judge([play], NO_RULES)[0]?.verdict).toBe("pass")
  })

  test('a check with no limit judges "no limit"', () => {
    const m: FitMeasurement = { check: 5, subject: "J4 axis to hole axis", measured_mm: 2, unit: "deg", note: "", limit: null }
    expect(judge([m], NO_RULES)[0]?.verdict).toBe("no limit")
  })

  test('a row that only the owner can settle judges "owner decision", stating every option and its consequence, and is counted on its own', () => {
    const m: FitMeasurement = {
      check: 1,
      subject: "POT1 x enclosure-body",
      measured_mm: 4.032,
      unit: "mm3",
      note: "",
      hole: 3,
      overlap: { a: "POT1", b: "enclosure-body", volume_mm3: 4.032 },
      ownerDecision: {
        question: "the anti-rotation tab meets the face",
        options: [
          { choice: "drill a tab hole", consequence: "the pot seats on the face" },
          { choice: "keep the tab, no hole", consequence: "the pot sits 1.2 lower" },
        ],
      },
    }
    const [r] = judge([m], NO_RULES)
    if (r === undefined) throw new Error("judge returned no row")
    expect(r.verdict).toBe("owner decision")
    expect(r.limitSource).toContain("drill a tab hole")
    expect(r.limitSource).toContain("the pot sits 1.2 lower")
    expect(r.options?.length).toBe(2)
    const table = resultsTable([r, ...judge([clearance(0.5, [])], NO_RULES)])
    expect(table).toContain("2 rows: 1 pass, 0 fail, 0 not run, 0 no limit, 0 provisional, 1 owner decision")
    const one: FitMeasurement = { ...m, ownerDecision: { question: "q", options: [{ choice: "only", consequence: "c" }] } }
    expect(() => judge([one], NO_RULES)).toThrow(/at least two options/)
  })

  test("the toggle's thread limits are the inch figures converted exactly, never rounded the unsafe way", () => {
    // a maximum major diameter rounded down would claim more play than the hole has
    expect(datumOf("dailywell-1ms3t2b1m1", "bushing_major_max")).toBeGreaterThanOrEqual(0.2491 * 25.4 - 1e-12)
    expect(datumOf("dailywell-1ms3t2b1m1", "bushing_major_min")).toBeLessThanOrEqual(0.244 * 25.4 + 1e-12)
  })

  test('a measurement that could not be taken judges "not run", naming why', () => {
    const m: FitMeasurement = { check: 4, subject: "FS1 bushing reach", measured_mm: null, unit: "mm", note: "", notRun: "A-7904 has no datum \"bushing_len\"", hole: 6 }
    const [r] = judge([m], NO_RULES)
    expect(r?.verdict).toBe("not run")
    expect(r?.limitSource).toContain("bushing_len")
    expect(r?.hole).toBe(6)
  })
})

describe("minimaxFit: the board offset that minimises the worst face part's excess over its play", () => {
  test("parts that all sit 1 mm right of their holes are moved 1 mm left", () => {
    const f = minimaxFit([
      { xy: [1, 0], hole: [0, 0], play: 0.5 },
      { xy: [11, 5], hole: [10, 5], play: 0.1 },
    ])
    expect(f.t[0]).toBeCloseTo(-1, 3)
    expect(f.t[1]).toBeCloseTo(0, 3)
    expect(f.worst).toBeCloseTo(-0.1, 3)
  })

  test("parts whose spacing disagrees with their holes' share the disagreement; the worst excess is what is left", () => {
    // spacing off by 0.6 between two parts of play 0.1: best offset splits it, each 0.3 off, 0.2 beyond play
    const f = minimaxFit([
      { xy: [0, 0.3], hole: [0, 0], play: 0.1 },
      { xy: [0, 9.7], hole: [0, 10], play: 0.1 },
    ])
    expect(f.t[1]).toBeCloseTo(0, 3)
    expect(f.worst).toBeCloseTo(0.2, 3)
  })
})

describe("the fit checks on the Digi-Key part set", () => {
  test(
    "every check measures; the template's known misfits fail with their cites; nothing missing passes",
    () => {
      const fps = readFootprints(readForkBoard())
      const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
      const set = loadPartSet(path.join(repoRoot(), "docs/soundsketch/enclosure/parts-digikey.json"), fps.map((f) => f.ref), holes)
      const a = assemble(set, tmpDir("fit-digikey-"))
      const results = judgeFit(measureFit(a, set), loadEnclosureRules())
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) expect(results.some((r) => r.check === n)).toBe(true)
      const row = (s: string): FitResult => {
        const r = results.find((x) => x.subject.startsWith(s))
        if (r === undefined) throw new Error(`no row "${s}"`)
        return r
      }
      // LED bezel A-660 needs 7.7 against the 6.0 drilled; A-2237 needs a 12 cut-out against 8.1:
      // the row measures the shortfall, and carries the part's stated hole for the drill proposal
      for (const s of ["LED1 bezel", "LED2 bezel"]) {
        const r = results.find((x) => x.check === 3 && x.subject.startsWith(s))
        if (r === undefined) throw new Error(`no check-3 row "${s}"`)
        expect(r.verdict === "fail" && r.measured_mm === 1.7).toBe(true)
        expect(r.limitSource).toContain("A-660")
        expect(r.proposeDia?.mm).toBe(7.7)
      }
      const dc = results.find((r) => r.check === 3 && r.hole === 14)
      expect(dc?.verdict).toBe("fail")
      expect(dc?.measured_mm).toBe(3.9)
      expect(dc?.proposeDia?.mm).toBe(12)
      // G353: every pot is seated by its pins on its pads, so no pin meets the board beside its hole,
      // and its bushing meets the template hole's wall; that row proposes the hole at the shaft, 1.3 away
      for (const p of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) {
        expect(results.some((x) => x.subject === `${p} x pcb`)).toBe(false)
        const pins = row(`${p} pins to pads`)
        expect(pins.verdict).toBe("pass")
        expect(pins.measured_mm).toBeCloseTo(0, 3)
        const r = row(`${p} x enclosure-body`)
        expect(r.verdict).toBe("fail")
        expect(r.hole).toBe(a.faceHoles[p])
        const h = holes.find((x) => x.line === r.hole)
        if (h === undefined || r.proposeAt === undefined) throw new Error(`${p}: no template hole or no proposed position`)
        expect(Math.hypot(r.proposeAt.x - h.x, r.proposeAt.y - h.y)).toBeCloseTo(1.3, 2)
        expect(r.proposeAt.x).toBeCloseTo(h.x, 3)
        expect(r.proposeAt.cite).toContain("G353")
      }
      expect(FINDINGS.some((f) => f.id === "F1")).toBe(false)
      const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
      for (const f of a.pose.fits) {
        const angle = results.find((r) => r.check === 5 && r.unit === "deg" && r.hole === f.hole)
        expect(angle?.verdict).toBe("no limit")
        expect(angle?.measured_mm).toBeCloseTo(spec.draft_deg, 3)
      }
      expect(row("J6 x daisy-seed").verdict).toBe("provisional")
      expect(row("J6 x daisy-seed").limitSource).toMatch(/PROVISIONAL/)
      // G353: with the pins in their pads no pot meets the board
      expect(results.some((r) => r.check === 1 && r.subject.includes("POT1") && r.subject.includes("pcb"))).toBe(false)
      expect(row("daisy-seed to the lid").measured_mm).toBeGreaterThan(0)
      // the toggle lugs, turned to match Dailywell's bottom view, go through the footprint's slots
      expect(results.filter((r) => r.check === 1 && /^SW\d x pcb/.test(r.subject))).toEqual([])
      // LED leads (uncut in the model) against the lid: a PROPOSED allowed overlap, provisional; against
      // the jack bodies over them (J2, J4) no allowance (G355 W2): a collision, and the room under the jack its own row
      for (const s of ["J2 x LED1", "J4 x LED2"]) expect(row(s).verdict).toBe("fail")
      for (const [l, j] of [["LED1", "J2"], ["LED2", "J4"]]) expect(row(`${l} leads and pads under ${j}'s body`).verdict).toBe("not run")
      // a check-1 row names a template hole only when the other body is the drilled enclosure, or the
      // body is a panel part the model leaves out (G355 U3: not run, on the hole that places it), or
      // a wall-clearance row whose nearest point is on the part's own hole's wall (that hole's stack,
      // its missing drilled-diameter tolerance with it, so never a pass)
      for (const r of results.filter((x) => x.check === 1 && x.hole !== undefined)) {
        if (r.subject.includes("body against the board")) expect(r.verdict).toBe("not run")
        else if (r.subject.includes("to the enclosure body (nearest point)")) {
          expect(r.note).toContain(`own hole ${r.hole}`)
          // not counted only where a counted row of the owning checks already fails on that contact
          if (r.ownedBy !== undefined) expect(r.note).toContain("already fails on this contact")
          else expect(r.note).toContain("so this is its verdict")
          expect(r.verdict).not.toBe("pass")
        } else expect(r.subject).toContain("enclosure-body")
      }
      // every part seated (G355): J5's and J9's pins reach into POT1 and POT3 seated, a collision of the
      // two-nut mode at lift 0; each pot is also checked at the least lift that clears them
      for (const [j, p] of [["J5", "POT1"], ["J9", "POT3"]] as const) {
        const seatedHit = results.find((r) => r.mode?.ref === p && r.mode.lift === 0 && r.overlap !== undefined && [r.overlap.a, r.overlap.b].includes(j))
        expect(seatedHit?.verdict).toBe("fail")
        expect(seatedHit?.mode?.heightDependent).toBe(false)
        expect(results.some((r) => r.mode?.ref === p && r.subject.includes(`clear of ${j}`))).toBe(true)
      }
      // one mounting row per pot and toggle carries the verdict of its ways of mounting
      for (const p of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6", "SW1", "SW2", "SW3"]) {
        const m = results.filter((r) => r.mounting?.ref === p)
        expect(m.length).toBe(1)
        expect(m[0]?.limitSource).toMatch(/two nuts/)
        expect(m[0]?.limitSource).toMatch(/body on the face/)
      }
      // two bodies that move alike under every board height (both seated here) are a board finding
      for (const s of ["J2 x LED1", "J4 x LED2", "J6 x daisy-seed", "J7 x daisy-seed"]) expect(row(s).boardFinding).toBeDefined()
      for (const p of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) expect(row(`${p} pins to pads`).boardFinding).toBeDefined()
      // check 2: face parts against their holes after a best fit of the face parts, Tayda face drilling only
      const sw1 = row("SW1 axis to hole 11")
      expect(sw1.limitSource).toContain("tayda-drill-position-face")
      expect(sw1.limitSource).not.toContain("tayda-drill-position-side")
      expect(sw1.note).toMatch(/minimax/)
      // the template's spacing disagrees with the board's: toggle row 0.254 off the pot row, the pot rows 0.161,
      // and on the template as drawn the pots' shafts (seated by their pins, G353) sit 1.3 outward of each pot row
      const spacing = results.filter((r) => r.check === 2 && r.subject.startsWith("template spacing"))
      expect(spacing.some((r) => Math.abs((r.measured_mm ?? 0) - (0.254 + 1.3)) < 0.002)).toBe(true)
      expect(spacing.some((r) => Math.abs((r.measured_mm ?? 0) - (0.161 + 2 * 1.3)) < 0.002)).toBe(true)
      // the pair that binds: toggle against toggle across the two toggle rows (the smallest play)
      const toggles = spacing.find((r) => r.subject.includes("SW3") && r.subject.includes("SW1") && !r.subject.includes("POT"))
      expect(toggles?.measured_mm ?? 0).toBeCloseTo(0.286, 2)
      expect(toggles?.verdict).toBe("no limit")
      // the toggles' graze on the face points at the spacing finding
      for (const s of ["SW1 x enclosure-body", "SW2 x enclosure-body", "SW3 x enclosure-body"]) expect(row(s).note).toContain("template spacing")
      // G351: the pots are fitted with their anti-rotation tab removed, so no tab meets the face and no tab question is asked
      expect(results.filter((r) => r.verdict === "owner decision")).toEqual([])
      expect(results.some((r) => r.subject.includes("anti-rotation tab"))).toBe(false)
      // check 3 bounds an oversized hole too: the pot's washer still covers its hole with the bushing pushed to one side
      const cover = row("POT1 washer covers hole 3")
      expect(cover.measured_mm ?? -1).toBeGreaterThan(0)
      expect(cover.limitSource).toContain("Ø12")
      expect(cover.verdict).not.toBe("pass")
      const toggleCover = row("SW1 nut covers hole 11")
      expect(toggleCover.measured_mm ?? -1).toBeGreaterThan(0)
      expect(toggleCover.missing).toEqual(["tayda-drill-diameter"])
      // Alpha's PCB MOUNTING HOLE DETAIL (Ø7.5 +0.2/-0) is a recommended layout, not a fit limit (R22):
      // a no-limit finding that points at the bushing and washer rows, never a fail and never proposed from
      const maker = row("POT1 hole 3 against the maker's recommended mounting hole")
      expect(maker.verdict).toBe("no limit")
      expect(maker.note).toContain("PCB MOUNTING HOLE DETAIL")
      expect(maker.note).toContain("POT1 bushing in hole 3")
      expect(maker.note).toContain("POT1 washer covers hole 3")
      expect(maker.proposeDia).toBeUndefined()
      // a part with no published upper bound on its hole is not run on the oversize, never passed
      for (const s of ["LED1 bezel (order-5/tayda.csv A-660) oversize in hole 9", "DC power jack (hand-built-parts.csv A-2237) oversize in hole 14", "J4 ferrule head covers hole 15"]) {
        expect(row(s).verdict).toBe("not run")
      }
      // the jack clearance stack carries the face part's own height tolerance, or names it missing
      const sw3 = results.find((r) => r.check === 1 && r.mode?.ref === "SW3" && r.subject.includes("nearest jack"))
      if (sw3 === undefined) throw new Error("no jack clearance row against SW3")
      expect(sw3.limitSource).toMatch(/iso2768m:\d|MISSING/)
      expect(sw3.limitSource.split("iso2768m").length).toBeGreaterThan(2)
      // the jack rows carry side drilling and the offset the face parts impose
      expect(row("J4 axis to hole 15").limitSource).toContain("tayda-drill-position-side")
      expect(row("J4 axis to hole 15").note).toContain("face-part fit")
      // check 5: no self-written nose rule; where the jack body sits against its wall (a finding); engagement
      expect(results.some((r) => r.subject.includes("nose tip"))).toBe(false)
      for (const f of a.pose.fits) {
        const premise = results.find((r) => r.check === 5 && r.hole === f.hole && r.subject.includes("where the jack sits"))
        expect(premise?.finding).toBe("jack-premise")
        expect(premise?.note).not.toMatch(/tighten/)
        expect(premise?.measured_mm ?? 0).toBeGreaterThan(3.5)
        // a rear-mount ferrule must clamp the wall (at most 0 off it): as measured it FAILS (G355 W4)
        expect(premise?.verdict).toBe("fail")
        expect(premise?.limit?.kind).toBe("at most")
        expect(results.some((r) => r.check === 5 && r.hole === f.hole && r.subject.includes("thread engagement"))).toBe(true)
      }
      // published thread limits replace ISO 2768 on bushing diameters
      expect(row("SW1 bushing in hole 11").limitSource).not.toContain("iso2768m")
      expect(row("SW1 bushing in hole 11").note).toContain("2A")
      expect(row("POT1 bushing in hole 3").limitSource).toContain("alpha-rv16af41-15r1-bushing-thread")
      // every row other than overlaps, the lid and the board findings bears on a template line
      for (const r of results.filter((x) => x.check >= 2 && x.check <= 7 && x.boardFinding === undefined && x.mode === undefined)) expect(r.hole ?? r.holes).toBeDefined()
      // a missing datum is never a pass
      for (const r of results.filter((x) => x.limitSource.includes("MISSING") || x.notRun !== undefined)) expect(r.verdict === "pass").toBe(false)
      const table = resultsTable(results)
      const counted = results.filter((r) => r.mode === undefined && r.ownedBy === undefined)
      const passes = counted.filter((r) => r.verdict === "pass").length
      const provisional = counted.filter((r) => r.verdict === "provisional").length
      const owner = counted.filter((r) => r.verdict === "owner decision").length
      expect(table).toContain(`${counted.length} rows: ${passes} pass,`)
      expect(table).toContain(`${provisional} provisional, ${owner} owner decision`)
    },
    { timeout: 600_000 },
  )
})

describe("measureOverlaps reads the bodies of an assembly STEP", () => {
  test(
    "on a two-body fixture with a known 1 mm overlap, measureFit reports it",
    () => {
      const step = overlapStep(path.join(tmpDir("fit-"), "overlap.step"))
      const m = measureOverlaps(step)
      const hits = m.filter((x) => x.overlap !== undefined)
      expect(hits.length).toBe(1)
      const o = hits[0]?.overlap
      expect([o?.a, o?.b].sort()).toEqual(["a", "b"])
      // two 5 mm cubes overlapping by 1 mm along X: 1 x 5 x 5
      expect(o?.volume_mm3).toBeCloseTo(25, 3)
    },
    { timeout: 180_000 },
  )
})
