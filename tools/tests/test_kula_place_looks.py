"""The looks and the end a patch gives the levels it places: over a small image whose executable is made up, through
the tool's command line, and over each disc's own executable where the disc is there."""
import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
import zlib
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import DISC_VARS, RELEASE_FILES, RELEASES, THEMES, Disc  # noqa: E402
from kula_looks import OWN, looks_of, place_after, place_of  # noqa: E402
from kula_patch import main  # noqa: E402
from kula_place import (CHANGED, EXE_AT, EXE_SECTORS, SYNTHETIC_FINALS, SYNTHETIC_PACK, Patched, place_all, plan_all, stream_of,  # noqa: E402
                        synthetic, synthetic_image, synthetic_program, verify_all)
from kula_sector import SECTOR_RAW, SUBHEADER_OFF, USER, USER_OFF, check  # noqa: E402

EXE, PROGRAM = synthetic_program()
IMAGE = synthetic_image(EXE)
UNDER = PROGRAM["code"][0]["at"]
CHANGED_IMAGE = synthetic_image(EXE[:UNDER] + bytes([EXE[UNDER] ^ 1]) + EXE[UNDER + 1:])
BOOT = RELEASES["us"]["exe"]
FIRST = (SYNTHETIC_PACK, 0, stream_of(synthetic(3)), "First")
SECOND = (SYNTHETIC_PACK, 1, stream_of(synthetic(4)), "Second")
FINAL = (SYNTHETIC_FINALS, 1, stream_of(synthetic(5)), "Final")
SECOND_AT, FINAL_AT = ((pack_path, slot) for pack_path, slot, _, _ in (SECOND, FINAL))


def worlds_of(looks):
    """The places whose world is not the disc's own, by name."""
    return {place: THEMES[world] for place, world in enumerate(looks.worlds) if world != OWN.worlds[place]}


