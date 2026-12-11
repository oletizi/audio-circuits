// Prints the unfinished jobs, one per line, as run-job.ts arguments (read by run-all.sh).
import { existsSync } from "node:fs"
import { logPath, planJobs } from "./jobs.ts"

for (const job of planJobs()) {
  if (existsSync(`${logPath(job)}.done`)) continue
  console.log(`--kind ${job.kind} --variant ${job.variant} --perturbation ${job.perturbation} --hz ${job.frequencyHz}`)
}
