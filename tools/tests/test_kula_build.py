"""Unit tests for the build: python3 -m unittest discover -s tools/tests

The release files' classes need a disc, each skipped without its variable.
"""

import io
import json
import os
import sys
import tempfile
import unittest
import zlib
from contextlib import contextmanager, redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_build import (  # noqa: E402
    BANK,
    BANKS,
    BASE,
    IDENTITY,
    NESTED,
    PUBLIC,
    Tables,
    bank_at,
    bank_of,
    base_art,
    base_objects,
    code_of,
    held_tables,
    hold_to_rules,
    kept,
    laid_out,
    layout_of,
    mesh_readings,
    motion_overlay,
    other_release,
    packs_json,
    read_bank,
    release_art,
    release_json,
    release_objects,
    rooms_of,
    rules_of,
    skins_overlay,
    slot,
    slot_problems,
    tgis_of,
    variants,
    with_bank,
    write_bank,
)
from kula_disc import DISC_VARS, RELEASES, RELEASE_FILES, open_release, packs  # noqa: E402
from kula_ggi import OBJECTS  # noqa: E402
from kula_kwl import (  # noqa: E402
    CAPS,
    CAPTIVATORS,
    INNER,
    KEY,
    LENGTH_CAP,
    MOVING_SPIKES,
    NUMBERED,
    PLAIN_ONLY,
)
from kula_kwl_check import UNTRACED, figure_failures  # noqa: E402
from kula_level import BLOCK_KINDS, FACE  # noqa: E402
from kula_looks import program  # noqa: E402
from kula_motion import readings  # noqa: E402
from kula_motion_code import Readings  # noqa: E402
from kula_pak import Pak  # noqa: E402
from kula_place import RECOMPRESS, ROOM  # noqa: E402
from kula_sector import USER, sectors_of  # noqa: E402
from kula_sfx import FILE as SFX, PER_BLOCK, RATE as SPU_RATE  # noqa: E402
from kula_skins import tint  # noqa: E402
from kula_tex import OUT as TEX, SHARED, digest, mean  # noqa: E402
from png import read_png  # noqa: E402
from test_kula_ggi import ARROW, EXITS, PLACED, READINGS, committed, ggi, quad  # noqa: E402
from test_kula_motion_maps import LEFT, maps_of  # noqa: E402
from tgi_fixture import BOTH, BRIGHT, PALETTES, atlases, tgi_blob, worlds  # noqa: E402


def reading():
    """A reading of the executable that agrees with every figure the checks hold."""
    return {
        **{what: CAPS[what] for what in CAPS if what not in UNTRACED},
        "platform.length": LENGTH_CAP,
        "spikes.type": MOVING_SPIKES,
        "glow.types": PLAIN_ONLY - {MOVING_SPIKES},
        "key.type": KEY,
        "block.kinds": BLOCK_KINDS,
        "numbered.from": min(NUMBERED),
        "numbered.count": max(NUMBERED) + 1 - min(NUMBERED),
        "inner.from": INNER.start,
        "inner.below": INNER.stop,
        "captivators.from": min(CAPTIVATORS),
    }


class TheFigures(unittest.TestCase):
    def test_the_comparison_names_a_figure_that_disagrees_and_nothing_when_all_agree(self):
        r = reading()
        self.assertEqual(figure_failures(r), [])
        self.assertEqual(figure_failures({**r, "faces": 770}), ["the cap on faces is 768, not the executable's figure, 770"])
        self.assertEqual(figure_failures({**r, "platform.length": 5}), ["the length cap is 4, not the executable's figure, 5"])
        self.assertEqual(figure_failures({**r, "glow.types": frozenset({5, 7, 10})}),
                         ["the glow loader's set of types is 5, 7, 9, not the executable's figure, 5, 7, 10"])
        self.assertEqual(figure_failures({**r, "numbered.count": r["numbered.count"] + 1}),
                         ["the run of numbered types is 5 to 47, not the executable's figure, 5 to 48"])
        self.assertEqual(figure_failures({**r, "inner.below": 32}),
                         ["the run of inner cells is 1 to 32, not the executable's figure, 1 to 31"])
        self.assertEqual(figure_failures({**r, "platforms": CAPS["platforms"]}),
                         ["the list of untraced caps is platforms, not the executable's figure, none"])
        self.assertEqual(figure_failures({**r, "records": 124, "key.type": 32, "captivators.from": 51}),
                         ["the cap on records is 123, not the executable's figure, 124",
                         "the key's type is 31, not the executable's figure, 32",
                         "the first captivator is 50, not the executable's figure, 51"])


