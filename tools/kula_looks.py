#!/usr/bin/env python3
"""The look each place of the campaign wears and the place the game ends at: the words a patch writes over a release's
executable to set them, and the table those words read.

    python3 tools/kula_looks.py --release eu          # every word written, beside the instruction it stands in for
    python3 tools/kula_looks.py --release jp --table  # the entry the build ships

The game keeps the world it is in apart from the look it shows, once what
picks the artwork, the ball, the light and the music by the world is sent to a
word of its own. A routine sets that word as the level loop comes round, out
of a table with a world for every place, and asks for a load where it is not
the look on show. A second routine reads the world as a level is left, and
where the place come to is the one the table ends the game at it answers the
world past the last, which is what the game's own ending waits for. Numbers,
saves and what a lost ball costs go by the world and the slot, which neither
routine changes before the game is over.

The routines and the table lie over two stretches of the system library's
functions nothing calls. Every address here is a release's own and matched
there: each word the game keeps by an instruction that reaches it, each
instruction written over by its text, and the two stretches by a search of the
whole executable for anything that comes to them, so a build laid out
differently stops this with a message.
"""
import argparse
import json
import struct
import sys
from pathlib import Path
from typing import NamedTuple

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_disc import RELEASES, THEMES, open_release
from kula_motion_code import Code
from kula_sector import crc
from mips import assemble, decode, encode

# The table: a world's number for each place, those of each world's pack and then those of each world's finals, the
# place the game ends at in a word of its own, and the word of the look on show, which starts as none.
PLACES = 20
FINALS = 2
LEVELS = 15             # the places of a world's pack the campaign numbers
ENDING = len(THEMES) * (PLACES + FINALS)
SHOWN = ENDING + 4
TABLE = SHOWN + 4
NONE = 0xFF

# The words the game keeps off gp, by an instruction that holds each one's offset.
WORDS = {
    "mode": ("lw $v1, {}($gp)", {"us": 0x80036060, "eu": 0x800368b8, "jp": 0x800363c8}),
    "world": ("sw $v0, {}($gp)", {"us": 0x800402dc, "eu": 0x80040abc, "jp": 0x8003fe6c}),
    "slot": ("sw $v0, {}($gp)", {"us": 0x80042858, "eu": 0x80042edc, "jp": 0x80042c58}),
    "pack": ("sw $a0, {}($gp)", {"us": 0x800403c4, "eu": 0x80040ba4, "jp": 0x8003ff48}),
    "load": ("sw $zero, {}($gp)", {"us": 0x800403e0, "eu": 0x80040bc0, "jp": 0x8003ff64}),
    "loaded": ("lw $v0, {}($gp)", {"us": 0x800402f0, "eu": 0x80040ad0, "jp": 0x8003fe80}),
    "kind": ("lw $v1, {}($gp)", {"us": 0x80025c7c, "eu": 0x80026544, "jp": 0x800260c0}),
    "outcome": ("lw $v0, {}($gp)", {"us": 0x8004289c, "eu": 0x80042f20, "jp": 0x80042c9c}),
    "finals": ("lw $v0, {}($gp)", {"us": 0x80041cdc, "eu": 0x800423d0, "jp": 0x80041e24}),
    "demo": ("lw $v1, {}($gp)", {"us": 0x80041ccc, "eu": 0x800423c0, "jp": 0x80041e14}),
    "lesson": ("lw $v1, {}($gp)", {"jp": 0x80042034}),
}

# The instructions a call to a routine is written over, and what each does there.
HOOKS = {
    "look": ("the level loop asks whether a pack is to be loaded", "lw $v0, {}($gp)",
             {"us": 0x800402e0, "eu": 0x80040ac0, "jp": 0x8003fe70}),
    "artwork": ("loads the world's artwork", "jal {}", {"us": 0x8004034c, "eu": 0x80040b2c, "jp": 0x8003fedc}),
    "music": ("and its music", "jal {}", {"us": 0x800403d8, "eu": 0x80040bb8, "jp": 0x8003ff5c}),
    "end": ("and reads the world come to as a level is left", "lw $v0, {}($gp)",
            {"us": 0x80041cb8, "eu": 0x800423ac, "jp": 0x80041e00}),
}

