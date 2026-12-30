### Spec Compliance: ✅ on the brief's own deliverables, ⚠️ on the extra temp-dir change

- `directCalls(files)` exists in `tests/suppliers/access/no-direct-calls.test.ts` and applies all three rules as the brief worded them: bare global `fetch(` or `globalThis.fetch`; a supplier host outside `tests/`; an import of `access/send.ts` or `access/sites.ts` from outside the layer and its tests. Each line has the form `<path>:<line>: <what>`. ✅
- Both tests are there. The planted test goes further than the brief asked: alongside the three violations it plants two files that must not be flagged (one inside the layer, one allowed test import). ✅
- The CLAUDE.md paragraph sits under Practices and covers G388, G390, the enforcing test, the cache path and "deleting it clears it". It has no counts or dates. ✅
- T4-a is done: the four ledger scripts were renamed with `git mv` to `.ts.txt`. I confirmed by grep that no doc points at them by path; the one mention is `scratchpad/height-pass/list.ts`, which is a different location. ✅
- part-researcher.md has no sentence about pacing, so leaving it unchanged is correct. ✅
- ⚠️ The change made outside the brief (switching three files to `import * as fs`) silences a standing guard over a leak that is real. See Critical 1.
- ⚠️ The full suite was not re-run after that change. The brief's Step 4 asks for a recorded `bun run test` result, and the recorded one predates the final tree.

### Strengths

- The scan's patterns are built from pieces, so the test file does not match its own rules, and the planted test checks that.
- Negative planted cases (a file inside the layer, an allowed test import) pin the exemptions as well as the hits. That is a stronger test than the brief asked for.
- The repository run found two real leftovers: `capture.ts` importing `send.ts`, and the `globalThis.fetch` mention. Both were fixed without changing behaviour.
- Running a planted bare `fetch(` in `credentials.ts` and then reverting it shows the repository test can fail.
- The CLAUDE.md paragraph is short and states governance only.

### Issues

#### Critical

**1. `tests/suppliers/access/test-access.ts:15,36-38,44-46`: the namespace-import change makes the temp-scratch guard pass over a live TMPDIR leak.** This is the named risk, and it is real.

- **How the guard's rule works** (`tests/stripboard/temp-scratch.test.ts`, test "every mkdtemp site under tests/ either removes its own directory or registers it"):
  - It counts every `mkdtempSync(` in a file.
  - A site counts as named only if it has the form `const|let|var X = fs.mkdtempSync(`.
  - Each such `X` then needs some `rmSync(X\b` anywhere in the file text.
- **Why the change passes it.** Before, the named import `mkdtempSync(...)` did not fit the `fs.` form, so each site was "unnamed" and the guard failed. After `import * as fs`, the site reads `const dir = fs.mkdtempSync(...)`. The guard is then satisfied by `for (const dir of dirs) fs.rmSync(dir, ...)`. That match works only because the drain loop's variable happens to be called `dir`.
- **This is the pattern the guard retired.** Its module comment says the "removes through its own list" exemption (`dirs.push(dir)` plus a later drain) is gone. It says "a later file that genuinely removes through its own list needs the table, the teeth and its own test back together." The change brings that pattern back without the table, and the textual match hides it.
- **The directories are not removed.** I measured TMPDIR (`/var/folders/.../T`) per file:

  | Test run | `test-access-*` count |
  | --- | --- |
  | Before | 665 |
  | `redaction-and-refusal.test.ts` | 669 |
  | `digikey.test.ts` | 689 |
  | All of `tests/suppliers/` | +75 |

  - The newest leaked directory holds a 28 KB `cache.sqlite`.
  - The `process.on("exit")` drain in `test-access.ts` does not remove them under `bun test`.
  - `engines.test.ts` and `sites.test.ts` drain in `afterAll`, and those do work: zero `access-engines-` or `access-sites-` survivors. So two of the three files are honest, but the one shared by every supplier test through `freshCacheFile`/`testAccess` leaks on every run.
  - The temp directory already holds over 21,000 entries, close to the failure the guard's comment records.
- **The report is wrong here.** It says "directories were already removed, so this only makes the guard see it". That is false for `test-access.ts`.
- **Why Critical.** The leak came from earlier tasks. But this task turned off the one check that caught it, and the check exists because this exact leak filled the owner's disk. This is a check made to pass without the thing it checks being true.
- **Fix:**
  1. Make `freshCacheFile` call `freshTempScratch("test-access-")` from `tests/support/temp-scratch.ts`.
  2. Add `"test-access.ts": ["freshCacheFile", "testAccess", "testClientDeps"]` (check the names) to `REGISTERING`.
  3. Arm `afterAll(cleanUpTempScratch)` in every test file that reaches it. The guard's hook test will then list each one that is missing.
  4. Delete the `process.on("exit")` drain (supersede means delete).
  5. Confirm by counting `test-access-*` in `os.tmpdir()` before and after `bun test tests/suppliers/`. The count must not change.
  6. Ask the owner whether to clear the 689 existing directories, via `make prune-temp` if it derives the prefix. Check whether it does.
- **Optional guard hardening (owner or plan decision).** For `engines.test.ts` and `sites.test.ts`, change `rmSync` to use the registry too, so the guard's match is no longer a coincidence of variable names. The guard's site rule is also weak in a way this exposes: any `rmSync(<same name>` anywhere in the file satisfies it. That rule could be recorded beside the guard.

#### Important

**2. The full suite was not re-run after the last code change.** The recorded `bun run test` result belongs to an earlier tree. The re-run was focused on two areas, and it missed issue 1 because the guard and the suppliers tests both pass. After fixing issue 1, re-run the full suite and record the result.

#### Minor

**3. `tests/bom/run.test.ts:61` (`globalThis.fetch.preconnect` changed to `fetch.preconnect`): the same reference, and it shows a rule a rename evades.**

- Both expressions are evaluated after `spyOn(globalThis, "fetch")` (the callee is evaluated before its arguments), and `fetch` resolves to `globalThis.fetch`. So the behaviour is identical and the edit is harmless.
- It does show that the `globalThis.fetch` rule matches a mention, not a call, while real calls get past it under other spellings:
  - `const f = fetch; f(url)`
  - `fetch.call(null, url)`
  - `globalThis["fetch"](url)`
  - `self.fetch(url)` or `window.fetch(url)`
  - `node:https` or `Bun.spawn(["curl", ...])`
- The rules are the brief's (plan-mandated), and the host rule is the stronger backstop for suppliers. But calling the scan an enforcement of "no client code can call APIs directly" claims more than a regex over spellings can deliver.
- Fix: say in the test's module comment that the scan catches spellings, not reachability, and that the host rule is the backstop. Optionally add `\bfetch\b` (not followed by `(`) outside the layer as a mention rule, so aliasing fails too.

**4. `no-direct-calls.test.ts:246`: the import rule needs `import` or `from` on the same line as the path.** A multi-line import puts the path on the `from` line, so it is still caught, and `.ts` extensions are required repository-wide. No gap now; noted only so the rule's reach is understood.

**5. `access.ts:471-472`: the re-export of `redactSecrets` widens the layer's public surface.** It is reasonable, and the comment says why. No change needed.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** The brief's scan, tests, CLAUDE.md paragraph and T4-a rename are done correctly. But the extra namespace-import change satisfies the temp-scratch guard only by a coincidence of variable names, over `test-access.ts`'s `process.on("exit")` drain. I measured that drain removing nothing: 24 directories from two of the files and 75 from `tests/suppliers/`, with 665 already left in TMPDIR. So the guard built to stop the disk-filling leak now passes over a live instance of it.
