"""Unit tests for the looks a patch gives the campaign's places: python3 -m unittest discover -s tools/tests

The disc classes at the end need one, each release's own, every one skipped without its variable. The rest run the
routines over an executable with nothing in it but what the tool matches, laid where each release has it.
"""

import json
import os
import struct
import sys
import unittest
from functools import lru_cache
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import DISC_VARS, RELEASE_FILES, RELEASES, THEMES, open_release  # noqa: E402
from kula_looks import (CHECKS, ENDING, FINALS, HOOKS, LEVELS, NONE, OWN, PLACES, READS, ROOMS, SHOWN, TABLE, WORDS,  # noqa: E402
                        Looks, looks_of, place_after, place_of, program, run_of, with_looks, written)
from kula_motion_code import Code  # noqa: E402
from mips import Machine, encode  # noqa: E402
from docs_fixture import doc  # noqa: E402
from motion_fixture import SIZE  # noqa: E402

# Where each release keeps the words the routines go by, off gp.
AT = {
    "us": {"mode": 1144, "world": 1236, "slot": 1232, "pack": 1240, "load": 1244, "loaded": 1248, "kind": 9372,
           "outcome": 11976, "finals": 1308, "demo": 1268},
    "eu": {"mode": 1128, "world": 1220, "slot": 1216, "pack": 1224, "load": 1228, "loaded": 1232, "kind": 9600,
           "outcome": 12092, "finals": 1276, "demo": 11404},
    "jp": {"mode": 1096, "world": 1196, "slot": 1192, "pack": 1200, "load": 1204, "loaded": 1208, "kind": 9244,
           "outcome": 11956, "finals": 1272, "demo": 1232, "lesson": 1180},
}
ARCADE, SIMON, TRIAL = 0, 1, 2
BONUS = 1
WON, LOST = 1, -1
CALLEES = {"artwork": 0x80030000, "music": 0x80030100}
MIXED = Looks(bytes((i * 7 + 3) % len(THEMES) for i in range(ENDING)), place_after(5))


def signed(low):
    return low - ((low & 0x8000) << 1)


def laid(blob, base, words):
    for pc, word in words:
        struct.pack_into("<I", blob, pc - base, word)


def matched(release):
    """Every instruction the tool matches on the release, by its address."""
    at, gp = AT[release], RELEASES[release]["gp"]
    out = {start - 8: "jr $ra" for start, _ in ROOMS[release]}
    for _, pattern, where in CHECKS:
        out[where[release]] = pattern.format(at["world"] if "$gp" in pattern else f"0x{where[release] + 64:08x}")
    for name, (pattern, where) in WORDS.items():
        if release in where:
            out[where[release]] = pattern.format(at[name])
    for name, (_, pattern, where) in HOOKS.items():
        held = {"look": at["load"], "end": at["world"]}.get(name) or f"0x{CALLEES[name]:08x}"
        out[where[release]] = pattern.format(held)
    out.update({callee: "addiu $sp, $sp, -80" for callee in CALLEES.values()})
    word = gp + at["world"]
    for _, reg, where in READS:
        out[where[release]] = f"lui ${reg}, 0x{(word >> 16 & 0x7FFF) + (word >> 15 & 1):04x}"
        out[where[release] + 4] = f"lw ${reg}, {signed(word & 0xFFFF)}(${reg})"
    return {pc: encode(line, pc) for pc, line in out.items()}


@lru_cache(maxsize=None)
def executable(release):
    blob = bytearray(SIZE[release])
    laid(blob, RELEASES[release]["base"], matched(release).items())
    return bytes(blob)


class Game:
    """A release's executable with the looks written into it, run at a hook over the words the game keeps."""

    def __init__(self, release, exe, looks):
        self.release, self.gp = release, RELEASES[release]["gp"]
        code = Code.of(release, exe)
        self.program = program(code, release)
        self.machine = Machine(Code.of(release, with_looks(exe, self.program, looks)))
        self.shown = ROOMS[release][0][0] + SHOWN
        self.to = {name: code.immediate(HOOKS[name][2][release], "jal {}") for name in ("artwork", "music")}

    def run(self, hook, shown=NONE, stop=None, **words):
        """The words the game keeps once the hook has run over the ones given, the rest at nought, with the look on show
        and v0 and a0."""
        at, pc = AT[self.release], HOOKS[hook][2][self.release]
        held = {**dict.fromkeys(at, 0), **words}
        self.machine.run_to(pc, stop or pc + 8, [
            (self.gp + at[name], struct.pack("<i", v)) for name, v in held.items()] + [(self.shown, struct.pack("<I", shown))])
        return {**{name: self.machine.word(self.gp + off) for name, off in at.items()},
                "shown": self.machine.word(self.shown), "v0": self.machine.registers[2], "a0": self.machine.registers[4]}


