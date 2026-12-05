"""Unit tests for the sound bank's reader: python3 -m unittest discover -s tools/tests

The banks are laid out here and need nothing. The last three classes hold the
reader to each release's bank under $KULA_DISC, $KULA_DISC_EU and
$KULA_DISC_JP, each skipped without its variable.
"""

import hashlib
import json
import os
import struct
import subprocess
import sys
import tempfile
import unittest
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import DISC_VARS, open_release  # noqa: E402
from kula_sfx import (  # noqa: E402
    BLOCK, END, FILE, FILTERS, PER_BLOCK, RANGES, REPEAT, RUNS, SAMPLES, START, bank, block, decode, pcm, rate,
    shape, vectors, write_wav)

TOOL = Path(__file__).resolve().parents[1] / "kula_sfx.py"
VECTORS = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "adpcm-vectors.json"
# The SHA-256 of the US disc's bank.
US_BANK = "e9f8ac957562133905245f4bc702c8ab2928c15c0167dd96692b2a8aee2c1930"


NOTHING = bytes(BLOCK)
UNHEARD = block(flag=END | REPEAT | START)


def flagged(b, flag):
    return b[:1] + bytes([flag]) + b[2:]


def one_shot(*heard):
    """A one-shot as the disc lays one out: a block of nothing, the blocks heard after it, the last of them flagged
    the end, and a last block flagged 7."""
    return NOTHING + b"".join(heard[:-1]) + flagged(heard[-1], END) + UNHEARD


def loop(*body):
    """A loop as the disc lays one out: a block of nothing and the loop's blocks, the first flagged start and
    repeat, the last end and repeat, and those between repeat beside any flag they carry."""
    return (NOTHING + flagged(body[0], START | REPEAT) + b"".join(flagged(b, b[1] | REPEAT) for b in body[1:-1])
            + flagged(body[-1], END | REPEAT))


def laid(*samples, notes=()):
    """A bank of the samples given, each at the note word `notes` gives it, else 0x1900."""
    notes = list(notes) + [0x1900] * (len(samples) - len(notes))
    head, at = struct.pack("<I", len(samples)), 4 + 8 * len(samples)
    for s, note in zip(samples, notes):
        head += struct.pack("<2I", at, note)
        at += len(s)
    return head + b"".join(samples)


def with_pair(blob, i, at=None, note=None):
    """The bank with sample i's offset or note word changed."""
    was = struct.unpack_from("<2I", blob, 4 + 8 * i)
    out = bytearray(blob)
    struct.pack_into("<2I", out, 4 + 8 * i, was[0] if at is None else at, was[1] if note is None else note)
    return bytes(out)


# A loop whose last block's filter is 0, so its repeat ends on the history its first pass does.
FADING = loop(block(filt=1), block([0] * 27 + [1], shift=6))


class TheHeader(unittest.TestCase):
    def test_the_count_opens_the_bank_and_each_pair_gives_a_samples_first_byte_and_its_note_word(self):
        a, b = one_shot(block()), FADING
        samples = bank(laid(a, b, notes=(0x0d00, 0x2400)))
        self.assertEqual([(s.index, s.at, s.note) for s in samples], [(0, 20, 0x0d00), (1, 20 + len(a), 0x2400)])

    def test_each_sample_runs_to_the_next_ones_offset_and_the_last_to_the_end_of_the_file(self):
        a, b = one_shot(block(), block()), FADING
        samples = bank(laid(a, b))
        self.assertEqual([s.body for s in samples], [a, b])
        self.assertEqual([s.blocks for s in samples], [4, 3])


class TheRate(unittest.TestCase):
    def test_a_note_word_of_0x2400_plays_at_44100_hz_and_every_3072_below_it_an_octave_lower(self):
        self.assertEqual([rate(0x2400), rate(0x1800), rate(0x0c00)], [44100, 22050, 11025])

    def test_a_samples_seconds_are_its_first_pass_through_its_last_block_heard(self):
        samples = bank(laid(one_shot(block(), block()), FADING, notes=(0x1800, 0x2400)))
        self.assertEqual([s.seconds for s in samples], [3 * PER_BLOCK / 22050, 3 * PER_BLOCK / 44100])


