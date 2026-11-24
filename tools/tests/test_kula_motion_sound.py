"""Unit tests for the sound call, its voices and its table: python3 -m unittest discover -s tools/tests"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_motion_code import Readings  # noqa: E402
from kula_motion_sound import REGISTERS, envelope, reverb, sound, stepped_pitch, tabled_pitch  # noqa: E402
from motion_fixture import GAME, GAME_EU, GAME_JP  # noqa: E402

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

    def test_the_cuts_of_the_tagged_voices_pass_over_a_call_made_with_no_tag(self):
        self.assertEqual(sound(GAME)["tag"]["none"], 0)


class Hall(unittest.TestCase):
    def test_the_hall_ships_the_loader_s_mode_and_depth_its_work_area_to_the_end_and_the_preset_by_name(self):
        h = sound(GAME)["reverb"]
        self.assertEqual((h["mode"], h["depth"], h["area"], h["unit"]), (5, 32767, 0xADE0, 8))
        self.assertEqual(list(h["registers"]), list(REGISTERS))
        self.assertEqual([h["registers"][k] for k in ("dAPF1", "mLSAME", "dRDIFF", "mRAPF2")], [421, 5562, 1473, 314])

    def test_a_volume_is_signed_and_an_offset_counts_the_work_area_s_units(self):
        r = sound(GAME)["reverb"]["registers"]
        self.assertEqual([r[k] for k in ("vIIR", "vCOMB3", "vWALL", "vLIN", "vRIN")], [24576, -18432, -16384, -32768, -32768])
        self.assertTrue(all(v >= 0 for k, v in r.items() if not k.startswith("v")))

    def test_every_executable_sends_its_voices_to_the_same_hall(self):
        self.assertEqual({str(reverb(Readings(g))) for g in (GAME, GAME_EU, GAME_JP)}, {str(reverb(GAME))})

    def test_a_hall_otherwise_stops_the_table(self):
        hall, registers = GAME["sound.hall"], GAME["sound.hall"]["registers"]
        for change in ({"registers": registers[:-1]}, {"start": 0x10000}, {"start": 0},
                       {"registers": [*registers[:10], 0x15BC, *registers[11:]]}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    sound(Readings({**GAME, "sound.hall": {**hall, **change}}))


if __name__ == "__main__":
    unittest.main()
