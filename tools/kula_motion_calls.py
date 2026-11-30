"""The calls of the sound routine, counted, which the game's silences rest
on: the routine reached by a call alone, no jump going to it, no word
holding its address and no pair of instructions building it, as many calls
of it as the release's executable is known to make, and no call of it that
no reader reads in any routine where a read one stands, but for those named
here, the calls no reader reads that such a routine makes or one the
level's loop runs, each at its release's own address: "The silences" in
docs/sound.md.
"""
import struct
import sys
from bisect import bisect_right
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_motion_code import WALK
from kula_motion_moments import START_CALL, alone_calls
from kula_motion_sound import calls_of

CALLS = {"us": 115, "eu": 116, "jp": 118}     # the calls of the sound routine a release's executable makes

# A call no reader reads, by what makes it, to its address on each release that makes it.
UNREAD = [
    ("the contact walk's case for type 27, which nothing reaches", {"us": 0x80039010, "eu": 0x80039894, "jp": 0x8003964c}),
    ("the main routine, as the game starts", {"eu": 0x80040910, "jp": 0x8003fcb8}),
    ("the game's loop, as a world loads", {"us": 0x80040338, "eu": 0x80040b18, "jp": 0x8003fec8}),
    ("the level's routine, its loop over, as the time trial loads a world", {"jp": 0x80041d48}),
    ("the level's routine, its loop over, as the arcade loads one", {"jp": 0x80041f04}),
    ("the cheats' routine, as a sequence of presses is matched", {"us": 0x800475b8, "eu": 0x80047d24, "jp": 0x8004686c}),
    ("the pause, as it closes", {"us": 0x80047b18, "eu": 0x80048284, "jp": 0x8004c0a8}),
    ("the time trial's prompt, at a new press", {"us": 0x8004a038, "eu": 0x8004a7cc, "jp": 0x8004c060}),
]
MIRROR = 0x80000000       # an address is named with RAM's mirror bit or without it


def listed(addresses):
    return ", ".join(f"0x{a:08x}" for a in addresses)


def starts(own, words):
    """Where each routine of the executable starts, in order: every address in it that a word of it, instruction or
    data, decodes as a call to."""
    return sorted({at for at in (0x80000000 | (w & 0x3FFFFFF) << 2 for w in words if w >> 26 == 3) if own.holds(at)})


def routes(own, words, routine):
    """Every way to the routine but a call, by its address: a jump to it, a word holding its address, and a lui with,
    within WALK instructions after it, the addiu or the ori on its register that completes the address, the address
    named with RAM's mirror bit and without it."""
    low, jump, names = routine & 0xFFFF, (2 << 26) | (routine >> 2 & 0x3FFFFFF), (routine, routine ^ MIRROR)
    halves = {pair for name in names for pair in ((0x09, (name + 0x8000) >> 16 & 0xFFFF), (0x0D, name >> 16))}
    first = {half for _, half in halves}
    found = [i for i, w in enumerate(words) if w == jump or w in names]
    found += [i for i, w in enumerate(words) if w >> 26 == 0x0F and w & 0xFFFF in first
              and any(x & 0xFFFF == low and x >> 21 & 31 == w >> 16 & 31 and (x >> 26, w & 0xFFFF) in halves
                      for x in words[i + 1:i + 1 + WALK])]
    return sorted(own.base + 4 * i for i in found)


def counted(code, checks):
    """How many calls of the sound routine the executable makes, with the rows of the printout: the routine is the one
    the level's start calls, reached by a call alone; the calls read are the readers' checks matched as the start's
    call is, each where this executable has it, and the calls the release alone makes; those and the release's named
    ones are all calls of it; any other call of it in a routine one of them stands in is the tool's exit, a routine
    running from one address a call is made to up to the next; and the count is the one kept for the release."""
    own, release = code.own(), code.release
    sound = code.immediate(START_CALL, "jal {}")
    words = struct.unpack_from(f"<{len(own.blob) // 4}I", own.blob)
    others = routes(own, words, sound)
    if others:
        sys.exit(f"the sound routine at 0x{sound:08x} is reached at {listed(others)} otherwise than by a call")
    matched = next(pattern for at, pattern, _ in checks if at == START_CALL)
    read = {code.at(at) for at, pattern, _ in checks if pattern == matched and not code.absent(at)}
    read |= {at for at, _ in alone_calls(release).values()}
    named = {where[release]: what for what, where in UNREAD if release in where}
    known, sites = read | set(named), calls_of(own, sound)
    missing = sorted(known - set(sites))
    if missing:
        sys.exit(f"no call of the sound routine at 0x{sound:08x} stands at {listed(missing)}, where a reader or the "
                 "count of its calls has one")
    entries = starts(own, words)
    level = {bisect_right(entries, at) for at in known}
    stray = [at for at in sites if at not in known and bisect_right(entries, at) in level]
    if stray:
        sys.exit(f"the sound routine at 0x{sound:08x} is called at {listed(stray)}, in a routine where a call read or "
                 "named stands, and no reader reads it")
    if len(sites) != CALLS.get(release):
        sys.exit(f"the sound routine at 0x{sound:08x} is called {len(sites)} times, where the count kept for {release} "
                 f"is {CALLS.get(release)}")
    rows = [(f"a call of the sound routine no reader reads: {what}", at, f"0x{sound:08x}")
            for at, what in sorted(named.items())]
    rows.append(("calls of the sound routine, reached no other way, none unread in a routine where one read or one of "
                 "these stands", sound, len(sites)))
    return len(sites), rows
