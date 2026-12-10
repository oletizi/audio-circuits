// Prints the boost metrics of two curve files and their differences (first - second).
//   bun tools/cat22-fit/g4-metrics-cli.ts <label-a> <curve-a.json> <label-b> <curve-b.json>
// Metrics only: no point of either curve is printed.
import { formatDifferences, readCurve, summarize } from "./g4-curves.ts"

const [labelA, pathA, labelB, pathB] = process.argv.slice(2)
if (labelA === undefined || pathA === undefined || labelB === undefined || pathB === undefined) {
  throw new Error("usage: g4-metrics-cli.ts <label-a> <curve-a.json> <label-b> <curve-b.json>")
}
const a = summarize(labelA, readCurve(pathA))
const b = summarize(labelB, readCurve(pathB))
for (const s of [a, b]) {
  const m = s.metrics
  console.log(`${s.label}: input ${s.inputSpanDb[0].toFixed(2)}..${s.inputSpanDb[1].toFixed(2)} dB; ` +
    `90% ${m.ninetyInputDb.toFixed(3)}, 10% ${m.tenInputDb.toFixed(3)} dB input`)
}
console.log(formatDifferences(a, b))
