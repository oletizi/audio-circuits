Task 1 report

Implemented: Dielectric, DIELECTRIC_LIST, CLASS_2, Specs.dielectric/esrOhms (in SPEC_KEY_LIST), CatalogEntry.parameters (absent means {}; each needs param:<name> evidence), Evidence.spec widened to include param:<name>, Source.status. New tools/bom/status.ts: Lifecycle, Stocking, SourceStatus, parseSourceStatus, LIFECYCLE_LIST, STOCKING_LIST, requireIsoDate (moved out of catalog.ts, which now imports it). Absent status stays absent.

TDD: RED `bun test tests/bom/catalog.test.ts tests/bom/status.test.ts` gave 6 fail, 1 error (status.ts module missing). GREEN `bun test tests/bom`: 354 pass, 0 fail. `bun run typecheck`: clean. All 92 parts/*.json still load (the catalog tests that call loadCatalog pass).

Files: tools/bom/catalog.ts, tools/bom/status.ts, tests/bom/catalog.test.ts, tests/bom/status.test.ts, plus `parameters: {}` added to CatalogEntry fixtures in tests/bom allowance, bulk, fit, needs, quantity, render, report, set, substitution, upload tests and run-fixture.ts (required field).

Self-review: no any/as casts; both freeze guards exit 0; commit 1b107e10 pushed, no attribution.

Concerns: none. Note the parseEvidence unknown-spec message lists known specs but not the param:<name> form.
