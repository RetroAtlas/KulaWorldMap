"""Unit tests for the check on the counts of faces and blocks: python3 -m unittest discover -s tools/tests

The disc classes at the end need one, each release's own, every one skipped without its variable. The rest run a loader
of a few instructions, laid where each release has the instructions the check matches.
"""

import json
import os
import struct
import sys
import unittest
from itertools import islice
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import kula_kwl  # noqa: E402
from kula_disc import BASE, DISC_VARS, RELEASES, open_release  # noqa: E402
from kula_kwl import CAPS, LENGTH_CAP, OBJECTS, canonical, counts  # noqa: E402
from kula_level import CELLS, LASER_KIND, PLATFORM_KIND, Level  # noqa: E402
from kula_loader import (BEAM, BUILDS, CHECKS, COUNTERS, LEVEL, LOADER, STOOD, Loader, check, differing,  # noqa: E402
                         made_up, shipped)
from kula_motion_code import MAPS, Code, Map, unhex  # noqa: E402
from motion_fixture import SIZE, addiu, addu, bne, jal, jr, lhu, lui, ori, sll, sltiu, sw  # noqa: E402
from test_kula_kwl import plain, project  # noqa: E402

HIDES = json.loads(OBJECTS.read_text())["skins"]["hides"]
# Each instruction the check matches on the base's executable, where it stands and its word.
MATCHED = {LOADER: addiu("sp", "sp", -32), LEVEL[0]: lui("v0", 0x15), LEVEL[1]: ori("v0", "v0", 0xE000),
           BUILDS: jal(0x80026f2c), 0x80026f6c: sw("zero", "gp", 5840), 0x80026f70: sw("zero", "gp", 11160),
           0x80026f74: sw("zero", "gp", 5836)}


def places(release):
    """Where the release has each instruction the check matches, and its word."""
    if release == BASE:
        return {addr: (addr, word) for addr, word in MATCHED.items()}
    rows = json.loads((MAPS / f"{release}.json").read_text())["rows"]
    return {addr: (unhex(rows[f"0x{addr:08x}"]["at"]), unhex(rows[f"0x{addr:08x}"]["word"])) for addr in MATCHED}


def executable(release):
    """The release's executable with nothing in it but what the check matches and, where the face builder has set its
    counts to nought, a walk of the lattice that gives every block of a cell's own word six faces and its entry, and
    leaves those of the first three kinds to mark."""
    at = places(release)
    offset = {what: at[addr][1] & 0xFFFF for what, addr in COUNTERS.items()}
    start = max(at[addr][0] for addr in COUNTERS.values()) + 4
    loop = start + 4
    walk = [ori("a1", "zero", CELLS),
            lhu("v1", "v0", 0), addiu("v0", "v0", 2),
            sltiu("at", "v1", 5), addu("a2", "a2", "at"),
            sltiu("at", "v1", 3), addu("a3", "a3", "at"),
            addiu("a1", "a1", -1), bne("a1", "zero", loop + 28, loop), 0,
            sll("v1", "a2", 2), addu("v1", "v1", "a2"), addu("v1", "v1", "a2"), sw("v1", "gp", offset["faces"]),
            sw("a2", "gp", offset["blocks"]), jr("ra"), sw("a3", "gp", offset["blocks to mark"])]
    blob = bytearray(SIZE[release])
    for addr, word in [*at.values(), *((start + 4 * i, w) for i, w in enumerate(walk))]:
        struct.pack_into("<I", blob, addr - RELEASES[release]["base"], word)
    return bytes(blob)


def loader(release=BASE):
    return Loader(Code.of(release, executable(release), Map.load(release) if Map.exists(release) else None))


class Disc:
    """A release's disc with its executable and no levels."""
    files = ()

    def __init__(self, release):
        self.exe = {RELEASES[release]["exe"]: executable(release)}

    def read_file(self, path):
        return self.exe[path]


APART = project([plain((4, 4, 4)), plain((8, 8, 8), 3)])
TOUCHING = project([plain((4, 4, 4)), plain((5, 4, 4))])
LASER = project([{"cell": [4, 4, 4], "kind": LASER_KIND, "far": [4, 4, 8], "colour": 0}])


class TheLoader(unittest.TestCase):
    def test_what_the_loader_counts_is_read_where_each_release_keeps_it(self):
        for release in RELEASES:
            with self.subTest(release):
                run = loader(release)
                self.assertEqual(run.counts(canonical(APART)), {"faces": 12, "blocks": 2, "blocks to mark": 1})
                self.assertEqual(run.counts(canonical(project([]))), {"faces": 0, "blocks": 0, "blocks to mark": 0})

    def test_the_checks_match_the_words_laid_here(self):
        self.assertEqual([addr for addr, _, _ in CHECKS], list(MATCHED))
        self.assertLessEqual(set(COUNTERS.values()), set(MATCHED))

    def test_an_instruction_that_is_not_the_loaders_stops_the_check(self):
        for addr, text, _ in CHECKS:
            blob = bytearray(executable(BASE))
            struct.pack_into("<I", blob, addr - RELEASES[BASE]["base"], 0)
            with self.subTest(text), self.assertRaises(SystemExit) as stopped:
                Loader(Code(bytes(blob)))
            self.assertEqual(str(stopped.exception), f"0x{addr:08x} reads `nop`, not `{text}`")


