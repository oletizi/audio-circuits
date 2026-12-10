/**
 * Acquire the pinned KiCadRoutingTools engine this repository routes boards with.
 *
 * Nothing in this repository computes a copper path - the engine does - so
 * which engine, at which commit, built how, is the foundation every later
 * placement and routing result stands on. `krt.pin` at the repository root
 * names the repo, a tag (provenance only) and a commit (the authority); this
 * module clones it into `.tools/krt/` (gitignored: the engine is a third-party
 * checkout, never repository content), checks out that commit, builds a Python
 * venv and the Rust grid router, and stamps the result.
 *
 * It follows `tools/perfboard/acquire.ts`, which does the same for the
 * VeroRoute fork: `readPin`, a stamp file, an injected command runner so no
 * test ever clones or compiles anything real, clone-then-checkout with one
 * `git fetch` retry, and a last check that the build artifact exists.
 *
 * THE STAMP IS THE HEART OF IT. "Is it built?" keyed on file existence is
 * wrong: a pin bump does not change whether a file exists, so the old build
 * stays in place while the tool reports the new commit - claiming code it is
 * not running. So `.built-commit` records the commit a FINISHED build came
 * from, and it is written LAST, after the router library has been seen on
 * disk. Any re-acquisition deletes the old stamp FIRST, so an interrupted or
 * failed build leaves the tree unstamped - unknown - never falsely agreed
 * with either the old or the new pin. `builtCommit` returning `undefined`
 * means unknown and must be treated as "not the pinned commit".
 *
 * PATCHES. `krt.pin` may name `patch <path>` lines: changes this repository
 * makes to the pinned commit that no upstream release carries. They are
 * applied in order after checkout (`git apply --check` first, refusing loudly
 * if one no longer applies), and the stamp records the commit PLUS each
 * patch's sha256 (`buildIdentity`), so a build without a patch - or with an
 * older copy of it - never agrees with the pin and never reads as this engine
 * in a run's record. krt.pin's comments say why each patch exists.
 *
 * THE ENVIRONMENT. KiCad's own shell points `PYTHONHOME` and `PYTHONPATH` at
 * its bundled Python, and the engine's venv would then load the wrong
 * interpreter. `engineEnv` removes both, `ensureBuilt` runs every command
 * through it, and later tasks that invoke the engine must do the same - that
 * is why it is exported.
 *
 * THE ROUTER IS BUILT FROM SOURCE (`build_router.py --from-source`). The
 * script's default is to download a prebuilt binary from the project's latest
 * release, which would put code on disk that is not the pinned commit; that
 * defeats the pin, so this module never lets it run. It needs `cargo`.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"

/** A process environment. A key absent or `undefined` is not set. */
export type Env = Readonly<Record<string, string | undefined>>

/**
 * What `krt.pin` says. `commit` is the authority; `tag` is provenance only.
 * `patches` are the `patch <path>` lines, in file order, each relative to the
 * repository root: changes this repository applies to the pinned commit after
 * checkout (none upstream carries them). Zero lines is an unpatched engine.
 */
export interface Pin {
  readonly url: string
  readonly tag: string
  readonly commit: string
  readonly patches: readonly string[]
}

/** One command's exit status and its combined stdout+stderr. */
export interface CommandResult {
  readonly status: number | null
  readonly output: string
}

/**
 * The injection seam every git/build step runs through. `env` is the COMPLETE
 * environment for that invocation, not an overlay (removing a variable cannot
 * be expressed as a merge), and it is REQUIRED: an omitted env would silently
 * inherit KiCad's PYTHONHOME/PYTHONPATH, so omission must be a compile error.
 */
export type CommandRunner = (
  command: string,
  args: readonly string[],
  cwd: string,
  env: Env,
) => CommandResult

function parseLine(line: string, file: string): readonly [string, string] {
  const match = line.trim().match(/^(\S+)\s+(\S+)$/)
  if (match === null) {
    throw new Error(
      `${file}: could not parse line ${JSON.stringify(line)}; expected "<field> <value>", e.g. ` +
        '"url https://github.com/owner/repo.git".',
    )
  }
  return [match[1], match[2]]
}

