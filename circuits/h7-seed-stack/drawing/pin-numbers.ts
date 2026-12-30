/**
 * The pin numbers the stack's pages draw with (plan 2 Task 2), by kind, as the page tools and `tools/pcb/model-board.ts`
 * read a `PIN_NUMBERS` table.
 *
 * THE RULE (plan 2 Task 1, decision 8): a substituted panel part's symbol pin number for a model pin is its substitution's
 * `pads[pin]`; every other part's is the bench's `PIN_NUMBERS`. The table is the bench's, with each substitution's `pads`
 * written into the kind of the bench parts it replaces.
 *
 * ONE KIND-KEYED TABLE CAN HOLD THE RULE HERE, and that is measured, not assumed: the substituted parts that share a kind
 * do not share a pin name with a different number (the ACJS-MV-5's lettered pins and the MB2011's `1`-`3` are both kind
 * `switch`; the PJ-011A's `1`-`3` and the ACJS-MV35-3's `T`, `R`, `S` are kind `connector`, where the bench numbers `1`-`3` as
 * themselves and names `T`, `R`, `S` as themselves). A substitution that gave a kind's pin a second number would make the
 * table wrong for one of the parts, so it refuses, naming both; it is not resolved by which entry came last.
 * integration/circuits/h7-seed-stack-drawing-circuit.test.ts holds every pin of every board to the rule.
 */
import type { PinNumbers } from "../../../lib/kicad/from-network.ts"
import { PIN_NUMBERS as BENCH_PIN_NUMBERS } from "../../h7-seed-bench/board.ts"
import { OFF_BOARD } from "../../h7-seed-bench/off-board.ts"
import { PANEL_SUBSTITUTIONS } from "../panel-parts.ts"

/** The kinds of the bench parts a substitution replaces, read from the bench's off-board items, which are those parts. */
function benchKinds(benchMpn: string): readonly string[] {
  const kinds = new Set(OFF_BOARD.flatMap((item) => Object.values(item.fits)).filter((f) => f.component.part?.mpn === benchMpn).map((f) => f.component.kind))
  if (kinds.size === 0) {
    throw new Error(
      `pin-numbers.ts: no bench off-board part has MPN "${benchMpn}", which a PANEL_SUBSTITUTIONS entry replaces, so its kind is not known. ` +
        "Every substituted part is a bench off-board part (circuits/h7-seed-bench/off-board.ts); not defaulted, because a pin numbered under the wrong kind lands on another part's pin",
    )
  }
  return [...kinds]
}

function stackPinNumbers(): PinNumbers {
  const table: Record<string, Record<string, string>> = Object.fromEntries(Object.entries(BENCH_PIN_NUMBERS).map(([k, v]) => [k, { ...v }]))
  const source = new Map<string, string>()
  for (const s of PANEL_SUBSTITUTIONS) {
    for (const kind of benchKinds(s.benchMpn)) {
      const entry = (table[kind] ??= {})
      for (const [pin, number] of Object.entries(s.pads)) {
        const held = entry[pin]
        const key = `${kind}/${pin}`
        if (held !== undefined && held !== number) {
          throw new Error(
            `pin-numbers.ts: kind "${kind}" pin "${pin}" is ${held} (${source.get(key) ?? "the bench's PIN_NUMBERS"}) and ${number} (${s.mpn}'s pads). ` +
              "A kind-keyed table cannot number both parts; give one of them a distinct kind or pin name rather than letting either number win",
          )
        }
        entry[pin] = number
        source.set(key, `${s.mpn}'s pads`)
      }
    }
  }
  return table
}

export const STACK_PIN_NUMBERS: PinNumbers = stackPinNumbers()
