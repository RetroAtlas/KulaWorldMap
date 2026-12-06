"""Unit tests for the moments of a level the game sounds: python3 -m unittest discover -s tools/tests"""

import re
import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import EXE_BASE, RELEASES  # noqa: E402
from kula_motion_code import Code, Map, Readings  # noqa: E402
from kula_motion_light import spike_cycle  # noqa: E402
from kula_motion_moments import (ALONE_IMMEDIATES, ALONE_MOMENTS, CLOCK_READ, CLOCK_TICKED, FAILED,  # noqa: E402
                                 FIRST_CUT, FIRST_GATE, HEARD_AT, KEPT, LAID, LOAD_FROM, OUTCOME_READ, OVER_AHEAD,
                                 OVER_LAID, OVER_READ, OVER_RESET, START_CALL, START_READ, TURN_AT, VIEW_BUILT,
                                 VIEW_INDEX, VIEW_TURNED, alone, clock_words, handed, laid, loaded, moments, over_laid,
                                 still, turn, view, view_index)
from motion_fixture import (AT, GAME, GAME_EU, GAME_JP, SIZE, addiu, finished, jal, lhu, lui, lw, sb,  # noqa: E402
                            sh, sw)

VECTOR = 0x800a335c       # the vector the takes' calls are handed on the US
INDEX, VIEW = 0x800a33d0, 0x800a5964        # the word that picks the spikes' view on the US, and that view
TURN = 0x4a486012         # the library's command that turns their cell
HUM, CAUGHT = 0x800a489c, 0x800a4cdc        # the vectors the hum's and the captivators' calls are handed on the US
CLOCK, KEPT_CLOCK = 0x800a573c, 0x800a33f8  # the level's clock on the US, and the word that keeps it a pass
COUNT = 0x800a5acc        # the end screen's count on the US
DEATH_LAGS = ("-1", "-2", "-3", "-4", "-5", "-7")     # the deaths whose word the end screen draws on the common line
# The Japanese executable's words where the readings it alone has stand, a stretch at a time from its first word's address.
JP_WORDS = {
    0x80040564: [0x24120001],
    0x80041aa4: [0x0c010ba1, 0x00000000, 0xaf822ea4],
    0x80041ad8: [0x8f822eb4, 0x00000000, 0x18400024, 0x00000000, 0x3c03000a, 0x8c63f4ac, 0x00000000, 0x14600005,
                 0x24020002, 0x8f822ea4, 0x00000000, 0x10520015, 0x24020002, 0x14620014, 0x24040076, 0x8f832e80,
                 0x3c048888, 0x00431804, 0x3c02000a, 0x24421ed0, 0x00621821, 0x8c630000, 0x34848889, 0x00640018,
                 0x8f840500, 0x00005010, 0x01431021, 0x00021143, 0x00031fc3, 0x00431023, 0x00441021, 0x1c400002,
                 0x24040076, 0x24040077, 0x00002821, 0x3c06000a, 0x24c6f568, 0x0c01434c, 0x24071f40, 0x8f832eb4,
                 0x00000000, 0x04610008, 0x2402fffe, 0x14620006, 0x24040079, 0x00002821, 0x3c06000a, 0x24c6f568,
                 0x0c01434c, 0x24071f40],
    0x800366b8: [0x2404007a, 0x00002821, 0x3c06000a, 0x24c6f468, 0x24071b58, 0x2402fff8, 0xad02021c, 0x24020019,
                 0x0c01434c, 0xa5020172],
}
HELD_TO = (OUTCOME_READ, START_CALL, FIRST_CUT, FIRST_GATE, *FAILED)    # the base's instructions those are held to
ALONE_KEYS = [key for _, key, *_ in ALONE_IMMEDIATES] + ["heard.alone"]
SOUND_DOC = Path(__file__).resolve().parents[2] / "docs" / "sound.md"
# The lines of sound.md on the bound the end screen's count rises under and on the count the pause screen lays.
BOUND = re.compile(r"^Each pass the routine counts a word at `0x[0-9a-f]+` up by \d+ while it stands under (\d+),", re.M)
PAUSED = re.compile(r"^The pause screen lays the count at (\d+) on every pass", re.M)


