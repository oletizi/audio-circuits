/**
 * THE OWNER'S DECLARED BOARD SIZE, AND WHAT LEAVES THE OUTLINE.
 *
 * `floorplan-intent.json` `envelope.size_mm` is `[150, 100]` - *"increase the
 * board size to 150mm x 100mm"*, 2026-11-13 - and its `enforced_by` read
 * **"NOTHING YET, stated plainly rather than implied. No tool compares this
 * size to the board's Edge.Cuts today."** `tools/pcb/resolve-intent-zones.ts`
 * now does, and that matters more than it looks: every zone in that file is a
 * FRACTION of the outline, so a resized board does not fail - it silently moves
 * the rectangle the placement is graded against.
 *
 * The second half of this file pins the margined-outline false positive that
 * made `place_seed` exit 4 on a board the grader passes - and, since the
 * committed engine patch `tools/krt/patches/place-edge-margin.patch`
 * (CR-BENCH-ENGINE-EDGE-MARGIN), that the engine no longer produces it. Both halves are about
 * the same thing - the outline and which parts are inside it - which is why
 * they sit together and the mounting hardware and the `.kicad_dru` mechanism
 * are in `./settled-mounting-holes.test.ts` and `./courtyard-rule.test.ts`.
 *
 * **THESE TESTS DO NOT GRADE THE PLACEMENT.** That is
 * `py_tools/check_floorplan.py --require-rules 1`, which the grader tests here
 * run rather than reimplement.
 *
 * **WHICH BOARD EACH TEST TAKES CHANGED ON 2026-12-01, AND THE SPLIT IS THE
 * POINT.** The owner hand-laid a 45 x 100 mm board and sent it to fabrication,
 * so the 150 x 100 mm envelope this intent declares is not the rectangle his
 * board is, and `requireDeclaredSize` refuses to resolve the intent against it -
 * correctly, because every zone in that file is a fraction of the outline and
 * grading a 45 x 100 board against fractions of 150 x 100 would move the
 * criteria rather than fail. Seven tests here refused on that one fact.
 *
 * So, by `./placed-board.ts`'s dividing line:
 *
 *   - THE FLOORPLAN INTENT AND THE GRADER ARE EXERCISED AGAINST THE COMMITTED
 *     PLACEMENT, which is the artifact the intent was authored for and is
 *     150 x 100 mm. Resolution, the staleness digest, the keepout circles and
 *     the engine's own `oob_count` are all properties of the TOOLING, and they
 *     were only ever read off `circuits/` because that is where the agent
 *     placement used to live.
 *   - WHAT STILL READS HIS BOARD IS WHAT IS STILL TRUE OF IT: that no part
 *     leaves the outline at its own copper-to-edge clearance, that the only
 *     parts leaving a 2.0 mm margined outline are the four mounting holes by
 *     name, and - stated as its own test rather than left implicit - that the
 *     declared envelope and his outline DISAGREE.
 *
 * **THAT LAST TEST IS AN OPEN OWNER QUESTION WEARING A TEST'S CLOTHES, and it
 * is deliberate.** `floorplan-intent.json` is untouched: whether the floorplan
 * criteria apply at all to a board he laid out himself is his call and not an
 * agent's, and editing the declared size to match his board is the one fix
 * `requireDeclaredSize`'s own refusal tells the reader not to make. The test
 * asserts the disagreement so that it is visible on every run and so that it
 * goes red the moment either side moves - which is what a ruling from him would
 * do. `docs/known-gaps.md` G316 records the question.
 */