class Places(unittest.TestCase):
    def test_a_slot_is_the_place_its_world_and_its_pack_give_it_and_a_simon_room_is_none(self):
        self.assertEqual([place_of(pack, slot) for pack, slot in
                          (("/HIRO/HIRO.PAK", 0), ("/hiro/hiro.pak", 19), ("/HILLS/HILLS.PAK", 2), ("/HELL/HELL.PAK", 14),
                           ("/HIRO/HIROFI.PAK", 1), ("/HELL/HELLFI.PAK", 0), ("/HIRO/COPYCAT.PAK", 3))],
                         [0, 19, 22, 194, 201, 218, None])

    def test_the_releases_own_looks_are_each_places_own_world(self):
        for w, theme in enumerate(THEMES):
            for pack, slots in ((f"/{theme}/{theme}.PAK", range(PLACES)), (f"/{theme}/{theme}FI.PAK", (0, 1))):
                self.assertEqual({OWN.worlds[place_of(pack, slot)] for slot in slots}, {w}, pack)
        self.assertEqual((len(OWN.worlds), OWN.ending), (ENDING, None))

    def test_a_run_is_every_numbered_level_from_the_first_on_and_leaves_one_after_it(self):
        numbered = [place_after(n) for n in range(LEVELS * len(THEMES))]
        for places, n in (([], 0), ([0], 1), ([2, 0, 1], 3), ([0, 2], 0), ([1, 2], 0), (numbered[:16], 16),
                          ([0, 1, 16, 201, None], 2), ([16], 0), (numbered[:149], 149), (numbered, 0)):
            self.assertEqual(run_of(places), n, places[:20])
        self.assertEqual([place_after(n) for n in (1, 14, 15, 31, 149)], [1, 14, 20, 41, 194])


    def test_the_document_counts_the_tables_places_as_it_holds_them(self):
        words = {20: "twenty", 2: "two"}
        text = doc("disc.md")
        self.assertIn(f"{words[PLACES]} for each world's pack and then {words[FINALS]} for each world's finals", text)
        self.assertIn(f"ends past LEVEL {LEVELS * len(THEMES)}:", text)