class Shown(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.scratch = Path(scratch.name)
        self.src = self.scratch / "image.bin"
        self.src.write_bytes(IMAGE)

    def planned(self, items, looks=None, ending=None, src=None, image=None, writes=()):
        """The plan over the image, its sectors overlaid where some are given, once it is proven to read back."""
        src = src or self.src
        if image is not None:
            src.write_bytes(image)
        with Patched(src, writes) as disc:
            planned = plan_all(disc, items, looks, ending, PROGRAM)
        with Patched(src, [*writes, *planned.writes]) as after:
            verify_all(after, items, planned)
            read = after.read_file(BOOT) if BOOT in after.files else None
        return planned, read

    def test_a_level_shows_the_world_named_for_it_and_every_other_place_its_own(self):
        planned, exe = self.planned([FIRST, SECOND, FINAL], {SECOND_AT: "HELL", FINAL_AT: "MARS"})
        self.assertEqual(looks_of(exe, PROGRAM), planned.looks)
        self.assertEqual((worlds_of(planned.looks), planned.looks.ending),
                         ({place_of(*SECOND_AT): "HELL", place_of(*FINAL_AT): "MARS"}, None))
        for stretch in PROGRAM["code"]:
            held = exe[stretch["at"]:stretch["at"] + 4 * len(stretch["words"])]
            self.assertEqual(held, b"".join(w.to_bytes(4, "little") for w in stretch["words"]))

    def test_the_game_ends_after_the_levels_counted(self):
        planned, exe = self.planned([FIRST, SECOND], ending=2)
        self.assertEqual(looks_of(exe, PROGRAM).ending, place_after(2))
        self.assertEqual(worlds_of(planned.looks), {})

    def test_the_executable_is_written_only_where_a_look_or_the_end_differs_from_what_it_has(self):
        for looks, ending in ((None, None), (None, 0), ({SECOND_AT: "HIRO", FINAL_AT: "HIRO"}, None)):
            with self.subTest((looks, ending)):
                planned, exe = self.planned([FIRST, SECOND, FINAL], looks, ending)
                self.assertEqual((planned.program, exe, planned.looks), (None, EXE, OWN))
                self.assertFalse({lba for lba, _ in planned.writes} & {*range(EXE_AT, EXE_AT + EXE_SECTORS)})

    def test_its_sectors_are_built_whole_under_the_subheaders_they_have(self):
        planned, exe = self.planned([SECOND], {SECOND_AT: "HELL"})
        written = {lba: raw for lba, raw in planned.writes if lba >= EXE_AT}
        self.assertEqual([*written], [*range(EXE_AT, EXE_AT + EXE_SECTORS)])
        for lba, raw in written.items():
            had = IMAGE[lba * SECTOR_RAW:(lba + 1) * SECTOR_RAW]
            self.assertTrue(check(raw))
            self.assertEqual(raw[SUBHEADER_OFF:USER_OFF], had[SUBHEADER_OFF:USER_OFF])
            self.assertEqual(raw[USER_OFF:USER_OFF + USER], exe[(lba - EXE_AT) * USER:(lba - EXE_AT + 1) * USER])

    def test_an_image_patched_before_keeps_the_looks_and_the_end_a_patch_does_not_name(self):
        before, _ = self.planned([FIRST, SECOND], {SECOND_AT: "HELL"}, 2)
        final = {place_of(*FINAL_AT): "MARS"}
        kept = {place_of(*SECOND_AT): "HELL"}
        for items, looks, ending, worlds, end in (
                ([FINAL], {FINAL_AT: "MARS"}, None, {**kept, **final}, place_after(2)),
                ([FINAL], {FINAL_AT: "MARS"}, 0, {**kept, **final}, None),
                ([FIRST], None, 1, kept, place_after(1)),
                ([SECOND], None, None, {}, place_after(2))):
            with self.subTest((looks, ending)):
                planned, _ = self.planned(items, looks, ending, writes=before.writes)
                self.assertEqual((worlds_of(planned.looks), planned.looks.ending), (worlds, end))
        again, _ = self.planned([FIRST, SECOND], {SECOND_AT: "HELL"}, 2, writes=before.writes)
        self.assertEqual((again.looks, again.program), (before.looks, None))

    def test_a_program_that_is_not_the_discs_is_left_alone_and_said_where_a_look_or_the_end_was_asked_for(self):
        other = self.scratch / "other.bin"
        for image in (CHANGED_IMAGE, synthetic_image()):
            for looks, ending, warned in ((None, None, False), (None, 0, False), ({SECOND_AT: "HIRO"}, None, False),
                                          ({SECOND_AT: "HELL"}, None, True), (None, 1, True)):
                with self.subTest((len(image), looks, ending)):
                    planned, _ = self.planned([FIRST, SECOND], looks, ending, other, image)
                    self.assertEqual((planned.looks, planned.program, CHANGED in planned.warnings), (None, None, warned))
                    self.assertFalse([lba for lba, _ in planned.writes if lba >= EXE_AT])

    def test_the_verifier_refuses_a_program_that_is_not_the_plans(self):
        items = [SECOND]
        planned, _ = self.planned(items, {SECOND_AT: "HELL"})
        with Patched(self.src, [w for w in planned.writes if w[0] != EXE_AT]) as after, self.assertRaises(ValueError) as e:
            verify_all(after, items, planned)
        self.assertEqual(str(e.exception), f"{BOOT} does not read back as planned")

    def test_a_patched_copy_carries_them(self):
        out = self.scratch / "patched.bin"
        planned = place_all(self.src, [SECOND], out, looks={SECOND_AT: "HELL"}, ending=None, program=PROGRAM)
        with Disc(out) as disc:
            self.assertEqual(looks_of(disc.read_file(BOOT), PROGRAM), planned.looks)


class Tool(unittest.TestCase):
    """The command line, over an image whose release file is this image's own."""

    def ran(self, levels, *more, image=IMAGE):
        """What the tool prints for (project or file, slot) pairs, what it says on the side, and the looks of the
        image it writes."""
        with tempfile.TemporaryDirectory() as scratch:
            scratch = Path(scratch)
            (scratch / "image.bin").write_bytes(image)
            release = scratch / "us.json"
            release.write_text(json.dumps({"program": PROGRAM}))
            argv = ["kula_patch.py", "--out", str(scratch / "out"), "--disc", str(scratch / "image.bin"), "--image", *more]
            for n, (level, slot) in enumerate(levels):
                path = scratch / f"{n}{'.kwl' if isinstance(level, bytes) else '.kula.json'}"
                path.write_bytes(level if isinstance(level, bytes) else json.dumps(level).encode())
                argv += ["--level", str(path), "--into", f"{SYNTHETIC_PACK}#{slot}"]
            out, err = io.StringIO(), io.StringIO()
            with mock.patch.object(sys, "argv", argv), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err), \
                    mock.patch.dict("kula_place.RELEASE_FILES", {"us": release}):
                main()
            with Disc(scratch / "out.bin") as disc:
                looks = looks_of(disc.read_file(BOOT), PROGRAM)
        return out.getvalue().splitlines(), err.getvalue(), looks

    def of(self, world, title="Spiral", n=6):
        return {**synthetic(n, title), "world": world}

    def test_each_level_keeps_its_own_world_and_the_game_ends_after_a_run_where_one_does(self):
        for looks, more, end in ((("HELL", "HIRO"), (), 2), (("HIRO", "HIRO"), (), None), (("HELL", "HIRO"), ("--no-ending",), None),
                                 (("HIRO", "HIRO"), ("--ending",), 2)):
            with self.subTest((looks, more)):
                printed, _, held = self.ran([(self.of(world), slot) for slot, world in enumerate(looks)], *more)
                self.assertEqual(worlds_of(held), {slot: world for slot, world in enumerate(looks) if world != "HIRO"})
                self.assertEqual(held.ending, end and place_after(end))
                self.assertEqual("the game ends after LEVEL 2" in printed, end == 2)
                self.assertEqual([line.endswith(f", in {world}'s artwork") for line, world in zip(printed, looks)],
                                 [world != "HIRO" for world in looks])

    def test_levels_with_a_gap_end_no_game_and_one_asked_for_is_refused(self):
        _, _, held = self.ran([(self.of("HELL"), 1)])
        self.assertEqual((worlds_of(held), held.ending), ({1: "HELL"}, None))
        with self.assertRaises(SystemExit) as stop:
            self.ran([(self.of("HELL"), 1)], "--ending")
        self.assertEqual(stop.exception.code, "--ending wants the levels to fill LEVEL 1 onwards with none left out")

    def test_a_level_file_is_of_its_slots_world_unless_one_is_named(self):
        level = zlib.decompress(stream_of(synthetic(6)))
        for more, worlds in (((), {}), (("--world", "MARS"), {1: "MARS"})):
            with self.subTest(more):
                _, _, held = self.ran([(level, 1)], *more)
                self.assertEqual(worlds_of(held), worlds)

    def test_a_program_that_is_not_the_discs_is_warned_of_and_neither_look_nor_end_is_said(self):
        printed, said, held = self.ran([(self.of("HELL"), 0)], image=CHANGED_IMAGE)
        self.assertIsNone(held)
        self.assertIn(f"warning: {CHANGED}", said.splitlines())
        self.assertFalse([line for line in printed if "artwork" in line or "ends" in line])


