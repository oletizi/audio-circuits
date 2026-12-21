/**
 * The repository's CAD environment (CadQuery / OpenCascade), pinned in
 * `cad.lock` and built into `.tools/cad/` by `make cad` (tools/cad/acquire.ts).
 *
 * Every geometry script in `tools/cad/py/` runs through `runCadJson`, which
 * removes PYTHONHOME and PYTHONPATH: the operator's shell may export KiCad's
 * bundled Python home, and an interpreter started under it imports the wrong
 * standard library. The environment is refused, not repaired, when it is
 * missing or was built from a different lock - running a stale CadQuery would
 * report geometry from a version nobody pinned.
 */
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

export interface CadEnv {
  readonly dir: string
  readonly python: string
  readonly lockSha: string
}

export function repoRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
}

export function cadLockPath(): string {
  return path.join(repoRoot(), "cad.lock")
}

export function cadEnvDir(): string {
  const override = process.env["CAD_ENV"]
  if (override !== undefined && override !== "") return override
  return path.join(repoRoot(), ".tools", "cad")
}

/** The venv's interpreter: `Scripts/python.exe` on Windows, `bin/python` elsewhere. */
export function venvPython(dir: string, platform: string = process.platform): string {
  return platform === "win32"
    ? path.join(dir, ".venv", "Scripts", "python.exe")
    : path.join(dir, ".venv", "bin", "python")
}

export function lockSha256(lockFile: string = cadLockPath()): string {
  return createHash("sha256").update(fs.readFileSync(lockFile)).digest("hex")
}

/** The environment's file recording which lock built it. */
export function stampPath(dir: string): string {
  return path.join(dir, ".cad-built")
}

export function requireCad(dir: string = cadEnvDir()): CadEnv {
  const python = venvPython(dir)
  const stamp = stampPath(dir)
  if (!fs.existsSync(python) || !fs.existsSync(stamp)) {
    throw new Error(
      `the CAD environment is not built at ${dir}: run 'make cad'. It is not defaulted because ` +
        "geometry from an unpinned CadQuery would not be the geometry the lock names.",
    )
  }
  const lockSha = lockSha256()
  if (fs.readFileSync(stamp, "utf8").trim() !== lockSha) {
    throw new Error(
      `the CAD environment at ${dir} was built from a different cad.lock: run 'make cad' to rebuild it.`,
    )
  }
  return { dir, python, lockSha }
}

/** The process environment with the variables that redirect Python's home removed. */
export function cleanPythonEnv(env: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const clean: Record<string, string> = {}
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined && key !== "PYTHONHOME" && key !== "PYTHONPATH") clean[key] = value
  }
  return clean
}

/** Run `tools/cad/py/<script>` in the CAD environment and parse its last stdout line as JSON. */
export function runCadJson(script: string, args: readonly string[]): unknown {
  const env = requireCad()
  const file = path.join(repoRoot(), "tools", "cad", "py", script)
  const run = spawnSync(env.python, [file, ...args], {
    env: cleanPythonEnv(),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
  if (run.status !== 0) {
    const tail = (run.stderr || run.stdout || "").trim().slice(-600)
    throw new Error(`${script} failed (args: ${args.join(" ")}): ${tail}`)
  }
  const lastLine = run.stdout.trim().split("\n").pop() ?? ""
  try {
    return JSON.parse(lastLine)
  } catch {
    throw new Error(`${script} did not print JSON on its last stdout line; got: ${lastLine.slice(0, 200)}`)
  }
}
