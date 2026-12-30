/**
 * Load the circuit a declaration names and call its export.
 *
 * Every failure mode names the declaration rather than surfacing as whatever
 * the module system said. A module that throws on import, a missing export, or
 * an export that is not a function returning a Network must all stop the run:
 * the alternative is an empty netlist, which reads as a board with no parts and
 * would reconcile as "delete everything".
 */
import type { Network } from "../../lib/model/types.ts"
import type { PerfboardDeclaration } from "./declaration.ts"
import { isRecord } from "./guards.ts"

export function isNetwork(value: unknown): value is Network {
  if (!isRecord(value)) return false
  return Array.isArray(value["components"]) && isRecord(value["ports"])
}

/** Import the declared circuit module, refusing (naming the declaration) when it cannot be. */
export async function importCircuitModule(
  declaration: PerfboardDeclaration,
): Promise<Readonly<Record<string, unknown>>> {
  return importDeclaredModule(declaration.circuitPath, "the circuit", declaration)
}

/**
 * Import any module a declaration names - the circuit, or its `bomConditions` module -
 * by the one mechanism, refusing (naming the declaration, what the module is for, and
 * its path) when it cannot be imported or does not import as an object.
 */
export async function importDeclaredModule(
  file: string,
  what: string,
  declaration: PerfboardDeclaration,
): Promise<Readonly<Record<string, unknown>>> {
  let imported: unknown
  try {
    imported = await import(file)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${declaration.file}: could not import ${what} at ${file}: ${detail}`)
  }
  if (!isRecord(imported)) {
    throw new Error(`${declaration.file}: the module at ${file} did not import as an object`)
  }
  return imported
}

export async function loadCircuit(declaration: PerfboardDeclaration): Promise<Network> {
  return circuitFromModule(await importCircuitModule(declaration), declaration)
}

/** Call the declared export of an already-imported circuit module and check it returned a Network. */
export function circuitFromModule(
  module: Readonly<Record<string, unknown>>,
  declaration: PerfboardDeclaration,
): Network {
  const exported = module[declaration.exportName]
  if (exported === undefined) {
    const available = Object.keys(module).sort().join(", ")
    throw new Error(
      `${declaration.file}: ${declaration.circuitPath} has no export named ` +
        `"${declaration.exportName}". It exports: ${available || "(nothing)"}.`,
    )
  }
  if (typeof exported !== "function") {
    throw new Error(
      `${declaration.file}: export "${declaration.exportName}" is a ${typeof exported}, ` +
        "not a function returning a Network.",
    )
  }

  const network: unknown = exported()
  if (!isNetwork(network)) {
    throw new Error(
      `${declaration.file}: export "${declaration.exportName}" did not return a Network.`,
    )
  }
  return network
}