/** Read `krt.pin`: `<field> <value>` lines, blank lines and `#` comments skipped. */
export function readPin(file: string): Pin {
  const abs = path.resolve(file)
  let contents: string
  try {
    contents = fs.readFileSync(abs, "utf8")
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${abs}: could not read pin file: ${detail}`)
  }

  const fields: Record<string, string> = {}
  const patches: string[] = []
  for (const line of contents.split("\n")) {
    const trimmed = line.trim()
    if (trimmed === "" || trimmed.startsWith("#")) continue
    const [field, value] = parseLine(line, abs)
    if (field === "patch") {
      patches.push(value)
      continue
    }
    if (fields[field] !== undefined) {
      throw new Error(`${abs}: field "${field}" appears twice; only "patch" may repeat.`)
    }
    fields[field] = value
  }

  const required = (name: string): string => {
    const value = fields[name]
    if (value === undefined) throw new Error(`${abs}: missing required field "${name}"`)
    return value
  }
  return { url: required("url"), tag: required("tag"), commit: required("commit"), patches }
}

/**
 * The paths (relative to the engine checkout) a unified diff creates: each `+++ b/<path>` whose `---` line is
 * `/dev/null`. A path that is absolute or climbs out of the checkout is refused, since acquire cleans these.
 */
export function filesPatchAdds(text: string, where: string): readonly string[] {
  const lines = text.split("\n")
  const out: string[] = []
  lines.forEach((line, i) => {
    if (line !== "--- /dev/null") return
    const next = lines[i + 1] ?? ""
    if (!next.startsWith("+++ b/")) throw new Error(`${where}:${i + 2}: "--- /dev/null" is not followed by a "+++ b/<path>" line`)
    const rel = next.slice("+++ b/".length)
    if (path.isAbsolute(rel) || path.normalize(rel).split(path.sep).includes("..")) {
      throw new Error(`${where}:${i + 2}: the patch creates ${rel}, outside the engine checkout; acquire removes files a patch creates and will not remove that one`)
    }
    out.push(rel)
  })
  return out
}

/** Absolute path of one of the pin's patches. */
export function patchPath(repoRoot: string, patch: string): string {
  return path.resolve(repoRoot, patch)
}

function patchSha256(repoRoot: string, patch: string): string {
  const file = patchPath(repoRoot, patch)
  if (!fs.existsSync(file)) {
    throw new Error(
      `${file}: krt.pin names this patch and it is not on disk. Restore it, or remove its "patch" line from ` +
        "krt.pin; a build is never stamped with a patch it did not apply.",
    )
  }
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex")
}

/**
 * What a finished build of `pin` is: the commit, then `+<patch basename>@sha256:<digest>` for each patch in
 * order. This is what the stamp holds and what every run records as its engine, so a build without a patch, with
 * an edited patch, or with the patches in another order never reads as this one.
 */
export function buildIdentity(pin: Pin, repoRoot: string): string {
  return [pin.commit, ...pin.patches.map((p) => `${path.basename(p)}@sha256:${patchSha256(repoRoot, p)}`)].join("+")
}

/** Where the engine is cloned and built, relative to the repository root. */
const CLONE_RELATIVE = path.join(".tools", "krt")
const STAMP_BASENAME = ".built-commit"
/** The committed pip constraints file at the repository root. */
const CONSTRAINTS_BASENAME = "krt.constraints.txt"
const VENV_RELATIVE = ".venv"
/** Where `build_router.py --from-source` leaves the router library. */
const ROUTER_LIBRARY_RELATIVE = path.join("rust_router", "grid_router.so")

/**
 * build_router.py's default downloads a prebuilt release and, if that fails,
 * falls back to a source build: which binary results depends on the network,
 * yet the stamp would read the pinned commit either way. --from-source is
 * therefore load-bearing, and a test asserts this exact argv.
 */
export const ROUTER_BUILD_ARGS: readonly string[] = ["build_router.py", "--from-source"]

/** The variables KiCad's shell sets that make the engine's venv load the wrong Python. */
const POISONED_ENV = ["PYTHONHOME", "PYTHONPATH"] as const

/** Absolute path of the engine checkout under `repoRoot`. */
export function engineDir(repoRoot: string): string {
  return path.join(repoRoot, CLONE_RELATIVE)
}

/** Absolute path of the venv's Python interpreter. */
export function venvPython(repoRoot: string): string {
  return path.join(engineDir(repoRoot), VENV_RELATIVE, "bin", "python")
}

/** Absolute path of the built Rust router library. */
export function routerLibraryPath(repoRoot: string): string {
  return path.join(engineDir(repoRoot), ROUTER_LIBRARY_RELATIVE)
}

/** Absolute path of the build stamp. */
export function builtCommitFile(repoRoot: string): string {
  return path.join(engineDir(repoRoot), STAMP_BASENAME)
}

/**
 * What the engine under `repoRoot` was built as - its `buildIdentity`: the
 * commit, plus each applied patch with its digest - or `undefined` when there
 * is no stamp: never built, or a build that did not finish. `undefined` is
 * unknown, which callers must treat as not agreeing with the pin. Callers
 * record it as the run's engine ("engineCommit"); with no patches it is the
 * bare commit.
 */
export function builtCommit(repoRoot: string): string | undefined {
  const file = builtCommitFile(repoRoot)
  if (!fs.existsSync(file)) return undefined
  const text = fs.readFileSync(file, "utf8").trim()
  return text === "" ? undefined : text
}

/** `env` with `PYTHONHOME` and `PYTHONPATH` removed. Every engine call uses this. */
export function engineEnv(env: Env): Env {
  const kept: Record<string, string | undefined> = { ...env }
  for (const name of POISONED_ENV) delete kept[name]
  return kept
}

export function defaultRun(command: string, args: readonly string[], cwd: string, env: Env): CommandResult {
  const result = spawnSync(command, [...args], {
    cwd,
    encoding: "utf8",
    env: { ...env },
  })
  if (result.error) {
    throw new Error(`could not run ${command}: ${result.error.message}`)
  }
  const stdout = typeof result.stdout === "string" ? result.stdout : ""
  const stderr = typeof result.stderr === "string" ? result.stderr : ""
  return { status: result.status, output: `${stdout}${stderr}` }
}

export interface AcquireOptions {
  /** The repository root `.tools/` is created under. */
  readonly repoRoot: string
  /** Injected so no test ever clones or builds anything real. */
  readonly run?: CommandRunner
  /** Injected so no test reads the real process environment. */
  readonly env?: Env
}

export interface Built {
  readonly engineDir: string
  /** The build identity from the STAMP (`buildIdentity`), never from the pin file. */
  readonly commit: string
  /** True when this call did the acquisition, false when the stamp already agreed. */
  readonly acquired: boolean
}

function step(
  run: CommandRunner,
  env: Env,
  what: string,
  command: string,
  args: readonly string[],
  cwd: string,
): CommandResult {
  const result = run(command, args, cwd, env)
  if (result.status !== 0) {
    throw new Error(
      `${what}: \`${command} ${args.join(" ")}\` in ${cwd} exited ${result.status}; the engine is ` +
        `not built and is left unstamped.\n${result.output}`,
    )
  }
  return result
}

