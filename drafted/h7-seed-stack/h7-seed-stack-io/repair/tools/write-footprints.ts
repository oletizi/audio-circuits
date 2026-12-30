/**
 * The last repair step of every h7-seed-stack-io page (io and bus): the model's footprints into the pages' Footprint
 * fields, by the stack's shared writer (`drafted/h7-seed-stack/tools/write-footprints.ts`, copied from the bench's and
 * given the network as a parameter). This board's network is `h7SeedStackIo()`; its designators are `STACK_DESIGNATORS`.
 *
 * usage: bun write-footprints.ts <tables-dir> <pages-dir> <block> [<block> ...]      (from the repository root)
 */
import { h7SeedStackIo } from "../../../../../circuits/h7-seed-stack/drawing/io.ts"
import { STACK_DESIGNATORS } from "../../../../../circuits/h7-seed-stack/drawing/designators.ts"
import { writeFootprints } from "../../../tools/write-footprints.ts"

writeFootprints({ name: "h7-seed-stack-io", network: h7SeedStackIo(), designators: STACK_DESIGNATORS }, process.argv.slice(2))