def level(pack, index, **more):
    """A level dict of the shape the build ships, with its one-point lattice, and anything given over it."""
    return {"name": f"L{index}", "theme": "HIRO", "pack": pack, "index": index, "placed": 1, "header": 1,
            "min": [1, 2, 3], "max": [1, 2, 3], "cells": [1, 2, 3, 0], "records": [], "time": 99, **more}


BASE_LEVELS = [level("/HIRO/HIRO.PAK", 0, shown="LEVEL 1"), level("/HIRO/HIRO.PAK", 1, shown="LEVEL 2"),
               level("/HIRO/HIROFI.PAK", 0, shown="FINAL 1")]
BASE_PACKS = ["/HIRO/HIRO.PAK", "/HIRO/HIROFI.PAK"]
PROGRAM = {"table": 64, "was": 7, "code": [{"at": 292, "words": [1, 2]}, {"at": 400, "words": [3]}]}


class TheComparison(unittest.TestCase):
    def setUp(self):
        self.base = {slot(l): l for l in BASE_LEVELS}

    def test_the_slots_whose_level_is_not_the_bases_are_picked_in_order_naming_the_release(self):
        theirs = [level("/HIRO/HIRO.PAK", 0, shown="LEVEL 1", time=45), dict(BASE_LEVELS[1]),
                  level("/HIRO/HIROFI.PAK", 0, shown="FINAL 1", cells=[1, 2, 3, 2])]
        picked = variants(self.base, theirs, "eu")
        self.assertEqual(list(picked), ["/HIRO/HIRO.PAK#0", "/HIRO/HIROFI.PAK#0"])
        self.assertEqual(picked["/HIRO/HIRO.PAK#0"], {**theirs[0], "release": "eu"})
        self.assertEqual(picked["/HIRO/HIROFI.PAK#0"], {**theirs[2], "release": "eu"})
        self.assertNotIn("release", theirs[0])

    def test_a_disc_whose_every_level_is_the_bases_has_no_variant(self):
        self.assertEqual(variants(self.base, [dict(l) for l in BASE_LEVELS], "jp"), {})

    def test_the_packs_and_the_slots_have_to_be_the_bases_in_its_order_under_its_titles(self):
        levels = [dict(l) for l in BASE_LEVELS]
        self.assertEqual(slot_problems(self.base, levels, BASE_PACKS), [])
        self.assertEqual(slot_problems(self.base, levels, BASE_PACKS + ["/HIRO/COPYCAT.PAK"]),
                         ["the packs are not the base's: /HIRO/COPYCAT.PAK"])
        self.assertEqual(slot_problems(self.base, levels[:2], BASE_PACKS), ["2 slots, not the base's 3"])
        self.assertEqual(slot_problems(self.base, [levels[1], levels[0], levels[2]], BASE_PACKS),
                         ["/HIRO/HIRO.PAK#1, LEVEL 2, stands where the base has /HIRO/HIRO.PAK#0, LEVEL 1"])
        self.assertEqual(slot_problems(self.base, [levels[0], levels[1], {**levels[2], "shown": "FINAL 2"}], BASE_PACKS),
                         ["/HIRO/HIROFI.PAK#0, FINAL 2, stands where the base has /HIRO/HIROFI.PAK#0, FINAL 1"])

    def test_the_file_keys_the_identity_the_rules_the_program_the_layout_the_art_the_objects_and_the_levels_in_order(self):
        art = {"quads": {}, "sheets": {}, "tint": {}}
        models = {"readings": {}, "types": {}, "jump": {}}
        data = release_json("eu", {"hz": 50}, PROGRAM, {"room": {}, "packs": []}, art, models, {"/HIRO/HIRO.PAK#0": {}})
        self.assertEqual(list(data), ["id", *IDENTITY, "rules", "program", "packs", "art", "objects", "levels"])
        self.assertEqual(data["id"], "eu")
        self.assertEqual({k: data[k] for k in IDENTITY}, {k: RELEASES["eu"][k] for k in IDENTITY})
        self.assertEqual([data[k] for k in ("rules", "program", "packs", "art", "objects", "levels")],
                         [{"hz": 50}, PROGRAM, {"room": {}, "packs": []}, art, models, {"/HIRO/HIRO.PAK#0": {}}])


COPYCAT = "/HIRO/COPYCAT.PAK"
ROOMS = [level(COPYCAT, i, theme=t) for i, t in enumerate(("HIRO", "INCA", "MARS"))]