/**
 * Clone (if absent), check out the pinned commit, build the venv and the Rust
 * router, and write the stamp. Always does the work; `ensureBuilt` is the
 * stamp-gated entry point.
 */
export function acquire(pin: Pin, opts: AcquireOptions): Built {
  const run = opts.run ?? defaultRun
  const env = engineEnv(opts.env ?? process.env)
  const dir = engineDir(opts.repoRoot)
  // Resolved first: a patch missing from disk refuses before anything is touched.
  const identity = buildIdentity(pin, opts.repoRoot)

  // Drop the old stamp before touching anything: from here until the new
  // stamp is written the tree is UNKNOWN, and a failure must leave it so.
  fs.rmSync(builtCommitFile(opts.repoRoot), { force: true })

  if (!fs.existsSync(dir)) {
    step(run, env, "clone", "git", ["clone", pin.url, dir], opts.repoRoot)
  }
  // Discard tracked edits - an earlier build's patches - so the checkout below
  // is the pinned commit exactly and each patch applies to clean source.
  // Untracked build outputs (.venv, the router library) are left alone.
  step(run, env, "discard earlier patches", "git", ["reset", "--hard"], dir)

  // A clone made before the pin advanced lacks the new commit: fetch and retry
  // once, so a pin edit is followed without anyone running git in a directory
  // this tool owns.
  let checkout = run("git", ["checkout", pin.commit], dir, env)
  if (checkout.status !== 0) {
    step(run, env, "fetch", "git", ["fetch", "origin"], dir)
    checkout = run("git", ["checkout", pin.commit], dir, env)
  }
  if (checkout.status !== 0) {
    throw new Error(
      `git checkout ${pin.commit} in ${dir} exited ${checkout.status}; the commit pinned in krt.pin ` +
        `could not be checked out, and a git fetch did not bring it in.\n${checkout.output}\n` +
        `Check krt.pin for a typo (commit must be the dereferenced tag target, not the tag object), ` +
        `or remove ${dir} and re-run to reclone.`,
    )
  }

  // A file a patch CREATES is untracked, so the reset leaves it, and the next build's `git apply` would refuse
  // ("already exists in working directory"). Such a file is removed with `git clean`, which removes untracked files
  // only. A path the pinned commit TRACKS is refused instead: the patch would replace an upstream file, and deleting
  // the file so the patch applies would turn the refusal below into a silent overwrite.
  for (const patch of pin.patches) {
    for (const added of filesPatchAdds(fs.readFileSync(patchPath(opts.repoRoot, patch), "utf8"), patch)) {
      if (run("git", ["cat-file", "-e", `${pin.commit}:${added}`], dir, env).status === 0) {
        throw new Error(
          `${patch} creates ${added}, and the pinned commit ${pin.commit} already tracks that file; the engine is not built ` +
            "and is left unstamped. The patch would replace an upstream file rather than add one. Re-make the patch against " +
            "the pinned commit (or drop it if upstream now carries the change).",
        )
      }
      step(run, env, `remove ${added}, which an earlier build's ${path.basename(patch)} created`, "git", ["clean", "-f", "--", added], dir)
    }
  }
  for (const patch of pin.patches) {
    const file = patchPath(opts.repoRoot, patch)
    const check = run("git", ["apply", "--check", file], dir, env)
    if (check.status !== 0) {
      throw new Error(
        `${file} no longer applies at ${pin.commit} (git apply --check exited ${check.status}); the engine is ` +
          "not built and is left unstamped. A patch that does not apply is never skipped: the engine would run " +
          "without the change the repository depends on. Re-make the patch against the pinned commit, or drop " +
          `it from krt.pin if upstream now carries the change.\n${check.output}`,
      )
    }
    step(run, env, `apply patch ${patch}`, "git", ["apply", file], dir)
  }

  const cargo = run("cargo", ["--version"], dir, env)
  if (cargo.status !== 0) {
    throw new Error(
      "cargo is not available. The router is built from source at the pinned commit (the prebuilt " +
        "download would not be that commit), so it needs a Rust toolchain: install it from " +
        "https://rustup.rs or `brew install rust`.",
    )
  }

  const venv = path.join(dir, VENV_RELATIVE)
  step(run, env, "venv", "python3", ["-m", "venv", venv], dir)
  const python = venvPython(opts.repoRoot)
  // The engine's requirements.txt is lower bounds only; the constraints file
  // pins the dependency versions the engine was proven with. pip refuses a
  // missing constraints file, so no separate existence check.
  const constraints = path.join(opts.repoRoot, CONSTRAINTS_BASENAME)
  step(
    run, env, "python dependencies", python,
    ["-m", "pip", "install", "-r", "requirements.txt", "-c", constraints], dir,
  )
  // Delete any library left by the previous commit's build, so the existence
  // check below is evidence THIS build produced it, not an exit code alone.
  const library = routerLibraryPath(opts.repoRoot)
  fs.rmSync(library, { force: true })
  step(run, env, "router build (build_router.py)", python, ROUTER_BUILD_ARGS, dir)

  if (!fs.existsSync(library)) {
    throw new Error(
      `${library}: build_router.py reported success but the router library is not there. A build ` +
        "that left no artifact must not be stamped as built; the engine's build recipe may have " +
        "moved its output at this commit.",
    )
  }

  // Last, and only now: the stamp claims a FINISHED build.
  fs.writeFileSync(builtCommitFile(opts.repoRoot), `${identity}\n`)
  return { engineDir: dir, commit: identity, acquired: true }
}

/**
 * The stamp-gated entry point: a no-op when the stamp equals the pin's build
 * identity (commit and patches), otherwise `acquire`. A missing stamp is
 * unknown, not agreement; a stamp from before a patch was added is a different
 * build and re-acquires.
 */
export function ensureBuilt(pin: Pin, opts: AcquireOptions): Built {
  const stamped = builtCommit(opts.repoRoot)
  if (stamped === buildIdentity(pin, opts.repoRoot)) {
    return { engineDir: engineDir(opts.repoRoot), commit: stamped, acquired: false }
  }
  return acquire(pin, opts)
}

if (import.meta.main) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
  const built = ensureBuilt(readPin(path.join(repoRoot, "krt.pin")), { repoRoot })
  const stamped = builtCommit(repoRoot)
  console.log(`krt engine: ${built.engineDir}`)
  console.log(`krt built from commit (stamp): ${stamped ?? "UNSTAMPED"}`)
  console.log(built.acquired ? "krt: acquired and built just now" : "krt: already built, nothing to do")
}