def executable(words, store=None):
    """An executable of the US's size holding `words` by address, with a byte stored through $at at `store` where it
    is given."""
    blob = bytearray(SIZE["us"])
    if store is not None:
        words = {**words, AT: lui("at", store >> 16 & 0x7FFF), AT + 4: sb("v0", "at", store & 0xFFFF)}
    for at, word in words.items():
        struct.pack_into("<I", blob, at - EXE_BASE, word)
    return Code(bytes(blob))


def handing(halves=(0, 0, 0), store=None):
    """An executable whose every moment's call is handed the takes' vector, holding `halves`."""
    words = {}
    for hi, lo in HEARD_AT.values():
        words.update({hi: lui("a2", VECTOR >> 16 & 0x7FFF), lo: addiu("a2", "a2", VECTOR & 0xFFFF)})
    code = executable(words, store)
    blob = bytearray(code.blob)
    struct.pack_into("<3h", blob, VECTOR - EXE_BASE, *halves)
    return Code(bytes(blob))


def viewing(word=0, store=None, built=VIEW, command=TURN):
    """An executable that turns the spikes' cell by the view the word at INDEX picks, the view in play building its
    view at `built`, the word loading as `word` and the library's turn the command given."""
    return executable({VIEW_INDEX[0]: lui("a0", INDEX >> 16 & 0x7FFF), VIEW_INDEX[1]: lw("a0", "a0", INDEX & 0xFFFF),
                       VIEW_TURNED[0]: lui("v1", VIEW >> 16 & 0x7FFF), VIEW_TURNED[1]: addiu("v1", "v1", VIEW & 0xFFFF),
                       VIEW_BUILT[0]: lui("at", built >> 16 & 0x7FFF), VIEW_BUILT[1]: sh("v0", "at", built & 0xFFFF),
                       TURN_AT: command, INDEX: word}, store)


def laying(off=None):
    """An executable whose moving moments build the US's vectors and lay them through gp, the store at `off` laying
    the halfword after its own where it is given."""
    gp = Code(b"").gp
    vectors = {"hum": HUM, "sway": CAUGHT, "bounce": CAUGHT, "dash": CAUGHT}
    words = {}
    for name, calls in LAID.items():
        at = vectors[name]
        for (hi, lo), stores in calls:
            words.update({hi: lui("a2", at >> 16 & 0x7FFF), lo: addiu("a2", "a2", at & 0xFFFF)})
            words.update({store: sh("v0", "gp", at + 2 * (axis + (store == off)) - gp) for axis, store in enumerate(stores)})
    return executable(words)


def loading(x=1044, y=1046, z=1048):
    """An executable whose platforms' load reads the halfwords it hands their routine off gp at the offsets given, x, y
    and z."""
    return executable({at: lhu(reg, "gp", offset) for (at, reg), offset in zip(LOAD_FROM, (x, y, z))})


def ticking(ticked=CLOCK, store=None):
    """An executable whose level's loop reads the clock and keeps it as the US one does, the clock's routine ticking the
    one at `ticked`."""
    gp = Code(b"").gp
    return executable({CLOCK_READ[0]: lui("a3", CLOCK >> 16 & 0x7FFF), CLOCK_READ[1]: lw("a3", "a3", CLOCK & 0xFFFF),
                       CLOCK_TICKED[0]: lui("at", ticked >> 16 & 0x7FFF), CLOCK_TICKED[1]: sw("v0", "at", ticked & 0xFFFF),
                       KEPT[0]: lw("a0", "gp", KEPT_CLOCK - gp), KEPT[1]: sw("v0", "gp", KEPT_CLOCK - gp)}, store)


