"""Unit tests for the sound call, its voices and its table: python3 -m unittest discover -s tools/tests"""

import struct
import sys
import unittest
from functools import lru_cache
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import kula_motion_sound  # noqa: E402
from kula_disc import RELEASES  # noqa: E402
from kula_motion_code import Code, Map, Readings  # noqa: E402
from kula_motion_sound import (NOTE_CALL, REGISTERS, RESET, ROOT_CALL, SOUND_TABLE, SPU_REGISTERS, SWITCH_CALL,  # noqa: E402
                               envelope, note_routine, pitches, reverb, root_routine, sound, stepped_pitch, switched,
                               table_of, tabled_pitch, written)
from motion_fixture import (AT, GAME, GAME_EU, GAME_JP, SIZE, addiu, addu, code, finished, j, jal, jr, lh, lhu,  # noqa: E402
                            lui, lw, sh)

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
# The stepped version's figures, as the PAL executable holds them.
STEPPED = {"fine": 7, "octave": 1536, "one": 4096, "base": 65535, "step": 4155, "shift": 12, "quarter": 5, "part": 31,
           "most": 16383}
SAMPLE = 0x2400
# The bank's note words, the tick's lowered a semitone and the two the Japanese bank adds.
WORDS = (0x0d00, 0x1900, 0x1f00, 0x2200, 0x2400, 0x0c00, 0x1600, 0x0700)

ROOT_AT, TABLED_AT = 0x800600b8, 0x8006c7d0       # the library's root and its note to pitch on the US
STEPPED_AT = 0x8006ce34       # and its note to pitch on the PAL
ROOT_TABLE, CALL_TABLE = 0x8009ca2c, 0x80073598       # where the US's root and its sound call have their tables
# The US executable's words at the two routines, entry to return, with their calls and the pair of the call's table.
US = {
    ROOT_CALL: [jal(ROOT_AT)],
    ROOT_AT: [0x4884f000, 0x00000000, 0x00000000, 0x4802f800, 0x24010020, 0x10410019, 0x00000000, 0x30480001,
              0x2401fffe, 0x00415024, 0x2409001f, 0x012a4822, 0x00094843, 0x214bffe8, 0x05600003, 0x00000000,
              0x01646004, 0x10000003, 0x240b0018, 0x016a5822, 0x01646007, 0x218cffc0, 0x000c6040, 0x3c0d000a,
              0x01ac6821, 0x85adca2c, 0x00000000, 0x012d6804, 0x000d1302, 0x03e00008, 0x00000000],
    NOTE_CALL: [jal(TABLED_AT)],
    TABLED_AT: [0x00e53821, 0x3c052aaa, 0x34a5aaab, 0x30e3ffff, 0x000311c2, 0x00c23021, 0x00c43023, 0x00063400,
                0x00062403, 0x00850018, 0x3067007f, 0x000637c3, 0x00004010, 0x00081043, 0x00462823, 0x24a6fffe,
                0x00051040, 0x00451021, 0x00021080, 0x00822023, 0x00041400, 0x04410003, 0x00801821, 0x2483000c,
                0x24a6fffd, 0x00031c00, 0x00031bc3, 0x30e2ffff, 0x00021040, 0x3c01000a, 0x00230821, 0x94232998,
                0x3c01000a, 0x00220821, 0x942229b0, 0x00000000, 0x00620018, 0x00061400, 0x00021403, 0x00004012,
                0x04400003, 0x00082c03, 0x0801b226, 0x24053fff, 0x00022023, 0x2483ffff, 0x24020001, 0x00621004,
                0x00a22821, 0x00852806, 0x03e00008, 0x30a2ffff],
    SOUND_TABLE[0]: [lui("at", 0x0007), addu("at", "at", "v0"), lh("v0", "at", 13720)],
}
# The halfwords of the tables those reach, each at its address.
US_TABLES = {ROOT_TABLE: GAME["sound.root"]["table"], 0x800a2998: TABLED["notes"], 0x800a29b0: TABLED["fines"],
             CALL_TABLE: GAME["sound.table"]}