class TheRooms(unittest.TestCase):
    def setUp(self):
        self.base = {slot(l): l for l in BASE_LEVELS + ROOMS[::-1]}

    def test_without_a_map_the_committed_rooms_say_the_world_each_is_played_in_and_the_executable_is_not_read(self):
        with mock.patch("kula_build.copycat_worlds") as read:
            self.assertEqual(rooms_of(SimpleNamespace(map=None), self.base, COPYCAT), ["HIRO", "INCA", "MARS"])
        read.assert_not_called()

    def test_with_a_map_the_executables_worlds_come_back_where_the_committed_rooms_are_played_in_them(self):
        code = SimpleNamespace(map={})
        with mock.patch("kula_build.copycat_worlds", return_value=["HIRO", "INCA", "MARS"]) as read:
            self.assertEqual(rooms_of(code, self.base, COPYCAT), ["HIRO", "INCA", "MARS"])
        read.assert_called_once_with(code)

    def test_a_room_played_in_another_world_than_the_committed_one_stops_the_build_naming_both_lists(self):
        with mock.patch("kula_build.copycat_worlds", return_value=["HIRO", "HELL", "MARS"]):
            with self.assertRaises(SystemExit) as stop:
                rooms_of(SimpleNamespace(map={}), self.base, COPYCAT)
        self.assertIn("HIRO, HELL, MARS", str(stop.exception))
        self.assertIn("HIRO, INCA, MARS", str(stop.exception))


class TheMap(unittest.TestCase):
    def test_a_release_reads_through_its_map_where_nothing_is_pending_and_with_none_where_rows_are_the_run_saying_so(self):
        disc = SimpleNamespace(read_file=lambda path: bytes(16))
        with maps_of(eu=[], jp=LEFT), redirect_stdout(io.StringIO()) as said:
            finished, unfinished, unmapped = code_of(disc, "eu"), code_of(disc, "jp"), code_of(disc, BASE)
        self.assertEqual(finished.map.release, "eu")
        self.assertIsNone(unfinished.map)
        self.assertIsNone(unmapped.map)
        self.assertEqual(said.getvalue(), "the jp map has 2 pending rows, so its tables and the readings its meshes are "
                                          "read with are kept from its committed file, the base's where that lacks a "
                                          "key, and the Simon rooms are the committed ones\n")


SHADE = [1, 0, 2, 0, 2, 0]    # the top face alone in its shade
STONES = [[0], [1]]
US_WORLDS = worlds(A=PALETTES, B=PALETTES)
ATLASES = atlases(US_WORLDS)


def skins_for(blobs):
    """The skins the build reads a tint with, as the committed table carries them: the arcade
    stones, the shade each face wears and each world's tint, the mean of its own stones."""
    return {"sets": {"arcade": {"stone": STONES}}, "shade": {w: SHADE for w in blobs},
            "tint": {w: tint(b, STONES, SHADE) for w, b in blobs.items()}}


class TheArt(unittest.TestCase):
    def test_the_base_records_a_digest_a_world_and_no_sheet_or_tint_of_its_own(self):
        self.assertEqual(base_art(US_WORLDS),
                         {"quads": {w: digest(b) for w, b in US_WORLDS.items()}, "sheets": {}, "tint": {}})

    def test_a_tint_is_the_mean_of_the_stones_first_quads_in_the_top_faces_shade(self):
        blob = US_WORLDS["A"]
        self.assertEqual(tint(blob, STONES, SHADE), mean(blob, [0, 1], SHADE[FACE.index("-z")]))
        self.assertNotEqual(tint(blob, STONES, SHADE), tint(blob, STONES, [0] * len(SHADE)))

    def test_a_world_with_another_model_table_or_other_quads_than_the_base_stops_the_build_naming_it(self):
        theirs = {"A": tgi_blob(textures=2, models=((0, 1),)), "B": tgi_blob(textures=2)}
        with self.assertRaises(SystemExit) as stop:
            release_art("eu", theirs, skins_for(US_WORLDS), base_art(US_WORLDS)["quads"], ATLASES)
        self.assertIn("A", str(stop.exception))
        self.assertNotIn("B", str(stop.exception))

    def test_the_sheets_are_named_a_world_in_drawing_order_as_paths_under_public(self):
        theirs = worlds(A=BOTH, B=BRIGHT)
        art, pixels = release_art("eu", theirs, skins_for(US_WORLDS), base_art(US_WORLDS)["quads"], ATLASES)
        self.assertEqual(art["quads"], base_art(US_WORLDS)["quads"])
        self.assertEqual(art["sheets"], {"A": [f"tex/eu/{SHARED}.png", "tex/eu/A.png"], "B": [f"tex/eu/{SHARED}.png"]})
        self.assertEqual(set(pixels), {SHARED, "A"})

    def test_a_world_whose_every_cell_is_the_bases_has_no_sheet(self):
        theirs = worlds(A=BRIGHT, B=PALETTES)
        art, pixels = release_art("jp", theirs, skins_for(US_WORLDS), base_art(US_WORLDS)["quads"], ATLASES)
        self.assertEqual(art["sheets"], {"A": ["tex/jp/A.png"]})
        self.assertEqual(list(pixels), ["A"])

    def test_the_tint_is_recorded_for_the_worlds_whose_stones_do_not_average_to_the_bases_colour(self):
        theirs = worlds(A=BOTH, B=BRIGHT)
        art, _ = release_art("jp", theirs, skins_for(US_WORLDS), base_art(US_WORLDS)["quads"], ATLASES)
        self.assertEqual(art["tint"], {"A": tint(theirs["A"], STONES, SHADE)})
        self.assertNotEqual(art["tint"]["A"], tint(US_WORLDS["A"], STONES, SHADE))


