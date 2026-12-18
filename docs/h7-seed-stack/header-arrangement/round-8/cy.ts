// Task 5 round 8: every part's courtyard on each committed stack board (tools/pcb/board-outline.ts placedCourtyards), written
// to cy.json beside this file. Only each courtyard's size is used (packz.ts), never its position, so the parked positions
// on the boards do not matter.   bun docs/h7-seed-stack/header-arrangement/round-8/cy.ts
import fs from "node:fs"
import path from "node:path"
import { placedCourtyards } from "../../../../tools/pcb/board-outline.ts"
const R = path.resolve(import.meta.dir, "../../../../drafted/h7-seed-stack")
const out: Record<string, Record<string, number[]>> = {}
for (const b of ["power", "bypass", "audio-in", "audio-out", "io", "seed"]) {
  const p = `${R}/h7-seed-stack-${b}/h7-seed-stack-${b}.kicad_pcb`
  out[b] = Object.fromEntries(placedCourtyards(fs.readFileSync(p, "utf8"), p).map((c) => [c.ref, [c.box.x0, c.box.y0, c.box.x1, c.box.y1]]))
}
fs.writeFileSync(path.join(import.meta.dir, "cy.json"), JSON.stringify(out))
