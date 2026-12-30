"""What holds the counts of a level's faces and blocks to the game: the release's own level loader, run out of its
executable on a level's bytes until it has built the level's faces, and what it has counted by then held to what the
tools count, on every level of a disc and on levels made up to stand each kind of block beside each.

    python3 tools/kula_kwl.py --check                                # every level of the disc, needs $KULA_DISC
    python3 tools/kula_kwl.py --check --release eu                   # the PAL disc's, needs $KULA_DISC_EU; jp the Japanese disc's
"""
import json
import sys
from itertools import chain
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_disc import RELEASES, packs
from kula_kwl import CRUMBLING_KIND, LENGTH_CAP, OBJECTS, VANISHING_KIND, canonical, counts, project_of_level
from kula_level import BLOCK_KINDS, FIRST_RECORD, LASER_KIND, PLATFORM_KIND, Level
from kula_motion_code import Code, Map
from kula_pak import Pak
from kula_score import tallied
from mips import Machine

LOADER = 0x80025be4
LEVEL = (0x80025be8, 0x80025bec)
BUILDS = 0x80025cfc
CHECKS = [
    (LOADER, "addiu $sp, $sp, -32", "the level loader"),
    (LEVEL[0], "lui $v0, 0x0015", "takes the address the level is unpacked to"),
    (LEVEL[1], "ori $v0, $v0, 57344", "in two halves"),
    (BUILDS, "jal 0x80026f2c", "and calls the face builder"),
    (0x80026f6c, "sw $zero, 5840($gp)", "which counts the faces it lists"),
    (0x80026f70, "sw $zero, 11160($gp)", "the blocks a level with no key leaves to mark"),
    (0x80026f74, "sw $zero, 5836($gp)", "and the blocks it enters in its table"),
]
NAMED = {}
# What the loader counts, by the instruction that sets the count to nought.
COUNTERS = {"faces": 0x80026f6c, "blocks": 0x80026f74, "blocks to mark": 0x80026f70}

BEAM = "a beam"
STOOD = (*range(BLOCK_KINDS), CRUMBLING_KIND, VANISHING_KIND, LASER_KIND)   # the kinds built by what stands beside them


class Loader:
    """A release's level loader, run until it has built a level's faces. It counts out of the level alone, so no
    artwork is laid beside it."""

    def __init__(self, code):
        for addr, text, _ in CHECKS:
            code.check(addr, text)
        self.machine = Machine(code)
        self.start, self.stop = code.at(LOADER), code.at(BUILDS) + 8
        self.level = code.word_of(LEVEL[0], "lui $v0, {}", LEVEL[1], "ori $v0, $v0, {}")
        self.counters = {what: code.gp + code.immediate(at, "sw $zero, {}($gp)") for what, at in COUNTERS.items()}

    def counts(self, blob):
        self.machine.run_to(self.start, self.stop, [(self.level, blob)])
        return {what: self.machine.word(at) for what, at in self.counters.items()}


def ours(project, blob, hides):
    """What the tools count of the level, by the loader's counts."""
    n, L = counts(project, hides), Level(blob)
    level = {"cells": list(chain.from_iterable(L.cells)), "records": [r.as_dict() for r in L.records]}
    return {"faces": n["faces"], "blocks": n["blocks"], "blocks to mark": tallied(level, FIRST_RECORD, hides)}


def differing(loader, levels, hides):
    """Where the loader and the tools count one of the levels differently, a line a count, or where the loader does not
    get through one, each level a name and a project."""
    out = []
    for name, project in levels:
        blob = canonical(project)
        try:
            built = loader.counts(blob)
        except SystemExit as stopped:
            out.append(f"{name}: {stopped}")
            continue
        held = ours(project, blob, hides)
        out += [f"{name}: the loader counts {built[what]} {what}, the tools {held[what]}"
                for what in COUNTERS if built[what] != held[what]]
    return out


def shipped(disc):
    for theme, path in packs(disc):
        pak = Pak(disc.read_file(path), path)
        for i in range(len(pak)):
            yield pak.name(i), project_of_level(Level(pak.level(i), pak.name(i), theme))


def standing(kind, cell, along, length=2):
    """A block of the kind on the cell, its run or its beam leading off along the axis; for a beam, the laser behind the
    cell whose beam crosses it."""
    def off(by):
        return [c + by * (i == along) for i, c in enumerate(cell)]
    if kind == BEAM:
        return {"cell": off(-1), "kind": LASER_KIND, "far": off(1), "colour": 0}
    more = {PLATFORM_KIND: {"far": off(LENGTH_CAP), "length": length, "speed": 30},
            VANISHING_KIND: {"phase": 0}, LASER_KIND: {"far": off(2), "colour": 0}}
    return {"cell": off(0), "kind": kind, **more.get(kind, {})}


def made_up():
    """Levels of what no disc's level need hold, each a name and a project: for each kind and axis, one that stands the
    kind before and after every kind and a beam along the axis, and for each length the checks allow, one with two
    platforms of it, the second's record straight after the first's."""
    for axis, letter in enumerate("xyz"):
        along, across = (axis + 1) % 3, (axis + 2) % 3
        for kind in STOOD:
            blocks = []
            for i, other in enumerate((*STOOD, PLATFORM_KIND, BEAM)):
                for back, pair in enumerate(((kind, other), (other, kind))):
                    for step, stood in enumerate(pair):
                        cell = [10, 10, 10]
                        cell[across] = 3 + 3 * i
                        cell[axis] += 10 * back + step
                        blocks.append(standing(stood, cell, along))
            yield f"kind {kind} beside every kind along {letter}", {"time": 99, "blocks": blocks}
    for length in range(1, LENGTH_CAP + 1):
        yield f"two platforms {length} long", {"time": 99, "blocks": [standing(PLATFORM_KIND, [10, y, 10], 0, length) for y in (10, 12)]}


def check(disc, release, out=print):
    """Hold the tools' counts to the release's loader on every level of the disc and every one made up. Returns the
    failures, a line each."""
    code = Code.of(release, disc.read_file(RELEASES[release]["exe"]), Map.load(release) if Map.exists(release) else None)
    hides = json.loads(OBJECTS.read_text())["skins"]["hides"]
    made = [*made_up()]
    levels = [*shipped(disc), *made]
    failures = differing(Loader(code), levels, hides)
    out(f"{len(levels)} levels loaded, {len(made)} of them made up; "
        + (f"{len(failures)} counts differ:" if failures else "the loader counts each as the tools do"))
    for f in failures:
        out(f"  {f}")
    return failures