class OnTheDisc:
    """The same over a release's own executable, with the entry its file ships."""
    release = None

    def test_the_discs_own_executable_takes_the_looks_and_the_end(self):
        image, path = os.environ[DISC_VARS[self.release]], RELEASES[self.release]["exe"]
        entry = json.loads(RELEASE_FILES[self.release].read_text())["program"]
        items = [FIRST, SECOND, ("/MARS/MARSFI.PAK", 0, stream_of(synthetic(5)), "Final")]
        looks = {(pack_path, slot): world for (pack_path, slot, _, _), world in zip(items, ("HELL", "HIRO", "INCA"))}
        with Disc(image) as disc:
            planned = plan_all(disc, items, looks, 2)
            before = disc.read_file(path)
            exe = {*range(disc.files[path][0], disc.files[path][0] + len(before) // USER)}
        self.assertEqual(planned.warnings, [])
        with Patched(image, planned.writes) as after:
            verify_all(after, items, planned)
            held = after.read_file(path)
        self.assertEqual(looks_of(before, entry), OWN)
        self.assertEqual(looks_of(held, entry), planned.looks)
        self.assertEqual((worlds_of(planned.looks), planned.looks.ending),
                         ({place_of("/HIRO/HIRO.PAK", 0): "HELL", place_of("/MARS/MARSFI.PAK", 0): "INCA"}, place_after(2)))
        patched = {*range(entry["table"], entry["table"] + 228)}
        for stretch in entry["code"]:
            patched |= {*range(stretch["at"], stretch["at"] + 4 * len(stretch["words"]))}
        self.assertLessEqual({i for i, (a, b) in enumerate(zip(before, held)) if a != b}, patched)
        self.assertLess(len(exe & {lba for lba, _ in planned.writes}), 12)


@unittest.skipUnless(os.environ.get(DISC_VARS["us"]), f"needs the disc under ${DISC_VARS['us']}")
class OnTheUsDisc(OnTheDisc, unittest.TestCase):
    release = "us"


@unittest.skipUnless(os.environ.get(DISC_VARS["eu"]), f"needs the PAL disc under ${DISC_VARS['eu']}")
class OnThePalDisc(OnTheDisc, unittest.TestCase):
    release = "eu"


@unittest.skipUnless(os.environ.get(DISC_VARS["jp"]), f"needs the Japanese disc under ${DISC_VARS['jp']}")
class OnTheJapaneseDisc(OnTheDisc, unittest.TestCase):
    release = "jp"


if __name__ == "__main__":
    unittest.main()