import { afterAll, test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { builtCommit, engineDir, engineEnv, venvPython } from "../../tools/krt/acquire.ts"
import {
  declaredEnvelopeSize, outlineBounds, requireDeclaredSize,
} from "../../tools/pcb/resolve-intent-zones.ts"
import { resolveToFile, verifyResolvedIntent } from "../../tools/pcb/resolved-intent.ts"
import { grade } from "../../tools/pcb/grade-cli.ts"
import { EDGE_CLEARANCE_MM } from "../../tools/pcb/board-outline.ts"
import { mountingHoleRule } from "../../tools/pcb/mounting-hardware.ts"
import { minPartGapMm } from "../../tools/pcb/courtyard-rule.ts"
import { REFERENCES } from "../../tools/pcb/place-mounting-holes.ts"
import {
  BOARD, INTENT, RULES, boardText, insetBy, intent, partsLeaving, partsLeavingOf, rules,
} from "./settled-board.ts"
import { PLACED_BOARD, placedBoardText, stagePlacedBoard } from "./placed-board.ts"

afterAll(cleanUpTempScratch)

// ---- the outline is the owner's declared size -------------------------------

test("the committed PLACEMENT's Edge.Cuts is exactly the size the intent declares", () => {
  const size = declaredEnvelopeSize(intent(), INTENT)
  if (size === undefined) throw new Error(`${INTENT} declares no envelope.size_mm`)
  const bounds = outlineBounds(placedBoardText(), PLACED_BOARD)
  console.log(
    `  declared ${size[0]} x ${size[1]} mm; placement ${(bounds.x1 - bounds.x0).toFixed(3)} x ` +
      `${(bounds.y1 - bounds.y0).toFixed(3)} mm at (${bounds.x0}, ${bounds.y0})`,
  )
  expect(size).toEqual([150, 100])
  expect(() => requireDeclaredSize(intent(), bounds, INTENT, PLACED_BOARD)).not.toThrow()
})

test("THE OWNER'S BOARD IS NOT THAT SIZE, so the intent does not resolve against it - his ruling, not a pass", () => {
  // THIS TEST ASSERTS A DISAGREEMENT, WHICH IS AN ODD THING FOR A TEST TO DO, so
  // here is why it is not a check being waved through. The owner hand-laid a
  // 45 x 100 mm board and sent it to PCBWay; `floorplan-intent.json` still
  // declares the 150 x 100 mm envelope he asked for on 2026-11-13, when the
  // board was an agent artifact. Those two facts are both true and they
  // disagree, and the disagreement has exactly one honest resolution available
  // to an agent: none. Editing the declared size is what the refusal below
  // explicitly says not to do, because every zone in that intent is a FRACTION
  // of the outline - a declared size edited to match would move all of them and
  // still report a pass. Deleting the check would lose the question.
  //
  // So it is pinned. It prints both figures on every run, and it goes RED the
  // moment either side moves: if he rules that the envelope follows his hand
  // layout, this fails and names him; if he rules that the floorplan criteria
  // are for agent-produced placements only, it keeps saying so out loud.
  const size = declaredEnvelopeSize(intent(), INTENT)
  const bounds = outlineBounds(boardText(), BOARD)
  const width = bounds.x1 - bounds.x0
  const height = bounds.y1 - bounds.y0
  console.log(
    `  intent declares ${String(size?.[0])} x ${String(size?.[1])} mm; the fabricated board is ` +
      `${width.toFixed(3)} x ${height.toFixed(3)} mm at (${bounds.x0}, ${bounds.y0})`,
  )
  let message = ""
  try {
    requireDeclaredSize(intent(), bounds, INTENT, BOARD)
  } catch (error) {
    message = error instanceof Error ? error.message : String(error)
  }
  expect(
    message,
    "the owner's board now matches the declared envelope. If he has ruled - either by resizing the " +
      "board or by amending floorplan-intent.json - then this test has done its job and should be " +
      "replaced by the assertion his ruling calls for, with the grader tests below pointed back at " +
      "his board if the intent now resolves against it. Do not simply delete it.",
  ).toContain("do not edit the declared size to match the board")
  expect(width).not.toBeCloseTo(Number(size?.[0]), 3)
})

test("a board of the wrong size REFUSES, and the refusal says not to edit the declared size", () => {
  const shrunk = { x0: 10, y0: 10, x1: 10 + 149.9, y1: 110 }
  let message = ""
  try {
    requireDeclaredSize(intent(), shrunk, INTENT, BOARD)
  } catch (error) {
    message = error instanceof Error ? error.message : String(error)
  }
  console.log(`  0.1 mm undersize refuses: ${message.slice(0, 96)}...`)
  expect(message).toContain("149.900 x 100.000 mm outline")
  expect(message).toContain("150 x 100 mm")
  // The direction of the fix is in the message, because the wrong one is
  // tempting and silent: a declared size edited to match the board would move
  // every zone fraction with it and still report a pass.
  expect(message).toContain("do not edit the declared size to match the board")
})

test("the origin is deliberately NOT checked, which is why the intent declares a size", () => {
  // THE RECTANGLE COMES FROM THE DECLARED SIZE AND NOT FROM ANY BOARD. This test
  // asks one thing about `requireDeclaredSize` - that it compares extents and
  // ignores where the outline sits - so taking a board's bounds only coupled it
  // to whichever board was handy, and that is what made it fail when the owner's
  // outline changed, on a question about the origin.
  const size = declaredEnvelopeSize(intent(), INTENT)
  if (size === undefined) throw new Error(`${INTENT} declares no envelope.size_mm`)
  const moved = { x0: 1000, y0: 2000, x1: 1000 + size[0], y1: 2000 + size[1] }
  expect(() => requireDeclaredSize(intent(), moved, INTENT, "a rectangle at (1000, 2000)")).not.toThrow()
})

test("an envelope with a rect, or a malformed size, is refused wherever the intent is read", () => {
  const base = intent() as Record<string, unknown>
  const withRect = { ...base, envelope: { rect: [0, 0, 10, 10] } }
  expect(() => declaredEnvelopeSize(withRect, "x")).toThrow(/envelope\.rect is declared/)
  expect(() => declaredEnvelopeSize({ ...base, envelope: {} }, "x")).toThrow(/no size_mm/)
  for (const bad of [[150], [150, 100, 2], [150, 0], ["150", 100], [150, -1]]) {
    expect(() => declaredEnvelopeSize({ ...base, envelope: { size_mm: bad } }, "x")).toThrow()
  }
})

// ---- the margined-outline false positive, pinned ---------------------------

test("ONLY the mounting holes leave a 2.0 mm margined outline, and the amount is derived from the three approved numbers", () => {
  // WHY THIS TEST EXISTS, and it is not to excuse a failure.
  //
  // `place_seed.py` exits 4 on this board with two `GRADE ERROR [legality]`
  // lines - "parts leaving the board outline: 4.000" and "total off-board
  // overhang (mm): 12.000" - while `check_floorplan.py` grades the same bytes
  // as a clean PASS. The cause is parameter plumbing in the engine, not a
  // property of this board, and it is documented in the engine's own source:
  //
  //   .tools/krt/py_placer/placement/quench.py:424 (UNPATCHED)
  //       `margin = max(clearance, board_edge_clearance)` - so --clearance,
  //       which the owner's 2.0 mm PART SPACING sets, also becomes the
  //       board-EDGE margin. The same expression is at
  //       placement/fanout_clearance.py:276, which no step here runs.
  //       tools/krt/patches/place-edge-margin.patch (krt.pin) now makes the
  //       QuenchState margin the board edge clearance alone; the INTEGRATION
  //       test below asserts the engine's side of that. THIS test is
  //       TypeScript geometry only and stays true as geometry: it says what
  //       a 2.0 mm margined outline would leave, which is what the unpatched
  //       engine reported.
  //   .tools/krt/py_placer/placement/legality.py:1827
  //       the off-board quantity is measured against an outline inflated by
  //       "the GRADING CLEARANCE -- so it moves when --clearance moves".
  //   .tools/krt/py_placer/placement/seeder.py:1747
  //       the same false positive, named as "cosmetic and common on legitimate
  //       boards (tigard's own corner mounting holes overhang by courtyard;
  //       the human original grades oob 7)", and fixed in that census but not
  //       in `legality_metrics`, which is what floorplan.py reads.
  //
  // "KNOWN FALSE POSITIVE" IS EXACTLY THE SENTENCE SOMEONE WILL REACH FOR TO
  // WAVE THROUGH A REAL OUT-OF-BOUNDS PART, so the claim is narrowed to
  // something that can fail: at this margin the parts leaving the outline are
  // EXACTLY the four mounting holes, by name, and the total is the figure the
  // three approved numbers produce. A circuit part drifting off the board
  // breaks the first clause; a change to the inset, the envelope or the
  // spacing moves the second.
  const rule = mountingHoleRule(rules(), RULES)
  const margin = minPartGapMm(rules(), RULES)
  const radius = rule.envelopeDiameterMm / 2
  // Each hole's courtyard reaches `radius` from a centre `centre_inset_mm` in,
  // so it sits `inset - radius` clear of the real edge and overhangs an outline
  // inflated by `margin` by this much - on EACH of the two edges its corner is
  // formed by.
  const perEdge = radius - rule.centreInsetMm + margin
  const expected = perEdge > 0 ? perEdge * 2 * rule.count : 0
  console.log(
    `  radius ${radius} - inset ${rule.centreInsetMm} + margin ${margin} = ${perEdge} mm per edge; ` +
      `${rule.count} holes x 2 edges = ${expected} mm`,
  )

  const bounds = outlineBounds(boardText(), BOARD)
  const leaving = partsLeaving(insetBy(bounds, margin))
  for (const part of leaving) console.log(`  ${part.ref}: ${part.amount.toFixed(3)} mm outside`)

  // THE DISCRIMINATING CLAUSE. Not "the holes are among them" and not a count:
  // the exact set, by name. Nudge any circuit part off the board and this line
  // goes red - verified by mutation, see the Task 8 report.
  expect(leaving.map((p) => p.ref)).toEqual(perEdge > 0 ? [...REFERENCES].sort() : [])

  const total = leaving.reduce((sum, p) => sum + p.amount, 0)
  expect(total).toBeCloseTo(expected, 6)
  for (const part of leaving) expect(part.amount).toBeCloseTo(perEdge * 2, 6)
})

test("at the board's OWN copper-to-edge clearance, nothing leaves the outline at all", () => {
  // The other half of the same fact, and the one that says the board is right:
  // the approved rule puts each washer 0.5 mm inside the edge deliberately, so
  // at the board's own 0.5 mm floor - which is what `check_floorplan.py` grades
  // at, reporting "edge 0.5 (board constraint)" - no part is off the board,
  // mounting holes included.
  const bounds = outlineBounds(boardText(), BOARD)
  const leaving = partsLeaving(insetBy(bounds, EDGE_CLEARANCE_MM))
  console.log(`  at ${EDGE_CLEARANCE_MM} mm: ${leaving.length} part(s) outside`)
  expect(leaving).toEqual([])

  // And at zero margin too, which is the honest floor: nothing is over the edge
  // even before any clearance is allowed for.
  expect(partsLeaving(bounds)).toEqual([])
})

/**
 * The grader's own numbers for the COMMITTED PLACEMENT, at a stated clearance.
 *
 * It grades the fixture rather than `circuits/`: the intent declares 150 x 100
 * and the owner's fabricated board is 45 x 100, so `resolveToFile` refuses
 * against his board before the engine is ever reached. See this file's header -
 * the grader's behaviour is a property of the tooling, and the placement is the
 * artifact this intent was written for.
 */
function graderSummary(clearance: number | undefined, edgeClearance?: number): { readonly graded: Record<string, unknown>; readonly output: string; readonly status: number | null } {
  // IT IS THE FIRST TEST HERE TO INVOKE THE PINNED ENGINE, and it REFUSES
  // rather than skipping when the engine is not built, for the reason every
  // kicad-cli test in this directory gives: a green suite on a machine with no
  // engine would be the skipped check that reads as a pass. `make krt` builds
  // it; build/krt/invocations.json records the command shapes.
  const repoRoot = path.resolve(import.meta.dir, "../..")
  const python = venvPython(repoRoot)
  if (builtCommit(repoRoot) === undefined || !fs.existsSync(python)) {
    throw new Error(
      `the pinned routing engine is not built at ${engineDir(repoRoot)} (no stamp, or no venv ` +
        `interpreter at ${python}). Run \`make krt\`. This does NOT skip: it is the only check ` +
        "that the grader's own verdict on this board is a PASS, and that claim is what settles " +
        "the two GRADE ERROR [legality] lines place_seed prints - see the two tests above.",
    )
  }
  const dir = freshTempScratch("pcb-grade-")
  const board = stagePlacedBoard(dir)
  const resolved = path.join(dir, "resolved-intent.json")
  resolveToFile(board, INTENT, resolved, RULES)

  const result = spawnSync(
    python,
    [
      "py_tools/check_floorplan.py", board, "--intent", resolved, "--require-rules", "1",
      ...(clearance === undefined ? [] : ["--clearance", String(clearance)]),
      ...(edgeClearance === undefined ? [] : ["--board-edge-clearance", String(edgeClearance)]),
    ],
    { cwd: engineDir(repoRoot), encoding: "utf8", env: { ...engineEnv(process.env) } },
  )
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`
  const summary = /JSON_SUMMARY: (\{.*\})/.exec(output)
  if (summary === null) {
    throw new Error(
      `check_floorplan.py printed no JSON_SUMMARY (exit ${String(result.status)}). Its output is ` +
        `the evidence here and an absent summary is not a pass:\n${output}`,
    )
  }
  return { graded: JSON.parse(summary[1] as string) as Record<string, unknown>, output, status: result.status }
}

test("INTEGRATION, real engine: check_floorplan grades the committed PLACEMENT with oob_count 0 and oob_amount 0.0", () => {
  // THE GRADER'S OWN VERDICT, not a reimplementation of it. The two tests above
  // compute the off-board quantity in TypeScript, which is the only way to
  // assert WHICH parts leave a margined outline - but a reimplementation cannot
  // establish what the engine reports, and the engine is what the evidence bar
  // is phrased in terms of. So this runs the real grader.
  const { graded, output, status } = graderSummary(undefined)
  const result = { status }
  console.log(
    `  exit ${String(result.status)}; ${String(graded["rules_run"])} rule(s) ran, ` +
      `${String(graded["violations"])} violation(s); oob_count ${String(graded["oob_count"])}, ` +
      `oob_amount ${String(graded["oob_amount"])}, overlap_area ${String(graded["overlap_area"])}`,
  )
  // The clearance it graded at, said out loud: the board's own netclass and
  // edge constraint, which is the correct pair and the whole point.
  expect(output).toContain(`edge ${EDGE_CLEARANCE_MM} (board constraint)`)
  expect(result.status).toBe(0)
  expect(graded["oob_count"]).toBe(0)
  expect(graded["oob_amount"]).toBe(0.0)
  expect(graded["overlap_area"]).toBe(0.0)
  expect(graded["violations"]).toBe(0)
  // --require-rules 1 makes "no rule ran" a failure rather than a pass; this
  // asserts the stronger thing, that the five rules with something to check
  // plus legality all ran.
  expect(graded["rules_run"]).toBe(6)
})
test("INTEGRATION, real engine: at a 2.0 mm EDGE margin the ENGINE re-derives oob_count 4 and oob_amount 12.0", () => {
  // THE CROSS-CHECK THE COMMENT ON `outsideAmount` CLAIMS, actually performed.
  // An earlier version asserted the engine's numbers only at the board's own
  // 0.5 mm edge clearance, where BOTH implementations are zero - so the
  // agreement it established was the degenerate one, and the 12.000 mm figure,
  // the only number the TypeScript reimplementation actually produces, rested
  // on a run recorded in prose.
  //
  // Until CR-BENCH-ENGINE-EDGE-MARGIN this asked with `--clearance 2.0`, which
  // the unpatched engine's max() turned into the edge margin; the patch removed
  // that (next test), so it asks with the knob that means it. NOTHING IS
  // TRANSCRIBED: the expectation comes from the three approved numbers.
  const rule = mountingHoleRule(rules(), RULES)
  const margin = minPartGapMm(rules(), RULES)
  const perEdge = rule.envelopeDiameterMm / 2 - rule.centreInsetMm + margin
  const expectedCount = perEdge > 0 ? rule.count : 0
  const expectedAmount = perEdge > 0 ? perEdge * 2 * rule.count : 0

  const { graded, output, status } = graderSummary(undefined, margin)
  console.log(
    `  at --board-edge-clearance ${margin}: exit ${String(status)}, oob_count ${String(graded["oob_count"])}, ` +
      `oob_amount ${String(graded["oob_amount"])}, oob_area ${String(graded["oob_area"])}`,
  )
  console.log(`  TypeScript derives count ${expectedCount}, amount ${expectedAmount} mm`)
  // THE EDGE CLEARANCE IT ACTUALLY USED, from the summary's own structured
  // field rather than from the prose line.
  expect(graded["edge_clearance_used"]).toEqual({ source: "cli", value: margin })

  // THE ENGINE'S NUMBERS, against the derivation.
  expect(graded["oob_count"]).toBe(expectedCount)
  expect(graded["oob_amount"]).toBeCloseTo(expectedAmount, 6)

  // AND THE TWO IMPLEMENTATIONS AGREE PART BY PART, not just in total - which
  // is what makes this a cross-check of `outsideAmount` rather than of a sum.
  // Both sides read the SAME board, which is the placement the engine was just
  // asked about and not the owner's.
  const leaving = partsLeavingOf(
    placedBoardText(),
    PLACED_BOARD,
    insetBy(outlineBounds(placedBoardText(), PLACED_BOARD), margin),
  )
  expect(leaving.length).toBe(Number(graded["oob_count"]))
  expect(leaving.reduce((sum, p) => sum + p.amount, 0)).toBeCloseTo(Number(graded["oob_amount"]), 6)

  // The grade FAILS at this margin: `legality` is the only rule that fires,
  // and it fires on the four mounting holes.
  expect(status).toBe(4)
  expect(output).toContain("parts leaving the board outline")
  const byRule = graded["violations_by_rule"] as Record<string, unknown>
  expect(Object.keys(byRule)).toEqual(["legality"])
})

test("INTEGRATION, real engine: --clearance 2.0 no longer becomes the edge margin (the patched engine)", () => {
  // tools/krt/patches/place-edge-margin.patch (CR-BENCH-ENGINE-EDGE-MARGIN).
  // The part-to-part clearance is 2.0 and the edge is graded at the board's
  // own 0.5 mm constraint, so the false positive this file used to pin - the
  // four mounting holes "leaving" a 2.0 mm margined outline - is gone, and the
  // engine agrees with the TypeScript derivation at 0.5: nothing leaves.
  const margin = minPartGapMm(rules(), RULES)
  const { graded, status } = graderSummary(margin)
  console.log(`  at --clearance ${margin}: exit ${String(status)}, oob_count ${String(graded["oob_count"])}`)
  expect(graded["clearance_used"]).toEqual({ source: "cli", value: margin })
  expect(graded["edge_clearance_used"]).toEqual({ source: "board constraint", value: EDGE_CLEARANCE_MM })
  const leaving = partsLeavingOf(
    placedBoardText(),
    PLACED_BOARD,
    insetBy(outlineBounds(placedBoardText(), PLACED_BOARD), EDGE_CLEARANCE_MM),
  )
  expect(leaving).toEqual([])
  expect(graded["oob_count"]).toBe(0)
  expect(graded["oob_amount"]).toBe(0)
  expect(status).toBe(0)
})

// ---- the resolved intent is bound to the board it came from -----------------

test("a resolved intent records the board it was resolved against", () => {
  // WHY A RESOLVED INTENT HAS TO SAY THIS. It is a separate artifact handed to
  // the engine as a separate argument - `check_floorplan.py <board> --intent
  // <resolved>` - and the engine reads the zone rect and the keepout circles
  // out of it without re-deriving them from the board. Its only reference to a
  // board used to be the `board` path copied from the approved file, so a
  // resolved file left on disk from before an outline change would grade the
  // OLD rectangle against the NEW board and could report a pass: the staleness
  // the fraction construct exists to prevent, one level down.
  const dir = freshTempScratch("pcb-bound-")
  const board = stagePlacedBoard(dir)
  const resolved = path.join(dir, "resolved-intent.json")
  resolveToFile(board, INTENT, resolved, RULES)

  const stamp = verifyResolvedIntent(resolved, board)
  const bounds = outlineBounds(placedBoardText(), PLACED_BOARD)
  console.log(`  bound to sha256 ${stamp.board_sha256.slice(0, 16)}..., outline [${stamp.outline.join(", ")}]`)
  expect(stamp.outline).toEqual([bounds.x0, bounds.y0, bounds.x1, bounds.y1])
  expect(stamp.size_mm).toEqual([150, 100])
  expect(stamp.board_sha256).toMatch(/^[0-9a-f]{64}$/)

  // The stamp is under `context` and NOT at the top level, because the engine
  // validates its intent schema strictly and refuses an unknown top-level key -
  // measured, `unknown top-level key(s): resolved_against`. A test that only
  // checked the stamp's presence would have passed while the grader refused the
  // file, so this asserts the shape the engine accepts.
  const parsed = JSON.parse(fs.readFileSync(resolved, "utf8")) as Record<string, unknown>
  expect(parsed["resolved_against"]).toBeUndefined()
  expect((parsed["context"] as Record<string, unknown>)["resolved_against"]).toBeDefined()
})

