// Task 5 round 11 (G363: the Seed faces south, rotation 180): the Seed board's derived figures at SEED_J1, read from
// circuits/h7-seed-stack/layout/board-geometry.ts, by the bench's own functions. Prints J2's pose, the sockets'
// courtyards (1.77 round the pins), the three volumes' plan and z, the audio pins and USB pins. A record of what the
// Seed intent and placement-rules.json seed.pose / seed.access were rewritten from.
//     bun seed11.ts
import { SEED_J1 } from "../../../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { benchSeedVolumes } from "../../../../circuits/h7-seed-bench/layout/volumes.ts"
import { benchSeedPinPosition, benchSocketPoses, checkBenchSocketPair, socketPad } from "../../../../circuits/h7-seed-bench/layout/seed.ts"
type Bx = [number, number, number, number]
const r2 = (v: number): number => Math.round(v * 100) / 100
const bb = (pts: readonly { x: number; y: number }[]): Bx => [r2(Math.min(...pts.map((p) => p.x))), r2(Math.min(...pts.map((p) => p.y))), r2(Math.max(...pts.map((p) => p.x))), r2(Math.max(...pts.map((p) => p.y)))]
const pair = benchSocketPoses(SEED_J1)
checkBenchSocketPair(pair, "seed11")
console.log("J1", JSON.stringify(pair.J1), "J2", JSON.stringify(pair.J2))
for (const r of ["J1", "J2"] as const) {
  const b = bb(Array.from({ length: 20 }, (_, i) => socketPad(pair[r], i + 1)))
  console.log(r, "pads", JSON.stringify(b), "courtyard", JSON.stringify([r2(b[0] - 1.77), r2(b[1] - 1.77), r2(b[2] + 1.77), r2(b[3] + 1.77)]))
}
for (const v of benchSeedVolumes(SEED_J1)) console.log("volume", JSON.stringify(v.name), JSON.stringify(bb(v.polygon)), JSON.stringify(v))
for (const p of [16, 17, 18, 19, 36, 37, 21, 38]) { const q = benchSeedPinPosition(SEED_J1, p); console.log("pin", p, r2(q.x), r2(q.y)) }
