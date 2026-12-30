/**
 * The last repair step of every h7-seed-stack-controls page (panel, connectors and bus): the model's footprints into the
 * pages' Footprint fields, by the stack's shared writer (`drafted/h7-seed-stack/tools/write-footprints.ts`, copied from
 * the bench's and given the network as a parameter). This board's network is `h7SeedStackControls()`; its designators
 * are `STACK_DESIGNATORS`. Its panel and connectors parts use the stack's project footprint library, `h7_seed_stack`,
 * which the writer resolves through this board's committed `fp-lib-table` (`fp-lib-table.sh` beside this file).
 *
 * usage: bun write-footprints.ts <tables-dir> <pages-dir> <block> [<block> ...]      (from the repository root)
 */
import { h7SeedStackControls } from "../../../../../circuits/h7-seed-stack/drawing/controls.ts"
import { STACK_DESIGNATORS } from "../../../../../circuits/h7-seed-stack/drawing/designators.ts"
import { writeFootprints } from "../../../tools/write-footprints.ts"

writeFootprints({ name: "h7-seed-stack-controls", network: h7SeedStackControls(), designators: STACK_DESIGNATORS }, process.argv.slice(2))
