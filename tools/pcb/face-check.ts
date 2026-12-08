/**
 * EVERY FITTED PART ON THE FITTED FACE (h7 Seed bench board plan, Task 6, Review Focus 5; spec ruling 6: every fitted
 * part on the top face, the usual practice for a hand-soldered through-hole board - one face to solder from, the other
 * to inspect; the board codec's unfitted surface-mount footprints may go on either face, by room). The engine's seeder
 * never flips a part on its own, so a part on the bottom face is a deliberate or a mistaken flip, and this check names
 * it either way.
 *
 * THE PARTS (`facesFitted`): the parts fitted in seed-default - every model part on the board that is neither in
 * seed-default's not-fitted list nor in an option of an alternative that seed-default's choices leave out. An
 * alternative for which seed-default chooses no option (the control fits, which are per effect: `circuits/h7-seed-bench/
 * manifest.ts`) leaves out none of its options: each is fitted in some build, so each part of each is held to the face.
 *
 * The faces are read from the board with KiCad's own pcbnew (`./board-bodies.ts`). A listed part that is not on the
 * board is a finding, never skipped: a part nobody can find is a part nobody judged.
 */
import { bodiesByRef, readBoardBodies } from "./board-bodies.ts"
import { KEPT_CONFIGURATION, type Population } from "./kept-parts-check.ts"

const LAYER = { top: "F.Cu", bottom: "B.Cu" } as const

/** The designators of the parts fitted in seed-default, among `refs` (the model's parts on this board). */
export function facesFitted(manifest: Population, designators: Readonly<Record<string, string>>, refs: readonly string[]): readonly string[] {
  const notFitted = manifest.notFitted[KEPT_CONFIGURATION]
  if (notFitted === undefined) throw new Error(`the population manifest has no "${KEPT_CONFIGURATION}" not-fitted list; the face check reads the fitted parts from it and it is not defaulted`)
  const choices = manifest.choices[KEPT_CONFIGURATION]
  if (choices === undefined) throw new Error(`the population manifest has no "${KEPT_CONFIGURATION}" choices; the face check reads which options are fitted from it and it is not defaulted (write {} for none)`)
  const leftOut = manifest.alternatives.flatMap((alt) => {
    const chosen = choices[alt.id]
    return chosen === undefined ? [] : Object.entries(alt.options).filter(([option]) => option !== chosen).flatMap(([, ids]) => ids)
  })
  const excluded = new Set([...notFitted, ...leftOut].map((id) => {
    const ref = designators[id]
    if (ref === undefined) throw new Error(`the population manifest names ${id}, which the model's designators do not; the face check cannot tell which part on the board it is`)
    return ref
  }))
  return refs.filter((ref) => !excluded.has(ref))
}

/** Every part of `refs` not on `face` of the board, or not on the board at all; empty when each is on it. */
export function partsOnFace(boardPath: string, refs: readonly string[], face: "top"): string[] {
  const byRef = bodiesByRef(readBoardBodies(boardPath), boardPath)
  const out: string[] = []
  for (const ref of refs) {
    const body = byRef.get(ref)
    if (body === undefined) {
      out.push(`${ref}: a fitted part that is not on the board, so its face cannot be judged`)
      continue
    }
    if (body.side !== face) {
      out.push(`${ref} (${body.fpid}) is on the ${body.side} face (${LAYER[body.side]}) at (${body.x}, ${body.y}): a fitted part goes on the ${face} face (${LAYER[face]}; spec ruling 6)`)
    }
  }
  return out
}
