"""Unit tests for the sound call, its voices and its table: python3 -m unittest discover -s tools/tests"""

import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import EXE_BASE  # noqa: E402
from kula_motion_code import Code, Readings  # noqa: E402
from kula_motion_sound import (HEARD_AT, envelope, handed, moments, sound, still, stepped_pitch,  # noqa: E402
                               tabled_pitch)
from motion_fixture import AT, GAME, GAME_EU, GAME_JP, SIZE, addiu, lui, sb  # noqa: E402

# The tabled version's readings, the library's two tables and the figures they are taken with, as the US and the
# Japanese executables hold them.
TABLED = {
    "carry": 7, "fine": 127, "base": -2, "wrap": 12, "below": -3, "shift": 16, "most": 16383, "semitones": 12,
    "notes": [32768, 34716, 36780, 38967, 41285, 43740, 46340, 49096, 52015, 55108, 58385, 61857],
    "fines": [32768, 32782, 32797, 32812, 32827, 32842, 32856, 32871, 32886, 32901, 32916, 32931, 32945, 32960, 32975,
              32990, 33005, 33020, 33035, 33050, 33065, 33080, 33094, 33109, 33124, 33139, 33154, 33169, 33184, 33199,
              33214, 33229, 33244, 33259, 33274, 33289, 33304, 33319, 33334, 33349, 33364, 33379, 33394, 33410, 33425,
              33440, 33455, 33470, 33485, 33500, 33515, 33530, 33546, 33561, 33576, 33591, 33606, 33621, 33636, 33652,
              33667, 33682, 33697, 33712, 33728, 33743, 33758, 33773, 33789, 33804, 33819, 33834, 33850, 33865, 33880,
              33896, 33911, 33926, 33941, 33957, 33972, 33987, 34003, 34018, 34033, 34049, 34064, 34080, 34095, 34110,
              34126, 34141, 34157, 34172, 34187, 34203, 34218, 34234, 34249, 34265, 34280, 34296, 34311, 34327, 34342,
              34358, 34373, 34389, 34404, 34420, 34435, 34451, 34466, 34482, 34497, 34513, 34528, 34544, 34560, 34575,
              34591, 34606, 34622, 34638, 34653, 34669, 34685, 34700],
}
# The stepped version's, as the PAL executable holds them.
STEPPED = {"fine": 7, "octave": 1536, "one": 4096, "base": 65535, "step": 4155, "shift": 12, "quarter": 5, "part": 31,
           "most": 16383}
SAMPLE = 0x2400
# The bank's note words, the tick's lowered a semitone and the two the Japanese bank adds.
WORDS = (0x0d00, 0x1900, 0x1f00, 0x2200, 0x2400, 0x0c00, 0x1600, 0x0700)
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


class Pitch(unittest.TestCase):
    def test_the_tabled_version_gives_the_bank_s_words_their_pitches_and_a_note_its_sample_note_s_own(self):
        self.assertEqual([tabled_pitch(TABLED, SAMPLE, w) for w in WORDS], [1085, 2170, 3069, 3649, 4096, 1024, 1825, 767])

    def test_the_stepped_version_gives_them_pitches_short_of_the_tabled_ones_but_on_the_sample_note_s_octaves(self):
        self.assertEqual([stepped_pitch(STEPPED, SAMPLE, w) for w in WORDS], [1083, 2167, 3049, 3616, 4096, 1024, 1808, 762])

    def test_a_fine_step_lies_between_the_semitones_and_two_octaves_up_both_versions_give_the_most(self):
        for pitch, table in ((tabled_pitch, TABLED), (stepped_pitch, STEPPED)):
            with self.subTest(pitch.__name__):
                self.assertLess(pitch(table, SAMPLE, 0x0d00), pitch(table, SAMPLE, 0x0d40))
                self.assertLess(pitch(table, SAMPLE, 0x0d40), pitch(table, SAMPLE, 0x0e00))
                self.assertEqual(pitch(table, SAMPLE, 0x3c00), 16383)

    def test_four_octaves_up_the_stepped_version_s_base_falls_out_of_its_halfword_and_gives_nothing(self):
        self.assertEqual((stepped_pitch(STEPPED, SAMPLE, 0x5400), tabled_pitch(TABLED, SAMPLE, 0x5400)), (0, 16383))

    def test_each_executable_s_pitches_are_its_version_s_at_every_whole_note(self):
        tabled = [tabled_pitch(TABLED, SAMPLE, high << 8) for high in range(128)]
        stepped = [stepped_pitch(STEPPED, SAMPLE, high << 8) for high in range(128)]
        self.assertEqual((GAME["sound.notes"], GAME_JP["sound.notes"], GAME_EU["sound.notes"]), (tabled, tabled, stepped))