test("a resolved intent from a DIFFERENT board is refused, and one with no stamp is too", () => {
  const dir = freshTempScratch("pcb-stale-")
  const board = stagePlacedBoard(dir)
  const resolved = path.join(dir, "resolved-intent.json")
  resolveToFile(board, INTENT, resolved, RULES)

  // THE STALENESS, reproduced: the same resolved file against a board whose
  // bytes have moved on. Any change to the board makes it a different grading
  // subject - the digest is over the whole file, not just the outline, because
  // a placement is graded against this intent too.
  const moved = path.join(dir, "moved.kicad_pcb")
  fs.writeFileSync(moved, `${placedBoardText()}\n`)
  let message = ""
  try {
    verifyResolvedIntent(resolved, moved)
  } catch (error) {
    message = error instanceof Error ? error.message : String(error)
  }
  console.log(`  stale board refuses: ${message.split("\n")[0] ?? ""}`)
  expect(message).toContain("was resolved against a different")
  expect(message).toContain("make resolve-pt2399-core")

  // AND AN UNSTAMPED FILE IS REFUSED RATHER THAN ACCEPTED. A resolved intent
  // written before this guard existed is exactly the unbound file the guard is
  // about, so treating a missing stamp as "nothing to check" would be the
  // skipped check that reads as a pass.
  const unstamped = path.join(dir, "unstamped.json")
  const parsed = JSON.parse(fs.readFileSync(resolved, "utf8")) as Record<string, unknown>
  const context = { ...(parsed["context"] as Record<string, unknown>) }
  delete context["resolved_against"]
  fs.writeFileSync(unstamped, JSON.stringify({ ...parsed, context }))
  let unbound = ""
  try {
    verifyResolvedIntent(unstamped, board)
  } catch (error) {
    unbound = error instanceof Error ? error.message : String(error)
  }
  expect(unbound).toContain("carries no context.resolved_against")
})

