/**
 * WRITE THE RESOLVED INTENT, AND BIND IT TO THE BOARD IT WAS RESOLVED AGAINST.
 *
 * `./resolve-intent-zones.ts` turns the approved intent's FRACTIONS into rects
 * and a compass edge against a `Bounds`. This file is the other half: it adds
 * the mounting hardware's keepouts, writes the artifact, stamps it with the
 * board it came from, and refuses to let a stale one be used.
 *
 * **THE SPLIT IS THE RESPONSIBILITY, not the line count.** Resolving a fraction
 * is a pure function of an intent and a rectangle; writing a derived artifact
 * and keeping it honest about its provenance is a different job with different
 * failure modes, and the second one is where the staleness lives.
 */
import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { derivedHardware, mountingHoleRule } from "./mounting-hardware.ts"
import {
  declaredEnvelopePolygon, declaredEnvelopeSize, longEdge, POLYGON_TOLERANCE_MM, outlineBounds, outlineShape, requireDeclaredPolygon, requireDeclaredSize, resolveIntentZones,
  type Bounds, type OutlineShape,
} from "./resolve-intent-zones.ts"
import { declaredPanelBoard, loadPanelSelection, type PanelSelection } from "./panel-intent.ts"
import { declaredSizeBounds, requireDeclaredSizeBounds, type SideBound } from "./zone-bounds.ts"

interface Record_ {
  [key: string]: unknown
}

function asRecord(value: unknown, where: string): Record_ {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where}: expected a JSON object`)
  }
  return value as Record_
}

function asArray(value: unknown, where: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: expected a JSON array`)
  return value
}

/**
 * The resolved intent with the mounting hardware's keepouts and `must_lock`
 * references added, derived from the outline and the approved rule.
 *
 * WHY THIS IS A SECOND DERIVATION IN THE SAME FILE AND NOT A SECOND TOOL. The
 * approved `floorplan-intent.json` says of its own empty `keepouts` array that
 * the four coordinates are derived *"exactly as the mounting-hole keepouts
 * are"* - the same construct as the zone fractions, for the same reason: a
 * coordinate approved before the outline existed would be stale the moment the
 * outline moved. One resolver means one place where the approved file turns
 * into the file the engine reads, so the two halves cannot disagree about which
 * outline they resolved against.
 */
function withHardware(resolved: Record_, boardText: string, boardWhere: string, rulesPath: string, bounds: Bounds): Record_ {
  const rule = mountingHoleRule(JSON.parse(fs.readFileSync(rulesPath, "utf8")), rulesPath)
  const hardware = derivedHardware(boardText, boardWhere, bounds, rule)
  const existing = asArray(resolved["keepouts"], `${boardWhere}: keepouts`)
  if (existing.length > 0) {
    throw new Error(
      `the intent already carries ${existing.length} keepout(s). The approved file declares none, ` +
        "so a keepout in it is either this tool's own output being resolved a second time or a " +
        "hand-written coordinate. Resolve from the approved file, never from a resolved one.",
    )
  }
  const mustLock = asArray(resolved["must_lock"], `${boardWhere}: must_lock`).map(String)
  // De-duplicated, because a must_lock entry repeated is a rule stated twice
  // and a reader cannot tell which one is the derived half.
  const locks = [...new Set([...mustLock, ...hardware.mustLock])]
  return { ...resolved, keepouts: hardware.keepouts, must_lock: locks }
}

/**
 * A panel board's hardware: the keep-outs and locks `./panel-intent.ts` derived from the board's geometry. The rules
 * file must SAY the holes are the geometry's (`anchors.mounting_holes.source: "board-geometry"`), so a corner rule left
 * in it refuses instead of being silently ignored, and a missing declaration is not read as "no holes".
 */
function withPanelHardware(resolved: Record_, rulesPath: string, panel: PanelSelection): Record_ {
  const rules = asRecord(JSON.parse(fs.readFileSync(rulesPath, "utf8")), rulesPath)
  const holes = asRecord(asRecord(rules["anchors"], `${rulesPath}: anchors`)["mounting_holes"], `${rulesPath}: anchors.mounting_holes`)
  if (holes["source"] !== "board-geometry" || Object.keys(holes).some((k) => !["source", "why"].includes(k))) {
    throw new Error(
      `${rulesPath}: anchors.mounting_holes must be { source "board-geometry", why } for a panel board: its holes are fixed by the ` +
        "board's geometry, not derived from four corners, and a corner rule here would be a second statement of them that nothing reads.",
    )
  }
  const existing = asArray(resolved["keepouts"], `${rulesPath}: keepouts`)
  if (existing.length > 0) {
    throw new Error(`the intent already carries ${existing.length} keepout(s). A panel board's keep-outs are derived from its geometry; resolve from the approved file, never from a resolved one.`)
  }
  const mustLock = asArray(resolved["must_lock"], `${rulesPath}: must_lock`).map(String)
  return { ...resolved, keepouts: panel.keepouts, must_lock: [...new Set([...mustLock, ...panel.mustLock])] }
}

