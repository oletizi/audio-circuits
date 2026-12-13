/**
 * Prints the seed-rotation study's numbers as a Markdown table (one row per orientation), for the report.
 * Run: bun docs/h7-seed-prototype/seed-rotation/table.ts
 */
import { ANGLES, orient, PLUG_LENGTH, PLUG_VOLUME, MODULE_VOLUME, SEED_Z, OBSTACLES, type Orientation } from "./study.ts"

const f = (v: number): string => v.toFixed(2)

function collisions(o: Orientation): string {
  const byTarget = new Map<string, string[]>()
  for (const h of o.hits) byTarget.set(h.target, [...(byTarget.get(h.target) ?? []), h.label])
  return [...byTarget.entries()].map(([t, ls]) => `${t}: ${ls.join(", ")}`).join("; ") || "none"
}

const rows = ANGLES.map(orient)
console.log("| angle | mouth faces | free straight length | first obstacle | full 35 overmold fits | right-angle room depth | collisions | inside board | socket tails under a pot | our module fits |")
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
for (const o of rows) {
  const corner = o.cornerFirst !== undefined && o.cornerFirst < o.free ? ` (a corner boss allowance, height not in the data, is met first at ${f(o.cornerFirst)})` : ""
  console.log(
    `| ${o.angle} | ${o.faces} | ${f(o.free)} | ${o.firstHit}${corner} | ${o.fullFits ? "yes" : "no"} | ${Number.isNaN(o.rightAngle.depth) ? "" : `${f(o.rightAngle.depth)} to `}${o.rightAngle.floor} | ${collisions(o)} | ${o.inside ? "yes" : `no (${o.outsideParts.join(", ")})`} | ${o.tailsUnder.length > 0 ? `yes (${o.tailsUnder.join(", ")})` : "no"} | ${o.moduleFits ? "yes" : `no: ${o.moduleCrosses.join(", ")}`} |`,
  )
}
console.log(`\nplug ${f(PLUG_LENGTH)} long, z ${f(PLUG_VOLUME.zMin)}..${f(PLUG_VOLUME.zMax)}; Seed z ${f(SEED_Z.zMin)}..${f(SEED_Z.zMax)}; module z ${f(MODULE_VOLUME.zMin)}..${f(MODULE_VOLUME.zMax)}`)
for (const o of OBSTACLES.filter((s) => s.kind !== "leads")) console.log(`${o.label}: z ${f(Math.max(o.zMin, -999))}..${f(Math.min(o.zMax, 999))}`)
