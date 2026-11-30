"""Unit tests for the count of the sound routine's calls: python3 -m unittest discover -s tools/tests"""

import re
import struct
import sys
import unittest
from functools import lru_cache
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import RELEASES  # noqa: E402
from kula_motion import CHECKS  # noqa: E402
from kula_motion_calls import CALLS, UNREAD, counted  # noqa: E402
from kula_motion_code import WALK, Code, Map  # noqa: E402
from kula_motion_moments import alone_calls  # noqa: E402
from motion_fixture import SIZE, addiu, finished, j, jal, lui, ori  # noqa: E402

SOUND = {"us": 0x8004ddbc, "eu": 0x8004eb6c, "jp": 0x80050d30}      # the sound routine on each release
COUNT = {"us": 115, "eu": 116, "jp": 118}   # the calls of it each release's executable makes
READ = {"us": 38, "eu": 38, "jp": 41}       # those the readers read
NAMED = {"us": 5, "eu": 6, "jp": 8}         # and those the count names
PAST = 0x100              # how far past the last of those the rest stand, in a routine of their own
BESIDE = {"us": 0x8003bbc0, "eu": 0x8003c404, "jp": 0x8003c200}     # a place in each release's captivators' routine
HIGH, CARRIED, LOW = 0x0004, 0x0005, 0xddbc     # the US routine's address in halves, the high one as an addiu's carry leaves it too
SPARE = 0x80060000        # a place on the US where no call stands
CHEATS = (0x800474ac, 0x80047834)     # where the cheats' routine starts on the US, and the routine after it
LANDING = 0x8003c2f0      # the corkscrew's landing's call on the US
SOUND_DOC = Path(__file__).resolve().parents[2] / "docs" / "sound.md"
COUNTS = re.compile(r"its calls number other than (\d+) on the US disc, (\d+) on the PAL and (\d+) on the Japanese\.")


@lru_cache(maxsize=None)
def committed(release):
    """The release's committed map as its file holds it, or None for the base."""
    return Map.read(release) if Map.exists(release) else None


def known(release):
    """Where the release's executable has the calls the readers read, each with its word, and the calls the count
    names: every check that is a call of the sound routine, at the check's own address or where the release's
    committed map places it with the map's own word, and every call the release alone makes."""
    call = jal(SOUND[release])
    read = {at: call for at, text, _ in CHECKS if text == f"jal 0x{SOUND['us']:08x}"}
    if committed(release) is not None:
        rows = [committed(release)["rows"][f"0x{at:08x}"] for at in read]
        read = {int(row["at"], 16): int(row["word"], 16) for row in rows}
    read.update({at: call for at, _ in alone_calls(release).values()})
    return read, {where[release] for _, where in UNREAD if release in where}


def rest(release):
    """Where the calls that are neither read nor named start, a routine of their own past the last of those."""
    read, named = known(release)
    return max(*read, *named) + PAST


def calling(release, more=(), less=(), words=None, rows=None):
    """The release's executable as its calls of the sound routine lay it, read through its committed map where it has
    one: every call the readers read, every call the count names and the rest of the release's count in their own
    routine, with one more call at each address of `more`, none at each of `less`, the words `words` gives laid over
    the lot and the rows `rows` gives laid over the map's rows."""
    base, call, data = RELEASES[release]["base"], jal(SOUND[release]), committed(release)
    read, named = known(release)
    first = rest(release)
    others = range(first, first + 4 * (COUNT[release] - len(read) - len(named)), 4)
    laid = {**read, first - 4: jal(first), **{at: call for at in (*named, *others, *more)}}
    for at in less:
        del laid[at]
    laid.update(words or {})
    blob = bytearray(SIZE[release])
    for at, word in laid.items():
        struct.pack_into("<I", blob, at - base, word)
    return Code.of(release, bytes(blob), data and finished({**data, "rows": {**data["rows"], **(rows or {})}}))