class TheDecoder(unittest.TestCase):
    def test_a_block_holds_its_samples_low_nibble_first(self):
        self.assertEqual(decode(block([1, 2, 3, -1], shift=12))[0][:5], [1, 2, 3, -1, 0])

    def test_each_range_shifts_a_nibble_set_twelve_bits_up_that_many_bits_right(self):
        for r, want in enumerate([-20480, -10240, -5120, -2560, -1280, -640, -320, -160, -80, -40, -20, -10, -5]):
            with self.subTest(range=r):
                self.assertEqual(decode(block([-5], shift=r))[0][0], want)
        self.assertEqual(decode(block([7, -8]))[0][:2], [28672, -32768])

    def test_each_filter_feeds_the_last_sample_and_the_one_before_it_back_by_its_pair(self):
        for f, want in enumerate([[0, 0], [60, 56], [115, 154], [98, 95], [122, 172]]):
            with self.subTest(filter=f):
                self.assertEqual(decode(block(filt=f), 64, 0)[0][:2], want)

    def test_each_product_is_shifted_on_its_own_and_floored_with_nothing_added_to_round_it(self):
        self.assertEqual(decode(block(filt=2), 1, -1)[0][0], 1)
        self.assertEqual(decode(block(filt=3), 1, 1)[0][0], 0)
        self.assertEqual(decode(block(filt=1), -1, 0)[0][0], -1)

    def test_a_sum_past_sixteen_bits_is_clamped_and_the_clamped_sample_fed_back(self):
        self.assertEqual(decode(block([7], filt=1), 32767, 0)[0][:2], [32767, 30719])
        self.assertEqual(decode(block([-8], filt=1), -32768, 0)[0][:2], [-32768, -30720])

    def test_the_history_runs_on_from_block_to_block(self):
        before, after = block([0] * 26 + [1, 2], shift=6), block(filt=2)
        self.assertEqual(decode(before)[1], (128, 64))
        self.assertEqual(decode(before + after)[0][PER_BLOCK:PER_BLOCK + 2], [178, 215])
        self.assertEqual(decode(after)[0][:2], [0, 0])


class TheShapes(unittest.TestCase):
    def test_a_one_shot_is_heard_through_its_block_flagged_end_and_not_its_last(self):
        self.assertEqual(shape(one_shot(block(), block()), 0), (2, None))

    def test_a_loop_goes_back_to_block_1_after_its_last(self):
        self.assertEqual(shape(loop(block(), block(), block()), 0), (3, 1))

    def test_a_start_on_a_one_shots_block_1_changes_nothing_it_plays(self):
        self.assertEqual(shape(NOTHING + flagged(block(), START) + flagged(block(), END) + UNHEARD, 0), (2, None))

    def test_a_one_shot_plays_its_blocks_heard_once(self):
        first, repeat = pcm(one_shot(block([1], shift=12), block([2], shift=12)), 2)
        self.assertEqual((len(first), first[PER_BLOCK], first[2 * PER_BLOCK], repeat), (3 * PER_BLOCK, 1, 2, []))

    def test_a_repeat_decodes_block_1_from_the_history_the_last_block_leaves(self):
        first, repeat = pcm(FADING, 2, 1)
        self.assertEqual(first[PER_BLOCK:PER_BLOCK + 4], [0, 0, 0, 0])
        self.assertEqual(first[-1], 64)
        self.assertEqual(repeat[:4], [60, 56, 52, 48])
        self.assertEqual(repeat[PER_BLOCK:], first[2 * PER_BLOCK:])

    def test_the_bank_takes_a_loop_whose_repeat_leaves_the_history_its_first_pass_does(self):
        [s] = bank(laid(FADING))
        self.assertEqual((s.heard, s.loop), (2, 1))


