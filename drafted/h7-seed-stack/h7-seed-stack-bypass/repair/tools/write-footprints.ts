/**
 * The last repair step of every h7-seed-stack-bypass page (bypass and bus): the model's footprints into the pages'
 * Footprint fields, by the stack's shared writer (`drafted/h7-seed-stack/tools/write-footprints.ts`, copied from the
 * bench's and given the network as a parameter). This board's network is `h7SeedStackBypass()`; its designators are
 * `STACK_DESIGNATORS`.
 *
 * usage: bun write-footprints.ts <tables-dir> <pages-dir> <block> [<block> ...]      (from the repository root)
 */
import { h7SeedStackBypass } from "../../../../../circuits/h7-seed-stack/drawing/bypass.ts"
import { STACK_DESIGNATORS } from "../../../../../circuits/h7-seed-stack/drawing/designators.ts"
import { writeFootprints } from "../../../tools/write-footprints.ts"

writeFootprints({ name: "h7-seed-stack-bypass", network: h7SeedStackBypass(), designators: STACK_DESIGNATORS }, process.argv.slice(2))
