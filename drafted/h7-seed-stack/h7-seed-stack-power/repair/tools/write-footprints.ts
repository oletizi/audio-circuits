/**
 * The last repair step of every h7-seed-stack-power page (power and bus): the model's footprints into the pages' Footprint
 * fields, by the stack's shared writer (`drafted/h7-seed-stack/tools/write-footprints.ts`, copied from the bench's and
 * given the network as a parameter). This board's network is `h7SeedStackPower()`; its designators are `STACK_DESIGNATORS`.
 *
 * usage: bun write-footprints.ts <tables-dir> <pages-dir> <block> [<block> ...]      (from the repository root)
 */
import { h7SeedStackPower } from "../../../../../circuits/h7-seed-stack/drawing/power.ts"
import { STACK_DESIGNATORS } from "../../../../../circuits/h7-seed-stack/drawing/designators.ts"
import { writeFootprints } from "../../../tools/write-footprints.ts"

writeFootprints({ name: "h7-seed-stack-power", network: h7SeedStackPower(), designators: STACK_DESIGNATORS }, process.argv.slice(2))