class TheRefusals(unittest.TestCase):
    def stopped(self, blob):
        with self.assertRaises(SystemExit) as caught:
            bank(blob)
        return caught.exception.code

    def test_a_bank_too_short_for_its_count_or_counting_nothing_is_refused(self):
        self.assertEqual(self.stopped(b"\x01\x00\x00"), "the bank is 3 bytes, too few to hold its count")
        self.assertEqual(self.stopped(struct.pack("<I", 0)), "the bank counts no samples")

    def test_a_count_whose_pairs_would_run_past_the_file_is_refused(self):
        self.assertEqual(self.stopped(struct.pack("<I", 3) + bytes(8)),
                         "the bank counts 3 samples, whose pairs would end at 28, past its end at 12")

    def test_a_first_sample_opening_anywhere_but_where_the_pairs_end_is_refused(self):
        blob = laid(one_shot(block()), one_shot(block()))
        self.assertEqual(self.stopped(with_pair(blob, 0, at=36)), "sample 0 opens at 36, not where the pairs end at 20")

    def test_a_sample_opening_out_of_order_or_past_the_end_is_refused(self):
        blob = laid(*[one_shot(block())] * 3)
        self.assertEqual(self.stopped(with_pair(blob, 2, at=76)), "sample 2 opens at 76, not after sample 1 at 76")
        self.assertEqual(self.stopped(with_pair(blob, 2, at=172)), "sample 2 opens at 172, past the bank's end at 172")

    def test_a_sample_that_is_not_a_whole_number_of_blocks_is_refused(self):
        self.assertEqual(self.stopped(laid(one_shot(block()) + b"\0")),
                         "sample 0 is 49 bytes, not a whole number of 16-byte blocks")

    def test_a_note_word_with_bit_15_set_is_refused(self):
        self.assertEqual(self.stopped(laid(one_shot(block()), notes=(0x8000,))),
                         "sample 0's note word is 0x8000, where the loader plays a word under 0x8000 against 0x2400")

    def test_a_first_block_that_is_not_nothing_is_refused(self):
        self.assertEqual(self.stopped(laid(block([1], shift=12) + flagged(block(), END) + UNHEARD)),
                         "sample 0's block 0 is not sixteen bytes of nothing")

    def test_a_filter_the_spu_lacks_and_a_range_past_12_are_refused(self):
        self.assertEqual(self.stopped(laid(one_shot(block(filt=5), block()))),
                         "sample 0's block 1 names filter 5, past the SPU's last, 4")
        self.assertEqual(self.stopped(laid(one_shot(block(shift=13), block()))),
                         "sample 0's block 1 names range 13, past 12")

    def test_a_flag_past_its_three_bits_is_refused(self):
        self.assertEqual(self.stopped(laid(one_shot(flagged(block(), 8), block()))),
                         "sample 0's block 1 is flagged 8, past the three bits a flag holds")

    def test_a_last_block_that_ends_neither_shape_is_refused_whatever_the_blocks_before_it_are_flagged(self):
        self.assertEqual(self.stopped(laid(NOTHING + flagged(block(), END) + block())),
                         "sample 0's block 2 is the last and flagged 0, which ends neither a one-shot, 7, nor a loop, 3")

    def test_a_one_shot_whose_last_block_heard_is_not_flagged_end_alone_is_refused(self):
        self.assertEqual(self.stopped(laid(NOTHING + block() + flagged(block(), END | REPEAT) + UNHEARD)),
                         "sample 0's block 2 is flagged 3 where a one-shot's last block heard is flagged 1")

    def test_an_end_before_a_one_shots_end_is_refused(self):
        self.assertEqual(self.stopped(laid(one_shot(flagged(block(), END), block()))),
                         "sample 0's block 1 is flagged 1, an end before the one-shot's")

    def test_a_loop_whose_block_1_is_not_flagged_start_and_repeat_is_refused(self):
        self.assertEqual(self.stopped(laid(NOTHING + flagged(block(), REPEAT) + flagged(block(), END | REPEAT))),
                         "sample 0's block 1 is flagged 2 where a loop's first block is flagged 6")
        self.assertEqual(self.stopped(laid(NOTHING + flagged(block(), END | REPEAT))),
                         "sample 0's block 1 is flagged 3 where a loop's first block is flagged 6")

    def test_an_end_inside_a_loop_is_refused(self):
        self.assertEqual(self.stopped(laid(loop(block(), flagged(block(), END | REPEAT), block()))),
                         "sample 0's block 2 is flagged 3, an end before the loop's")

    def test_a_start_past_a_loops_block_1_is_refused(self):
        self.assertEqual(self.stopped(laid(loop(block(), flagged(block(), START | REPEAT), block()))),
                         "sample 0's block 2 is flagged 6, a start past the loop's at block 1")

    def test_a_loop_whose_repeat_leaves_another_history_than_its_first_pass_is_refused(self):
        self.assertEqual(self.stopped(laid(loop(block(filt=1), block([7], filt=1)))),
                         "sample 0's repeat leaves block 2 on another history than its first pass, so a later repeat "
                         "would decode otherwise")

    def test_a_loop_whose_repeat_leaves_one_word_of_its_first_passes_history_otherwise_is_refused(self):
        for word, body, same in (
                ("the last sample", loop(block(filt=3), block([0] * 26 + [-8, 7], filt=2)), (False, True)),
                ("the one before it", loop(block(filt=1), block([0] * 27 + [-8], filt=1)), (True, False))):
            with self.subTest(word=word):
                left = decode(body)[1]
                again = decode(body[BLOCK:], *left)[1]
                self.assertEqual(tuple(a == b for a, b in zip(again, left)), same)
                self.assertEqual(self.stopped(laid(body)),
                                 "sample 0's repeat leaves block 2 on another history than its first pass, so a "
                                 "later repeat would decode otherwise")

    def test_the_first_sample_and_the_first_block_that_do_not_hold_are_named(self):
        bad = one_shot(block(filt=5), block(shift=13))
        self.assertEqual(self.stopped(laid(one_shot(block()), bad, bad)),
                         "sample 1's block 1 names filter 5, past the SPU's last, 4")