class TheObjects(unittest.TestCase):
    def test_the_base_records_the_readings_the_meshes_are_read_with_and_no_model_arc_motion_or_skins_of_its_own(self):
        self.assertEqual(mesh_readings({**READINGS, "coin.bob": 3}), READINGS)
        self.assertEqual(base_objects(READINGS), {"readings": READINGS, "types": {}, "jump": {}, "motion": {}, "skins": {}})

    def test_a_reading_the_executable_has_no_instruction_for_is_recorded_as_none(self):
        self.assertEqual(mesh_readings(Readings({**READINGS, "jump.skip": None})), {**READINGS, "jump.skip": None})

    def test_another_release_carries_the_readings_beside_the_types_and_the_arc_its_file_changes(self):
        base, sheet = committed(ggi(), set(PLACED))
        rows = [[0, 0, -48], [61, 0, -96], [117, 0, -144]]
        g = ggi(types={7: EXITS, 28: [quad(5, dz=40)]}, arc=(4, rows))
        out = release_objects(g, base, READINGS, sheet)
        self.assertEqual(list(out), ["readings", "types", "jump", "motion", "skins"])
        self.assertEqual(out["readings"], READINGS)
        self.assertEqual(list(out["types"]), ["28"])
        self.assertNotEqual(out["types"]["28"], base["types"]["28"])
        self.assertEqual(out["jump"], {"count": 4, "rows": rows})
        self.assertEqual(release_objects(ggi(), base, READINGS, sheet),
                         {"readings": READINGS, "types": {}, "jump": {}, "motion": {}, "skins": {}})

    def test_the_motion_and_the_skins_its_executable_changes_come_after_the_arc_as_given(self):
        base, sheet = committed(ggi(), set(PLACED))
        out = release_objects(ggi(), base, READINGS, sheet, motion={"hz": 50, "kinds": {"5": {"dwell": 40}}},
                              skins={"hides": {"other": []}})
        self.assertEqual(list(out), ["readings", "types", "jump", "motion", "skins"])
        self.assertEqual((out["motion"], out["skins"]), ({"hz": 50, "kinds": {"5": {"dwell": 40}}}, {"hides": {"other": []}}))

    def test_the_file_lays_each_model_entry_and_stretch_of_code_on_a_line_of_its_own_and_reads_back_the_same(self):
        base, sheet = committed(ggi(), set(PLACED))
        g = ggi(types={7: [quad(7, dz=40), quad(9, dz=40)], 28: [ARROW]})
        motion = {"hz": 50, "play": {"clock": {"second": 50}, "wait": {"fire": 21}},
                  "types": {"30": {"breathe": {"full": 5000}}, "32": {"lasts": {"word": 300}}}, "kinds": {"5": {"dwell": 40}}}
        skins = {"hides": {"other": [1, 2]}}
        data = release_json("eu", {"hz": 50}, PROGRAM, {"packs": []}, {},
                            release_objects(g, base, READINGS, sheet, motion=motion, skins=skins), {})
        text = laid_out(data)
        self.assertEqual(json.loads(text), data)
        lines = [line.strip().rstrip(",") for line in text.splitlines()]
        for m in data["objects"]["types"]["7"]:
            self.assertIn(json.dumps(m, separators=(",", ":")), lines)
        self.assertEqual(sum(line.startswith('{"box":') for line in lines), 2)
        for key, value in (("hz", 50), ("play", motion["play"]), ("30", motion["types"]["30"]), ("32", motion["types"]["32"]),
                           ("5", motion["kinds"]["5"]), ("hides", skins["hides"])):
            self.assertIn(f'"{key}": ' + json.dumps(value, separators=(",", ":")), lines)
        for stretch in PROGRAM["code"]:
            self.assertIn(json.dumps(stretch, separators=(",", ":")), lines)
        self.assertNotIn("\0", text)