# The PAL executable's words at its routine, entry to return.
EU = {
    STEPPED_AT: [0x27bdfff8, 0x3084ffff, 0x000421c0, 0x30a5ffff, 0x00852021, 0x30c6ffff, 0x000631c0, 0x30e7ffff,
                 0x00c73021, 0x00c43023, 0x04c10002, 0x00c02821, 0x00062823, 0x3c022aaa, 0x3442aaab, 0x00a20018,
                 0x000517c3, 0x00004810, 0x00091a03, 0x00621823, 0x00602021, 0x00041040, 0x00441021, 0x00021240,
                 0x04c00004, 0x00a21823, 0x24021000, 0x0801b3b0, 0x00821004, 0x10600003, 0x24020600, 0x24840001,
                 0x00431823, 0x24021000, 0x00821007, 0x3046ffff, 0x2404103b, 0x00c40018, 0x00063b00, 0x00002821,
                 0x04610002, 0x00601021, 0x00021023, 0x00021942, 0x3048001f, 0x00004812, 0x10600010, 0xafa90000,
                 0x00c40018, 0x00041180, 0x00441021, 0x00021100, 0x00441023, 0x00021080, 0x00003812, 0x00442023,
                 0x00042302, 0x00c40018, 0x24a50001, 0x00a3102a, 0x00004812, 0x1440fff3, 0xafa90000, 0x8fa90000,
                 0x00000000, 0x01271023, 0x00021142, 0x00480018, 0x00004812, 0x00e91021, 0x00021b02, 0x2c624000,
                 0x14400003, 0x3062ffff, 0x24033fff, 0x3062ffff, 0x03e00008, 0x27bd0008],
}
OTHER = lw("v0", "sp", 0)       # an instruction no routine is matched by

SWITCH = {"us": 0x8006a900, "jp": 0x8006dae8}       # the library's switch of the reverb on two of the executables
# Where each of the two calls it with the word that turns the reverb on.
TURNED_ON = {"us": (0x8004d510, 0x8004d71c, 0x8004d808, 0x8004d938, 0x8004dd84),
             "jp": (0x80050710, 0x80050954, 0x80050ab8, 0x80050cfc, 0x80051910)}
JP_RESET, JP_LOADER = (0x80051b9c, 0x80051c1c), (0x80050ad4, 0x80050d28)      # the Japanese reset and loader, entry and return
JP_OFF, JP_BETWEEN = 0x80051bb0, (0x8003fc84, 0x80050310)     # the reset's call of the switch, and a call between with its routine


@lru_cache(maxsize=None)
def map_of(release):
    """The release's committed map read as a finished one, or None for the base."""
    return finished(Map.read(release)) if Map.exists(release) else None


def executable(release, words, halves=None, changed=None):
    """The release's executable, read through its committed map where it has one: zeros, which decode as nop, but for
    the words and the halfwords laid a stretch at a time from each address, and then the words changed."""
    base, blob = RELEASES[release]["base"], bytearray(SIZE[release])
    for at, stretch in words.items():
        struct.pack_into(f"<{len(stretch)}I", blob, at - base, *stretch)
    for at, stretch in (halves or {}).items():
        struct.pack_into(f"<{len(stretch)}H", blob, at - base, *(v & 0xFFFF for v in stretch))
    for at, word in (changed or {}).items():
        struct.pack_into("<I", blob, at - base, word)
    return Code.of(release, bytes(blob), map_of(release))


def us(changed=None):
    """The US executable as its two routines and their tables lay it."""
    return executable("us", US, US_TABLES, changed)


def pal(changed=None):
    """The PAL executable as its routine lays it, with the call of it where its committed map places the base's call."""
    row = map_of("eu").rows[NOTE_CALL]
    return executable("eu", {int(row["at"], 16): [int(row["word"], 16)], **EU}, changed=changed)


def one_off(word, pattern):
    """The word with the reading its pattern names one off, a shift's count or else an immediate."""
    return word ^ (1 << 6 if pattern.split()[0] in ("sll", "srl", "sra") else 1)


