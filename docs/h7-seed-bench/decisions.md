h7 Seed bench board: decisions

Each ruling below is a controller ruling, not an owner decision, and carries its cost if wrong. Owner decisions are in
`docs/known-gaps.md` (G332 to G336).

CR-BENCH-FORK

Controller ruling (the owner may override). The bench's model is a copy of the prototype's at `62f46517`, not a shared module.
`circuits/h7-seed-bench/` holds every `.ts` of the prototype's model and blocks except `layout/` (box-only), and
`footprints.pretty` with the PTV09A-6 and PJ-057AH footprints under the library nickname `h7_seed_bench`, with its own
`footprint-library.ts`. The prototype's mounting-hole and mouse-bite footprints are not copied: nothing in the bench model uses
them. `circuits/h7-platform/` and `lib/` are upstream of both versions and stay shared imports. At the fork the pot and DC jack
still carry project footprints; Task 3 deletes both, and their resolver entries, in the change that moves those parts off the board.

Copied tests run against the bench's copy, none suppressed. Where one read a file under `docs/h7-seed-prototype/` or the
committed board, it is not copied or is cut at that read, each recorded in `circuits/h7-seed-bench/FORK.md`.

Cost if wrong: an `h7-platform` change moves both versions; the equivalence test of Task 3 then fails on the bench, so the change
surfaces rather than slipping in. A prototype change after the fork reaches the bench only by the diff FORK.md names.

CR-BENCH-FORK-SNAPSHOT

Controller ruling (the owner may override). The fork point is pinned as committed JSON: the prototype's fitted network in
{seed-default, board-codec} x {every position pot, every position button}, plus its `DESIGNATORS`, in
`tests/fixtures/h7-seed-bench/fork-point/`, written by `circuits/h7-seed-bench/fork/snapshot.ts` taking the circuit directory by
path (a dynamic import, so the bench has no static import of the box version).

The canonical form (`equivalence.ts`) keeps id, kind, electrical value (ohms, farads, henries), every pin's net or "NC", unit
pins, a switching part's positions and contacts (each pair sorted, the pairs of a position sorted, the positions sorted), and a
potentiometer's taper and ohms. It drops footprint, MPN, symbol and provenance. One position's fit does not interact with
another's, so the two uniform sweeps cover both fits at every position. An inductor's taps and a switch's gang are not carried;
nothing here sets either.

Cost if wrong: a footprint-only difference is not an equivalence finding (footprints are checked on the board by the model check
instead), and an interaction between two positions' fits would not be seen by a uniform sweep.

CR-BENCH-REGISTRIES

Controller ruling (the owner may override). A registry shared across the board's versions carries the bench as its own entry,
and no entry serves both. Task 1's instance: `tests/kicad/footprint-library.ts` exports `PROJECT_FOOTPRINT_LIBRARIES` as the
prototype's entry and the bench's entry side by side, which `resolveFootprintOnDisk` and the footprint-name sweep
(`tests/kicad/footprint-sweep.ts`, which now reads that export) resolve against. The prototype's own export, which
`tests/kicad/footprint-pads.test.ts` and `tests/pcb/place-anchors.test.ts` read, is unchanged. Later registries (the round-trip
test's `PROJECTS`, `docs/schematic/verdicts.md`, `boards/`) are added by the tasks that make their entries.

Cost if wrong: a name that exists in both versions' libraries would resolve from whichever entry is listed last; the two
nicknames differ (`h7_seed_prototype`, `h7_seed_bench`), so none does.