class TheCounts(unittest.TestCase):
    def test_a_line_names_the_level_and_both_figures_of_each_count_that_differs(self):
        levels = [("APART", APART), ("TOUCHING", TOUCHING), ("LASER", LASER)]
        self.assertEqual(differing(loader(), levels, HIDES), [
            "TOUCHING: the loader counts 12 faces, the tools 10",
            "LASER: the loader counts 0 faces, the tools 12",
            "LASER: the loader counts 0 blocks, the tools 2",
            "LASER: the loader counts 0 blocks to mark, the tools 2",
        ])

    def test_a_level_the_loader_does_not_get_through_is_named_and_the_rest_are_counted(self):
        run = mock.Mock()
        run.counts.side_effect = [SystemExit("the code at 0x80028de8 reaches past the memory"),
                                  {"faces": 12, "blocks": 2, "blocks to mark": 2}]
        self.assertEqual(differing(run, [("APART", APART), ("TOUCHING", TOUCHING)], HIDES), [
            "APART: the code at 0x80028de8 reaches past the memory",
            "TOUCHING: the loader counts 12 faces, the tools 10",
        ])

    def test_the_check_says_what_it_loaded_and_what_differs_and_returns_the_lines(self):
        for release in RELEASES:
            for made, said, lines in (
                ([("APART", APART)], "1 levels loaded, 1 of them made up; the loader counts each as the tools do", []),
                ([("APART", APART), ("TOUCHING", TOUCHING)],
                 "2 levels loaded, 2 of them made up; 1 counts differ:",
                 ["TOUCHING: the loader counts 12 faces, the tools 10"]),
            ):
                with self.subTest(release, levels=len(made)), mock.patch("kula_loader.made_up", lambda: made):
                    out = []
                    self.assertEqual(check(Disc(release), release, out=out.append), lines)
                    self.assertEqual(out, [said, *(f"  {line}" for line in lines)])


class TheCommand(unittest.TestCase):
    def test_the_tools_check_fails_where_the_loader_counts_otherwise(self):
        for failures, code in (([], None), (["LESSON: the loader counts 420 faces, the tools 407"], 1)):
            with self.subTest(failures), mock.patch("sys.argv", ["kula_kwl.py", "--check", "--release", BASE]), \
                    mock.patch("kula_kwl.open_release", mock.MagicMock()), \
                    mock.patch("kula_kwl_check.check", return_value=([], {}, {})), \
                    mock.patch("kula_kwl_check.residuals", return_value=[]), \
                    mock.patch("kula_loader.check", return_value=failures) as loaded:
                try:
                    stopped = kula_kwl.main()
                except SystemExit as e:
                    stopped = e.code
                self.assertEqual(stopped, code)
                loaded.assert_called_once()


class TheLevelsMadeUp(unittest.TestCase):
    def test_every_kind_stands_before_and_after_every_kind_and_a_beam_on_every_axis(self):
        for axis in range(3):
            beside = set()
            for _, level in made_up():
                at = {tuple(b["cell"]): b["kind"] for b in level["blocks"]}
                for b in level["blocks"]:
                    if b["kind"] == LASER_KIND:
                        run = [range(min(a, c), max(a, c) + 1) for a, c in zip(b["cell"], b["far"])]
                        for cell in ((x, y, z) for x in run[0] for y in run[1] for z in run[2]):
                            if cell != tuple(b["far"]):
                                at.setdefault(cell, BEAM)
                for cell, kind in at.items():
                    after = at.get(tuple(c + (i == axis) for i, c in enumerate(cell)))
                    if after is not None:
                        beside.add((kind, after))
            others = (*STOOD, PLATFORM_KIND, BEAM)
            wanted = {p for kind in STOOD for other in others for p in ((kind, other), (other, kind))}
            self.assertEqual(wanted - beside, set(), "xyz"[axis])

    def test_two_platforms_stand_one_record_after_the_other_at_every_length_the_editor_lets_one_be(self):
        levels = [level["blocks"] for _, level in made_up() if all(b["kind"] == PLATFORM_KIND for b in level["blocks"])]
        self.assertEqual([[b["length"] for b in blocks] for blocks in levels], [[n, n] for n in range(1, LENGTH_CAP + 1)])

    def test_each_is_a_level_the_game_has_room_for_under_a_name_of_its_own(self):
        names = [name for name, _ in made_up()]
        self.assertEqual(len(set(names)), len(names))
        for name, level in made_up():
            with self.subTest(name):
                self.assertEqual(Level(canonical(level)).verify(), [])
                n = counts(project(level["blocks"]), HIDES)
                self.assertEqual([what for what, cap in CAPS.items() if n[what] > cap], [])


class Loaded:
    """A release's own loader on a few of its disc's levels and on those made up, as the check runs it on all of them."""
    release = None

    def test_the_loader_counts_what_the_tools_count(self):
        out = []
        with open_release(self.release) as disc, \
                mock.patch("kula_loader.shipped", lambda disc: islice(shipped(disc), 0, None, 23)):
            self.assertEqual(check(disc, self.release, out=out.append), [])
        self.assertEqual(len(out), 1)


@unittest.skipUnless(os.environ.get(DISC_VARS["us"]), f"needs the disc under ${DISC_VARS['us']}")
class TheDiscLoaded(Loaded, unittest.TestCase):
    release = "us"


@unittest.skipUnless(os.environ.get(DISC_VARS["eu"]), f"needs the PAL disc under ${DISC_VARS['eu']}")
class ThePalDiscLoaded(Loaded, unittest.TestCase):
    release = "eu"


@unittest.skipUnless(os.environ.get(DISC_VARS["jp"]), f"needs the Japanese disc under ${DISC_VARS['jp']}")
class TheJapaneseDiscLoaded(Loaded, unittest.TestCase):
    release = "jp"


if __name__ == "__main__":
    unittest.main()