class TheWav(unittest.TestCase):
    def test_a_loop_is_written_as_its_first_pass_then_one_repeat_at_its_notes_rate(self):
        [s] = bank(laid(FADING, notes=(0x1800,)))
        first, repeat = pcm(s.body, s.heard, s.loop)
        with tempfile.TemporaryDirectory() as scratch:
            path = Path(scratch) / "00.wav"
            write_wav(path, s)
            with wave.open(str(path)) as w:
                self.assertEqual((w.getnchannels(), w.getsampwidth(), w.getframerate()), (1, 2, 22050))
                frames = w.readframes(w.getnframes())
        self.assertEqual(list(struct.unpack(f"<{len(frames) // 2}h", frames)), first + repeat)
        self.assertEqual(len(first + repeat), 5 * PER_BLOCK)


class TheVectors(unittest.TestCase):
    def test_the_committed_vectors_are_what_the_tool_writes(self):
        self.assertEqual(VECTORS.read_text(), vectors())

    def test_they_run_every_range_and_every_filter_and_reach_both_ends_of_the_clamp(self):
        shown = json.loads(vectors())
        names = [run["name"] for run in shown["runs"]]
        for r in range(RANGES + 1):
            self.assertIn(f"range {r}", names)
        for f in range(len(FILTERS)):
            self.assertIn(f"filter {f}", names)
        heard = [s for run in shown["runs"] for s in run["pcm"]]
        self.assertEqual((max(heard), min(heard)), (32767, -32768))

    def test_a_run_of_several_blocks_decodes_each_from_the_history_the_one_before_it_leaves(self):
        across = next(data for _, data, _ in RUNS if len(data) > BLOCK)
        apart = [s for k in range(0, len(across), BLOCK) for s in decode(across[k:k + BLOCK])[0]]
        self.assertNotEqual(decode(across)[0], apart)

    def test_their_samples_hold_their_shapes_and_the_loops_repeat_decodes_block_1_otherwise(self):
        samples = bank(laid(*(body for _, body in SAMPLES)))
        self.assertEqual([(s.heard, s.loop) for s in samples], [(2, None), (3, 1)])
        first, repeat = pcm(samples[1].body, 3, 1)
        self.assertNotEqual(repeat[:PER_BLOCK], first[PER_BLOCK:2 * PER_BLOCK])
        self.assertEqual(repeat[-2:], first[-2:])

    def test_they_are_integers_alone(self):
        def numbers(value):
            if isinstance(value, dict):
                return all(numbers(v) for k, v in value.items() if k != "name")
            if isinstance(value, list):
                return all(numbers(v) for v in value)
            return value is None or type(value) is int
        self.assertTrue(numbers(json.loads(vectors())))