def japanese(change=None):
    """The Japanese executable as its words at the readings it alone has and its committed map's rows for the base's
    instructions they are held to lay it, read through that map, the word at an address changed where `change` gives
    the two."""
    data = Map.read("jp")
    base = RELEASES["jp"]["base"]
    blob = bytearray(SIZE["jp"])
    for us in HELD_TO:
        row = data["rows"][f"0x{us:08x}"]
        struct.pack_into("<I", blob, int(row["at"], 16) - base, int(row["word"], 16))
    for at, words in JP_WORDS.items():
        for i, word in enumerate(words):
            struct.pack_into("<I", blob, at + 4 * i - base, word)
    if change is not None:
        struct.pack_into("<I", blob, change[0] - base, change[1])
    return Code.of("jp", bytes(blob), finished(data))


def starting(change=None):
    """An executable whose game's loop calls the US's routine just ahead of a level's start, that routine the end
    screen's reset, and the reset storing nothing at the count the end screen reads, with the words `change` gives."""
    count = COUNT - Code(b"").gp
    return executable({OVER_AHEAD[0]: jal(OVER_AHEAD[1]), OVER_RESET[0]: jal(OVER_RESET[1]),
                       OVER_LAID: sw("zero", "gp", count), OVER_READ: lw("v1", "gp", count), **(change or {})})


def started(release, moved=None):
    """The release's executable as its committed map's rows for a level's start's lay of the end screen's count lay
    it, read through that map, the row of the base's `moved` and its word placed two instructions back where one is
    given."""
    data = Map.read(release)
    rows, blob = dict(data["rows"]), bytearray(SIZE[release])
    if moved is not None:
        row = rows[f"0x{moved:08x}"]
        rows[f"0x{moved:08x}"] = {**row, "at": f"0x{int(row['at'], 16) - 8:08x}"}
    for us in (OVER_AHEAD[0], START_READ, OVER_RESET[0], OVER_LAID, OVER_READ):
        row = rows[f"0x{us:08x}"]
        struct.pack_into("<I", blob, int(row["at"], 16) - RELEASES[release]["base"], int(row["word"], 16))
    return Code.of(release, bytes(blob), finished({**data, "rows": rows}))


class Moments(unittest.TestCase):
    def test_a_thing_s_moments_stand_by_its_type_or_its_kind_the_one_its_meeting_plays_first(self):
        m = moments(GAME)
        self.assertEqual(list(m), ["types", "kinds", "moments", "from"])
        self.assertEqual(list(m["types"]), [str(t) for t in (1, 2, 5, 9, 10, 11, 12, 31, 32, 33, 34, 35, 36, 37, 38,
                                                             43, 44, 45, 46, 47, 50, 51, 52, 53, 56)])
        self.assertEqual(m["types"]["31"], {"take": {"number": 31, "volume": 7000}, "last": {"number": 114, "volume": 7000}})
        self.assertEqual(m["types"]["9"], {"off": {"number": 9, "volume": 7000}, "on": {"number": 100, "volume": 7000}})
        self.assertEqual([(next(iter(m["types"][t])), m["types"][t]["catch"]) for t in ("11", "12")],
                         [("catch", {"number": 11, "volume": 7000})] * 2)
        self.assertEqual([(next(iter(m["types"][t])), m["types"][t]["catch"]) for t in ("50", "51", "52", "53", "56")],
                         [("catch", {"number": 113, "volume": 7000})] * 5)
        self.assertEqual((m["types"]["5"], m["types"]["10"]), ({"send": {"number": 5, "volume": 7000}},
                                                               {"launch": {"number": 10, "volume": 7000}}))
        self.assertEqual(m["kinds"]["6"], {"break": {"number": 101, "volume": 7000}})

    def test_the_ball_s_and_the_level_s_own_moments_are_one_landing_on_every_path_the_start_a_block_marked_the_clock_the_game_s_end_and_the_endings(self):
        own = moments(GAME)["moments"]
        self.assertEqual(list(own), ["land", "start", "mark", "clock", "over", "done", "perfect", "time", "wrong"])
        self.assertEqual({name: own[name] for name in ("land", "start", "mark")},
                         {"land": {"number": 102, "volume": 7000}, "start": {"number": 30, "volume": 7000},
                          "mark": {"number": 116, "volume": 5000}})

    def test_a_pickup_plays_its_own_type_but_the_pills_which_do_not_follow_theirs(self):
        types = moments(GAME)["types"]
        takes = {t: types[str(t)]["take"]["number"] for t in (31, 35, 36, 37, 38, 43, 44, 45, 46, 47)}
        self.assertEqual(takes, {t: t for t in takes})
        self.assertEqual([types[t]["take"]["number"] for t in ("32", "33", "34")], [32, 34, 32])

    def test_every_executable_plays_the_base_s_moments_its_spikes_on_its_own_cycle_and_its_own_calls_besides(self):
        base = moments(GAME)
        for game in (GAME_EU, GAME_JP):
            with self.subTest(vectors=len(game["heard.at"])):
                theirs = moments(Readings(game))
                for name in ("rise", "retract"):
                    theirs["types"]["11"][name]["frames"] = base["types"]["11"][name]["frames"]
                theirs["moments"]["clock"] = base["moments"]["clock"]
                theirs["moments"]["over"] = base["moments"]["over"]
                theirs["moments"].update({name: base["moments"][name] for name in ALONE_MOMENTS})
                self.assertEqual(theirs, base)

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
        self.assertEqual(list(m["kinds"]), ["1", "2", "5", "6"])

    def test_a_loop_s_figures_otherwise_from_one_instruction_to_the_next_stop_the_moments(self):
        for change in ({"heard.burn.cut": 2}, {"fire.hold.start": 6}, {"fire.fade": -2}, {"heard.slide": 3},
                       {"heard.slide.tag": 0, "heard.slide.cut": 0}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))


