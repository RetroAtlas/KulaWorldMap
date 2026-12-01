#!/usr/bin/env python3
"""The sound bank, /HIRO/HIRO.SFX, as the game loads it and the SPU plays it.

A u32 count, then a pair of u32 for each sample, the offset of its first byte
in the file and its note word, then the samples end to end, each running to
the next one's offset and the last to the end of the file. A sample is SPU
ADPCM: blocks of sixteen bytes, a header byte whose low nibble is the range
and whose high nibble is the filter, a flag byte, and 28 four-bit samples,
the low nibble first, decoded as the SPU decodes them, each block from the
history the one before it leaves.

A sample opens on a block of nothing and takes one of two shapes. A one-shot
ends on a block flagged end alone, after which the SPU drops the voice's
envelope to nothing, and a last block flagged 7 that the voice never reaches.
A loop's block 1 is flagged loop start and repeat and its last block end and
repeat, so the voice goes back to block 1 and plays on with the decoder's
history carried, and a repeat decodes block 1 from what the last block left.

The note word is the note a sample plays at against the sample note of
0x2400 the loader at 0x8004da5c gives every sample. Its high byte is the
semitone and no word of the banks has a low byte, so a sample's rate by equal
temperament is 44100 * 2 ** ((note - 0x2400) / 3072) Hz, which the listing and
the WAVs go by. The US and the Japanese discs' voices play within a few hertz
of it and the PAL disc's voice up to 0.9% under it.

    python3 tools/kula_sfx.py                         # every sample of the US disc's bank
    python3 tools/kula_sfx.py --release jp --check    # the Japanese disc's bank held to its shapes
    python3 tools/kula_sfx.py --wav out/sfx           # every sample as a WAV, into a directory that stands
    python3 tools/kula_sfx.py --vectors tests/fixtures/adpcm-vectors.json   # the decoder's vectors, no disc
"""
import argparse
import errno
import json
import os
import stat
import struct
import sys
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_disc import BASE, RELEASES, open_release

FILE = "/HIRO/HIRO.SFX"
BLOCK = 16                      # bytes a block
PER_BLOCK = 28                  # four-bit samples a block holds
FILTERS = ((0, 0), (60, 0), (115, -52), (98, -55), (122, -60))
RANGES = 12                     # the widest range a block may name
END, REPEAT, START = 1, 2, 4    # a block's flags
SAMPLE_NOTE = 0x2400            # the note the loader plays every sample against
OCTAVE = 3072                   # a note word's steps to an octave
RATE = 44100                    # a voice's rate at its sample note
NOTES = 0x8000                  # every note word lies below; the loader reads bit 15 as a switch


class Sample:
    """A sample of the bank: its place among the samples, the offset of its first byte in the file, its note word
    and its bytes, the last block a voice plays it through and, for a loop, the block the voice goes back to after
    that one, None for a one-shot."""
    __slots__ = ("index", "at", "note", "body", "heard", "loop")

    def __init__(self, index, at, note, body, heard, loop):
        self.index, self.at, self.note, self.body, self.heard, self.loop = index, at, note, body, heard, loop

    @property
    def blocks(self):
        return len(self.body) // BLOCK

    @property
    def seconds(self):
        """How long its first pass plays, through its last heard block, at its note's rate."""
        return (self.heard + 1) * PER_BLOCK / rate(self.note)


def rate(note):
    """The rate in Hz a note word with no low byte plays a sample at, by equal temperament."""
    return RATE * 2 ** ((note - SAMPLE_NOTE) / OCTAVE)


def decode(data, old=0, older=0):
    """The 16-bit samples of whole blocks as the SPU decodes them from the history given, the last sample and the
    one before it, and the history they leave in the same order; every block's filter must be one of the five."""
    out = []
    for at in range(0, len(data), BLOCK):
        shift, (f0, f1) = data[at] & 15, FILTERS[data[at] >> 4]
        for byte in data[at + 2:at + BLOCK]:
            for t in (byte & 15, byte >> 4):
                s = (((t ^ 8) - 8) << 12 >> shift) + (old * f0 >> 6) + (older * f1 >> 6)
                older, old = old, max(-32768, min(32767, s))
                out.append(old)
    return out, (old, older)


