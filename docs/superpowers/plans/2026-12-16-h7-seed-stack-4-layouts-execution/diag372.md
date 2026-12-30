# Diagnosis after the G369-G371 preview runs (2026-12-18): power seed 8's tracks under U2, and io's C87 and C86

Diagnosis only; nothing was changed. Scratch scripts copied to `diag372/`. Owner decisions arising go to docs/known-gaps.md.

## A. Power seed 8: G357 DRC errors while the route-keepouts check passed (CONFIRMED by measurement)

- G357's rule (`(layer "F.Cu") (constraint disallow track)`, `A.intersectsFrontCourtyard('U2')`, nets other than
  /GND, /VIN_9V, /VA_PROTO) judges the whole F.CrtYd polygon: the body plus three leg rectangles reaching 1.245 beyond
  the pad centres.
- The G370 area (`tools/pcb/route-keepout.py:106-112`) is the courtyard cut by a half-plane 1.25 from the pad row
  toward the body, so everything from the band to the courtyard's far edge is open (18.02 mm2; 9.00 mm2 of it at or
  beyond the pad centres).
- Seed 8's four Net-(U1-OUT) F.Cu tracks enter that open part from outside, on the far side of the pad row and at
  leg 1's corner (depths 0.0025 to 0.25), legal at the router's 0.25 pad clearance because pads 2 and 3 are oval inside
  rectangular courtyard legs. The check judged only the drawn area; KiCad DRC caught it and the run failed.
- This refutes decisions.md "G370: the keep-out step"'s claim that a narrower band "would block nothing more": that
  analysis looked only at vias.
- Measured option: the whole courtyard as the area (`keepPadRowOpen: false`, no code change) - all eight seeds 0 G357
  errors; vias by seed 0/1/4/1/2/0/6/0 against the runs' 0/0/4/1/2/0/4/0. It departs from G370's "leaving its pad row
  open" and needs the owner. A band only as long as the pads' extent needs an engine change and is not airtight; a
  per-net keep-out is not supported by the router (`kicad_parser.py:3423-3426`, `obstacle_map.py:353, 734-767`).

## B. io: C87 outside block 'usb' on all 8 seeds, C86 17.5 mm from U19 on four (CONFIRMED by trace)

- C87 (13.09 x 18.65) fits the usb zone only in the pocket south of J39, rotated 90 degrees (22.05 x 15.43 free).
- The seeder seats zone members by pin count with a random tie-break (`seeder.py:1104-1108, 1439-1466`) and searches
  rotation by rotation (`seeder.py:679-713`), so a horizontal resistor seated earlier takes the pocket.
- **A silent fallback:** a zone member with no legal pose in its zone is seated by stage 3 with NO zone constraint
  (`seeder.py:1516-1517`, `722-735`), against the comment at `seeder.py:1533-1536`; it then counts as placed, so the
  eviction rung never runs. Only the grade reports it (loudly, as a zone_containment failure).
- The zone-fit test packs largest first with both rotations; it proves a packing exists, not that the engine's order
  finds it.
- C86: `reseat_zone_violators` (`seeder.py:113-140`) re-seats C86 before U19 with no decap limit, landing 17.50 mm away
  when the strip near U19 is occupied (the occupation is inferred).
