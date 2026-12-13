"""The h7-carrier's title-block data, the board data `draughting/pages/page.py`'s op-list 02 writes
(and the carrier page's own `../carrier/02-wire.py`, which writes the same three values).

Each value is a literal, never computed, so a replay writes the committed bytes. Modelled on
`../../../h7-pedal/repair/tools/title_block.py`.

- DATE: the date the carrier's block pages were drawn (h7 carrier loopback plan, Task 5).
- REV: the carrier pages' revision.
- COMMENT1: the first comment line, saying the page is generated (the module's and pedal's wording).
"""

DATE = "2026-11-30"
REV = "A"
COMMENT1 = "generated - do not edit"
