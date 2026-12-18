/**
 * Acquire the SoundSketch checkout this repository orders boards from.
 *
 * SoundSketch is a third-party open-source hardware project (GuitarML, MIT).
 * It is not vendored or submoduled. `soundsketch.pin` at the repository root
 * names OUR fork, its upstream, and the fork BRANCH we work on. We expect to
 * change the fork, so the checkout is a working clone ON that branch rather
 * than a detached snapshot. A change is a commit and a push from
 * `.tools/soundsketch`, and the pin does not move. Topic branches cut from it
 * are what get offered upstream.
 *
 * What acquire does, in order. Each step refuses rather than destroy work it
 * does not own:
 *   - clone the fork into `.tools/soundsketch` (gitignored) if it is absent,
 *     and refuse if an existing checkout's origin is not the pinned fork;
 *   - add `upstream` as a remote if it is missing;
 *   - refuse if the working tree has uncommitted changes, which means work
 *     in progress;
 *   - fetch origin, then switch to the pinned branch (creating it to track
 *     origin's if it does not exist locally);
 *   - fast-forward it to origin's. If the local branch is AHEAD, it is left
 *     alone and the unpushed commits are named. If it has DIVERGED, acquire
 *     refuses.
 *
 * The cost of pinning a branch rather than a commit: what builds is
 * whatever the branch holds at the time of the run, not a fixed snapshot.
 * Acquire prints the commit it ended on, and that is the reproducibility
 * record for a given order.
 *
 * Submodules are NOT initialised. Upstream's submodules (libDaisy, DaisySP,
 * RTNeural, eigen, ...) are firmware dependencies; the hardware under
 * `hardware/` needs none of them.
 *
 *   bun tools/soundsketch/acquire.ts      (or: make soundsketch)
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"

export interface SoundSketchPin {
  readonly repo: string
  readonly upstream: string
  readonly branch: string
}

const REQUIRED = ["repo", "upstream", "branch"] as const

/**
 * Read `soundsketch.pin`. Lines are `<field> <value>`; blank lines and lines
 * starting with `#` are skipped. Every field in REQUIRED must be present and
 * none is defaulted: a pin that silently fell back to upstream, or to the
 * fork's default branch, would build from a source nobody chose. A `commit`
 * field is refused by name, because this pin names a branch, and a sha in
 * `branch` is refused because checking one out detaches the work tree.
 */
export function readSoundSketchPin(file: string): SoundSketchPin {
  const abs = path.resolve(file)
  const fields: Record<string, string> = {}
  for (const line of fs.readFileSync(abs, "utf8").split("\n")) {
    const t = line.trim()
    if (t === "" || t.startsWith("#")) continue
    const m = t.match(/^(\S+)\s+(\S+)$/)
    if (m === null) {
      throw new Error(`${abs}: could not parse ${JSON.stringify(line)}; expected "<field> <value>".`)
    }
    fields[m[1]] = m[2]
  }
  if (fields.commit !== undefined) {
    throw new Error(
      `${abs}: has a "commit" field, but this pin names a fork BRANCH ("branch <name>") so that ` +
        ".tools/soundsketch is a working checkout we can commit to. Replace it with the branch.",
    )
  }
  for (const f of REQUIRED) {
    if (fields[f] === undefined) throw new Error(`${abs}: missing required field "${f}" (not defaulted).`)
  }
  if (/^[0-9a-f]{7,40}$/.test(fields.branch)) {
    throw new Error(
      `${abs}: branch ${JSON.stringify(fields.branch)} looks like a commit sha. Checking one out ` +
        "detaches HEAD, and a commit made there lands on no branch. Name a branch on the fork.",
    )
  }
  return { repo: fields.repo, upstream: fields.upstream, branch: fields.branch }
}

function run(cwd: string, ...args: string[]): { status: number | null; out: string; err: string } {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" })
  return { status: r.status, out: r.stdout.trim(), err: r.stderr.trim() }
}

function git(cwd: string, ...args: string[]): string {
  const r = run(cwd, ...args)
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} (in ${cwd}) exited ${r.status}:\n${r.err}`)
  return r.out
}

export interface Acquired {
  readonly dir: string
  readonly branch: string
  readonly commit: string
  /** Local commits on the branch that origin does not have yet. */
  readonly unpushed: number
}

/** Clone or update `.tools/soundsketch` onto the pinned fork branch. */
export function acquire(repoRoot: string): Acquired {
  const pin = readSoundSketchPin(path.join(repoRoot, "soundsketch.pin"))
  const dir = path.join(repoRoot, ".tools", "soundsketch")

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(path.dirname(dir), { recursive: true })
    git(repoRoot, "clone", "--quiet", pin.repo, dir)
  } else {
    const origin = git(dir, "remote", "get-url", "origin")
    if (origin !== pin.repo) {
      throw new Error(
        `${dir}: origin is ${origin}, but soundsketch.pin names ${pin.repo}. ` +
          "Refusing to repoint a checkout this tool may not own; fix the remote or move it aside.",
      )
    }
  }

  if (!git(dir, "remote").split("\n").includes("upstream")) git(dir, "remote", "add", "upstream", pin.upstream)

  const dirty = git(dir, "status", "--porcelain")
  if (dirty !== "") {
    throw new Error(
      `${dir} has uncommitted changes; leaving it as it is:\n${dirty}\n` +
        `Commit them (on ${pin.branch} or a topic branch) and push to the fork, or discard them yourself.`,
    )
  }

  git(dir, "fetch", "--quiet", "origin")
  const remoteRef = `origin/${pin.branch}`
  if (run(dir, "rev-parse", "--verify", "--quiet", `refs/remotes/${remoteRef}`).status !== 0) {
    throw new Error(
      `branch ${pin.branch} from soundsketch.pin is not on ${pin.repo}. ` +
        "Push it to the fork, or correct the pin.",
    )
  }

  const hasLocal = run(dir, "rev-parse", "--verify", "--quiet", `refs/heads/${pin.branch}`).status === 0
  if (hasLocal) git(dir, "switch", "--quiet", pin.branch)
  else git(dir, "switch", "--quiet", "--track", "-c", pin.branch, remoteRef)

  const [ahead, behind] = git(dir, "rev-list", "--left-right", "--count", `HEAD...${remoteRef}`)
    .split(/\s+/)
    .map(Number)
  if (ahead > 0 && behind > 0) {
    throw new Error(
      `${dir}: ${pin.branch} has diverged from ${remoteRef} (${ahead} local, ${behind} remote commits). ` +
        "Rebase or merge it yourself; acquire will not pick a side.",
    )
  }
  if (behind > 0) git(dir, "merge", "--quiet", "--ff-only", remoteRef)

  return { dir, branch: pin.branch, commit: git(dir, "rev-parse", "HEAD"), unpushed: ahead }
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dir, "..", "..")
  const a = acquire(root)
  console.log(`soundsketch: ${a.dir} on ${a.branch} at ${a.commit}`)
  if (a.unpushed > 0) console.log(`soundsketch: ${a.unpushed} commit(s) on ${a.branch} not pushed to the fork yet`)
}
