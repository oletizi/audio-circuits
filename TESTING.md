# Testing

Two tiers, by the owner's decision of 2026-12-15 (`docs/known-gaps.md` **G352**): *"A single unit test should never
take more than a second or so. Test suites that take a long time to run present a moral hazard."*

| Tier | Where | Command | Per-test limit | Whole-run limit |
| --- | --- | --- | --- | --- |
| unit | `tests/` | `bun run test` | 1 s | 5 min |
| integration | `integration/` | `bun run test:integration` | 5 min | 60 min |

`bun run check` is the type check and the unit tier; `bun run check:integration` is the type check and the
integration tier. A change that touches a drawing, a board, a KiCad file or anything the integration tier reads is not
checked until the integration tier has passed too.

## How the limits are held

- **Per test**: `tools/test/run-tier.ts`, which `bun run test` and `bun run test:integration` go through, passes the
  tier's limit (`tools/test/tiers.ts`) as `bun test --timeout`. That is the only form that holds for every file of a
  run: a preload's `setDefaultTimeout` holds for the first file only, and `bunfig.toml` has no timeout key bun 1.3.8
  honours (both measured, 2026-12-15; a first version of this split set the limit in a preload, and one unit-tier run
  was believed held to one second when only its first file was). Bun fails a test over its limit whether the test
  waits or blocks: a blocking `spawnSync` is stopped at the limit, and a busy loop is failed when it returns.
- **A plain `bun test` is not a checked run**: `tests/test-limit.ts`, loaded by `bunfig.toml` before every run, says so
  on stderr when a run did not come through run-tier.ts. Its limit is then its own `--timeout`, or bun's 5 s.
- **No unit test raises its own limit**: `tests/test-limit.test.ts` fails on a test under `tests/` that passes its
  own timeout above one second, and on run-tier.ts or package.json no longer passing the limit.
- **Per run**: run-tier.ts kills a tier that runs past its whole-run limit and fails loudly. That exists because bun
  has stopped making progress here outside any test: on 2026-12-14 a full `bun test` sat at 100% CPU for 17 hours
  with nothing printed after its first file, and four single-file runs each stopped after bun's banner, every one of
  them a file that passes in under a second when run again. Not yet diagnosed; a stack of a hung bun has not been
  caught.

## Which tier a test belongs in

A test file is in `integration/` if any test in it takes more than a second, or if the file as a whole takes two
seconds or more (setup at load time that no single test is charged for, such as exporting every committed page with
`kicad-cli`). Everything else is in `tests/`. That was measured, not judged, on 2026-12-15: every file run on its own,
and every test timed through bun's JUnit reporter. 97 files moved, which between them took about 21 minutes; the 398
that stayed run in about 40 seconds as one `bun test`.

A unit test that starts failing on the one-second limit is moved to `integration/`, or made faster, in the change that
finds it; the limit is not raised. Fixtures stay in `tests/fixtures/`, and the integration tests reach them there.

A board's own test (`tests/circuits/<board>.test.ts`, which `make -C boards/<board> check` runs) is in
`integration/circuits/` when it is slow; `make/board.mk` looks in both places.

## Older records

Plan records under `docs/superpowers/`, research under `docs/research/` and the register `docs/known-gaps.md` were
written before the split and name these files at `tests/<path>`. So do criteria and data files: placement rules and
policies (an owner's approval is bound to their sha256, so their bytes are not touched to update a citation), SPICE
models, `stripboard/exemptions.json`, and the notes beside test fixtures. None was rewritten; a file they name that is
no longer under `tests/` is at `integration/<the same path>`.
