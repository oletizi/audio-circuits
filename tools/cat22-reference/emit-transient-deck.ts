// Prints the stock NOMINAL reference transient deck for a 1000 Hz sine, 0 V offset, at the given
// amplitude and settings. It imports only network.ts, so historical-deck.sh can copy it into a
// worktree of an older commit and emit that commit's deck with the same arguments.
//   bun tools/cat22-reference/emit-transient-deck.ts <amplitude> <stepSeconds> <stopSeconds> <saveFromSeconds> <maxStepSeconds>
import { NOMINAL, referenceTransientDeck } from "../../circuits/cat22/reference/network.ts"

const NAMES = ["amplitude", "stepSeconds", "stopSeconds", "saveFromSeconds", "maxStepSeconds"] as const

const args = process.argv.slice(2)
if (args.length !== NAMES.length) throw new Error(`emit-transient-deck: expected ${NAMES.join(" ")}, got ${args.length} argument(s)`)
const values = args.map((a, i) => {
  const v = Number(a)
  if (a.trim() === "" || !Number.isFinite(v)) throw new Error(`emit-transient-deck: ${NAMES[i]} "${a}" is not a finite number`)
  return v
})
const [amplitude, stepSeconds, stopSeconds, saveFromSeconds, maxStepSeconds] = values
if (amplitude === undefined || stepSeconds === undefined || stopSeconds === undefined
  || saveFromSeconds === undefined || maxStepSeconds === undefined) {
  throw new Error("emit-transient-deck: an argument is missing")
}
const deck = referenceTransientDeck("stock", NOMINAL, { kind: "sine", amplitude, frequencyHz: 1000, offset: 0 },
  { stepSeconds, stopSeconds, saveFromSeconds, maxStepSeconds })
process.stdout.write(deck.netlist.endsWith("\n") ? deck.netlist : `${deck.netlist}\n`)
