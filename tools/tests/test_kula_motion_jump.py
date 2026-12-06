"""Unit tests for the jump and the fly-in: python3 -m unittest discover -s tools/tests"""

import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import RELEASES  # noqa: E402
from kula_motion_code import Code, Map, Readings  # noqa: E402
from kula_motion_jump import LAY_IMMEDIATES, PRESS_IMMEDIATES, PRESSES, afresh, flight, jump, pressed  # noqa: E402
from motion_fixture import (GAME, GAME_EU, GAME_JP, SIZE, addiu, addu, and_, andi, beq, bne, finished, j, jal,  # noqa: E402
                            lw, sh, sw, xor)

PRESSED = [key for _, key, *_ in PRESS_IMMEDIATES]
LAID = [key for _, key, *_ in LAY_IMMEDIATES]
BITS = (32768, 8192, 16384, 4096)     # the four face buttons as the Japanese executable tests them, in its order
# What a button's test in each way stores on the Japanese executable: the press kept, the jump's request, Cross's latch.
STORED = {"air": lambda name: sw("v0", "gp", 1104),
          "kept": lambda name: sw("a0", "s0", 100) if name == "arcade" else sh("a0", "gp", 1108)}
STORED["new"] = STORED["kept"]


def pressing():
    """The Japanese executable's words for its reading of the face buttons, by address: the guard's mask, the new press
    at the input routine's head, each reading's tests of the state, its press kept and its ways, and the level's
    start letting the press go."""
    words = {0x80036e38: andi("v0", "v1", 61440), 0x80036e60: xor("v0", "v0", "v1"), 0x80036e64: and_("a2", "v0", "v1"),
             0x800372b4: lw("a1", "gp", 11444), 0x80036168: sw("zero", "gp", 1104)}
    words.update({at: lw("v0", "gp", 11444) for at in (0x800371a8, 0x800371c0, 0x800371d8, 0x800371f0)})
    for state, read, none, let_go in ((0x80037130, 0x80037198, 0x80037214, 0x80037208),
                                      (0x800372cc, 0x80037334, 0x80037384, 0x80037378)):
        air = state + 36
        words.update({state: lw("v1", "s0", 408), state + 4: addiu("v0", "zero", 6),
                      state + 8: beq("v1", "v0", state + 8, air), state + 16: beq("v1", "zero", state + 16, air),
                      state + 24: addiu("a0", "zero", 1), state + 28: bne("v1", "a0", state + 28, read),
                      read: lw("v0", "gp", 1104), read + 8: bne("v0", "a0", read + 8, none),
                      let_go: sw("zero", "gp", 1104), none: beq("v0", "zero", none, none + 12)})
    for name, (_, ways) in PRESSES["jp"].items():
        for way, (reg, tests, stores) in ways.items():
            words.update({at: andi("v0", reg, bit) for at, bit in zip(tests, BITS)})
            words.update({at: STORED[way](name) for at in stores})
    return words


# The Japanese executable's words for its hop's start's lay, and the branch and the rest state's call its map places.
LAYING = {0x8003277c: beq("v0", "zero", 0x8003277c, 0x80032798), 0x80032790: j(0x800327a4),
          0x80032798: addu("a0", "s0", "zero"), 0x8003279c: jal(0x80038578), 0x800327a0: addiu("a1", "zero", 100),
          0x8002fa3c: jal(0x80038578)}
# The branch where the ball rides no platform, at each other executable's place for it.
RIDES = {"us": {0x8002f704: beq("v0", "zero", 0x8002f704, 0x8002f71c)},
         "eu": {0x8002ff4c: beq("v0", "zero", 0x8002ff4c, 0x8002ff64)}}


def executable(release, words, as_release=None, rows=None):
    """The release's executable with `words` laid at their addresses, read through its committed map where it has one
    with `rows` written over the map's rows, as the release `as_release` where one is given."""
    blob = bytearray(SIZE[release])
    for at, word in words.items():
        struct.pack_into("<I", blob, at - RELEASES[release]["base"], word)
    entry, data = RELEASES[release], Map.read(release) if Map.exists(release) else None
    if data:
        data = finished({**data, "rows": {**data["rows"], **(rows or {})}})
    return Code(bytes(blob), entry["base"], entry["gp"], entry["record"], data, as_release or release)


def japanese(change=None):
    """The Japanese executable as its own reading of the face buttons and its hop's lay lay it, the word at an address
    changed where `change` gives the two."""
    return executable("jp", {**pressing(), **LAYING, **dict([change] if change else [])})