class Sound(unittest.TestCase):
    def test_the_base_s_call_ships_its_table_its_pitches_its_voices_its_levels_its_root_and_its_passes(self):
        s = sound(GAME)
        self.assertEqual(s["table"], GAME["sound.table"])
        self.assertEqual((len(s["table"]), s["table"][9], s["table"][100], s["table"][115], s["table"][116]), (120, 9, 10, 28, 32))
        self.assertEqual(s["pitch"], {"sample": 9216, "switch": 32768, "notes": GAME["sound.notes"]})
        self.assertEqual({k: s[k] for k in ("voices", "full", "level", "falloff", "tag", "follow", "passes")},
                         {"voices": 24, "full": 16383, "level": {"options": 12, "over": 12}, "falloff": 3,
                          "tag": {"over": 32768, "step": 256, "none": 0}, "follow": {"shift": 1},
                          "passes": {"ended": 2, "silent": 1, "free": 0}})
        self.assertEqual({k: v for k, v in s["root"].items() if k != "table"}, {"bits": 8, "from": 64, "shift": 12})
        self.assertEqual((len(s["root"]["table"]), s["root"]["table"][0], s["root"]["table"][-1]), (192, 4096, 8175))

    def test_on_the_pal_executable_the_call_ships_as_on_the_base_but_for_its_pitches(self):
        s, base = sound(Readings(GAME_EU)), sound(GAME)
        self.assertEqual({k: v for k, v in s.items() if k != "pitch"}, {k: v for k, v in base.items() if k != "pitch"})
        self.assertEqual(s["pitch"], {**base["pitch"], "notes": GAME_EU["sound.notes"]})

    def test_on_the_japanese_executable_the_table_runs_to_130_and_a_cut_leaves_the_voice_s_entry_to_the_reaper(self):
        s, base = sound(Readings(GAME_JP)), sound(GAME)
        self.assertEqual(len(s["table"]), 130)
        self.assertEqual([i for i, (a, b) in enumerate(zip(s["table"], base["table"])) if a != b], [115, 118, 119])
        self.assertEqual(s["table"][115:123], [-1, 32, -1, 28, 33, 34, 35, 36])
        self.assertEqual(s["passes"], {"ended": 2, "silent": 1, "free": 1})
        self.assertEqual({k: v for k, v in s.items() if k not in ("table", "passes")},
                         {k: v for k, v in base.items() if k not in ("table", "passes")})

    def test_the_library_packs_the_loader_s_envelope_as_a_voice_at_full_at_once_that_never_falls(self):
        self.assertEqual(envelope(GAME), (0x00FF, 0x5FDF))

    def test_a_reading_otherwise_stops_the_table(self):
        table = GAME["sound.table"]
        for change in ({"sound.bound": 121}, {"sound.table": table[:-1]}, {"sound.table": [-2] + table[1:]},
                       {"sound.switch.rest": 32766}, {"sound.switch": 16384}, {"sound.search": 22}, {"reap.voices": 23},
                       {"follow.falloff": 2}, {"follow.left": 2}, {"fade.right": -100}, {"sound.tag.back": 128},
                       {"sound.reverb": 0x800a5730}, {"sound.swaps": [0x80012345]}, {"reap.ended": 2},
                       {"reap.cut": 3}, {"cut.tagged.free": None}, {"sound.attack": 5}, {"sound.falls": 7},
                       {"sound.falls": 1}, {"sound.sustain": 14}, {"sound.rate": 100}, {"sound.release": 30}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    sound(Readings({**GAME, **change}))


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

    def test_the_cuts_of_the_tagged_voices_pass_over_a_call_made_with_no_tag(self):
        self.assertEqual(sound(GAME)["tag"]["none"], 0)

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