MOTION = {"hz": 60, "turn": 4096, "play": {"clock": {"tick": 1, "second": 50}, "wait": {"fire": 25}},
          "types": {"30": {"breathe": {"full": 6000, "tick": 50}}, "32": {"turn": 20, "lasts": {"word": 360}},
                    "35": {"turn": -16, "take": {"points": 10, "clock": {"from": 5999, "second": 50}}}},
          "kinds": {"5": {"speed": 25, "dwell": 48}, "7": {"cycle": [[1, 2]]}}}
SKINS = {"textures": 56, "shade": {"A": [1, 0]}, "turn": {"A": 2}, "light": {"A": [[1, 2, 3]]},
         "tint": {"A": [1, 2, 3], "B": [4, 5, 6]}, "hides": {"other": [1]}, "cycles": {"fire": [1, 2]}}
RULES = {"hz": 60, "clock": {"fill": 50}, "hourglass": {"from": 5999, "second": 50, "points": 10}, "perfect": None}
PERFECT = {"word": "Perfect!", "best": [0] * 150, "lesson": 14875}


def changed(table, *changes):
    """A copy of the table with each value set at its dotted path."""
    out = json.loads(json.dumps(table))
    for path, value in changes:
        *keys, last = path.split(".")
        node = out
        for k in keys:
            node = node[k]
        node[last] = value
    return out


class TheTables(unittest.TestCase):
    def test_the_overlay_writes_a_key_whole_where_it_differs_and_a_type_or_a_kind_whole_where_any_value_in_it_does(self):
        theirs = changed(MOTION, ("hz", 50), ("types.32.lasts.word", 300), ("kinds.5.dwell", 40))
        self.assertEqual(motion_overlay(theirs, MOTION),
                         {"hz": 50, "types": {"32": {"turn": 20, "lasts": {"word": 300}}}, "kinds": {"5": {"speed": 25, "dwell": 40}}})
        self.assertEqual(motion_overlay(changed(MOTION, ("play.wait.fire", 21)), MOTION),
                         {"play": {"clock": {"tick": 1, "second": 50}, "wait": {"fire": 21}}})
        self.assertEqual(motion_overlay(changed(MOTION), MOTION), {})

    def test_a_table_lacking_an_entry_of_the_bases_or_keyed_otherwise_stops_the_build_naming_what_is_apart(self):
        theirs = changed(MOTION)
        del theirs["kinds"]["7"]
        with self.assertRaises(SystemExit) as stop:
            motion_overlay(theirs, MOTION)
        self.assertIn("kinds lack 7", str(stop.exception))
        theirs = changed(MOTION, ("glow", {}))
        with self.assertRaises(SystemExit) as stop:
            motion_overlay(theirs, MOTION)
        self.assertIn("glow", str(stop.exception))

    def test_the_skins_overlay_writes_a_key_whole_and_refuses_one_the_artwork_gives(self):
        self.assertEqual(skins_overlay(changed(SKINS, ("hides.other", [1, 2])), SKINS), {"hides": {"other": [1, 2]}})
        self.assertEqual(skins_overlay(changed(SKINS), SKINS), {})
        for path, value in (("textures", 57), ("shade.A", [0, 0]), ("turn.A", 3), ("light.A", [[3, 2, 1]])):
            with self.subTest(key=path):
                with self.assertRaises(SystemExit) as stop:
                    skins_overlay(changed(SKINS, (path, value)), SKINS)
                self.assertIn(path.split(".")[0], str(stop.exception))

    def test_a_worlds_tint_is_left_to_the_artwork_entry_where_that_names_the_world_and_refused_where_it_does_not(self):
        theirs = changed(SKINS, ("tint.A", [3, 2, 1]), ("hides.other", [1, 2]))
        self.assertEqual(skins_overlay(theirs, SKINS, ["A"]), {"hides": {"other": [1, 2]}})
        self.assertEqual(skins_overlay(changed(SKINS, ("tint.A", [3, 2, 1])), SKINS, ["A", "B"]), {})
        with self.assertRaises(SystemExit) as stop:
            skins_overlay(theirs, SKINS, ["B"])
        self.assertIn("tint A", str(stop.exception))
        self.assertNotIn("B", str(stop.exception))

    def test_the_table_and_the_rules_have_to_agree_where_both_readers_read_the_same_instructions_a_null_with_a_null(self):
        hold_to_rules(MOTION, RULES)
        nulls = changed(MOTION, ("types.35.take.points", None), ("types.35.take.clock.second", None))
        hold_to_rules(nulls, changed(RULES, ("hourglass.second", None), ("hourglass.points", None)))
        held = changed(MOTION, ("play.words", {"exit": "Well Done!"}), ("play.next", {"worlds": 10, "slots": 15}))
        hold_to_rules(held, changed(RULES, ("perfect", PERFECT)))
        for table, rules, what in ((changed(MOTION, ("hz", 50)), RULES, "frames a second as 50, where the rules read 60"),
                                   (MOTION, changed(RULES, ("clock.fill", 60)), "the clock's ticks a second"),
                                   (changed(MOTION, ("types.35.take.clock.from", 4999)), RULES, "the hourglass's count"),
                                   (nulls, RULES, "the hourglass's seconds as null"),
                                   (MOTION, changed(RULES, ("hourglass.points", None)), "the hourglass's points as 10"),
                                   (held, changed(RULES, ("perfect", {**PERFECT, "word": "Well Done!"})),
                                    "perfect word, Well Done!, is one play's words letter"),
                                   (held, changed(RULES, ("perfect", {**PERFECT, "best": [0] * 149})),
                                    "149 words, where the motion table's next counts 150"),
                                   (held, changed(RULES, ("perfect", {**PERFECT, "best": [0] * 151})),
                                    "151 words, where the motion table's next counts 150")):
            with self.subTest(what=what):
                with self.assertRaises(SystemExit) as stop:
                    hold_to_rules(table, rules)
                self.assertIn(what, str(stop.exception))


