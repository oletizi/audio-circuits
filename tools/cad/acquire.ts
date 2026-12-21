/**
 * Build the CAD environment (CadQuery / OpenCascade) from `cad.lock`.
 *
 * `cad.lock` is an exact `pip freeze`, so it is installed with `--no-deps`:
 * pip resolves nothing, and what is installed is what the lock names. The
 * environment is stamped with the lock's sha256, and the stamp is written
 * LAST. A run whose stamp matches does nothing; a changed lock rebuilds the
 * venv from scratch, and the old stamp is deleted first, so an interrupted
 * build is unstamped (unknown) and never agrees with either lock.
 *
 * `CAD_PYTHON` names the interpreter the venv is built from (Python 3.13);
 * without it the first existing per-platform candidate is used. KiCad's
 * PYTHONHOME and PYTHONPATH are removed for every command.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import {
  cadEnvDir,
  cadLockPath,
  cleanPythonEnv,
  lockSha256,
  stampPath,
  venvPython,
} from "./env.ts"

/**
 * Python 3.13 candidates per platform, in try order. darwin is the Homebrew
 * `python@3.13` location this was verified against; the others are the usual
 * install locations and are UNVERIFIED (no such machine has built this).
 */
const PYTHON_CANDIDATES: Readonly<Record<string, readonly string[]>> = {
  darwin: ["/opt/homebrew/bin/python3.13", "/usr/local/bin/python3.13"],
  linux: ["/usr/bin/python3.13", "/usr/local/bin/python3.13"],
  win32: ["C:\\Program Files\\Python313\\python.exe"],
}

export function pythonCandidates(platform: string = process.platform): readonly string[] {
  const candidates = PYTHON_CANDIDATES[platform]
  if (candidates === undefined) {
    throw new Error(
      `no known Python 3.13 location for platform "${platform}". Set CAD_PYTHON to a Python 3.13 interpreter.`,
    )
  }
  return candidates
}

/** `CAD_PYTHON` if set (it must exist), else the first existing candidate. Refuses naming CAD_PYTHON. */
export function resolvePython(
  env: NodeJS.ProcessEnv = process.env,
  platform: string = process.platform,
  exists: (file: string) => boolean = fs.existsSync,
): string {
  const override = env["CAD_PYTHON"]
  if (override !== undefined && override !== "") {
    if (!exists(override)) throw new Error(`CAD_PYTHON is set to ${override}, which does not exist. Point it at a Python 3.13 interpreter.`)
    return override
  }
  const candidates = pythonCandidates(platform)
  for (const candidate of candidates) if (exists(candidate)) return candidate
  throw new Error(
    `no Python 3.13 interpreter found (looked for ${candidates.join(", ")}). Install Python 3.13 ` +
      "(Homebrew: brew install python@3.13) or set CAD_PYTHON to its path. It is not defaulted to " +
      "another version because the lock's wheels are built for 3.13.",
  )
}

function run(command: string, args: readonly string[]): void {
  const result = spawnSync(command, [...args], { env: cleanPythonEnv(), stdio: "inherit" })
  if (result.status !== 0) {
    throw new Error(`'${[command, ...args].join(" ")}' failed (exit ${result.status}). Nothing was stamped, so the next run retries.`)
  }
}

/** Build the environment if its stamp does not match the lock. Returns what it did. */
export function acquire(dir: string = cadEnvDir()): "already built" | "built" {
  const lockFile = cadLockPath()
  if (!fs.existsSync(lockFile)) throw new Error(`the lock file is missing: ${lockFile}. Restore cad.lock from git.`)
  const sha = lockSha256(lockFile)
  const stamp = stampPath(dir)
  const python = venvPython(dir)
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8").trim() === sha && fs.existsSync(python)) {
    console.log(`tools/cad/acquire.ts: already built (${sha.slice(0, 12)})`)
    return "already built"
  }
  fs.rmSync(stamp, { force: true })
  const base = resolvePython()
  fs.mkdirSync(dir, { recursive: true })
  fs.rmSync(path.join(dir, ".venv"), { recursive: true, force: true })
  run(base, ["-m", "venv", path.join(dir, ".venv")])
  run(python, ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", "--no-deps", "-r", lockFile])
  fs.writeFileSync(stamp, `${sha}\n`)
  console.log(`tools/cad/acquire.ts: built the CAD environment at ${dir} (${sha.slice(0, 12)})`)
  return "built"
}

if (import.meta.main) {
  try {
    acquire()
  } catch (error) {
    console.error(`tools/cad/acquire.ts: ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }
}