test("INTEGRATION, real engine: the documented grading path resolves first, so a stale intent cannot be used", () => {
  // `make grade-pt2399-core` runs this. The digest makes a stale resolved file
  // DETECTABLE; re-resolving on every grade makes it UNREACHABLE, which is the
  // half that matters since nothing can stop a hand-run of the engine.
  const repoRoot = path.resolve(import.meta.dir, "../..")
  const dir = freshTempScratch("pcb-grade-path-")
  const board = stagePlacedBoard(dir)
  // Plant a stale resolved intent - resolved against a DIFFERENT board - where
  // the grading path will look for it.
  const stale = path.join(dir, "resolved-intent.json")
  const other = path.join(dir, "other.kicad_pcb")
  fs.writeFileSync(other, `${placedBoardText()}\n`)
  resolveToFile(other, INTENT, stale, RULES)
  expect(() => verifyResolvedIntent(stale, board)).toThrow(/resolved against a different/)

  const result = grade(repoRoot, board, INTENT, RULES, dir)
  console.log(`  grade exit ${String(result.status)} after overwriting the planted stale intent`)
  // It overwrote the stale file rather than using it, so the grade is clean and
  // the file now binds to this board.
  expect(result.status).toBe(0)
  expect(() => verifyResolvedIntent(result.resolved, board)).not.toThrow()
  expect(result.output).toContain("PASS: 6 rule(s) ran, no violations")
})
