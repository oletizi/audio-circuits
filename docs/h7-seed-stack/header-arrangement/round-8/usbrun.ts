// Task 5 round 10: the Seed's USB pins 36 and 37 to J39's USB_DP / USB_DM pins (column 31, bus.ts: odd row x 56.61, even
// row x 54.07, y 3.27 + 30 x 2.54 = 79.47 at PART_SPACING_COLUMNS 20), straight, centre to centre, at the two Seed poses
// of results/seed-poses.jsonl that tie on area. Which Seed pin is D+ is not read here, so all four pairings are printed.
//     bun usbrun.ts > results/seed-usb-runs.txt
import { benchSeedPinPosition } from "../../../../circuits/h7-seed-bench/layout/seed.ts"
const J39 = [{ pin: "USB_DP (odd row)", x: 56.61, y: 79.47 }, { pin: "USB_DM (even row)", x: 54.07, y: 79.47 }]
for (const [rot, x, y] of [[0, 21, 38], [180, 36, 51]] as const) {
  for (const n of [36, 37]) {
    const p = benchSeedPinPosition({ x, y, rotation: rot, side: "top" }, n)
    console.log(`rotation ${rot}, J1 (${x}, ${y}): Seed pin ${n} at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}): ` +
      J39.map((j) => `${j.pin} ${Math.hypot(p.x - j.x, p.y - j.y).toFixed(2)}`).join(", "))
  }
}