# What picks a look by the world, each a lui and the load after it into one register, sent to the look on show.
READS = [
    ("the way to the sun", "a0", {"us": 0x80014f10, "eu": 0x80015d24, "jp": 0x800154e8}),
    ("the sun's flare", "v1", {"us": 0x80014f50, "eu": 0x80015d64, "jp": 0x80015524}),
    ("the colours a bonus level's blocks go through", "v1", {"us": 0x80026ffc, "eu": 0x800278cc, "jp": 0x800272c8}),
    ("and the second set of them", "v1", {"us": 0x8002707c, "eu": 0x8002794c, "jp": 0x80027348}),
    ("a teleporter's light", "v0", {"us": 0x8002d4fc, "eu": 0x8002dd54, "jp": 0x8002d7e0}),
    ("an exit's light", "v0", {"us": 0x8002d5dc, "eu": 0x8002de34, "jp": 0x8002d8c4}),
    ("a switch's light", "v0", {"us": 0x8002d6ac, "eu": 0x8002df04, "jp": 0x8002d994}),
    ("the ball", "v0", {"us": 0x80035ff0, "eu": 0x80036848, "jp": 0x80036358}),
]

# What has to stand about the hooks for the routines to do there what they do.
CHECKS = [
    ("the loop goes on to the level where none is", "beq $v0, $zero, {}",
     {"us": 0x800402e8, "eu": 0x80040ac8, "jp": 0x8003fe78}),
    ("the artwork is asked for by the world", "lw $a0, {}($gp)", {"us": 0x80040348, "eu": 0x80040b28, "jp": 0x8003fed8}),
    ("and the music", "lw $a0, {}($gp)", {"us": 0x800403d0, "eu": 0x80040bb0, "jp": 0x8003ff54}),
    ("nothing stands between the world come to and its test", "nop",
     {"us": 0x80041cbc, "eu": 0x800423b0, "jp": 0x80041e04}),
    ("the ending waits for the world past the last", f"slti $v0, $v0, {len(THEMES)}",
     {"us": 0x80041cc0, "eu": 0x800423b4, "jp": 0x80041e08}),
    ("and a level in a world goes on without it", "bne $v0, $zero, {}",
     {"us": 0x80041cc4, "eu": 0x800423b8, "jp": 0x80041e0c}),
]

# The two stretches of functions nothing calls, each its first address and its instructions, and what the search for a
# caller goes by.
ROOMS = {"us": ((0x8006fa3c, 98), (0x8005a44c, 73)), "eu": ((0x80072424, 98), (0x8005b194, 73)),
         "jp": ((0x80071c54, 98), (0x8005d9a4, 73))}
RETURN = 0x03E00008     # jr $ra
ADDU = 0x21

LOOK = """
look:   lw $v0, {mode}($gp)
        lw $a0, {world}($gp)
        addiu $v1, $zero, 1
        beq $v0, $v1, worn
        lw $v1, {slot}($gp)
        lw $v0, {finals}($gp)
        sll $a1, $a0, 2
        addu $a1, $a1, $a0
        beq $v0, $zero, place
        sll $a1, $a1, 2
        sll $a1, $a0, 1
        addiu $a1, $a1, {first_final}
place:  addu $a1, $a1, $v1
        lui $at, {table_hi}
        addu $at, $at, $a1
        lbu $a0, {table_lo}($at)
worn:   lui $a1, {shown_hi}
        lw $v1, {shown_lo}($a1)
        lw $v0, {load}($gp)
        beq $v1, $a0, same
        sw $a0, {shown_lo}($a1)
        addiu $v0, $zero, 1
        sw $v0, {load}($gp)
        sw $zero, {loaded}($gp)
same:   jr $ra
        nop
artwork: lui $a0, {shown_hi}
        j {to_artwork}
        lw $a0, {shown_lo}($a0)
music:  lui $a0, {shown_hi}
        j {to_music}
        lw $a0, {shown_lo}($a0)
"""

END = """
end:    lw $v0, {demo}($gp)
        lw $v1, {finals}($gp)
        lw $a0, {world}($gp)
        or $v0, $v0, $v1
        {lesson_too}
        bne $v0, $zero, out
        lw $a1, {slot}($gp)
        sll $v0, $a0, 2
        addu $v0, $v0, $a0
        sll $v0, $v0, 2
        addu $v0, $v0, $a1
        lui $a1, {ending_hi}
        lw $v1, {ending_lo}($a1)
        nop
        bne $v0, $v1, out
        lw $v1, {kind}($gp)
        lw $v0, {outcome}($gp)
        bgtz $v1, over
        nop
        blez $v0, out
        nop
over:   sw $a0, {pack}($gp)
        addiu $a0, $zero, {past}
        addiu $v0, $zero, 1
        sw $v0, {load}($gp)
        sw $a0, {world}($gp)
out:    jr $ra
        addu $v0, $a0, $zero
"""
LESSON = """lw $v1, {lesson}($gp)
        nop
        or $v0, $v0, $v1"""