class Counted(unittest.TestCase):
    def stopped(self, code, said):
        with self.assertRaises(SystemExit) as stopped:
            counted(code, CHECKS)
        self.assertIn(said, str(stopped.exception))

    def test_each_release_s_calls_are_counted_with_a_row_for_each_named_one_and_one_for_the_count(self):
        for release in RELEASES:
            with self.subTest(release):
                read, named = known(release)
                self.assertEqual((len(read), len(named)), (READ[release], NAMED[release]))
                count, rows = counted(calling(release), CHECKS)
                self.assertEqual(count, COUNT[release])
                self.assertEqual([(at, value) for _, at, value in rows],
                                 [*((at, f"0x{SOUND[release]:08x}") for at in sorted(named)), (SOUND[release], count)])

    def test_another_call_in_a_routine_where_a_read_call_stands_stops_the_reading_though_the_count_stands(self):
        for release, at in (*BESIDE.items(), ("us", 0x8003bbec), ("us", 0x8003877c), ("us", 0x80038738)):
            with self.subTest(release, at=hex(at)):
                self.stopped(calling(release, more=[at], less=[rest(release)]),
                             f"is called at 0x{at:08x}, in a routine where a call read or named stands")

    def test_a_call_more_or_fewer_among_the_rest_stops_the_reading_at_the_count(self):
        for release in RELEASES:
            first = rest(release)
            for change, count in (({"more": [first + 4 * COUNT[release]]}, COUNT[release] + 1),
                                  ({"less": [first]}, COUNT[release] - 1)):
                with self.subTest(release, count=count):
                    self.stopped(calling(release, **change),
                                 f"is called {count} times, where the count kept for {release} is {COUNT[release]}")

    def test_a_routine_runs_from_one_address_a_call_is_made_to_up_to_the_next(self):
        first, at = rest("us"), 0x80020800
        bounds = {first - 8: jal(at - 0x800), first - 12: jal(at + 0x800)}
        self.assertEqual(counted(calling("us", more=[at], less=[first], words=bounds), CHECKS)[0], COUNT["us"])
        for where in bounds:
            with self.subTest(without=hex(where)):
                self.stopped(calling("us", more=[at], less=[first], words={**bounds, where: 0}), f"is called at 0x{at:08x}")

    def test_a_named_call_s_routine_is_held_as_a_read_call_s_routine_is(self):
        first = rest("us")
        bounds = {first - 8: jal(CHEATS[0]), first - 12: jal(CHEATS[1])}
        self.stopped(calling("us", more=[CHEATS[0] + 8], less=[first], words=bounds), f"is called at 0x{CHEATS[0] + 8:08x}")

    def test_a_read_or_a_named_call_the_executable_does_not_make_stops_the_reading(self):
        for release in RELEASES:
            read, named = known(release)
            for at in (max(read), max(named)):
                with self.subTest(release, at=hex(at)):
                    self.stopped(calling(release, less=[at], more=[rest(release) + 4 * COUNT[release]]),
                                 f"stands at 0x{at:08x}, where a reader or the count of its calls has one")

    def test_a_read_call_a_release_s_map_says_it_has_no_instruction_for_is_none_of_its_calls(self):
        row = committed("eu")["rows"][f"0x{LANDING:08x}"]
        lacking = {f"0x{LANDING:08x}": {"absent": True, "at": row["at"], "word": "0x00000000", "text": "nop"}}
        code = calling("eu", less=[int(row["at"], 16)], more=[rest("eu") + 4 * COUNT["eu"]], rows=lacking)
        self.assertEqual(counted(code, CHECKS)[0], COUNT["eu"])

    def test_any_way_to_the_routine_but_a_call_stops_the_reading(self):
        sound = SOUND["us"]
        for way, words in (("a jump", {SPARE: j(sound)}),
                           ("its address in a word", {SPARE: sound}),
                           ("its address without RAM's mirror bit", {SPARE: sound ^ 0x80000000}),
                           ("a lui and its addiu", {SPARE: lui("a0", CARRIED), SPARE + 4 * WALK: addiu("v0", "a0", LOW)}),
                           ("with the mirror bit", {SPARE: lui("a0", 0x8000 | CARRIED), SPARE + 4: addiu("a0", "a0", LOW)}),
                           ("a lui and its ori", {SPARE: lui("a0", HIGH), SPARE + 8: ori("a0", "a0", LOW)})):
            with self.subTest(way):
                self.stopped(calling("us", words=words), f"is reached at 0x{SPARE:08x} otherwise than by a call")

    def test_what_builds_another_address_or_none_is_no_way_to_the_routine(self):
        for what, words in (("the addiu past the walk", {SPARE: lui("a0", CARRIED), SPARE + 4 * WALK + 4: addiu("a0", "a0", LOW)}),
                            ("an addiu on another register", {SPARE: lui("a0", CARRIED), SPARE + 4: addiu("a1", "a1", LOW)}),
                            ("an addiu on the ori's half", {SPARE: lui("a0", HIGH), SPARE + 4: addiu("a0", "a0", LOW)}),
                            ("an ori on the addiu's half", {SPARE: lui("a0", CARRIED), SPARE + 4: ori("a0", "a0", LOW)}),
                            ("the word after the routine's first word", {SPARE: SOUND["us"] + 4})):
            with self.subTest(what):
                self.assertEqual(counted(calling("us", words=words), CHECKS)[0], COUNT["us"])

    def test_sound_md_gives_each_disc_the_count_the_reader_keeps_for_it(self):
        counts = COUNTS.search(SOUND_DOC.read_text())
        self.assertIsNotNone(counts, "sound.md has no line on the count of the routine's calls")
        self.assertEqual([int(n) for n in counts.groups()], [CALLS[release] for release in ("us", "eu", "jp")])


if __name__ == "__main__":
    unittest.main()