def switching(release, changed=None):
    """The release's executable as its calls of the reverb's switch lay it, each handing it the word that turns the
    reverb on, and on the Japanese one the main routine's calls of the reset, of another routine and of the loader, the
    two routines' returns and the reset's own call of the switch, which hands it nothing."""
    words = {at: [jal(SWITCH[release]), addiu("a0", "zero", GAME["reverb.on"])] for at in TURNED_ON[release]}
    if release in RESET:
        (reset, back), (loader, done), (between, other), (call, load) = JP_RESET, JP_LOADER, JP_BETWEEN, RESET[release]
        words.update({call: [jal(reset)], between: [jal(other)], load: [jal(loader)], back: [jr("ra")], done: [jr("ra")],
                      JP_OFF: [jal(SWITCH[release]), addu("a0", "zero", "zero")]})
    return executable(release, words, changed=changed)


# Each routine: what lays it, its entry, listing and reader, the readings held to each other, the offsets matched past the listing.
ROUTINES = (
    (us, ROOT_AT, kula_motion_sound.ROOT, lambda laid: root_routine(laid)[0],
     ("none", "even", "top", "half", "lay", "lay.down"), (0x5c, 0x64)),
    (us, TABLED_AT, kula_motion_sound.TABLED, lambda laid: note_routine(laid)[1],
     ("carry", "fine", "base", "wrap", "below"), (0x04, 0x08, 0x34, 0x74, 0x7c, 0x80, 0x88)),
    (pal, STEPPED_AT, kula_motion_sound.STEPPED, lambda laid: note_routine(laid)[1],
     tuple(key for _, _, key, _ in kula_motion_sound.STEPPED if key),
     (0x34, 0x38, 0x48, *range(0x54, 0x60, 4), *range(0xc4, 0xe0, 4))),
)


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


class Routines(unittest.TestCase):
    def test_the_root_is_read_where_the_call_reaches_it_its_readings_and_its_table_the_ones_the_fixture_types(self):
        self.assertEqual(root_routine(us())[0], GAME["sound.root"])
        moved = executable("us", {ROOT_CALL: [jal(ROOT_AT + 0x400)], ROOT_AT + 0x400: US[ROOT_AT]}, US_TABLES)
        self.assertEqual(root_routine(moved)[0], GAME["sound.root"])

    def test_the_us_note_to_pitch_reads_as_the_tabled_version_and_the_pal_one_through_its_map_as_the_stepped_version(self):
        name, t, _, pitch = note_routine(us())
        self.assertEqual((name, t, pitch), ("tabled", TABLED, tabled_pitch))
        name, t, _, pitch = note_routine(pal())
        self.assertEqual((name, {key: t[key] for key in STEPPED}, pitch), ("stepped", STEPPED, stepped_pitch))

    def test_each_version_s_pitches_at_every_whole_note_are_the_ones_the_fixture_types(self):
        self.assertEqual((pitches(us(), SAMPLE), pitches(pal(), SAMPLE)), (GAME["sound.notes"], GAME_EU["sound.notes"]))

    def test_another_instruction_where_a_routine_is_matched_stops_the_reading_naming_the_place_its_listing_has(self):
        for laid, at, listing, read, _, beside in ROUTINES:
            for offset in (*(entry[0] for entry in listing), *beside):
                with self.subTest(at=hex(at + offset)):
                    with self.assertRaises(SystemExit) as stopped:
                        read(laid({at + offset: OTHER}))
                    if offset not in beside:
                        self.assertIn(f"0x{at + offset:08x}", str(stopped.exception))

    def test_a_reading_one_off_stops_the_reading_where_the_routine_holds_it_to_another_and_is_read_where_not(self):
        for laid, at, listing, read, held, _ in ROUTINES:
            whole = laid()
            for offset, pattern, key, _ in listing:
                if key is None:
                    continue
                off = laid({at + offset: one_off(whole.word(at + offset), pattern)})
                with self.subTest(at=hex(at), key=key):
                    if key in held:
                        with self.assertRaises(SystemExit):
                            read(off)
                    else:
                        self.assertEqual(read(off)[key], read(whole)[key] ^ 1)

    def test_the_call_s_table_is_read_as_signed_halfwords_where_its_pair_builds_it(self):
        self.assertEqual(table_of(us(), GAME["sound.bound"]), GAME["sound.table"])
        with self.assertRaises(SystemExit):
            table_of(us({SOUND_TABLE[1]: OTHER}), GAME["sound.bound"])

    def test_a_table_that_runs_a_byte_past_the_executable_stops_the_reading(self):
        blob, base = us().blob, RELEASES["us"]["base"]
        for at, table, read in ((ROOT_TABLE, GAME["sound.root"]["table"], lambda cut: root_routine(cut)[0]["table"]),
                                (CALL_TABLE, GAME["sound.table"], lambda cut: table_of(cut, GAME["sound.bound"]))):
            end = at + 2 * len(table) - base
            with self.subTest(at=hex(at)):
                self.assertEqual(read(Code(blob[:end])), table)
                with self.assertRaises(SystemExit):
                    read(Code(blob[:end - 1]))