class TheTool(unittest.TestCase):
    def run_tool(self, *args):
        env = {k: v for k, v in os.environ.items() if k not in DISC_VARS.values()}
        return subprocess.run([sys.executable, TOOL, *map(str, args)], capture_output=True, text=True, env=env)

    def test_vectors_writes_the_vectors_where_it_is_told_and_reads_no_disc(self):
        with tempfile.TemporaryDirectory() as scratch:
            path = Path(scratch) / "vectors.json"
            done = self.run_tool("--vectors", path)
            self.assertEqual(done.returncode, 0, done.stderr)
            self.assertEqual(path.read_text(), vectors())

    def test_a_wav_directory_that_does_not_stand_is_refused_in_a_sentence_before_the_disc_is_asked_for(self):
        with tempfile.TemporaryDirectory() as scratch:
            scratch = Path(scratch)
            (scratch / "notes.txt").write_text("")
            for where in (scratch / "missing", scratch / "notes.txt"):
                with self.subTest(where.name):
                    done = self.run_tool("--wav", where)
                    self.assertEqual(done.returncode, 1, done.stderr)
                    self.assertEqual(done.stdout, "")
                    self.assertEqual(done.stderr.splitlines(), [f"no directory at {where}; say another --wav"])

    @unittest.skipIf(os.name != "posix" or os.geteuid() == 0, "a permission bit stops neither Windows nor root")
    def test_a_wav_directory_the_process_cannot_write_into_is_refused_in_a_sentence(self):
        with tempfile.TemporaryDirectory() as scratch:
            shut = Path(scratch) / "shut"
            shut.mkdir()
            shut.chmod(0o500)
            try:
                done = self.run_tool("--wav", shut)
            finally:
                shut.chmod(0o700)
        self.assertEqual(done.returncode, 1, done.stderr)
        self.assertEqual(done.stderr.splitlines(), [f"{shut} cannot be written: Permission denied"])


class Held:
    """A release's bank as its disc holds it."""
    release = None

    @classmethod
    def setUpClass(cls):
        with open_release(cls.release) as disc:
            cls.blob = disc.read_file(FILE)

    def loops(self, samples):
        return [s.index for s in samples if s.loop is not None]


@unittest.skipUnless(os.environ.get(DISC_VARS["us"]), f"needs the disc under ${DISC_VARS['us']}")
class TheBank(Held, unittest.TestCase):
    release = "us"

    def test_it_holds_33_samples_six_of_them_loops_every_block_in_its_shape(self):
        samples = bank(self.blob)
        self.assertEqual((len(samples), self.loops(samples)), (33, [11, 12, 22, 23, 27, 28]))

    def test_it_is_the_bank_its_digest_names(self):
        self.assertEqual(hashlib.sha256(self.blob).hexdigest(), US_BANK)


@unittest.skipUnless(os.environ.get(DISC_VARS["eu"]), f"needs the PAL disc under ${DISC_VARS['eu']}")
class ThePalBank(Held, unittest.TestCase):
    release = "eu"

    def test_it_is_the_us_bank_byte_for_byte(self):
        self.assertEqual(hashlib.sha256(self.blob).hexdigest(), US_BANK)

    def test_it_holds_33_samples_six_of_them_loops_every_block_in_its_shape(self):
        samples = bank(self.blob)
        self.assertEqual((len(samples), self.loops(samples)), (33, [11, 12, 22, 23, 27, 28]))


@unittest.skipUnless(os.environ.get(DISC_VARS["jp"]), f"needs the Japanese disc under ${DISC_VARS['jp']}")
class TheJapaneseBank(Held, unittest.TestCase):
    release = "jp"

    def test_it_holds_37_samples_five_of_them_loops_every_block_in_its_shape(self):
        samples = bank(self.blob)
        self.assertEqual((len(samples), self.loops(samples)), (37, [11, 12, 22, 23, 27]))

    def test_its_sample_28_is_a_one_shot_where_the_us_28_loops(self):
        s = bank(self.blob)[28]
        self.assertEqual((s.loop, s.heard), (None, s.blocks - 2))


if __name__ == "__main__":
    unittest.main()
