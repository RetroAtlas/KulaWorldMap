"""Unit tests for the moments of a level the game sounds: python3 -m unittest discover -s tools/tests"""

import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import EXE_BASE  # noqa: E402
from kula_motion_code import Code, Readings  # noqa: E402
from kula_motion_moments import HEARD_AT, handed, moments, still  # noqa: E402
from motion_fixture import AT, GAME, GAME_EU, GAME_JP, SIZE, addiu, lui, sb  # noqa: E402

VECTOR = 0x800a335c       # the vector the takes' calls are handed on the US


def laid(halves=(0, 0, 0), store=None):
    """An executable of the US's size whose every moment's call is handed the takes' vector, holding `halves`, with a
    byte stored through $at at `store` where it is given."""
    blob = bytearray(SIZE["us"])

    def put(at, word):
        struct.pack_into("<I", blob, at - EXE_BASE, word)

    for hi, lo in HEARD_AT.values():
        put(hi, lui("a2", VECTOR >> 16 & 0x7FFF))
        put(lo, addiu("a2", "a2", VECTOR & 0xFFFF))
    struct.pack_into("<3h", blob, VECTOR - EXE_BASE, *halves)
    if store is not None:
        put(AT, lui("at", store >> 16 & 0x7FFF))
        put(AT + 4, sb("v0", "at", store & 0xFFFF))
    return Code(bytes(blob))


class Moments(unittest.TestCase):
    def test_a_thing_s_moments_stand_by_its_type_or_its_kind_the_one_its_meeting_plays_first(self):
        m = moments(GAME)
        self.assertEqual(list(m), ["types", "kinds", "moments"])
        self.assertEqual(list(m["types"]), [str(t) for t in (1, 2, 5, 9, 10, 11, 12, 31, 32, 33, 34, 35, 36, 37, 38,
                                                             43, 44, 45, 46, 47, 50, 51, 52, 53, 56)])
        self.assertEqual(m["types"]["31"], {"take": {"number": 31, "volume": 7000}, "last": {"number": 114, "volume": 7000}})
        self.assertEqual(m["types"]["9"], {"off": {"number": 9, "volume": 7000}, "on": {"number": 100, "volume": 7000}})
        self.assertEqual({t: m["types"][t] for t in ("11", "12")},
                         dict.fromkeys(("11", "12"), {"catch": {"number": 11, "volume": 7000}}))
        self.assertEqual({t: m["types"][t] for t in ("50", "51", "52", "53", "56")},
                         dict.fromkeys(("50", "51", "52", "53", "56"), {"catch": {"number": 113, "volume": 7000}}))
        self.assertEqual((m["types"]["5"], m["types"]["10"]), ({"send": {"number": 5, "volume": 7000}},
                                                               {"launch": {"number": 10, "volume": 7000}}))
        self.assertEqual(m["kinds"]["6"], {"break": {"number": 101, "volume": 7000}})

    def test_the_ball_s_and_the_level_s_own_moments_are_one_landing_on_every_path_the_start_and_a_block_marked(self):
        self.assertEqual(moments(GAME)["moments"], {"land": {"number": 102, "volume": 7000},
                                                    "start": {"number": 30, "volume": 7000},
                                                    "mark": {"number": 116, "volume": 5000}})

    def test_a_pickup_plays_its_own_type_but_the_pills_which_do_not_follow_theirs(self):
        types = moments(GAME)["types"]
        takes = {t: types[str(t)]["take"]["number"] for t in (31, 35, 36, 37, 38, 43, 44, 45, 46, 47)}
        self.assertEqual(takes, {t: t for t in takes})
        self.assertEqual([types[t]["take"]["number"] for t in ("32", "33", "34")], [32, 34, 32])

    def test_every_executable_plays_the_base_s_moments(self):
        base = moments(GAME)
        for game in (GAME_EU, GAME_JP):
            with self.subTest(vectors=len(game["heard.at"])):
                self.assertEqual(moments(Readings(game)), base)

    def test_a_reading_otherwise_stops_the_moments(self):
        vectors = GAME["heard.at"]
        for change in ({"heard.hop": 101}, {"heard.drop.behind": 101}, {"heard.spikes11.standing.volume": 6000},
                       {"heard.key": 39}, {"heard.key": 130}, {"heard.switch.lit": 2},
                       {"heard.at": {**vectors, VECTOR: [0, 1, 0]}}, {"heard.writes": [0x80012345]}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))


class Loops(unittest.TestCase):
    def test_fire_and_ice_play_a_loop_each_under_a_tag_as_a_kind_and_as_a_type_the_fire_s_with_its_hold(self):
        m = moments(GAME)
        burn = {"burn": {"number": 1, "volume": 7000, "tag": 1, "hold": 7}}
        slide = {"slide": {"number": 2, "volume": 7000, "tag": 2}}
        self.assertEqual((m["kinds"]["1"], m["kinds"]["2"], m["types"]["1"], m["types"]["2"]), (burn, slide, burn, slide))
        self.assertEqual(list(m["kinds"]), ["1", "2", "6"])

    def test_a_loop_s_figures_otherwise_from_one_instruction_to_the_next_stop_the_moments(self):
        for change in ({"heard.burn.cut": 2}, {"fire.hold.start": 6}, {"fire.fade": -2}, {"heard.slide": 3},
                       {"heard.slide.tag": 0, "heard.slide.cut": 0}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))


class Still(unittest.TestCase):
    def test_every_call_s_vector_is_read_as_the_halfwords_the_call_reads(self):
        self.assertEqual(handed(laid()), {VECTOR: list(HEARD_AT)})
        self.assertEqual(still(laid()), ({VECTOR: [0, 0, 0]}, []))
        self.assertEqual(still(laid((0, -3, 7)))[0], {VECTOR: [0, -3, 7]})

    def test_a_store_through_at_to_any_byte_of_a_vector_is_found(self):
        self.assertEqual(still(laid(store=VECTOR + 5))[1], [AT + 4])
        self.assertEqual(still(laid(store=VECTOR + 6))[1], [])


if __name__ == "__main__":
    unittest.main()