class Jump(unittest.TestCase):
    def test_the_jump_ships_its_speed_its_count_rule_and_its_landings(self):
        for game, speed, skip in ((GAME, 33, 2), (Readings(GAME_EU), 40, None), (GAME_JP, 33, 2)):
            j = jump(game)
            self.assertEqual((j["speed"], j["skip"], j["snap"], j["far"], j["long"], j["scale"]),
                             (speed, skip, 1024, 1536, 3, [3, 2]))
            self.assertEqual((j["catch"], j["wall"], j["low"], j["bounce"], j["recentre"]), (12, 412, 100, -10, 8))
            self.assertEqual(j["boost"], {"roll": 151, "frames": 10, "fire": 231})
            self.assertEqual((j["arm"], j["keep"]), (1, 2))

    def test_a_jump_at_another_speed_or_landing_elsewhere_stops_the_reading(self):
        for change in ({"jump.speed": 30}, {"jump.snap": 512}, {"jump.far": 1024}, {"jump.rows": 6},
                       {"jump.step": -2}):
            with self.assertRaises(SystemExit):
                jump({**GAME, **change})

    def test_a_wall_met_elsewhere_than_a_roll_meets_it_stops_the_reading(self):
        for change in ({"jump.wall": 400}, {"jump.ceiling.ahead": 400}, {"jump.wall.low": 90},
                       {"jump.ceiling.behind": 100}, {"jump.recentre": 4}, {"jump.bounce": -5}, {"boost.type": 9}):
            with self.assertRaises(SystemExit):
                jump({**GAME, **change})

    def test_a_long_jump_word_that_would_not_survive_to_the_jump_or_would_land_it_long_stops_the_reading(self):
        for change in ({"jump.arm": 2}, {"jump.keep": 1}, {"jump.keep": 4}):
            with self.assertRaises(SystemExit):
                jump({**GAME, **change})

    def test_a_hop_on_other_rows_or_reading_another_row_than_the_next_stops_the_reading(self):
        for change in ({"hop.rows": 6}, {"hop.skip": 1}, {"hop.step": -2}, {"hop.row": 4}, {"hop.ahead": 4},
                       {"hop.catch": 11}):
            with self.assertRaises(SystemExit):
                jump({**GAME, **change})

    def test_a_hop_with_a_skip_where_the_jump_has_none_or_none_where_it_has_one_stops_the_reading(self):
        for game, change in ((GAME, {"hop.skip": 3}), (GAME_EU, {"hop.skip": 2}), (GAME_EU, {"jump.skip": 2})):
            with self.assertRaises(SystemExit) as stopped:
                jump(Readings({**game, **change}))
            self.assertIn("the hop does not run", str(stopped.exception))

    def test_the_japanese_jump_ships_the_face_buttons_a_new_press_of_asks_it_and_its_hops_lay_and_the_others_none(self):
        for game, faces, laid in ((GAME, None, None), (Readings(GAME_EU), None, None), (GAME_JP, 61440, 100)):
            j = jump(game)
            self.assertEqual((j["pressed"], j["laid"]), (faces, laid))

    def test_a_press_with_no_word_kept_or_of_buttons_without_cross_or_a_lay_off_the_rest_stops_the_reading(self):
        for game, change in ((GAME_JP, {"jump.pressed.at": None}), (GAME_JP, {"jump.pressed": None}),
                             (GAME_JP, {"jump.pressed": 61440 - 16384}), (GAME_JP, {"hop.laid": 99}),
                             (GAME, {"jump.pressed": 61440})):
            with self.subTest(change):
                with self.assertRaises(SystemExit):
                    jump({**game, **change})


class Pressed(unittest.TestCase):
    def test_the_japanese_reading_of_the_face_buttons_is_read_at_its_own_addresses_where_its_map_places_the_bases(self):
        self.assertEqual(pressed(japanese()), {"jump.pressed": 61440, "jump.pressed.at": 1104})
        self.assertEqual(pressed(japanese()), {key: GAME_JP[key] for key in PRESSED})

    def test_the_bases_executable_and_the_pal_one_read_none_reading_no_state_where_they_read_cross(self):
        for release in ("us", "eu"):
            with self.subTest(release):
                code = executable(release, RIDES[release])
                self.assertEqual(pressed(code), dict.fromkeys(PRESSED))
                self.assertEqual(pressed(code), {key: GAME[key] for key in PRESSED})

    def test_a_changed_word_stops_the_reading(self):
        for change in ((0x80036e64, and_("a3", "v0", "v1")), (0x80037134, addiu("v0", "zero", 7)),
                       (0x80037160, andi("v0", "a2", 2048)), (0x800371c8, andi("v0", "v0", 32768)),
                       (0x8003716c, sw("v0", "gp", 1108)), (0x80037228, sw("a0", "s0", 96)),
                       (0x800373a4, sh("a0", "gp", 1110)), (0x80036e38, andi("v0", "v1", 57344)),
                       (0x80036168, sw("v0", "gp", 1104))):
            with self.subTest(change=change):
                with self.assertRaises(SystemExit):
                    pressed(japanese(change))

    def test_a_reading_standing_elsewhere_than_where_the_map_places_the_bases_reading_of_cross_stops_it(self):
        rows = Map.read("jp")["rows"]
        for us, at in (("0x80036e2c", "0x80037128"), ("0x80036e48", "0x800371bc")):
            with self.subTest(us):
                with self.assertRaises(SystemExit) as stopped:
                    pressed(executable("jp", {**pressing(), **LAYING}, rows={us: {**rows[us], "at": at}}))
                self.assertIn("does not stand where the base reads Cross held", str(stopped.exception))

    def test_a_press_kept_written_elsewhere_or_a_state_read_where_a_release_has_no_reading_of_its_own_stops_it(self):
        with self.assertRaises(SystemExit):
            pressed(japanese((0x80037500, sw("v0", "gp", 1104))))
        for release, at in (("us", 0x80036e30), ("eu", 0x80037720)):
            with self.subTest(release):
                with self.assertRaises(SystemExit):
                    pressed(executable(release, {**RIDES[release], at: lw("v1", "s0", 408)}))
        with self.assertRaises(SystemExit):
            pressed(executable("jp", {**pressing(), **LAYING}, as_release="eu"))