function ringBounds(ring: PanelSelection["outline"]): Bounds {
  const xs = ring.map((p) => p.x)
  const ys = ring.map((p) => p.y)
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

/**
 * The block a resolved intent carries naming the board it was resolved against.
 *
 * **WHY A RESOLVED INTENT HAS TO SAY WHAT IT WAS RESOLVED AGAINST.** The
 * resolved file is a SEPARATE artifact handed to the engine as a separate
 * argument - `check_floorplan.py <board> --intent <resolved>` - and the engine
 * does not re-derive the outline from the board to check it. Its only reference
 * to a board used to be the `board` path copied out of the approved file, so a
 * resolved file left on disk from before an outline change could grade a
 * RESIZED board against the old zone rect and the old keepout circles and
 * report a pass. That is exactly the staleness the fraction construct exists to
 * prevent, reintroduced one level down where nothing was looking for it.
 *
 * So the resolution records the outline, the declared size and a digest of the
 * board's bytes, and `verifyResolvedIntent` refuses a mismatch. The digest is
 * over the WHOLE board rather than the outline alone: a placement is graded
 * against this file too, and a board whose parts moved is a different grading
 * subject even when its edge did not.
 */
export interface ResolvedAgainst {
  readonly board: string
  readonly outline: readonly [number, number, number, number]
  readonly size_mm: readonly [number, number] | null
  readonly board_sha256: string
  readonly note: string
  /** Present only for a polygon outline: the zones were resolved against its bounding box, and this says so. */
  readonly outline_shape?: OutlineShape
  /** Present only for a panel board (`envelope.panel_board`): the board of the panel the outline is. */
  readonly panel_board?: string
}

/**
 * **A POINTER WRITTEN WHILE MOVING CODE IS THE ONE THAT ROTS, and both of this
 * module's did.** The `note` below said `verifyResolvedIntent` was in
 * `resolve-intent-zones.ts`, and that file's docstring said `resolveIntentZones`
 * printed the unchecked-size line. Both sentences were TRUE where they were
 * written and both were moved verbatim into their new home - which is exactly
 * the move that falsifies a self-reference, because a pointer to "this file"
 * written as a path survives the cut while its subject does not. The round that
 * introduced them was the round that FIXED the same class of defect two files
 * over (`m6`), so care was not the missing ingredient.
 *
 * What would have caught them is not more care but a different kind of check:
 * the first-round sweep verified that every path string RESOLVES TO A FILE, and
 * both of these did - they named a real file, just not the right one. A pointer
 * that is wrong about WHICH module is invisible to an existence check, and the
 * cheap discipline is to re-read a moved block's own self-references as part of
 * moving it rather than to trust that moved text is still true.
 *
 * AND THIS ONE SHIPPED INSIDE THE ARTIFACT: the `note` is written into every
 * resolved intent, so the wrong pointer travelled to anyone reading a derived
 * file, which is a place a later agent would reasonably trust.
 *
 * The stamp lives at `context.resolved_against`, NOT at the top level, and the
 * engine is why: `check_floorplan.py` validates its intent schema strictly and
 * refuses an unknown top-level key -
 * `unknown top-level key(s): resolved_against. Known keys: blocks, board,
 * context, ...` - which is the right behaviour and is how this was found.
 * `context` is the one key it carries without interpreting, which is exactly
 * what a provenance stamp needs.
 */
const RESOLVED_AGAINST = "resolved_against"

function resolvedAgainst(boardPath: string, boardText: string, bounds: Bounds, size: readonly [number, number] | undefined, panel?: PanelSelection): ResolvedAgainst {
  const shape: OutlineShape | undefined = panel === undefined
    ? outlineShape(boardText, boardPath)
    : {
        kind: "polygon",
        vertices: panel.outline.length - 1,
        note:
          `the panel board "${panel.board}" is a ${panel.outline.length - 1}-vertex polygon, selected by name from the panel model ` +
          `(tools/pcb/panel-intent.ts), and every zone was resolved against its bounding box [${bounds.x0}, ${bounds.y0}, ${bounds.x1}, ${bounds.y1}], ` +
          "not against the polygon and not against the panel: a zone can reach into a corner allowance or a notch the outline cuts away, " +
          "and the engine's legality check against the board edge is what catches a part placed there.",
      }
  return {
    ...(shape === undefined ? {} : { outline_shape: shape }),
    ...(panel === undefined ? {} : { panel_board: panel.board }),
    board: boardPath,
    outline: [bounds.x0, bounds.y0, bounds.x1, bounds.y1],
    size_mm: size === undefined ? null : [size[0], size[1]],
    board_sha256: createHash("sha256").update(boardText).digest("hex"),
    note:
      "The board this file was resolved against. Every zone rect, compass edge and keepout circle " +
      "below is derived from that outline, and the engine does not re-derive it - so a resolved " +
      "intent used against a different board would grade the wrong rectangle and report a pass. " +
      "tools/pcb/resolved-intent.ts's verifyResolvedIntent refuses that, and " +
      "`make -C <board-dir> pcb-grade` runs the resolve first so it cannot be skipped. Regenerate with " +
      "`make -C <board-dir> pcb-resolve` (pt2399-core's alias: `make resolve-pt2399-core`); this file is " +
      "derived and belongs under build/.",
  }
}

/**
 * Refuses unless `resolvedPath` was resolved against `boardPath` as it stands.
 *
 * A resolved intent with no `resolved_against` block is REFUSED rather than
 * accepted: it was written before this guard existed, and the whole point is
 * that an unbound resolved file is the thing that can silently grade the wrong
 * board. `make -C <board-dir> pcb-resolve` rewrites it in seconds.
 */
export function verifyResolvedIntent(resolvedPath: string, boardPath: string): ResolvedAgainst {
  for (const file of [resolvedPath, boardPath]) {
    if (!fs.existsSync(file)) throw new Error(`${file} does not exist`)
  }
  const resolved = asRecord(JSON.parse(fs.readFileSync(resolvedPath, "utf8")), resolvedPath)
  const context = asRecord(resolved["context"] ?? {}, `${resolvedPath}: context`)
  const block = context[RESOLVED_AGAINST]
  if (block === undefined) {
    throw new Error(
      `${resolvedPath} carries no context.${RESOLVED_AGAINST} block, so there is nothing to check ` +
        "it " +
        "against. An unbound resolved intent can grade a board it was not resolved for and " +
        `report a pass. Rewrite it: make -C ${path.dirname(boardPath)} pcb-resolve (pt2399-core: make resolve-pt2399-core)`,
    )
  }
  const stamp = asRecord(block, `${resolvedPath}: ${RESOLVED_AGAINST}`)
  const digest = createHash("sha256").update(fs.readFileSync(boardPath, "utf8")).digest("hex")
  if (stamp["board_sha256"] !== digest) {
    throw new Error(
      `${resolvedPath} was resolved against a different ${boardPath}.\n` +
        `  resolved against sha256 ${String(stamp["board_sha256"]).slice(0, 16)}...\n` +
        `  the board on disk is   ${digest.slice(0, 16)}...\n` +
        "Every zone rect and keepout circle in that file is derived from the board's outline, and " +
        "the engine does not re-derive it - so grading with this file would check the wrong " +
        "rectangle and could report a pass for a placement that is wrong for this board. " +
        `Rewrite it: make -C ${path.dirname(boardPath)} pcb-resolve (pt2399-core: make resolve-pt2399-core)`,
    )
  }
  return stamp as unknown as ResolvedAgainst
}

/** Read the board and the approved intent, write the resolved intent, return where it went. */
export function resolveToFile(
  boardPath: string,
  intentPath: string,
  outPath: string,
  rulesPath: string,
  panel?: PanelSelection,
): string {
  for (const file of [boardPath, intentPath, rulesPath]) {
    if (!fs.existsSync(file)) throw new Error(`${file} does not exist`)
  }
  const boardText = fs.readFileSync(boardPath, "utf8")
  const intent: unknown = JSON.parse(fs.readFileSync(intentPath, "utf8"))
  // A PANEL BOARD (`envelope.panel_board`) resolves against the selection `./panel-intent.ts` made from the panel
  // model, and only that one: an intent naming a panel board with no selection, or with another board's, refuses.
  const named = declaredPanelBoard(intent, intentPath)
  if (named !== undefined && panel?.board !== named) {
    throw new Error(
      `${intentPath} names panel board "${named}", and ${panel === undefined ? "no panel selection was given" : `the selection given is "${panel.board}"`}. ` +
        "Resolve through `make -C <board-dir> pcb-resolve` (or loadPanelSelection), which selects it from the board's panel model.",
    )
  }
  if (named === undefined && panel !== undefined) {
    throw new Error(`${intentPath} names no panel board, and a panel selection ("${panel.board}") was given; an intent for a whole board resolves against the board's outline.`)
  }
  const bounds = panel === undefined ? outlineBounds(boardText, boardPath) : ringBounds(panel.outline)
  // THE GUARD AGAINST A RESIZED BOARD, and it is here rather than inside
  // `resolveIntentZones` because this is the function that has a real board.
  // Every consumer of a resolved intent goes through this path - the CLI below,
  // and anything that resolves from files - so a board quietly resized away
  // from the owner's declared size cannot reach the seeder or the grader.
  const size = requireDeclaredSize(intent, bounds, intentPath, boardPath)
  requireDeclaredPolygon(intent, boardText, intentPath, boardPath)
  requireDeclaredSizeBounds(intent, bounds, intentPath, boardPath)
  const zoned = resolveIntentZones(intent, bounds, intentPath)
  const resolved = panel === undefined
    ? withHardware(zoned, boardText, boardPath, rulesPath, bounds)
    : withPanelHardware(zoned, rulesPath, panel)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  const context = asRecord(resolved["context"] ?? {}, `${intentPath}: context`)
  const stamped = {
    ...resolved,
    context: { ...context, [RESOLVED_AGAINST]: resolvedAgainst(boardPath, boardText, bounds, size, panel) },
  }
  fs.writeFileSync(outPath, `${JSON.stringify(stamped, null, 2)}\n`)
  return outPath
}

if (import.meta.main) {
  const [board, intent, out, rules] = process.argv.slice(2)
  if (board === undefined || intent === undefined || out === undefined || rules === undefined) {
    throw new Error(
      "usage: bun tools/pcb/resolved-intent.ts <board.kicad_pcb> <approved-intent.json> " +
        "<resolved-intent.json> <placement-rules.json>\n" +
        "  The resolved file is a derived artifact: it belongs in a run directory under build/, " +
        "never beside the approved one.\n" +
        "  <placement-rules.json> is REQUIRED and not optional, because the mounting-hole " +
        "keepouts are derived from its anchors.mounting_holes rule. An optional rules file would " +
        "mean a run that silently resolved to zero keepouts and graded a board with no " +
        "hardware clearance at all, which reads exactly like a clean pass.",
    )
  }
  const boardText = fs.readFileSync(board, "utf8")
  const intentJson: unknown = JSON.parse(fs.readFileSync(intent, "utf8"))
  const panel = await loadPanelSelection(board, intentJson, intent, boardText)
  const written = resolveToFile(board, intent, out, rules, panel)
  const bounds = panel === undefined ? outlineBounds(boardText, board) : ringBounds(panel.outline)
  console.log(
    `resolved against ${(bounds.x1 - bounds.x0).toFixed(2)} x ${(bounds.y1 - bounds.y0).toFixed(2)} mm ` +
      `outline at (${bounds.x0.toFixed(2)}, ${bounds.y0.toFixed(2)}); long edge ${longEdge(bounds)}`,
  )
  // SAID OUT LOUD EITHER WAY. An intent with no declared size is a legitimate
  // state - the engine reads the outline from the board and most boards' sizes
  // are nobody's ruling - but a guard that does not run must never read like one
  // that passed.
  const size = declaredEnvelopeSize(intentJson, intent)
  const polygon = declaredEnvelopePolygon(intentJson, intent)
  const sized = declaredSizeBounds(intentJson, intent)
  const side = (b: SideBound): string => `${b.min ?? "-"}..${b.max ?? "-"}`
  console.log(
    panel !== undefined
      ? `outline is panel board "${panel.board}" (${panel.outline.length - 1} vertices), selected by name from the panel model; every vertex is on the board's Edge.Cuts to 0.001 mm; ${panel.keepouts.length} keep-out(s) and ${panel.mustLock.length} lock(s) derived from its geometry`
      : polygon !== undefined
        ? `outline matches the declared envelope.polygon (${polygon.length - 1} vertices) to ${POLYGON_TOLERANCE_MM} mm`
        : sized !== undefined
          ? `outline is inside the declared envelope.size_bounds_mm: width ${side(sized.width)}, height ${side(sized.height)} mm; panel edge ${sized.panelEdge ?? "not declared"}`
          : size === undefined
          ? `${intent} declares no envelope.size_mm or envelope.polygon, so THE OUTLINE WAS NOT CHECKED against anything`
          : `outline size matches the declared envelope.size_mm of ${size[0]} x ${size[1]} mm`,
  )
  const shape = panel === undefined ? outlineShape(boardText, board) : undefined
  if (shape !== undefined) console.log(`NOTE: ${shape.note}`)
  const stamp = verifyResolvedIntent(written, board)
  if (stamp.outline_shape !== undefined && panel !== undefined) console.log(`NOTE: ${stamp.outline_shape.note}`)
  console.log(
    `bound to ${path.basename(board)} sha256 ${stamp.board_sha256.slice(0, 16)}... ` +
      `outline [${stamp.outline.join(", ")}]`,
  )
  console.log(`wrote ${written}`)
}