class Looks(NamedTuple):
    """What a patched program's table holds: the world's number each place wears, and the place the game ends at, or
    None where it goes on to its own end."""
    worlds: bytes
    ending: object


OWN = Looks(bytes(w for n in (PLACES, FINALS) for w in range(len(THEMES)) for _ in range(n)), None)
PACKS = {f"/{t}/{t}{finals}.PAK": range(first + n * w, first + n * (w + 1))
         for finals, first, n in (("", 0, PLACES), ("FI", len(THEMES) * PLACES, FINALS)) for w, t in enumerate(THEMES)}


# --- the places -----------------------------------------------------------------

def place_of(pack_path, slot):
    """The place a slot is in the table, or None for a Simon room's, which has none."""
    places = PACKS.get(pack_path.upper(), ())
    return places[slot] if slot < len(places) else None


def own_look(pack_path, slot):
    """The world whose look the disc gives a slot, or None for a Simon room, which takes that of the world it opens in."""
    place = place_of(pack_path, slot)
    return None if place is None else THEMES[OWN.worlds[place]]


def run_of(places):
    """How many of the campaign's levels the places are from its first on, or 0 where they leave one out, or leave
    none for the game to go on to. A place the campaign does not number counts for nothing."""
    numbered = sorted(p // PLACES * LEVELS + p % PLACES for p in places
                      if p is not None and p < PLACES * len(THEMES) and p % PLACES < LEVELS)
    n = len(numbered)
    return n if numbered == [*range(n)] and n < LEVELS * len(THEMES) else 0


def place_after(n):
    """The place the campaign comes to after its first `n` levels."""
    return n // LEVELS * PLACES + n % LEVELS


# --- a program's bytes ----------------------------------------------------------

def words_at(exe, at, n):
    return [*struct.unpack_from(f"<{n}I", exe, at)]


def looks_of(exe, program):
    """What the program shows at each place, from the executable's bytes and the release's `program` entry: the
    release's own looks, what a patch laid in its table, or None where the executable is neither the release's own nor
    one a patch has written."""
    code, table = program["code"], program["table"]
    if len(exe) < max(table + TABLE, *(c["at"] + 4 * len(c["words"]) for c in code)):
        return None
    if crc(b"".join([exe[table:table + TABLE], *(exe[c["at"]:c["at"] + 4 * len(c["words"])] for c in code)])) == program["was"]:
        return OWN
    if any(words_at(exe, c["at"], len(c["words"])) != c["words"] for c in code):
        return None
    ending = words_at(exe, table + ENDING, 1)[0]
    return Looks(bytes(exe[table:table + ENDING]), None if ending == NONE else ending)


def with_looks(exe, program, looks):
    """The executable's bytes with the routines in them and the table holding the looks."""
    out = bytearray(exe)
    for c in program["code"]:
        struct.pack_into(f"<{len(c['words'])}I", out, c["at"], *c["words"])
    out[program["table"]:program["table"] + ENDING] = looks.worlds
    struct.pack_into("<2I", out, program["table"] + ENDING, NONE if looks.ending is None else looks.ending, NONE)
    return bytes(out)


# --- the release's executable ---------------------------------------------------

def halves(at):
    """An address as a lui and the load or store after it hold it."""
    low = (at & 0xFFFF) - ((at & 0x8000) << 1)
    return f"0x{at - low >> 16:04x}", low


def coming(code, rooms):
    """Every place of the executable outside the rooms that jumps or branches into one, builds an address in one or
    holds one. The words past the last return are no code, and are read as addresses alone."""
    def inside(at):
        return any(start <= at < start + 4 * n for start, n in rooms)
    words = [word for word, in struct.iter_unpack("<I", code.blob[:len(code.blob) & ~3])]
    last = max(i for i, word in enumerate(words) if word == RETURN)
    out, high = [], {}
    for i, word in enumerate(words):
        pc = code.base + 4 * i
        held = [word] if word >> 29 in (0, 4, 5) else []
        op, rs, rt = word >> 26, word >> 21 & 31, word >> 16 & 31
        near = (word & 0xFFFF) - ((word & 0x8000) << 1)
        if i > last:
            pass
        elif op in (2, 3):
            held.append(word << 2 & 0xFFFFFFF)
        elif op in (1, 4, 5, 6, 7):
            held.append(pc + 4 + 4 * near)
        elif op == 15:
            high[rt] = word << 16
        elif op == 0:
            if word == RETURN:
                high = {}
            elif word & 0x3F != ADDU or not {rs, rt} & {*high}:
                high.pop(word >> 11 & 31, None)
            else:
                high[word >> 11 & 31] = high.get(rs, high.get(rt))
        elif rs in high:
            held.append(high[rs] + (word & 0xFFFF if op == 13 else near))
        if 8 <= op < 40 and op != 15:
            high.pop(rt, None)
        if not inside(pc) and any(inside(0x80000000 | at & 0x1FFFFFFF) for at in held):
            out.append(pc)
    return out


