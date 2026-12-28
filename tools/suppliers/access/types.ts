/**
 * The access layer's contracts. Every supplier API request is an `AccessRequest` handed to a
 * `SupplierAccess`; a site (Mouser, Digi-Key) is a `SiteDefinition` that says how its requests
 * are addressed and authorised, how fast they may go, and which failure is a rate refusal.
 */
import type { SupplierName } from "../types.ts"

/** The one shape the layer needs from `fetch`, so tests inject a fake and `bun test`
 * never touches the network. */
export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string },
) => Promise<{ status: number; text(): Promise<string> }>

export interface AccessRequest {
  readonly site: SupplierName
  readonly method: "GET" | "POST"
  readonly endpointPath: string
  readonly body?: string
  readonly contentType?: string
  readonly passStatuses?: readonly number[]
}

export interface AccessResponse {
  readonly status: number
  readonly json: unknown
}

/** How a site's request is addressed and authorised: the full URL, headers, and the secrets to redact. */
export interface Authorised {
  readonly url: string
  readonly headers: Record<string, string>
  readonly secrets: readonly string[]
}

export interface SiteDefinition {
  readonly name: SupplierName
  readonly minIntervalMs: number
  readonly retry: { readonly retries: number; readonly minTimeoutMs: number }
  readonly isRateRefusal: (error: unknown) => boolean
  /** Why the site refused a request it answered with a success status (Mouser's non-empty
   * `Errors` array on an HTTP 200), or undefined when the answer stands. The layer throws on a
   * refusal, so it is retried when it is a rate refusal and is never cached. */
  readonly refusal: (response: AccessResponse) => string | undefined
  /** `sendUncached` is the site's queued sender with no cache - only a site's own auth exchange may use it. */
  readonly authorise: (
    request: AccessRequest,
    sendUncached: (request: Authorised & AccessRequest) => Promise<AccessResponse>,
  ) => Promise<Authorised>
}

export interface AccessConfig {
  readonly cacheFile: string
  readonly ttlMs: number
  readonly send: FetchLike
  readonly sites: Partial<Record<SupplierName, SiteDefinition>>
  readonly log: (line: string) => void
  /** Sees every response the layer returns, cached or sent (capture's recorder). Never sees an auth exchange. */
  readonly observe?: (request: AccessRequest, response: AccessResponse) => void
}

export interface SupplierAccess {
  request(request: AccessRequest): Promise<AccessResponse>
  close(): Promise<void>
}
