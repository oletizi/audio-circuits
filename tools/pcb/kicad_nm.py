"""Millimetres to KiCad's board unit, the nearest integer nanometre.

KiCad holds every board coordinate as an integer count of internal units, and on a board that unit is the nanometre
(`pcbnew.pcbIUScale.IU_PER_MM` is 1e6); a .kicad_pcb states it in millimetres with at most six decimals. So a
millimetre figure names exactly one nanometre count: the nearest one.

`pcbnew.FromMM` does NOT find it. In KiCad 10 it is `int(float(mm) * float(pcbIUScale.IU_PER_MM))`, a TRUNCATION, and a
decimal millimetre figure is rarely exact in binary floating point: 263.9 * 1e6 is 263899999.99999997, so FromMM(263.9)
is 263899999 and the board says 263.899999. That is how the h7 Seed bench's USB-C receptacle J19 missed its anchor at
270 x 108 (docs/h7-seed-bench/decisions.md CR-BENCH-ANCHOR-NANOMETRE). Every millimetre-to-board conversion in these
scripts goes through `nm` instead.

Rounding is not a tolerance: a figure that is not a whole nanometre count still lands on the nearest one, and the
callers re-read the written file and compare it exactly with what they asked for, so such a figure is refused there.
"""
import pcbnew


def nm(mm):
    if type(mm) not in (int, float):
        raise SystemExit("a board coordinate must be a number of millimetres, got %r" % (mm,))
    return int(round(float(mm) * float(pcbnew.pcbIUScale.IU_PER_MM)))