class Program(unittest.TestCase):
    def test_a_releases_own_executable_shows_its_own_looks_and_a_patched_one_what_the_patch_laid(self):
        for release in RELEASES:
            exe = executable(release)
            entry = program(Code.of(release, exe), release)
            with self.subTest(release):
                self.assertEqual(looks_of(exe, entry), OWN)
                patched = with_looks(exe, entry, MIXED)
                self.assertEqual((len(patched), looks_of(patched, entry)), (len(exe), MIXED))
                self.assertEqual(looks_of(with_looks(patched, entry, OWN), entry), OWN)
                written_over = {at for c in entry["code"] for at in range(c["at"], c["at"] + 4 * len(c["words"]))}
                written_over |= set(range(entry["table"], entry["table"] + TABLE))
                self.assertLessEqual({i for i, (a, b) in enumerate(zip(exe, patched)) if a != b}, written_over)

    def test_an_executable_that_is_neither_the_releases_own_nor_a_patched_one_has_no_looks(self):
        exe = executable("us")
        entry = program(Code.of("us", exe), "us")
        for name, blob in (("its own", exe), ("patched", with_looks(exe, entry, MIXED))):
            for c in entry["code"]:
                other = bytearray(blob)
                other[c["at"]] ^= 1
                self.assertIsNone(looks_of(bytes(other), entry), f"{name} at {c['at']}")
        self.assertIsNone(looks_of(exe[:entry["table"]], entry))
        self.assertIsNone(looks_of(b"", entry))

    def test_an_instruction_that_is_not_the_games_stops_the_reading_and_names_its_address(self):
        for pc in matched("us"):
            if pc in CALLEES.values():
                continue
            blob = bytearray(executable("us"))
            laid(blob, RELEASES["us"]["base"], [(pc, encode("addiu $t0, $t0, 1", pc))])
            with self.assertRaises(SystemExit) as stop:
                program(Code.of("us", bytes(blob)), "us")
            self.assertIn(f"0x{pc:08x}", str(stop.exception))

    def test_a_read_of_another_word_than_the_worlds_stops_the_reading(self):
        what, reg, where = READS[-1]
        blob = bytearray(executable("us"))
        laid(blob, RELEASES["us"]["base"], [(where["us"] + 4, encode(f"lw ${reg}, 64(${reg})", 0))])
        with self.assertRaises(SystemExit) as stop:
            program(Code.of("us", bytes(blob)), "us")
        self.assertIn(f"picks {what} by the word at 0x800a0040", str(stop.exception))

    def test_whatever_comes_to_a_function_the_routines_lie_over_stops_the_reading(self):
        room, at = ROOMS["us"][0][0] + 8, 0x80050000
        low, high = signed(room & 0xFFFF), (room & 0x7FFFFFFF) + 0x8000 >> 16
        near = ROOMS["us"][0][0] - 64
        for name, pc, lines in (
                ("a call", at, [f"jal 0x{room:08x}"]), ("a branch", near, [f"beq $v0, $zero, 0x{room:08x}"]),
                ("an address", at + 4, [f"lui $v0, 0x{high:04x}", f"addiu $v0, $v0, {low}"]),
                ("a load past an index", at + 8, [f"lui $at, 0x{high:04x}", "addu $at, $at, $v0", f"lw $v0, {low}($at)"])):
            blob = bytearray(executable("us"))
            laid(blob, RELEASES["us"]["base"], [(at + (1 << 18), 0x03E00008)] + [
                (pc - 4 * (len(lines) - 1 - i), encode(line, pc - 4 * (len(lines) - 1 - i))) for i, line in enumerate(lines)])
            with self.subTest(name), self.assertRaises(SystemExit) as stop:
                written(Code.of("us", bytes(blob)), "us")
            self.assertIn(f"0x{pc:08x} reads `{lines[-1]}`", str(stop.exception))
        blob = bytearray(executable("us"))
        laid(blob, RELEASES["us"]["base"], [(0x800A0000, room)])
        with self.assertRaises(SystemExit) as stop:
            written(Code.of("us", bytes(blob)), "us")
        self.assertIn("0x800a0000 reads", str(stop.exception))

    def test_every_release_file_ships_a_program_that_lies_within_its_table_and_its_code(self):
        for release, path in RELEASE_FILES.items():
            entry = json.loads(path.read_text())["program"]
            made = program(Code.of(release, executable(release)), release)
            with self.subTest(release):
                self.assertEqual(list(entry), ["table", "was", "code"])
                self.assertEqual((entry["table"], [(c["at"], len(c["words"])) for c in entry["code"]]),
                                 (made["table"], [(c["at"], len(c["words"])) for c in made["code"]]))