class Movers(unittest.TestCase):
    def test_the_moving_spikes_call_once_a_cycle_as_they_rise_and_as_they_retract_heard_through_the_view(self):
        m = moments(GAME)["types"]["11"]
        self.assertEqual(list(m), ["catch", "rise", "retract"])
        self.assertEqual(m["rise"], {"number": 105, "volume": 7000, "from": "eye", "frames": [62, 27, 133, 98]})
        self.assertEqual(m["retract"], {"number": 106, "volume": 7000, "from": "eye", "frames": [97, 62, 25, 133]})

    def test_the_pal_spikes_call_on_the_frames_of_their_own_shorter_cycle(self):
        m = moments(Readings(GAME_EU))["types"]["11"]
        self.assertEqual((m["rise"]["frames"], m["retract"]["frames"]), ([51, 22, 110, 81], [81, 52, 21, 111]))

    def test_the_rise_is_called_on_the_step_that_turns_the_spikes_deadly(self):
        for release, game in (("us", GAME), ("eu", GAME_EU)):
            for phase, frame in enumerate(moments(Readings(game))["types"]["11"]["rise"]["frames"]):
                with self.subTest(release=release, phase=phase):
                    deadly = [d for _, d in spike_cycle(game, phase)]
                    self.assertEqual((deadly[frame - 1], deadly[frame]), (False, True))

    def test_a_platform_hums_followed_from_the_last_frame_of_its_dwell_under_a_tag_a_record_apart(self):
        self.assertEqual(moments(GAME)["kinds"]["5"], {"hum": {"number": 107, "volume": 8000, "from": "ball", "tag": 1,
                                                               "per": {"record": 128}, "follows": True, "dwell": 1,
                                                               "loader": [0, 0, 0]}})

    def test_the_load_hands_the_platforms_routine_the_vector_a_landing_on_a_platform_is_handed(self):
        for game in (GAME, GAME_EU, GAME_JP):
            with self.subTest(vectors=len(game["heard.at"])):
                hum = moments(Readings(game))["kinds"]["5"]["hum"]
                self.assertEqual(hum["loader"], game["heard.at"][game["hum.loaded"]])
        with self.assertRaises(SystemExit):
            moments(Readings({**GAME, "hum.loaded": 0x800a3350}))

    def test_the_load_s_vector_is_read_off_gp_a_halfword_at_a_time(self):
        self.assertEqual(loaded(loading()), Code(b"").gp + 1044)
        self.assertEqual(loaded(loading()), GAME["hum.loaded"])
        for change in ({"y": 1050}, {"z": 1046}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    loaded(loading(**change))

    def test_the_japanese_load_lays_a_dwell_its_run_of_the_routine_steps_to_the_hum_s_count(self):
        hum = moments(Readings(GAME_JP))["kinds"]["5"]["hum"]
        self.assertEqual((GAME_JP["platform.laid"], GAME_JP["platform.laid"] - 1), (2, hum["dwell"]))

    def test_the_fast_star_sounds_at_either_end_of_its_sway_under_a_tag_of_its_entry_and_follows_its_voice(self):
        self.assertEqual(moments(GAME)["types"]["52"]["sway"],
                         {"number": 22, "volume": 2000, "from": "ball", "tag": 666, "per": {"entry": 1}, "follows": True,
                          "angles": [1024, 3072]})

    def test_the_corkscrew_s_landing_and_the_wandering_ball_s_dash_are_heard_from_where_each_stands_and_the_rest_not(self):
        types = moments(GAME)["types"]
        self.assertEqual((types["56"]["bounce"], types["53"]["dash"]),
                         ({"number": 24, "volume": 7000, "from": "ball"}, {"number": 23, "volume": 7000, "from": "ball"}))
        self.assertEqual([list(types[t]) for t in ("50", "51")], [["catch"], ["catch"]])

    def test_a_moving_moment_is_heard_through_the_view_or_less_the_ball_s_centre_along_the_level_s_axes(self):
        self.assertEqual(moments(GAME)["from"], {"ball": {"axes": "world"}, "eye": {"axes": "view", "shift": 9}})

    def test_a_mover_s_figures_otherwise_stop_the_moments(self):
        for change in ({"eye.shift": 8}, {"eye.shift.retract": 10}, {"hum.at": 0}, {"hum.at": 48}, {"hum.per": 64},
                       {"hum.cut.tag": 2}, {"sway.at": 1000}, {"sway.at.back": 2048}, {"sway.per": 2},
                       {"sway.follow.tag": 667}, {"heard.dash": 120}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))


