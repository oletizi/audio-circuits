/**
 * Every committed copy of a one-page repair's `opgen.py` must be byte-identical to every other.
 *
 * WHY THIS TEST EXISTS. `drafted/<circuit>/<board>/repair/opgen.py` is the akcli op-list writer for
 * a ONE-PAGE board's repair, and two pages carry a copy of it - the CMOS chaos LFO's and the VCO
 * current drive's. `TOOLING.md`'s rule is that *"a class of repair earns automation once it has been
 * seen on two boards. One sighting is not a pattern"*, so two copies are a promotion waiting for a
 * home in `draughting/pages/`, which has no slot for a one-page repair yet. What made the delay a
 * DEFECT rather than a deferral was that nothing detected divergence: the copies could drift apart
 * silently, and a fix applied to one would quietly not reach the other.
 *
 * This is the cheap half of the promotion, and it is the half that fails. It does not say the copies
 * should exist; it says that while they do, they are one file.
 *
 * It globs rather than naming the two paths, so a third one-page repair is covered the day it is
 * committed without anybody remembering to add it here.
 */
import { describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"

const root = moduleRepoRoot()

/** Every `drafted/<circuit>/<board>/repair/opgen.py` on disk, as repo-relative paths. */
function opgenCopies(): string[] {
  const drafted = path.join(root, "drafted")
  const out: string[] = []
  for (const circuit of fs.readdirSync(drafted)) {
    const circuitDir = path.join(drafted, circuit)
    if (!fs.statSync(circuitDir).isDirectory()) continue
    for (const board of fs.readdirSync(circuitDir)) {
      const file = path.join(circuitDir, board, "repair", "opgen.py")
      if (fs.existsSync(file)) out.push(path.relative(root, file))
    }
  }
  return out.sort()
}

describe("the one-page repair op-list writer", () => {
  const copies = opgenCopies()

  test("is committed in more than one place, which is what makes the identity check necessary", () => {
    // If this ever drops to one copy the file was promoted or a page was removed; the identity
    // assertion below would then pass vacuously, so say so here rather than letting it go quiet.
    //
    // THIS ASSERTION READ `toBeGreaterThan(0)` UNTIL 2026-12-11, WHICH CANNOT FAIL IN THE CASE THE
    // COMMENT ABOVE DESCRIBES: with one copy, `1 > 0` passes, and a Set of one digest has size 1 so
    // the identity test passes too - both green in exactly the situation this test was written to
    // catch. It is the shape the round that added this file had just named - a guard named for what
    // it is FOR ("more than one place") rather than for what it COMPARES (zero) - committed inside
    // the file added to close that class of defect.
    if (copies.length < 2) {
      throw new Error(
        `this test exists because the op-list writer is committed in more than one place, and the ` +
          `glob now finds ${copies.length}: ${copies.join(", ") || "(none)"}. With fewer than two ` +
          "copies the identity assertion below cannot fail, so it would pass vacuously and go quiet. " +
          "If the file was promoted into draughting/pages/, or a one-page repair was removed, delete " +
          "this test file in that change rather than leaving a check that compares nothing. If the " +
          "glob is simply not finding the copies, fix opgenCopies() - a search that finds nothing is " +
          "not a repository with nothing in it.",
      )
    }
    expect(copies.length).toBeGreaterThan(1)
  })

  test("is byte-identical in every copy", () => {
    const digests = copies.map((p) => ({
      path: p,
      sha256: createHash("sha256").update(fs.readFileSync(path.join(root, p))).digest("hex"),
      bytes: fs.statSync(path.join(root, p)).size,
    }))
    const distinct = new Set(digests.map((d) => d.sha256))
    if (distinct.size > 1) {
      const listed = digests.map((d) => `  ${d.path}  ${d.bytes} bytes  ${d.sha256}`).join("\n")
      throw new Error(
        `the committed copies of a one-page repair's opgen.py have diverged:\n${listed}\n` +
          "They are maintained as one file. Decide which copy is right, copy it over the others, and " +
          "re-run each page's repair/replay.sh - a change to opgen.py that moves a page's bytes is a " +
          "finding, not a nuisance. If the copies now need to differ, that is the signal to promote the " +
          "file into draughting/pages/ rather than to weaken this test.",
      )
    }
    expect(distinct.size).toBe(1)
  })
})
