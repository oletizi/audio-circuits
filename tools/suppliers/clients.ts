/**
 * Building the Mouser and Digi-Key clients, for every verb that calls a supplier (`parts`, and
 * `perfboard select`). Every client is built on the one access layer
 * (tools/suppliers/access/), which reads credentials only through tools/suppliers/credentials.ts;
 * nothing else reads, prints or logs a key file. A verb that opens the layer closes it.
 *
 * `supplierClients` never throws for a missing key file: it records the supplier as
 * "missing-credentials" with the reason, so the caller refuses when - and only when - it needs that
 * supplier (tools/suppliers/refresh.ts, tools/bom/live-check.ts).
 */
import fs from "node:fs"
import os from "node:os"
import { realSupplierAccess } from "./access/real.ts"
import { digikeyClient } from "./digikey.ts"
import { mouserClient } from "./mouser.ts"
import type { SupplierClients } from "./refresh.ts"
import type { SupplierClient, SupplierName } from "./types.ts"
import type { AccessConfig, SupplierAccess } from "./access/types.ts"

/** Every supplier this repository has a client for, in the order they are queried. */
export const SUPPORTED_SUPPLIERS: readonly SupplierName[] = ["Mouser", "Digi-Key"]

export interface ClientDeps {
  /** The one door to the supplier APIs. The verb that opened it closes it. */
  readonly access: SupplierAccess
  /** A supplier whose key file could not be read, with the reason (which names the file). */
  readonly missing: Partial<Record<SupplierName, string>>
}

/** How a verb gets the access layer; `observe` sees every response the layer returns (capture's recorder). */
export type OpenAccess = (observe?: AccessConfig["observe"]) => Promise<ClientDeps>

/** The real access layer: the home directory's cache, the network, and each supplier's key file. */
export const realClientDeps: OpenAccess = (observe) => {
  return realSupplierAccess({
    home: os.homedir(),
    readFile: (filePath) => fs.readFileSync(filePath, "utf8"),
    log: (line) => {
      process.stderr.write(`${line}\n`)
    },
    ...(observe !== undefined ? { observe } : {}),
  })
}

/** An error's message, with the value of any `apiKey=` query parameter and any bearer token
 * redacted - a second guard behind the HTTP layer's own, so no error path can print a key. */
export function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message
    .replace(/(apiKey=)[^&\s"'<>]*/gi, "$1<redacted>")
    .replace(/(Bearer\s+)[^\s"'<>]+/gi, "$1<redacted>")
}

/** Throws naming the key file when that supplier's credentials cannot be read. */
export function buildSupplierClient(supplier: SupplierName, deps: ClientDeps): SupplierClient {
  const reason = deps.missing[supplier]
  if (reason !== undefined) throw new Error(reason)
  return supplier === "Mouser" ? mouserClient(deps.access) : digikeyClient(deps.access)
}

/** Every supported supplier's client, or why it could not be built. */
export function supplierClients(deps: ClientDeps): SupplierClients {
  const clients: SupplierClients = {}
  for (const supplier of SUPPORTED_SUPPLIERS) {
    try {
      clients[supplier] = { kind: "ready", client: buildSupplierClient(supplier, deps) }
    } catch (caught) {
      clients[supplier] = { kind: "missing-credentials", message: safeErrorMessage(caught) }
    }
  }
  return clients
}