class Clock(unittest.TestCase):
    def test_the_last_seconds_sound_as_the_clock_crosses_each_count_under_the_bound_louder_as_it_falls(self):
        self.assertEqual(moments(GAME)["moments"]["clock"],
                         {"number": 112, "volume": 8000, "louder": {"under": 300, "per": 10}, "tag": 37000,
                          "tagged": {"of": 100, "from": 60}, "below": 1200, "every": 60, "past": 26, "before": 25})

    def test_the_pal_last_seconds_take_its_own_count_bound_mark_and_tagged_remainder(self):
        clock = moments(Readings(GAME_EU))["moments"]["clock"]
        self.assertEqual((clock["below"], clock["every"], clock["louder"], clock["tagged"]),
                         (1000, 50, {"under": 250, "per": 10}, {"of": 100, "from": 50}))
        self.assertEqual(moments(Readings(GAME_JP))["moments"]["clock"], moments(GAME)["moments"]["clock"])

    def test_a_clock_s_figures_otherwise_stop_the_moments(self):
        for change in ({"clock.past": 25}, {"clock.every.before": 50}, {"clock.every.by": 59}, {"clock.below": 50},
                       {"clock.mark": 300}, {"clock.low": 100}, {"clock.tag": 32768}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))

    def test_the_loop_sounds_the_clock_the_routine_ticks_and_keeps_it_a_pass_in_a_word_it_alone_writes(self):
        self.assertEqual(clock_words(ticking()), (CLOCK, KEPT_CLOCK))

    def test_another_clock_or_another_store_to_the_kept_word_stops_the_reading(self):
        for given in ({"ticked": CLOCK + 4}, {"store": KEPT_CLOCK + 1}):
            with self.subTest(given):
                with self.assertRaises(SystemExit):
                    clock_words(ticking(**given))