def written(code, release):
    """What a patch writes over the release's code but the table, in address order: the address, the words and what
    stands there, once everything the routines go by has been matched."""
    code = code.own()
    rooms = ROOMS[release]
    for _, pattern, where in CHECKS:
        code.immediate(where[release], pattern)
    for start, _ in rooms:
        code.immediate(start - 8, "jr $ra")
    at = {name: code.immediate(where[release], pattern) for name, (pattern, where) in WORDS.items() if release in where}
    held = {name: code.immediate(where[release], pattern) for name, (_, pattern, where) in HOOKS.items()}
    if (held["look"], held["end"]) != (at["load"], at["world"]):
        sys.exit("the loop's words are not the ones its hooks read")
    for name in ("artwork", "music"):
        code.immediate(held[name], "addiu $sp, $sp, {}")    # reads no argument, which the jump's delay slot is still loading
    table = rooms[0][0]
    for name, address in (("table", table), ("ending", table + ENDING), ("shown", table + SHOWN)):
        at[f"{name}_hi"], at[f"{name}_lo"] = halves(address)
    at.update(first_final=len(THEMES) * PLACES, past=len(THEMES), to_artwork=f"0x{held['artwork']:08x}",
              to_music=f"0x{held['music']:08x}", lesson_too=LESSON.format(**at) if "lesson" in at else "")
    look, labels = assemble(LOOK.format(**at), table + TABLE)
    end, more = assemble(END.format(**at), rooms[1][0])
    for (_, n), used in zip(rooms, (TABLE // 4 + len(look), len(end))):
        if used > n:
            sys.exit(f"the routine takes {used} words, and the stretch it lies over has {n}")
    out = [(table + TABLE, look, "the routines that set and show the look, over functions nothing calls"),
           (rooms[1][0], end, "the routine that ends the game, over another")]
    for name, (what, _, where) in HOOKS.items():
        pc = where[release]
        out.append((pc, [encode(f"jal 0x{(labels | more)[name]:08x}", pc)], what))
    for what, reg, where in READS:
        pc = where[release]
        read = (0x80000000 | code.immediate(pc, f"lui ${reg}, {{}}") << 16) + code.immediate(pc + 4, f"lw ${reg}, {{}}(${reg})")
        if read - code.gp not in (at["world"], at["pack"]):
            sys.exit(f"0x{pc:08x} picks {what} by the word at 0x{read:08x}, which is not the world's")
        out.append((pc, [encode(f"lui ${reg}, {at['shown_hi']}", pc),
                         encode(f"lw ${reg}, {at['shown_lo']}(${reg})", pc + 4)], what))
    reached = coming(code, rooms)
    if reached:
        sys.exit(f"0x{reached[0]:08x} reads `{code.text(reached[0])}`, which comes to a function nothing is to call")
    return sorted(out)


def program(code, release):
    """The release's `program` entry, by which a patch sets the looks: where the table goes in the executable's file,
    each stretch of code written with where it goes, and the check of what the release has at the table and at each
    stretch in turn."""
    stretches = [(pc, words) for pc, words, _ in written(code, release)]
    table = ROOMS[release][0][0]
    was = crc(b"".join([code.read(table, TABLE), *(code.read(pc, 4 * len(words)) for pc, words in stretches)]))
    return {"table": table - code.base, "was": was,
            "code": [{"at": pc - code.base, "words": words} for pc, words in stretches]}


def show(code, release):
    print(f"0x{ROOMS[release][0][0]:08x}  the table, {TABLE} bytes")
    for start, words, what in written(code, release):
        print(f"0x{start:08x}  {what}")
        for i, word in enumerate(words):
            pc = start + 4 * i
            print(f"    0x{pc:08x}  {word:08x}  {decode(word, pc)[0]:<32}  {code.text(pc)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", choices=list(RELEASES), default="us", help="the release whose executable is read")
    ap.add_argument("--disc", default=None, help="raw PS1 image; defaults to the release's own variable")
    ap.add_argument("--table", action="store_true", help="print the entry the build ships")
    args = ap.parse_args()
    with open_release(args.release, args.disc) as disc:
        code = Code.of(args.release, disc.read_file(RELEASES[args.release]["exe"]))
    if args.table:
        print(json.dumps(program(code, args.release), indent=1))
    else:
        show(code, args.release)


if __name__ == "__main__":
    main()
