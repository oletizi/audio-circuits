/**
 * Linux's half of `resolveQmake` (`./acquire.ts`): with `QMAKE` unset, the `qmake` on `PATH`, held to Qt 5 and named
 * by its own `QT_INSTALL_BINS`. Split out of `acquire.ts` only to keep that file under the repository's 500-line limit.
 */
import fs from "node:fs"
import path from "node:path"
import type { CommandResult, CommandRunner, QmakeResolution } from "./acquire.ts"

function queryQmake(run: CommandRunner, repoRoot: string, key: string): string {
  let result: CommandResult
  try {
    result = run("qmake", ["-query", key], repoRoot)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(
      `could not run qmake from PATH to ask its ${key}: ${detail}. This build needs Qt5's qmake: install it ` +
        '(Debian and Ubuntu: "apt install qtbase5-dev qtbase5-dev-tools"), or set QMAKE to point at one.',
    )
  }
  if (result.status !== 0) {
    throw new Error(`qmake -query ${key} exited ${result.status}; set QMAKE to a Qt5 qmake.\n${result.output}`)
  }
  return result.output.trim()
}

/** Linux, `QMAKE` unset: the `qmake` on `PATH`, held to Qt 5, by the path its own `QT_INSTALL_BINS` names. */
export function resolvePathQmake(run: CommandRunner, repoRoot: string): QmakeResolution {
  const version = queryQmake(run, repoRoot, "QT_VERSION")
  if (!/^5\./.test(version)) {
    throw new Error(
      `the qmake on PATH is Qt ${version}, and the fork builds against Qt5. Install Qt5's qmake ` +
        '(Debian and Ubuntu: "apt install qtbase5-dev qtbase5-dev-tools"), or set QMAKE to point at one.',
    )
  }
  const qmakePath = path.join(queryQmake(run, repoRoot, "QT_INSTALL_BINS"), "qmake")
  if (!fs.existsSync(qmakePath)) {
    throw new Error(`${qmakePath}: the qmake on PATH names this as its own binary, but nothing is there. Set QMAKE.`)
  }
  return { command: qmakePath, mode: "path" }
}
