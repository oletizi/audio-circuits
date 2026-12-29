Shared supplier rate limit: live check (Task 2)

Run by the controller on 2026-12-28 against the real Mouser and Digi-Key APIs, at commit c31f1c81 plus the CLAUDE.md
edit, with the existing cache file and no limiter file (~/.cache/audio-circuits/suppliers/ held cache.sqlite only).
Each stderr line was stamped in milliseconds as it arrived. The layer logs `<site> <endpoint>: sent` for each request
it actually sends; the Digi-Key token exchange is not logged.

Two `bun run parts lookup` processes started at the same moment, on two parts not in the cache:

| time (ms) | request | process |
| --- | --- | --- |
| 1798518535879 | Mouser search/partnumber | a (OPA2134PA) |
| 1798518537885 | Mouser search/partnumber | b (LM4562NA) |
| 1798518544073 | Digi-Key products/v4/search/keyword | a |
| 1798518544575 | Digi-Key products/v4/search/keyword | b |

The two Mouser requests, from two processes, went out 2,006 ms apart (the site's interval is 2,000 ms); the two
Digi-Key requests 502 ms apart (interval 500 ms). Both processes exited 0. Process a printed 67 lines of offers;
process b printed "no exact match" from each site, which is the sites' answer for that string.

A repeat `lookup OPA2134PA` in a new process: exit 0, 0 sent lines, offers byte-identical to the first run.

Afterwards the directory held ratelimit.sqlite (with its -wal and -shm files) beside cache.sqlite.

The daily cap was not exercised live (it would take 1,000 Mouser calls); tests/suppliers/access/limiter.test.ts covers
it with a small cap, in one process and across two.