class Routines:
    """What the routines do at the game's hooks, on a release's executable."""
    release = None

    @classmethod
    def exe(cls):
        return executable(cls.release)

    @classmethod
    def setUpClass(cls):
        cls.game = Game(cls.release, cls.exe(), MIXED)

    def test_each_place_shows_the_look_the_table_gives_it_and_asks_for_a_load_only_where_that_changes(self):
        for finals in (0, 1):
            for world in range(len(THEMES)):
                for slot in range(2 if finals else PLACES):
                    look = MIXED.worlds[place_of(f"/{THEMES[world]}/{THEMES[world]}{'FI' if finals else ''}.PAK", slot)]
                    held = {"world": world, "slot": slot, "finals": finals, "mode": ARCADE if finals else (ARCADE, TRIAL)[slot % 2]}
                    out = self.game.run("look", loaded=1, **held)
                    self.assertEqual([out[k] for k in ("shown", "v0", "load", "loaded")], [look, 1, 1, 0], held)
                    out = self.game.run("look", shown=look, loaded=1, **held)
                    self.assertEqual([out[k] for k in ("shown", "v0", "load", "loaded")], [look, 0, 0, 1], held)
                    self.assertEqual((out["world"], out["slot"]), (world, slot))

    def test_a_load_the_game_asks_for_itself_stands_where_the_look_does_not_change(self):
        look = MIXED.worlds[0]
        out = self.game.run("look", shown=look, world=0, slot=0, load=1, loaded=1)
        self.assertEqual([out[k] for k in ("shown", "v0", "load", "loaded")], [look, 1, 1, 1])

    def test_a_simon_room_shows_the_world_whose_turn_it_is(self):
        for world in range(len(THEMES)):
            self.assertEqual(self.game.run("look", mode=SIMON, world=world, slot=world)["shown"], world)

    def test_the_artwork_and_the_music_are_asked_for_by_the_look_on_show(self):
        for hook, routine in self.game.to.items():
            self.assertEqual(self.game.run(hook, shown=6, stop=routine, world=2)["a0"], 6, hook)

    def test_the_game_ends_once_the_place_its_table_names_is_come_to(self):
        n = 5
        over = {"world": len(THEMES), "slot": n, "pack": 0, "load": 1, "v0": len(THEMES)}
        on = {"world": 0, "slot": n, "pack": 0, "load": 0, "v0": 0}
        for name, held, want in (
                ("won", {"outcome": WON}, over), ("a bonus level after the last, won", {"outcome": WON, "kind": BONUS}, over),
                ("or lost", {"outcome": LOST, "kind": BONUS}, over), ("a ball lost there", {"outcome": LOST}, on),
                ("the title come back to", {"outcome": 0}, on), ("a demo", {"outcome": WON, "demo": 1}, on),
                ("a final", {"outcome": WON, "finals": 1}, on)):
            out = self.game.run("end", world=0, slot=n, **held)
            self.assertEqual({k: out[k] for k in want}, want, name)
        if "lesson" in AT[self.release]:
            out = self.game.run("end", world=0, slot=n, outcome=WON, lesson=1)
            self.assertEqual({k: out[k] for k in on}, on)

    def test_every_other_place_goes_on_and_none_ends_a_game_whose_table_names_none(self):
        whole = Game(self.release, self.exe(), OWN)
        for world in range(len(THEMES) + 1):
            for slot in range(PLACES):
                for game in (self.game, whole):
                    if game is self.game and (world, slot) == (0, 5):
                        continue
                    out = game.run("end", world=world, slot=slot, outcome=WON)
                    self.assertEqual((out["v0"], out["world"], out["slot"], out["load"]), (world, world, slot, 0))

    def test_the_scores_count_a_run_past_a_world_from_the_world_it_comes_to(self):
        for n in (15, 31, 44):
            game = Game(self.release, self.exe(), Looks(OWN.worlds, place_after(n)))
            out = game.run("end", world=n // LEVELS, slot=n % LEVELS, pack=n // LEVELS - 1, outcome=WON)
            self.assertEqual((out["world"], out["pack"] * LEVELS + out["slot"]), (len(THEMES), n))


class DiscRoutines(Routines):
    @classmethod
    def exe(cls):
        with open_release(cls.release) as disc:
            return disc.read_file(RELEASES[cls.release]["exe"])

    def test_the_committed_program_is_the_one_read_off_the_disc(self):
        self.assertEqual(json.loads(RELEASE_FILES[self.release].read_text())["program"], self.game.program)


class TheRoutines(Routines, unittest.TestCase):
    release = "us"


class ThePalRoutines(Routines, unittest.TestCase):
    release = "eu"


class TheJapaneseRoutines(Routines, unittest.TestCase):
    release = "jp"


@unittest.skipUnless(os.environ.get(DISC_VARS["us"]), f"needs the disc under ${DISC_VARS['us']}")
class TheDiscsRoutines(DiscRoutines, unittest.TestCase):
    release = "us"


@unittest.skipUnless(os.environ.get(DISC_VARS["eu"]), f"needs the PAL disc under ${DISC_VARS['eu']}")
class ThePalDiscsRoutines(DiscRoutines, unittest.TestCase):
    release = "eu"


@unittest.skipUnless(os.environ.get(DISC_VARS["jp"]), f"needs the Japanese disc under ${DISC_VARS['jp']}")
class TheJapaneseDiscsRoutines(DiscRoutines, unittest.TestCase):
    release = "jp"


if __name__ == "__main__":
    unittest.main()