class TheBanks(unittest.TestCase):
    def test_the_bases_bank_stands_at_the_banks_root_and_another_releases_under_its_id(self):
        self.assertEqual(bank_at(BASE), BANK)
        self.assertEqual(BANK, PUBLIC / "sfx" / "HIRO.sfx")
        self.assertEqual(bank_at("jp"), BANKS / "jp" / "HIRO.sfx")

    def test_a_release_whose_bank_is_the_bases_byte_for_byte_names_the_bases_file_and_lays_none(self):
        self.assertEqual(bank_of("eu", b"bank", b"bank"), ("sfx/HIRO.sfx", None))
        self.assertEqual(bank_of("jp", b"other", b"bank"), ("sfx/jp/HIRO.sfx", b"other"))

    def test_the_sound_names_its_bank_first_then_the_spus_rate_and_each_sample_as_a_voice_plays_it_and_the_rest_stands(self):
        motion = {"hz": 60, "sound": {"table": [1, -1], "bank": "sfx/old.sfx", "rate": 1, "samples": [],
                                      "full": 16383}, "types": {}}
        samples = [SimpleNamespace(note=0x1900, heard=2, loop=None), SimpleNamespace(note=0x2400, heard=5, loop=1)]
        named = with_bank(motion, "sfx/jp/HIRO.sfx", samples)
        self.assertEqual(list(named), ["hz", "sound", "types"])
        self.assertEqual(list(named["sound"]), ["bank", "rate", "samples", "table", "full"])
        self.assertEqual(named["sound"]["bank"], "sfx/jp/HIRO.sfx")
        self.assertEqual(named["sound"]["rate"], SPU_RATE)
        self.assertEqual(named["sound"]["samples"], [{"note": 0x1900, "heard": 3 * PER_BLOCK, "loop": None},
                                                     {"note": 0x2400, "heard": 6 * PER_BLOCK, "loop": PER_BLOCK}])
        self.assertEqual((named["sound"]["table"], named["sound"]["full"]), ([1, -1], 16383))
        self.assertEqual(motion["sound"]["bank"], "sfx/old.sfx")

    def test_a_releases_own_bank_is_laid_under_its_id_and_taken_away_where_it_has_none(self):
        with tempfile.TemporaryDirectory() as folder:
            banks = Path(folder)
            with mock.patch.multiple("kula_build", BANKS=banks, BANK=banks / "HIRO.sfx"):
                self.assertEqual(write_bank("jp", b"bank"), banks / "jp" / "HIRO.sfx")
                self.assertEqual((banks / "jp" / "HIRO.sfx").read_bytes(), b"bank")
                self.assertIsNone(write_bank("jp", None))
                self.assertFalse((banks / "jp" / "HIRO.sfx").exists())
                self.assertEqual(write_bank(BASE, b"base"), banks / "HIRO.sfx")

    def test_a_disc_with_no_bank_or_one_out_of_its_shape_stops_the_build(self):
        with self.assertRaises(SystemExit) as stop:
            read_bank(SimpleNamespace(files={}))
        self.assertEqual(str(stop.exception), f"the disc has no {SFX}, the game's one sound bank")
        with self.assertRaises(SystemExit) as stop:
            read_bank(SimpleNamespace(files={SFX: (0, 4)}, read_file=lambda path: bytes(4)))
        self.assertEqual(str(stop.exception), "the bank counts no samples")


