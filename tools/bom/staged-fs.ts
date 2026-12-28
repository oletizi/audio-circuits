/**
 * A filesystem that holds every write and removal in memory until `commit`, reading its own pending
 * changes back first. `bom select` (tools/bom/select.ts) writes the new picks and regenerates BOM.md
 * and the upload files through it, so a rendering that refuses leaves nothing written: the picks
 * reach disk only once everything that derives from them has rendered.
 */
import type { BomFs } from "./board-inputs.ts"

type Pending = { readonly kind: "write"; readonly text: string } | { readonly kind: "remove" }

export interface StagedFs extends BomFs {
  /** Apply every pending change to the underlying filesystem, in first-touched order; returns the
   * files written (not those removed). */
  readonly commit: () => readonly string[]
}

export function stagedFs(base: BomFs): StagedFs {
  const pending = new Map<string, Pending>()
  return {
    exists: (file) => {
      const change = pending.get(file)
      return change === undefined ? base.exists(file) : change.kind === "write"
    },
    readText: (file) => {
      const change = pending.get(file)
      if (change === undefined) return base.readText(file)
      if (change.kind === "remove") throw new Error(`stagedFs: ${file} was removed in this run and cannot be read.`)
      return change.text
    },
    writeText: (file, text) => {
      pending.set(file, { kind: "write", text })
    },
    remove: (file) => {
      pending.set(file, { kind: "remove" })
    },
    // Directories are listed as the base holds them: select writes files, never a new directory.
    listDir: (dir) => base.listDir(dir),
    commit: () => {
      const written: string[] = []
      for (const [file, change] of pending) {
        if (change.kind === "write") {
          base.writeText(file, change.text)
          written.push(file)
        } else if (base.exists(file)) {
          base.remove(file)
        }
      }
      pending.clear()
      return written
    },
  }
}
