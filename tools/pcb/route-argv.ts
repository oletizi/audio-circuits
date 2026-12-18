/**
 * EVERY route.py ARGV THE RUNNER BUILDS, in one place (`./run-layout.ts` routeArgvFor, which the fine-pitch passes, the
 * whole-board pass and the closing pass all go through). The argv is the recorded template's prefix, the nets, the fab
 * floor (`--fab-overrides`, route.required), then the route policy's LITERAL required flags exactly as the policy
 * states them (G371's `--via-cost 1500`; `literalRequired`, as `./run-stage.ts` appends place's `--clearance`), then
 * the fab-keeping flags and the pass's own extras, and it is held to the policy with every required flag present. A
 * policy that requires a literal the runner did not append is therefore impossible to run past: the flag is appended
 * from the policy itself, never written here.
 */
import { checkArgv, literalRequired, operationPolicy } from "./policy-flags.ts"

/** The route policy's literal required flags as argv pairs, e.g. `["--via-cost", "1500"]`. */
export function literalRouteFlags(policyPath: string): readonly string[] {
  return literalRequired(operationPolicy(policyPath, "route"))
}

/** A route.py argv, held to the approved policy's route lists; refuses one out of them. */
export function routeArgv(
  policyPath: string,
  prefix: readonly string[],
  nets: readonly string[],
  fabFloor: string,
  keep: readonly string[],
  extra: readonly string[],
): string[] {
  const argv = [...prefix, "--nets", ...nets, "--fab-overrides", fabFloor, ...literalRouteFlags(policyPath), ...keep, ...extra]
  checkArgv(operationPolicy(policyPath, "route"), argv.slice(2), policyPath, true)
  return argv
}

/** The deviation-note clause naming the appended literal flags, or "" when the policy requires none. */
export function literalRouteNote(policyPath: string): string {
  const flags = literalRouteFlags(policyPath)
  return flags.length === 0 ? "" : `; "${flags.join(" ")}" is appended, placement-policy.json route.required (a literal value, appended as the policy states it)`
}