class GameEnd(unittest.TestCase):
    def test_the_end_screen_sounds_the_game_s_end_its_fade_lagging_its_count_by_half_the_line_a_death_s_word_is_drawn_on(self):
        over = moments(GAME)["moments"]["over"]
        self.assertEqual(over, {"number": 110, "volume": 8000, "laid": 0, "rise": 3, "full": 128, "fall": 3,
                                "lag": {**dict.fromkeys(DEATH_LAGS, 1), "-6": 25}})
        self.assertEqual(moments(Readings(GAME_JP))["moments"]["over"], over)

    def test_the_pal_end_screen_draws_a_death_s_word_lower_so_its_fade_lags_its_count_by_more(self):
        over = moments(Readings(GAME_EU))["moments"]["over"]
        self.assertEqual(over["lag"], {**dict.fromkeys(DEATH_LAGS, 2), "-6": 25})
        self.assertEqual({**over, "lag": None}, {**moments(GAME)["moments"]["over"], "lag": None})

    def test_an_end_screen_s_or_a_start_s_figure_otherwise_stops_the_moments(self):
        for change in ({"over.state": 2}, {"over.rising": 2}, {"over.falls": 3}, {"over.counted": 3}, {"over.reset": 1},
                       {"over.down.at": 14}, {"over.full.gate": 128}, {"over.full.turn": 127}, {"over.fall": 3},
                       {"over.rise": 0}, {"over.bound": 128}, {"heard.over": 120}, {"start.quit": 3}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME, **change}))

    def test_a_level_s_start_lays_the_end_screen_s_count_at_what_the_reset_its_routine_calls_stores_there(self):
        self.assertEqual(over_laid(starting()), 0)
        stored = {OVER_LAID - 4: addiu("v0", "zero", 256), OVER_LAID: sw("v0", "gp", COUNT - Code(b"").gp)}
        self.assertEqual(over_laid(starting(stored)), 256)

    def test_a_call_of_another_routine_or_a_store_to_another_word_than_the_count_stops_the_reading(self):
        for change in ({OVER_AHEAD[0]: jal(OVER_AHEAD[1] + 8)}, {OVER_RESET[0]: jal(OVER_RESET[1] + 8)},
                       {OVER_LAID: sw("zero", "gp", COUNT + 4 - Code(b"").gp)}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    over_laid(starting(change))

    def test_the_pal_and_the_japanese_starts_lay_it_at_nothing_where_their_maps_place_the_calls_and_the_store(self):
        for release in ("eu", "jp"):
            self.assertEqual(over_laid(started(release)), 0)
            for moved in (OVER_AHEAD[0], OVER_RESET[0], OVER_LAID):
                with self.subTest(release=release, moved=f"0x{moved:08x}"):
                    with self.assertRaises(SystemExit):
                        over_laid(started(release, moved))

    def test_sound_md_gives_the_count_s_bound_and_the_pause_screen_s_count_as_the_bound_each_map_holds_for_both_its_discs(self):
        said = [pattern.search(SOUND_DOC.read_text()) for pattern in (BOUND, PAUSED)]
        self.assertNotIn(None, said, "sound.md has no line on the count's bound or none on the pause screen's count")
        for release in ("eu", "jp"):
            bound = next(row for row in Map.read(release)["rows"].values() if row.get("key") == "over.bound")
            for line in said:
                with self.subTest(release, line=line[0]):
                    self.assertEqual((int(line[1]), int(line[1])), (bound["us"], bound["value"]))


class Alone(unittest.TestCase):
    MODE = {"game.mode.word": GAME_JP["game.mode.word"]}

    def test_on_the_japanese_executable_an_ending_plays_119_perfect_118_otherwise_and_121_for_the_clock_and_a_failed_room_122(self):
        own = moments(Readings(GAME_JP))["moments"]
        self.assertEqual({name: own[name] for name in ALONE_MOMENTS},
                         {"done": {"number": 118, "volume": 8000}, "perfect": {"number": 119, "volume": 8000},
                          "time": {"number": 121, "volume": 8000}, "wrong": {"number": 122, "volume": 7000}})

    def test_the_us_and_pal_executables_make_none_of_those_calls_their_tables_shipping_each_of_those_moments_null(self):
        for game in (GAME, GAME_EU):
            with self.subTest(vectors=len(game["heard.at"])):
                own = moments(Readings(game))["moments"]
                self.assertEqual({name: own[name] for name in ALONE_MOMENTS}, dict.fromkeys(ALONE_MOMENTS))

    def test_a_reading_of_its_own_otherwise_or_read_in_part_stops_the_moments(self):
        for change in ({"heard.done.trial": 119}, {"heard.time": 125}, {"ending.word.kept": 11944}, {"ending.trial": 3},
                       {"ending.clock": -3}, {"heard.alone": {0x8009f46c: ["failed room"]}}, {"heard.wrong": None},
                       {"heard.alone": None}):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    moments(Readings({**GAME_JP, **change}))

    def test_the_japanese_executable_s_own_readings_are_read_at_its_own_addresses_held_to_the_base_s_it_maps(self):
        self.assertEqual(alone(japanese(), self.MODE), {key: GAME_JP[key] for key in ALONE_KEYS})

    def test_the_base_s_executable_and_the_pal_one_read_none_of_them(self):
        for code in (Code(b""), Code.of("eu", b"")):
            with self.subTest(code.release):
                self.assertEqual(alone(code, self.MODE), dict.fromkeys(ALONE_KEYS))

    def test_a_changed_word_another_outcome_another_routine_called_or_another_mode_word_stops_the_reading(self):
        for change, read in (((0x80041b10, addiu("a1", "zero", 118)), self.MODE),
                             ((0x80041b60, addiu("a1", "zero", 1)), self.MODE),
                             ((0x80041ad8, lw("v0", "gp", 11960)), self.MODE),
                             ((0x80041b6c, jal(0x80050d34)), self.MODE),
                             ((0x800366d8, jal(0x80050d34)), self.MODE),
                             (None, {"game.mode.word": GAME_JP["game.mode.word"] + 4})):
            with self.subTest(change=change):
                with self.assertRaises(SystemExit):
                    alone(japanese(change), read)


class Listeners(unittest.TestCase):
    def test_the_spikes_cell_is_turned_by_the_view_in_play_s_view_which_a_word_nothing_writes_picks(self):
        code = viewing()
        self.assertEqual((view_index(code), view(code), turn(code)), (INDEX, VIEW, TURN))

    def test_a_word_loaded_or_written_otherwise_another_view_or_a_turn_that_adds_a_vector_stops_the_reading(self):
        for given, read in (({"word": 1}, view_index), ({"store": INDEX + 2}, view_index), ({"built": VIEW + 32}, view),
                            ({"command": TURN & ~(3 << 13)}, turn)):
            with self.subTest(given):
                with self.assertRaises(SystemExit):
                    read(viewing(**given))

    def test_every_moving_moment_is_handed_the_vector_its_own_stores_lay(self):
        self.assertEqual(laid(laying()), {HUM: ["hum"], CAUGHT: ["sway", "bounce", "dash"]})

    def test_a_store_that_lays_another_halfword_stops_the_reading(self):
        with self.assertRaises(SystemExit):
            laid(laying(off=LAID["dash"][0][1][1]))


class Still(unittest.TestCase):
    def test_every_call_s_vector_is_read_as_the_halfwords_the_call_reads(self):
        self.assertEqual(handed(handing()), {VECTOR: list(HEARD_AT)})
        self.assertEqual(still(handing()), ({VECTOR: [0, 0, 0]}, []))
        self.assertEqual(still(handing((0, -3, 7)))[0], {VECTOR: [0, -3, 7]})

    def test_a_store_through_at_to_any_byte_of_a_vector_is_found(self):
        self.assertEqual(still(handing(store=VECTOR + 5))[1], [AT + 4])
        self.assertEqual(still(handing(store=VECTOR + 6))[1], [])


if __name__ == "__main__":
    unittest.main()