RECORD = {"readings": {"jump.skip": None},
          "motion": {"play": {"clock": {"tick": 1, "second": 50}, "wait": {"fire": 21}}, "kinds": {"5": {"speed": 25, "dwell": 40}}},
          "skins": {"hides": {"other": [1, 2]}}}


@contextmanager
def committed_as(objects):
    """A committed jp file holding the objects entry given, or none where None is given, beside a jp map with rows
    pending."""
    with tempfile.TemporaryDirectory() as folder, maps_of(jp=LEFT):
        path = Path(folder) / "jp.json"
        if objects is not None:
            path.write_text(json.dumps({"id": "jp", "objects": objects}))
        with mock.patch.dict("kula_build.RELEASE_FILES", {"jp": path}):
            yield


def held(code=None):
    return held_tables(code or SimpleNamespace(map=None), "jp", {"motion": MOTION, "skins": SKINS}, READINGS, RULES)


class TheKeptTables(unittest.TestCase):
    def test_a_pending_map_keeps_the_committed_readings_and_tables_the_bases_where_they_lack_a_key_or_an_entry(self):
        with committed_as(RECORD):
            tables = held()
        self.assertEqual(tables, Tables({**READINGS, "jump.skip": None},
                                        changed(MOTION, ("play.wait.fire", 21), ("kinds.5.dwell", 40)),
                                        changed(SKINS, ("hides.other", [1, 2]))))
        self.assertEqual((motion_overlay(tables.motion, MOTION), skins_overlay(tables.skins, SKINS)),
                         (RECORD["motion"], RECORD["skins"]))

    def test_a_release_read_through_its_map_keeps_nothing_and_one_with_no_map_takes_the_bases(self):
        with committed_as(RECORD):
            self.assertIsNone(held(SimpleNamespace(map={})))
        with maps_of():
            self.assertEqual(held(), Tables(READINGS, MOTION, SKINS))

    def test_a_pending_map_with_no_committed_file_or_none_carrying_the_tables_stops_the_build(self):
        for objects in (None, {"readings": READINGS, "motion": {}}):
            with self.subTest(objects=objects), committed_as(objects), self.assertRaises(SystemExit) as stop:
                held()
            self.assertIn("no committed jp.json carries its readings and its tables", str(stop.exception))

    def test_a_kept_key_or_entry_the_base_lacks_or_shapes_otherwise_stops_the_build_naming_each(self):
        record = {"glow": {}, "types": {"35": {"turn": -16, "take": {"points": 10, "clock": {"from": 5999}}}, "99": {}},
                  "kinds": {"7": {"cycle": [1]}}}
        with self.assertRaises(SystemExit) as stop:
            kept("jp", "motion", record, MOTION, NESTED)
        self.assertIn("glow, types.35.take.clock, types.99, kinds.7.cycle.0 of its committed motion are not shaped",
                      str(stop.exception))
        self.assertEqual(kept("jp", "readings", {"jump.skip": None, "shadow.sprite": 7}, READINGS),
                         {**READINGS, "jump.skip": None, "shadow.sprite": 7})

    def test_the_kept_motion_is_held_to_the_rules(self):
        with committed_as({**RECORD, "motion": {"hz": 50}}), self.assertRaises(SystemExit) as stop:
            held()
        self.assertIn("frames a second as 50, where the rules read 60", str(stop.exception))