class Writer(unittest.TestCase):
    def test_the_writer_s_halfwords_are_its_loads_each_with_the_store_after_it_in_order_to_its_return(self):
        pairs = [(4 + 2 * k, SPU_REGISTERS + 2 * k) for k in range(len(REGISTERS))]
        words = [word for read, write in pairs for word in (lhu("v0", "a0", read), sh("v0", "v1", write))]
        self.assertEqual(written(code(*words, jr("ra"), lhu("v0", "a0", 2), sh("v0", "v1", 2)), AT), pairs)

    def test_a_store_with_no_load_of_its_own_and_a_load_into_another_register_are_none_of_them(self):
        words = (sh("v0", "v1", 448), lhu("v1", "a0", 4), lhu("v0", "a0", 6), sh("v0", "v1", 452), sh("v0", "v1", 454))
        self.assertEqual(written(code(*words, jr("ra")), AT), [(6, 452)])


class Switch(unittest.TestCase):
    def switches(self, release, changed=None):
        """The rows the reader keeps of the release's calls of the switch, each as its address and its count."""
        laid, rows = switching(release, changed), []
        switched(laid, laid.own(), SWITCH[release], GAME["reverb.on"], rows)
        return [(at, count) for _, at, count in rows]

    def test_every_call_of_the_switch_turns_the_reverb_on_but_the_one_the_japanese_reset_makes_ahead_of_the_loader(self):
        self.assertEqual(self.switches("us"), [(SWITCH["us"], len(TURNED_ON["us"]))])
        self.assertEqual(self.switches("jp"), [(RESET["jp"][0], 1), (SWITCH["jp"], len(TURNED_ON["jp"]))])

    def test_a_call_that_hands_the_switch_another_word_than_the_one_that_turns_the_reverb_on_stops_the_reading(self):
        for release in SWITCH:
            for word in (addiu("a0", "zero", 0), addu("a0", "zero", "zero")):
                with self.subTest(release, word=hex(word)):
                    with self.assertRaises(SystemExit):
                        self.switches(release, {TURNED_ON[release][0] + 4: word})

    def test_a_japanese_reset_that_turns_the_reverb_on_or_does_not_stand_just_ahead_of_the_loader_stops_the_reading(self):
        load, turned = RESET["jp"][1], switching("jp").at(SWITCH_CALL)
        for what, changed in (("the reset hands the switch the loader's word", {JP_OFF + 4: addiu("a0", "zero", 1)}),
                              ("a jump stands between the two calls", {JP_BETWEEN[0]: j(load)}),
                              ("the loader returns ahead of its call of the switch", {turned - 4: jr("ra")})):
            with self.subTest(what):
                with self.assertRaises(SystemExit):
                    self.switches("jp", changed)


if __name__ == "__main__":
    unittest.main()
