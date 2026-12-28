Supplier access layer: live check (Task 6)

Run by the controller on 2026-12-28 against the real Mouser and Digi-Key APIs, at commit 37444b00, starting with no
cache file (~/.cache/audio-circuits/ did not exist). The layer logs one stderr line `<site> <endpoint>: sent` for
each request it actually sends; a cached answer logs nothing. The Digi-Key token exchange is not logged (a deferred
minor of Task 1).

Lookups, each in its own process (`bun run parts lookup <mpn>`):

| run | command | exit | sent lines | stdout lines |
| --- | --- | --- | --- | --- |
| 1 | lookup TL072CP | 0 | 2 (Mouser search/partnumber, Digi-Key products/v4/search/keyword) | 44 |
| 2 | lookup TL072CP | 0 | 0 | 44 |
| 3 | lookup NE5532P | 0 | 2 (Mouser search/partnumber, Digi-Key products/v4/search/keyword) | 46 |
| 4 | lookup TL072CP | 0 | 0 | 44 |

Runs 1 and 2 printed byte-identical offers. A new part was fetched; a cached one was not.

Credentials in the cache: a script reading the keys only through tools/suppliers/credentials.ts scanned
cache.sqlite (one file, 139,264 bytes; no -wal or -shm file present) for the raw, percent-encoded and form-encoded
forms of the Mouser apiKey, the Digi-Key client id and the Digi-Key client secret, printing only found or none. All
three: none. Positive controls in the same bytes: "search/partnumber" present, "TL072" present. The Digi-Key bearer
token is not known to a separate process and was not scanned; it travels only in a request header.

`make availability` in boards/transistor-preamp-staged, twice:

| run | exit | sent lines | result |
| --- | --- | --- | --- |
| 1 | 0 | 22 | every pick is still available at the buy quantity the approved order makes |
| 2 | 0 | 0 | the same |

`git status --porcelain` was identical before and after: nothing was written.

`make availability` in boards/h7-seed-stack-set: exit 2, 0 sent lines. "availability check DID NOT COMPLETE; nothing
here says whether the BOM is available. Nothing was written." It names h7-seed-stack-power as not an approved,
complete order (C5 has no qualifying part pending owner question 4 of the part-selection plan) and points at
`make bom`.
