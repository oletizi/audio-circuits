/**
 * Run one test tier with its limits: `bun run test` (unit) and `bun run test:integration` (integration) both come
 * here. Owner decision G352 (docs/known-gaps.md); the tiers and their limits are in `./tiers.ts`, and TESTING.md says
 * what each tier holds.
 *
 * Two limits:
 * - PER TEST, passed as `bun test --timeout`: the only way to set one that holds for every file of a run (bun 1.3.8,
 *   measured; `tests/test-limit.ts` says what does not work).
 * - THE WHOLE RUN, kept here: a run whose bun stops making progress outside any test is killed and fails loudly. That
 *   has happened here: on 2026-12-14 a full `bun test` sat at 100% CPU for 17 hours with nothing printed after its
 *   first file, and four single-file runs each stopped after bun's banner for as long as they were allowed, every one
 *   a file that passes in under a second when run again.
 *
 * usage: bun run tools/test/run-tier.ts <unit|integration> [extra bun test arguments...]
 */
import { spawn } from "node:child_process"
import path from "node:path"
import { TIERS, TIER_ENV, isTier } from "./tiers.ts"

const [name = "", ...extra] = process.argv.slice(2)
if (!isTier(name)) {
  console.error(`run-tier.ts: no tier "${name}"; the tiers are ${Object.keys(TIERS).join(" and ")} (TESTING.md).`)
  process.exit(2)
}
const tier = TIERS[name]
const repo = path.join(import.meta.dir, "..", "..")
const started = Date.now()
const child = spawn(process.execPath, ["test", "--timeout", String(tier.perTestMs), tier.dir, ...extra], {
  cwd: repo,
  stdio: "inherit",
  detached: true,
  env: { ...process.env, [TIER_ENV]: name },
})

const timer = setTimeout(() => {
  const minutes = Math.round((Date.now() - started) / 60_000)
  console.error(
    `\nrun-tier.ts: THE ${name.toUpperCase()} TIER DID NOT FINISH IN ${tier.wholeRunMs / 60_000} MINUTES (${minutes} ` +
      "elapsed) and was killed. This is a failure, not a slow pass: either a test belongs in the integration tier " +
      "(TESTING.md), or bun stopped making progress, which has happened here before (this file's header).",
  )
  // the whole process group: bun and anything a test spawned
  if (child.pid !== undefined) process.kill(-child.pid, "SIGKILL")
  process.exit(124)
}, tier.wholeRunMs)

// detached for the group kill above, so an interrupt at the terminal does not reach bun by itself: pass it on
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => {
    if (child.pid !== undefined) process.kill(-child.pid, sig)
  })
}

child.on("exit", (code, signal) => {
  clearTimeout(timer)
  if (signal !== null) {
    console.error(`run-tier.ts: bun test ended on signal ${signal}`)
    process.exit(1)
  }
  process.exit(code ?? 1)
})
