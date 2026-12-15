/**
 * THE h7 SEED PROTOTYPE BOARD'S CUSTOM DRC RULES, the text of `drafted/h7-seed-prototype/h7-seed-prototype/
 * h7-seed-prototype.kicad_dru` (plan 2 Task 6d fix round 1). `integration/circuits/h7-seed-prototype-drc-rules.test.ts`
 * holds the committed file equal to `customRules()` and runs KiCad's DRC on copies for the controls, because
 * `tools/pcb/fab-standard.ts` does not read a `.kicad_dru` (its header says so): without that test, a rule deleted
 * or loosened here would go unnoticed. Regenerate with `bun circuits/h7-seed-prototype/layout/drc-rules.ts > <file>`.
 *
 * Every rule is scoped to NAMED parts. There is deliberately no global rule: the standoff holes' top-side protection
 * is their washer courtyard (CR-SEED-STANDOFF-HOLES), and a global negative courtyard clearance would silently
 * remove it.
 *
 * 1. R18, CR-SEED-POT-BUTTON-ALTERNATIVES: each position's pot and its button may overlap (MC §4.2: a pot and a
 *    button on one axis, never both fitted). The pairing is the population manifest's (`../manifest.ts`
 *    `alternatives`: each position's `pot` option against the switch in its `button` option). KiCad's mechanism is a
 *    negative `courtyard_clearance` rule (KiCad 10 PCB manual, "Courtyards overlap": "A negative courtyard clearance
 *    allows courtyards to intersect"); MC §4.2's "Exempt from courtyard requirement" only exempts a footprint from
 *    HAVING a courtyard (same manual), and measured on 10.0.5 it clears none of these overlaps.
 * 2. R19, CR-SEED-WALL-JACK-COURTYARDS: J4/J5, J6/J7 and J7/J16 may overlap at the courtyard. Their NMJ6HCD2 bodies
 *    (18.20 wide) are 1.6 apart, above layout B's 1 mm part clearance; only the stock footprint's courtyard margin
 *    (about 1.0 beyond the body) overlaps, by 0.42 over 27.52, and no other part's pad lies under a body.
 * 3. CR-SEED-STANDOFF-HOLES: no other part's pad inside a standoff hole's copper keep-out. The keep-out rule area
 *    itself must allow pads (or it rejects the hole it surrounds), so this rule restores the prohibition for every
 *    pad except the hole's own NPTH (`memberOfFootprint`).
 *
 * MEASURED on 10.0.5: the depth in a negative `courtyard_clearance` does not bound the overlap (-0.01 mm cleared
 * J6/J7's 0.42 overlap as well as -0.5 did), so the figure below is not a tolerance; the scope by pair is the rule.
 */
import { DESIGNATORS } from "../board.ts"
import { MANIFEST } from "../manifest.ts"
import { STANDOFF_HOLES } from "./board-geometry.ts"
import { RULE_AREA_PREFIX } from "../../../tools/pcb/place-keepouts.ts"

const refOf = (id: string): string => {
  const ref = DESIGNATORS[id]
  if (ref === undefined) throw new Error(`drc-rules.ts: model id ${id} has no designator`)
  return ref
}

/** Each position's pot and its switch, from the population manifest. */
export const POT_BUTTON_PAIRS: readonly (readonly [string, string])[] = MANIFEST.alternatives.map((alt) => {
  const pots = (alt.options["pot"] ?? []).map(refOf)
  const switches = (alt.options["button"] ?? []).map(refOf).filter((r) => r.startsWith("SW"))
  const [pot] = pots
  const [sw] = switches
  if (pots.length !== 1 || switches.length !== 1 || pot === undefined || sw === undefined) {
    throw new Error(`drc-rules.ts: alternative ${alt.id} does not name one pot and one switch (pots ${pots.join(",")}, switches ${switches.join(",")})`)
  }
  return [pot, sw] as const
})

export const WALL_JACK_PAIRS: readonly (readonly [string, string])[] = [["J4", "J5"], ["J6", "J7"], ["J7", "J16"]]

const pairCondition = ([a, b]: readonly [string, string]): string =>
  `(A.Reference == '${a}' && B.Reference == '${b}') || (A.Reference == '${b}' && B.Reference == '${a}')`

export function customRules(): string {
  const rules: string[] = ["(version 1)"]
  for (const pair of POT_BUTTON_PAIRS) {
    rules.push(`(rule "R18 pot or button, never both: ${pair[0]} ${pair[1]}"`, `\t(condition "${pairCondition(pair)}")`, "\t(constraint courtyard_clearance (min -100mm)))")
  }
  for (const pair of WALL_JACK_PAIRS) {
    rules.push(`(rule "R19 wall jacks 1.6 apart body to body: ${pair[0]} ${pair[1]}"`, `\t(condition "${pairCondition(pair)}")`, "\t(constraint courtyard_clearance (min -0.5mm)))")
  }
  for (const hole of STANDOFF_HOLES) {
    const area = `${RULE_AREA_PREFIX}${hole.keepout} (copper)`
    rules.push(
      `(rule "standoff ${hole.ref}: no other part's pad"`,
      `\t(condition "A.Type == 'Pad' && !A.memberOfFootprint('${hole.ref}') && A.intersectsArea('${area}')")`,
      "\t(constraint disallow pad))",
    )
  }
  return `${rules.join("\n")}\n`
}

if (import.meta.main) process.stdout.write(customRules())
