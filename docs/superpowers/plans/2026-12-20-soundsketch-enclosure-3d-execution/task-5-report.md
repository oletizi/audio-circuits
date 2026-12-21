Task 5 report: PARTIAL. Simple companions done; the five Tayda panel parts NOT built (NEEDS_CONTEXT).

Implemented: tools/cad/simple.ts (SimpleModel, SIMPLE, checkSimple, buildSimple, solidCount), py/simple_body.py (one box = the detailed model's bbox in KiCad placement frame, model Y), py/step_solids.py, py/fixture_two_solids.py, cad/models/simple/*.step (8: Neutrik NMJ6HCD2 and the 7 generated models incl. Seed3; vendor Seed3 excluded), make cad-models runs simple.ts, tests/cad/simple.test.ts.
checkSimple: exactly 1 solid, valid and closed, bbox within 0.05 mm at every end, never smaller (0.001 mm noise).

Tests: RED = bun test tests/cad/simple.test.ts before building the STEPs (16 fail, "STEP File could not be loaded"). GREEN after bun tools/cad/simple.ts --all: 19 pass. Full: bun test tests/cad 94 pass, 0 fail; bun run typecheck clean.

Why the five panel parts are not built:
- Tayda pages (A-660 bezel, A-2237, A-7904) returned HTTP 403 to WebFetch, once each. A-661 and A-6729 pages not tried (same host). No other route taken.
- Searches found no manufacturer document for A-7904's MPN SF13N-0102-23.5R-B. A search snippet (not a document I read) says A-6729 is MPN DC-022K, height 18 mm; not used.
- What the repo states: A-660 needs a 7.7 mm hole (CSV, README); A-2237 12 mm panel cutout (CSV, README); A-7904 12 mm thread (README). Nothing states any length, height or body size, so no solid can be built without estimating.
- A-661 and A-6729 appear in no repo document with a dimension (only the spec names them). The brief's "A-6729 has an 8 mm thread per the drill template's fit note" is not in docs/soundsketch/drill/README.md; the template's side B hole 8.1 is a hole, not a part dimension.
- CSV says A-7904 is an SPST momentary stomp switch, not 3PDT as the brief says.
Question for the owner/controller: accept datum-only entries (hole/thread diameters above) with a placeholder-free solid omitted, or supply a datasheet or measurements for the five parts?

Fix report (ruling R10): added tools/cad/panel-parts.ts (PanelPart records for A-660, A-661, A-2237, A-6729, A-7904, model null, `missing` stated; datums only from repo files: A-660 hole_needed 7.7, A-2237 cutout_needed 12, A-7904 thread_dia 12; A-661 and A-6729 empty) and panelDatum(part, name) returning the number or { notRun }. tests/cad/panel-parts.test.ts: 3 pass (cite quotes are checked against the cited files). bun test tests/cad: 97 pass, 0 fail; typecheck clean.
