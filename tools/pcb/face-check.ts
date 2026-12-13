/**
 * EVERY FITTED PART ON THE FITTED FACE (h7 Seed bench board plan, Task 6, Review Focus 5; spec ruling 6: every fitted
 * part on the top face, the usual practice for a hand-soldered through-hole board - one face to solder from, the other
 * to inspect; until the owner's G343 it went on: the board codec's unfitted surface-mount footprints may go on either
 * face, by room). The engine's seeder
 * never flips a part on its own, so a part on the bottom face is a deliberate or a mistaken flip, and this check names
 * it either way.
 *
 * THE PARTS (`facesFitted`), by controller ruling R6 (docs/h7-seed-bench/decisions.md): every model part on the board
 * that is fitted in ANY configuration of the population manifest, not only in seed-default. A part is fitted in a
 * configuration unless it is in that configuration's not-fitted list or in an option of an alternative that the
 * configuration's choices leave out; an alternative for which a configuration chooses no option (the control fits,
 * which are per effect) leaves none of its options out, since each is fitted in some build.
 * - a part fitted in seed-default is held to the fitted face, whatever its mounting;
 * - a part fitted only in another configuration is held to it when it is through-hole, and may sit on either face when
 *   it is surface-mount (spec ruling 6 as written before G343, "by room"). Surface-mount is read from the board: a
 *   footprint none of whose pads passes through the board. On the h7 bench this branch had the board codec's path;
 *   since G343 the bench has one configuration, so every part is held to the top face, and the branch stays for a board
 *   with a second configuration (ruling R37i; tests/fixtures/pcb/layout-checks/ exercises it).
 *
 * The faces are read from the board with KiCad's own pcbnew (`./board-bodies.ts`). A listed part that is not on the
 * board is a finding, never skipped: a part nobody can find is a part nobody judged.
 */
import { bodiesByRef, readBoardBodies, type BoardBody } from "./board-bodies.ts"
import { KEPT_CONFIGURATION, type Population } from "./kept-parts-check.ts"

const LAYER = { top: "F.Cu", bottom: "B.Cu" } as const

/** The parts the face check holds, by designator, split by where they are fitted. */
export interface FacesFitted {
  /** Fitted in seed-default: held to the fitted face. */
  readonly seedDefault: readonly string[]
  /** Fitted only in another configuration: held to the fitted face when through-hole. */
  readonly otherConfigurations: readonly string[]
  /** The names of those other configurations, for the findings. */
  readonly others: readonly string[]
}

/** The designators of the parts fitted in `configuration`, among `refs` (the model's parts on this board). */
function fittedIn(manifest: Population, configuration: string, designators: Readonly<Record<string, string>>, refs: readonly string[]): ReadonlySet<string> {
  const notFitted = manifest.notFitted[configuration]
  if (notFitted === undefined) throw new Error(`the population manifest has no "${configuration}" not-fitted list; the face check reads the fitted parts from it and it is not defaulted (write [] for none)`)
  const choices = manifest.choices[configuration]
  if (choices === undefined) throw new Error(`the population manifest has no "${configuration}" choices; the face check reads which options are fitted from it and it is not defaulted (write {} for none)`)
  const leftOut = manifest.alternatives.flatMap((alt) => {
    const chosen = choices[alt.id]
    return chosen === undefined ? [] : Object.entries(alt.options).filter(([option]) => option !== chosen).flatMap(([, ids]) => ids)
  })
  const excluded = new Set([...notFitted, ...leftOut].map((id) => {
    const ref = designators[id]
    if (ref === undefined) throw new Error(`the population manifest names ${id} (${configuration}), which the model's designators do not; the face check cannot tell which part on the board it is`)
    return ref
  }))
  return new Set(refs.filter((ref) => !excluded.has(ref)))
}

/** Every part fitted in some configuration of the manifest, split into seed-default's and the others' (R6). */
export function facesFitted(manifest: Population, designators: Readonly<Record<string, string>>, refs: readonly string[]): FacesFitted {
  const configurations = Object.keys(manifest.notFitted)
  if (!configurations.includes(KEPT_CONFIGURATION)) {
    throw new Error(`the population manifest has no "${KEPT_CONFIGURATION}" not-fitted list; the face check reads the fitted parts from it and it is not defaulted`)
  }
  for (const c of Object.keys(manifest.choices)) {
    if (!configurations.includes(c)) throw new Error(`the population manifest has choices for "${c}" but no not-fitted list for it; a configuration is declared in both, and neither is defaulted`)
  }
  const seed = fittedIn(manifest, KEPT_CONFIGURATION, designators, refs)
  const others = configurations.filter((c) => c !== KEPT_CONFIGURATION)
  const elsewhere = new Set(others.flatMap((c) => [...fittedIn(manifest, c, designators, refs)]))
  return {
    seedDefault: refs.filter((ref) => seed.has(ref)),
    otherConfigurations: refs.filter((ref) => !seed.has(ref) && elsewhere.has(ref)),
    others,
  }
}

const throughHole = (body: BoardBody): boolean => body.pads.some((p) => p.through)

function onFace(body: BoardBody, face: "top", why: string): string | undefined {
  if (body.side === face) return undefined
  return `${body.ref} (${body.fpid}) is on the ${body.side} face (${LAYER[body.side]}) at (${body.x}, ${body.y}): ${why}, so it goes on the ${face} face (${LAYER[face]}; spec ruling 6)`
}

/** The face findings on bodies already read; `where` names the board in a refusal. */
export function faceFindings(bodies: readonly BoardBody[], fitted: FacesFitted, face: "top", where: string): string[] {
  const byRef = bodiesByRef(bodies, where)
  const out: string[] = []
  const missing = (ref: string): string => `${ref}: a fitted part that is not on the board, so its face cannot be judged`
  for (const ref of fitted.seedDefault) {
    const body = byRef.get(ref)
    const finding = body === undefined ? missing(ref) : onFace(body, face, "a part fitted in seed-default")
    if (finding !== undefined) out.push(finding)
  }
  for (const ref of fitted.otherConfigurations) {
    const body = byRef.get(ref)
    if (body === undefined) {
      out.push(missing(ref))
      continue
    }
    if (!throughHole(body)) continue
    const finding = onFace(body, face, `a through-hole part fitted in ${fitted.others.join(" or ")} (R6)`)
    if (finding !== undefined) out.push(finding)
  }
  return out
}

/** Every held part not on `face` of the board, or not on the board at all; empty when each is where it belongs. */
export function fittedOnFace(boardPath: string, fitted: FacesFitted, face: "top"): string[] {
  return faceFindings(readBoardBodies(boardPath), fitted, face, boardPath)
}

/** Every part of `refs` not on `face` of the board, or not on the board at all, whatever its mounting. */
export function partsOnFace(boardPath: string, refs: readonly string[], face: "top"): string[] {
  return faceFindings(readBoardBodies(boardPath), { seedDefault: refs, otherConfigurations: [], others: [] }, face, boardPath)
}
