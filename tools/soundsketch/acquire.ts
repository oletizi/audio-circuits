/**
 * Acquire the pinned SoundSketch checkout this repository builds order files from.
 *
 * SoundSketch is a third-party open-source hardware project (GuitarML, MIT).
 * It is not vendored or submoduled: `soundsketch.pin` at the repository root
 * names OUR fork, its upstream, and a commit. This module clones the fork into
 * `.tools/soundsketch` (gitignored), adds `upstream` as a remote so work there
 * can be offered back, and checks out the pinned commit detached.
 *
 * It never destroys work it does not own: a checkout with uncommitted changes
 * is refused rather than reset, because `.tools/soundsketch` is also the
 * natural place to make a change before pushing it to the fork.
 *
 * Submodules are NOT initialised. Upstream's submodules (libDaisy, DaisySP,
 * RTNeural, eigen, ...) are firmware dependencies; the hardware under
 * `hardware/` needs none of them. Firmware builds are out of scope until a
 * plan says otherwise.
 *
 *   bun tools/soundsketch/acquire.ts      (or: make soundsketch)
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"

export interface SoundSketchPin {
  readonly repo: string
  readonly upstream: string
  readonly commit: string
}

const REQUIRED = ["repo", "upstream", "commit"] as const

/**
 * Read `soundsketch.pin`. Lines are `<field> <value>`; blank lines and lines
 * starting with `#` are skipped. Every field in REQUIRED must be present and
 * none is defaulted: a pin that silently fell back to upstream would build
 * from a source nobody chose. `commit` must be a full 40-hex sha, because a
 * short sha or a branch name is not a pin.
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
  for (const f of REQUIRED) {
    if (fields[f] === undefined) throw new Error(`${abs}: missing required field "${f}" (not defaulted).`)
  }
  if (!/^[0-9a-f]{40}$/.test(fields.commit)) {
    throw new Error(
      `${abs}: commit ${JSON.stringify(fields.commit)} is not a full 40-hex sha. ` +
        "Pin the exact commit (git rev-parse <ref>), not a branch or a short sha.",
    )
  }
  return { repo: fields.repo, upstream: fields.upstream, commit: fields.commit }
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" })
  if (r.status !== 0) {
    throw new Error(`git ${args.join(" ")} (in ${cwd}) exited ${r.status}:\n${r.stderr.trim()}`)
  }
  return r.stdout.trim()
}

/** Clone or update `.tools/soundsketch` to the pinned commit; returns its path. */
export function acquire(repoRoot: string): string {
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
          "Refusing to repoint a checkout this tool may not own; move it aside and re-run.",
      )
    }
    const dirty = git(dir, "status", "--porcelain")
    if (dirty !== "") {
      throw new Error(
        `${dir} has uncommitted changes; refusing to check out over them:\n${dirty}\n` +
          "Commit and push them to the fork (then advance soundsketch.pin), or discard them yourself.",
      )
    }
  }

  const remotes = git(dir, "remote").split("\n")
  if (!remotes.includes("upstream")) git(dir, "remote", "add", "upstream", pin.upstream)

  const has = spawnSync("git", ["cat-file", "-e", `${pin.commit}^{commit}`], { cwd: dir })
  if (has.status !== 0) git(dir, "fetch", "--quiet", "origin")
  const again = spawnSync("git", ["cat-file", "-e", `${pin.commit}^{commit}`], { cwd: dir })
  if (again.status !== 0) {
    throw new Error(
      `commit ${pin.commit} from soundsketch.pin is not in ${pin.repo}, even after a fetch. ` +
        "Push it to the fork, or correct the pin.",
    )
  }

  git(dir, "checkout", "--quiet", "--detach", pin.commit)
  const head = git(dir, "rev-parse", "HEAD")
  if (head !== pin.commit) {
    throw new Error(`${dir}: HEAD is ${head} after checkout, expected ${pin.commit}.`)
  }
  return dir
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dir, "..", "..")
  const dir = acquire(root)
  console.log(`soundsketch: ${dir} at ${git(dir, "rev-parse", "HEAD")}`)
}