class Afresh(unittest.TestCase):
    def test_the_japanese_hops_lay_is_read_at_its_own_addresses_at_the_branch_its_map_places(self):
        self.assertEqual(afresh(japanese()), {"hop.laid": 100})
        self.assertEqual(afresh(japanese()), {key: GAME_JP[key] for key in LAID})

    def test_the_bases_executable_and_the_pal_one_read_none_calling_nothing_where_the_ball_rides_no_platform(self):
        for release in ("us", "eu"):
            with self.subTest(release):
                self.assertEqual(afresh(executable(release, RIDES[release])), {key: GAME[key] for key in LAID})

    def test_a_changed_word_stops_the_reading(self):
        for change in ((0x8003279c, jal(0x80038570)), (0x80032790, j(0x800327a8)),
                       (0x80032798, addu("a0", "a1", "zero")), (0x8003277c, beq("v0", "zero", 0x8003277c, 0x8003279c))):
            with self.subTest(change=change):
                with self.assertRaises(SystemExit):
                    afresh(japanese(change))

    def test_a_call_where_a_release_with_no_lay_of_its_own_rides_no_platform_stops_the_reading(self):
        with self.assertRaises(SystemExit):
            afresh(executable("us", {**RIDES["us"], 0x8002f720: jal(0x80037e70)}))
        with self.assertRaises(SystemExit):
            afresh(executable("jp", LAYING, as_release="eu"))


class Flight(unittest.TestCase):
    def test_the_fly_in_ships_its_hold_its_steps_its_turns_and_its_curve(self):
        self.assertEqual(flight(GAME), {"hold": 2000, "gate": 1000, "done": 1, "end": 1024, "step": 16, "slow": 928,
                                        "first": 13, "least": 1, "frames": 68, "yaw": -1024, "bank": 2048, "pitch": 250,
                                        "below": 250, "ahead": 800, "out": 14000,
                                        "curve": {"above": 100, "back": [4096, 3072, 2048, 0],
                                                  "left": [4096, 1707, 0, 0]}})
        self.assertEqual(flight(GAME_EU), {**flight(GAME), "slow": 880, "first": 16, "frames": 69})
        self.assertEqual(flight(GAME_JP), flight(GAME))

    def test_the_fly_in_flies_68_frames_and_the_pad_is_read_on_the_70th_69_and_the_71st_on_the_pal_executable(self):
        for game, eased, past, read_on in ((GAME, [13, 12, 11, 10, 9, 8, 7, 6, 5], 1, (70, 67)),
                                           (GAME_EU, [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4], 2, (71, 68))):
            f = flight(game)
            t, inc, steps = 0, f["first"], []
            while t <= f["end"]:
                steps.append(f["step"] if t <= f["slow"] else inc)
                if t > f["slow"]:
                    inc = max(inc - 1, f["least"])
                t += steps[-1]
            self.assertEqual(steps, [16] * (f["frames"] - len(eased)) + eased)
            self.assertEqual((len(steps), t), (f["frames"], f["end"] + past))
            # the pad's gate frame by frame, the hold and the live mark written at a frame's end, where the game writes them
            wait, live, read, standing = game["start.wait"], True, None, 0
            for frame in range(1, 80):
                wait = max(wait - 1, 0)
                if wait == 0 and live:
                    read = frame
                    break
                standing += wait >= f["gate"]
                if frame <= f["frames"]:
                    live, wait = False, f["hold"] if frame < f["frames"] else f["done"]
                else:
                    live = True
            self.assertEqual((read, standing), read_on)


if __name__ == "__main__":
    unittest.main()
