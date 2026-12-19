/**
 * THE POLICY'S PER-BOARD ENTRIES, VALIDATED AT PREFLIGHT (`./run-layout.ts` preflightLayout), before the placement runs:
 * a malformed `operations.route.per_board` (`./route-argv.ts`) would otherwise refuse only at the route, after the
 * seeding it was meant to guard, as would a malformed `acceptance_predicate.rules_required_per_board`
 * (`./required-rules.ts`) at the policy check; the keep-out step's policy gate (`./route-keepouts.ts`) is held here too. Each refuses
 * by name; a board with none of them passes untouched.
 */
import type { PcbBoardConfig } from "./board-config.ts"
import { requiredRulesFor } from "./required-rules.ts"
import { routePolicyFor } from "./route-argv.ts"
import { requireRouteKeepoutPolicy } from "./route-keepouts.ts"

export function preflightPolicyChecks(config: PcbBoardConfig): void {
  if (config.policy !== undefined) {
    routePolicyFor(config.policy, config.basename)
    requiredRulesFor(config.policy, config.basename)
  }
  requireRouteKeepoutPolicy(config)
}