def pcm(body, heard, loop=None):
    """A sample as a voice plays it: its blocks through the last heard, from a history of nothing, and for a loop
    one repeat, its blocks from `loop` through the last heard again from the history the first pass leaves, which
    a one-shot has none of."""
    first, left = decode(body[:(heard + 1) * BLOCK])
    if loop is None:
        return first, []
    return first, decode(body[loop * BLOCK:(heard + 1) * BLOCK], *left)[0]


def shape(body, index):
    """The last block a voice plays a sample of whole blocks through and, for a loop, the block it goes back to
    after that one, None for a one-shot; or the tool's exit naming the sample and the first block that does not
    hold: the first block is nothing, every filter is one of the five and every range 12 at most, a flag holds the
    three bits alone, the end flag stands where the shape puts it and nowhere else, and a loop's start at block 1
    alone."""
    flags = body[1::BLOCK]
    last = len(flags) - 1
    loops, ends = flags[last] == END | REPEAT, flags[last] == END | REPEAT | START
    name = "loop" if loops else "one-shot"

    def stop(k, what):
        sys.exit(f"sample {index}'s block {k} {what}")

    for k, flag in enumerate(flags):
        header = body[k * BLOCK]
        if k == 0 and body[:BLOCK] != bytes(BLOCK):
            stop(k, "is not sixteen bytes of nothing")
        if header >> 4 >= len(FILTERS):
            stop(k, f"names filter {header >> 4}, past the SPU's last, {len(FILTERS) - 1}")
        if header & 15 > RANGES:
            stop(k, f"names range {header & 15}, past {RANGES}")
        if flag > END | REPEAT | START:
            stop(k, f"is flagged {flag}, past the three bits a flag holds")
        if loops and k == 1:
            if flag != START | REPEAT:
                stop(k, f"is flagged {flag} where a loop's first block is flagged {START | REPEAT}")
        elif k == last:
            if not (loops or ends):
                stop(k, f"is the last and flagged {flag}, which ends neither a one-shot, {END | REPEAT | START}, "
                        f"nor a loop, {END | REPEAT}")
        elif loops or ends:
            if ends and k == last - 1:
                if flag != END:
                    stop(k, f"is flagged {flag} where a one-shot's last block heard is flagged {END}")
            elif flag & END:
                stop(k, f"is flagged {flag}, an end before the {name}'s")
            elif loops and flag & START:
                stop(k, f"is flagged {flag}, a start past the loop's at block 1")
    return (last, 1) if loops else (last - 1, None)


def bank(blob):
    """Every sample of the bank with its shape, or the tool's exit naming the first sample, and where it is a block
    the block, that does not hold: the pairs end where the first sample opens, every sample opens after the one
    before it and inside the file, is a whole number of blocks with a note word under 0x8000 and holds its shape,
    and a loop's repeat leaves its last block on the history its first pass does."""
    if len(blob) < 4:
        sys.exit(f"the bank is {len(blob)} bytes, too few to hold its count")
    count = struct.unpack_from("<I", blob)[0]
    head = 4 + 8 * count
    if not count:
        sys.exit("the bank counts no samples")
    if head > len(blob):
        sys.exit(f"the bank counts {count:,} samples, whose pairs would end at {head:,}, past its end at {len(blob):,}")
    pairs = [struct.unpack_from("<2I", blob, 4 + 8 * i) for i in range(count)]
    for i, (at, _) in enumerate(pairs):
        if i == 0 and at != head:
            sys.exit(f"sample 0 opens at {at:,}, not where the pairs end at {head:,}")
        if i and at <= pairs[i - 1][0]:
            sys.exit(f"sample {i} opens at {at:,}, not after sample {i - 1} at {pairs[i - 1][0]:,}")
        if at >= len(blob):
            sys.exit(f"sample {i} opens at {at:,}, past the bank's end at {len(blob):,}")
    out = []
    for i, ((at, note), end) in enumerate(zip(pairs, [at for at, _ in pairs[1:]] + [len(blob)])):
        if (end - at) % BLOCK:
            sys.exit(f"sample {i} is {end - at:,} bytes, not a whole number of {BLOCK}-byte blocks")
        if note >= NOTES:
            sys.exit(f"sample {i}'s note word is {note:#x}, where the loader plays a word under {NOTES:#x} against "
                     f"{SAMPLE_NOTE:#x}")
        body = blob[at:end]
        heard, loop = shape(body, i)
        if loop is not None:
            first, left = decode(body[:(heard + 1) * BLOCK])
            if decode(body[loop * BLOCK:(heard + 1) * BLOCK], *left)[1] != left:
                sys.exit(f"sample {i}'s repeat leaves block {heard} on another history than its first pass, so a "
                         f"later repeat would decode otherwise")
        out.append(Sample(i, at, note, body, heard, loop))
    return out


