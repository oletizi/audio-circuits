/**
 * Pacing for a supplier client that has a published calls-per-minute limit. The clock, the
 * wait and the stderr line are all injected (tools/suppliers/clients.ts supplies the real
 * ones), so a test runs a minute of requests without waiting a minute.
 */

export interface RequestPacing {
  /** Milliseconds, any epoch. */
  readonly now: () => number
  readonly wait: (ms: number) => Promise<void>
  /** One line for stderr: a retry or a pause is announced so a long run is not mistaken for a hang. */
  readonly log: (line: string) => void
}

/**
 * A sliding window: at most `limit` requests start in any `windowMs`. `acquire()` resolves
 * when the next request may be sent, waiting out the oldest request in a full window.
 * `marginMs` is added to each wait so the request lands just after the window clears,
 * not on its edge (a server's minute need not be aligned with ours).
 */
export function createWindowPacer(
  limit: number,
  windowMs: number,
  marginMs: number,
  pacing: Pick<RequestPacing, "now" | "wait">,
): () => Promise<void> {
  const sent: number[] = []
  return async function acquire(): Promise<void> {
    for (;;) {
      const at = pacing.now()
      while (sent.length > 0 && at - sent[0] >= windowMs) sent.shift()
      if (sent.length < limit) {
        sent.push(at)
        return
      }
      await pacing.wait(sent[0] + windowMs - at + marginMs)
    }
  }
}