class ReleaseFile:
    """A release's committed file held to what the build writes for its disc."""
    release = None

    @classmethod
    def setUpClass(cls):
        cls.disc = open_release(cls.release)
        cls.text = RELEASE_FILES[cls.release].read_text()
        cls.data = json.loads(cls.text)

    @classmethod
    def tearDownClass(cls):
        cls.disc.close()

    def written(self):
        if self.release == BASE:
            code = code_of(self.disc, BASE)
            return release_json(BASE, rules_of(code, BASE), program(code, BASE), layout_of(self.disc), base_art(tgis_of(self.disc)),
                                base_objects(mesh_readings(readings(code))), {})
        return other_release(self.disc, self.release)[0]

    def test_the_committed_file_is_what_the_build_writes(self):
        self.assertEqual(self.text, laid_out(self.written()))

    def test_the_file_names_its_release_and_holds_its_discs_layout(self):
        entry = RELEASES[self.release]
        self.assertEqual([self.data["id"], *(self.data[k] for k in IDENTITY)], [self.release, *(entry[k] for k in IDENTITY)])
        self.assertEqual(self.data["packs"], packs_json(self.disc))

    def test_the_layout_has_every_pack_of_the_disc_in_order_with_its_place_and_its_room(self):
        layout = self.data["packs"]
        self.assertEqual([p["path"] for p in layout["packs"]], [path for _, path in packs(self.disc)])
        for p in layout["packs"]:
            lba, size = self.disc.files[p["path"]]
            self.assertEqual((p["lba"], p["size"], p["capacity"]),
                             (lba, size, len(sectors_of(lba, size)) * USER), p["path"])
            self.assertEqual(set(p), {"path", "lba", "size", "capacity", "slots"}, p["path"])

    def test_every_slot_of_the_layout_carries_its_name_and_the_length_of_its_record_as_stored_and_recompressed(self):
        for p in self.data["packs"]["packs"]:
            pak = Pak(self.disc.read_file(p["path"]), p["path"])
            self.assertEqual([s["name"] for s in p["slots"]], pak.names(), p["path"])
            self.assertEqual([s["size"] for s in p["slots"]], [len(s) for s in pak.streams()], p["path"])
            self.assertEqual([s["size"] for s in p["slots"]], [e["size"] for e in pak.entries], p["path"])
            self.assertEqual([s["size9"] for s in p["slots"]],
                             [len(zlib.compress(pak.level(i), RECOMPRESS)) for i in range(len(pak))], p["path"])
            for s in p["slots"]:
                self.assertEqual(set(s), {"name", "size", "size9"}, p["path"])

    def test_the_layouts_room_is_the_free_file(self):
        lba, size = self.disc.files[ROOM]
        self.assertEqual(self.data["packs"]["room"], {"path": ROOM, "lba": lba, "size": size})
        self.assertEqual(set(self.data["packs"]), {"room", "packs"})

    def test_every_sheet_the_file_names_stands_at_the_atlass_size_and_nothing_else_lies_beside_it(self):
        sizes = {}

        def size(path):
            if path not in sizes:
                sizes[path] = read_png(path)[:2]
            return sizes[path]

        named = set()
        for world, paths in self.data["art"]["sheets"].items():
            for p in paths:
                named.add(PUBLIC / p)
                self.assertTrue((PUBLIC / p).is_file(), p)
                self.assertEqual(size(PUBLIC / p), size(TEX / f"{world}.png"), p)
        folder = TEX / self.release
        self.assertEqual(set(folder.glob("*.png")) if folder.is_dir() else set(), named)

    def test_the_bank_its_sound_names_is_its_discs_byte_for_byte_and_nothing_else_lies_in_its_folder(self):
        base = json.loads(OBJECTS.read_text())["motion"]["sound"]
        path = PUBLIC / self.data["objects"]["motion"].get("sound", base)["bank"]
        self.assertEqual(path.read_bytes(), self.disc.read_file(SFX))
        folder = BANKS / self.release
        self.assertEqual(set(folder.iterdir()) if folder.is_dir() else set(), {path} - {BANK})


@unittest.skipUnless(os.environ.get(DISC_VARS["us"]), f"needs the disc under ${DISC_VARS['us']}")
class TheBaseFile(ReleaseFile, unittest.TestCase):
    release = "us"

    def test_the_base_has_no_variant_no_sheet_no_tint_and_no_model_of_its_own(self):
        self.assertEqual(self.data["levels"], {})
        self.assertEqual((self.data["art"]["sheets"], self.data["art"]["tint"]), ({}, {}))
        self.assertEqual((self.data["objects"]["types"], self.data["objects"]["jump"]), ({}, {}))
        self.assertEqual((self.data["objects"]["motion"], self.data["objects"]["skins"]), ({}, {}))


@unittest.skipUnless(os.environ.get(DISC_VARS["eu"]), f"needs the PAL disc under ${DISC_VARS['eu']}")
class ThePalFile(ReleaseFile, unittest.TestCase):
    release = "eu"


@unittest.skipUnless(os.environ.get(DISC_VARS["jp"]), f"needs the Japanese disc under ${DISC_VARS['jp']}")
class TheJapaneseFile(ReleaseFile, unittest.TestCase):
    release = "jp"


if __name__ == "__main__":
    unittest.main()