def directory_at(arg, flag):
    """The directory an output is written into, or the tool's exit in one sentence where no directory stands there
    or the process cannot write into it."""
    path = Path(arg)
    try:
        if not stat.S_ISDIR(os.stat(path).st_mode):
            sys.exit(f"no directory at {path}; say another {flag}")
    except (FileNotFoundError, NotADirectoryError):
        sys.exit(f"no directory at {path}; say another {flag}")
    except OSError as e:
        sys.exit(f"{path} cannot be written: {e.strerror}")
    if not os.access(path, os.W_OK | os.X_OK):
        sys.exit(f"{path} cannot be written: {os.strerror(errno.EACCES)}")
    return path


def write_wav(path, sample):
    """The sample as a 16-bit mono WAV at its note's rate, a loop's first pass followed by one repeat."""
    first, repeat = pcm(sample.body, sample.heard, sample.loop)
    try:
        with wave.open(str(path), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(round(rate(sample.note)))
            w.writeframes(struct.pack(f"<{len(first) + len(repeat)}h", *first, *repeat))
    except OSError as e:
        sys.exit(f"{path} cannot be written: {e.strerror}")


def line(s):
    held = (f"loop of blocks {s.loop} to {s.heard}" if s.loop is not None
            else f"one-shot heard through block {s.heard}")
    return f"{s.index:3}  at {s.at:7,}  {s.blocks:5} blocks  note {s.note:#06x}  {held:<34} {s.seconds:6.3f} s"


# The decoder's vectors, synthetic blocks written as integers for the viewer's port to be held to.

def block(nibbles=(), shift=0, filt=0, flag=0):
    """A block of the four-bit samples given, low nibble first, and nothing after them."""
    n = [v & 15 for v in nibbles] + [0] * (PER_BLOCK - len(nibbles))
    return bytes([filt << 4 | shift, flag]) + bytes(n[k] | n[k + 1] << 4 for k in range(0, PER_BLOCK, 2))


EVERY = [*range(-8, 8), *range(7, -5, -1)]
SOME = [3, -2, 7, -8, 0, 1, -1, 5, -6, 2, 4, -3, 6, -7, 1, 0, -4, 3, -5, 7, 2, -1, -8, 6, 0, -2, 5, 1]
# ends a loop on the history its first pass ends on, since filter 0 reads no history
TAIL = [0] * 26 + [3, -2]

RUNS = [
    *((f"range {r}", block(EVERY, shift=r), (0, 0)) for r in range(RANGES + 1)),
    *((f"filter {f}", block(SOME, shift=8, filt=f), (1000, -700)) for f in range(len(FILTERS))),
    ("each product floored on its own", block(filt=2), (-1, 1)),
    ("the clamp at the top, fed back", block([7] * PER_BLOCK, filt=1), (32767, 0)),
    ("the clamp at the bottom, fed back", block([-8] * PER_BLOCK, filt=1), (-32768, 0)),
    ("the history from block to block",
     block(TAIL, shift=6) + block(SOME, shift=12, filt=2) + block(EVERY, shift=4, filt=3), (0, 0)),
]

SAMPLES = [
    ("a one-shot, its last block unheard",
     bytes(BLOCK) + block(SOME, shift=4, filt=1) + block(EVERY, shift=6, filt=3, flag=END)
     + block(EVERY, shift=2, filt=2, flag=END | REPEAT | START)),
    ("a loop whose block 1 has a filter, with its repeat",
     bytes(BLOCK) + block(SOME, shift=5, filt=1, flag=START | REPEAT) + block(EVERY, shift=7, filt=2, flag=REPEAT)
     + block(TAIL, shift=6, flag=END | REPEAT)),
]


def vectors():
    """The vectors' text: each run of blocks with the history it is decoded from, its samples and the history it
    leaves; each sample of a laid bank, with its first byte, the byte after its last and its note word; and each
    sample as a voice plays it, a loop's first pass and repeat with where the repeat begins and ends."""
    runs = []
    for name, data, history in RUNS:
        out, left = decode(data, *history)
        runs.append({"name": name, "bytes": list(data), "history": list(history), "pcm": out, "left": list(left)})
    samples = [body for _, body in SAMPLES]
    notes = [0x2400, 0x0d00]
    head, at = struct.pack("<I", len(samples)), 4 + 8 * len(samples)
    for body, note in zip(samples, notes):
        head += struct.pack("<2I", at, note)
        at += len(body)
    laid = head + b"".join(samples)
    banks = [{"name": "two samples", "bytes": list(laid),
              "samples": [[s.at, s.at + len(s.body), s.note] for s in bank(laid)]}]
    played = []
    for name, body in SAMPLES:
        heard, loop = shape(body, 0)
        first, repeat = pcm(body, heard, loop)
        span = [len(first), len(first) + len(repeat)] if loop is not None else None
        played.append({"name": name, "bytes": list(body), "pcm": first + repeat, "loop": span})

    def listed(key, items):
        return f' "{key}": [\n' + ",\n".join("  " + json.dumps(i, separators=(",", ":")) for i in items) + "\n ]"

    return "{\n" + ",\n".join([listed("runs", runs), listed("banks", banks), listed("samples", played)]) + "\n}\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", choices=list(RELEASES), default=BASE, help="the release whose disc is read")
    ap.add_argument("--disc", default=None, help="raw PS1 image; defaults to the release's own variable")
    ap.add_argument("--check", action="store_true", help="print the summary alone, the bank held to its shapes")
    ap.add_argument("--wav", metavar="DIR", default=None,
                    help="write every sample into the directory as a WAV at its note's rate, a loop once round "
                         "and once more")
    ap.add_argument("--vectors", metavar="PATH", default=None,
                    help="write the decoder's vectors from synthetic blocks to the path and read no disc")
    args = ap.parse_args()
    if args.vectors:
        try:
            Path(args.vectors).write_text(vectors())
        except OSError as e:
            sys.exit(f"{args.vectors} cannot be written: {e.strerror}")
        print(f"{args.vectors}: {len(RUNS)} runs of blocks, a bank and {len(SAMPLES)} samples")
        return
    folder = directory_at(args.wav, "--wav") if args.wav else None
    with open_release(args.release, args.disc) as disc:
        if FILE not in disc.files:
            sys.exit(f"{disc.f.name} holds no {FILE}")
        blob = disc.read_file(FILE)
    samples = bank(blob)
    if not args.check:
        for s in samples:
            print(line(s))
    loops = [str(s.index) for s in samples if s.loop is not None]
    listed = f"{', '.join(loops[:-1])} and {loops[-1]}" if len(loops) > 1 else "".join(loops) or "none"
    print(f"{RELEASES[args.release]['name']}'s {FILE} holds {len(samples)} samples in {len(blob):,} bytes, "
          f"{len(loops)} of them loops ({listed}), every block as its sample's shape has it")
    if folder:
        for s in samples:
            write_wav(folder / f"{s.index:02}.wav", s)
        print(f"{folder}: {len(samples)} WAVs")


if __name__ == "__main__":
    main()
