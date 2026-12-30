#!/usr/bin/env python3
"""What the game paints on every face of every block, read off the executable
and the artwork's model table.

    python3 tools/kula_skins.py                 # every reading, with its address
    python3 tools/kula_skins.py --table         # the table the build ships
    python3 tools/kula_skins.py --release eu    # the PAL executable's readings, each at its own address

Every number is read by matching the instruction it lives in, so a build laid
out differently stops this rather than yielding a reading that looks like
one. Another release's executable is read through its map under maps/, which
says where each instruction matched on the US executable stands on it. The
routines that place a face's corners are run rather than read.
"""
import argparse
import json
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kula_tgi as tgi
from kula_disc import BASE, RELEASES, THEMES, open_release
from kula_level import FACE, FACES
from kula_tex import mean
from kula_motion_code import Code, Map, Readings
from mips import Machine

TURNS = 4            # the quarter turns a texture can be laid at
TYPES = 50           # the models past the stones, one per type
BLOCK = 512
STRUCT = 0x80191000  # where the loader builds its first face
UNSET = b"\xff" * 160   # a face's record with nothing in it written
HEADER = {"shade": 300, "turn": 324, "groups": 336}
GROUPS = 5           # header words counting the model table's groups
SHADES = 3           # the shades a face can wear, a light for each
CHANNELS = 3

# What has to be there for the readings to mean what the doc says.
CHECKS = [
    (0x80027338, "lh $s1, -1278($v0)", "a face's selector is the type in its slot"),
    (0x800278e8, "bne $s1, $s0, 0x80027910", "and a face of the fire's selector joins the fire's cycle"),
    (0x8002769c, "lw $v0, 336($v0)", "the stones come after the header's first group"),
    (0x800276ac, "jal 0x80047418", "a plain face draws a stone"),
    (0x800276b8, "addu $s4, $s4, $v0", "picked at random"),
    (0x800276c4, "lw $v0, 5868($gp)", "a type's model comes after the stones"),
    (0x800276cc, "addu $v0, $v0, $s1", "and is numbered by the type"),
    (0x800275a4, "addu $s4, $v1, $v0", "a vanishing block draws the first stone"),
    (0x80025cb8, "sw $v0, 5876($gp)", "the second set begins past the first three groups"),
    (0x80028e2c, "lw $v0, 300($v0)", "a face's shade is the header word its number picks"),
    (0x80027ad0, "lw $s0, 324($v0)", "how a stone is turned is the header's word"),
    (0x80028e98, "lw $v0, 12840($at)", "the face routines are a table indexed by face"),
    (0x8004f480, "sb $s2, 3($t6)", "an animated face's frame is byte 3 of its flags"),
    (0x8004fa18, "sll $s4, $s4, 5", "and picks the quad that many entries into its model"),
    (0x80027cb4, "lw $v1, 13232($v1)", "the set is decided over again by the mode the game is in"),
    (0x80027cc4, "sw $zero, 9372($gp)", "which puts one mode back on the first set whatever the keys"),
    (0x8004cd10, "lw $v1, 13232($v1)", "and that mode is the one that names a pack of its own"),
    (0x8004cd70, "lw $v0, 13528($at)", "out of a table of paths indexed past the ten worlds"),
    (0x80040348, "lw $a0, 1236($gp)", "while the artwork is named by the world word"),
    (0x80042670, "lw $v1, 1236($gp)", "which that mode reads as it moves on to its next room"),
    (0x80042678, "addiu $v1, $v1, 1", "and steps on by one"),
    (0x8004267c, "sw $v1, 1236($gp)", "for that room"),
    (0x80042680, "addiu $v0, $v0, 1", "as it steps the room's number"),
    (0x80042684, "sw $v0, 1232($gp)", "the same"),
    (0x80027384, "jal 0x8002dfac", "a face is built knowing its neighbour's kind"),
    (0x80027374, "subu $s1, $zero, $s1", "a kind past the styles selects its own path, negated"),
    (0x800273a4, "beq $s1, $v0, 0x80027590", "and the vanishing block's path asks nothing of the neighbour"),
    (0x800277d8, "and $s0, $s0, $v0", "a face hidden while its neighbour stands is built unseen"),
    (0x800277ec, "ori $s0, $s0, 2", "a hidden level's faces carry a flag"),
    (0x80056a0c, "ori $t9, $t9, 44", "that is the semi-transparent bit of a textured quad"),
    (0x8004fa2c, "andi $s7, $t2, 768", "and bits 8 and 9 of the flags are the blend mode"),
    (0x8002d348, "lw $v1, 21460($v1)", "what stands on a face is lit by the level's mode"),
    (0x8002d364, "bne $v1, $a0, 0x8002d398", "from the second set in one mode"),
    (0x8002d37c, "lw $v1, 300($v0)", "by the header word its face's number picks, its shade"),
    (0x8002d3a8, "lw $v1, 300($v0)", "in either set"),
    (0x8002d3c4, "lw $s5, 0($v1)", "a light is three words"),
    (0x8002d3c8, "lw $s6, 4($v1)", "one a channel"),
    (0x8002d3d0, "lw $s7, 8($v1)", "of the header's words"),
    (0x80027880, "lui $v0, 0x0080", "a face is laid with a colour word"),
    (0x80027884, "ori $v0, $v0, 32896", "of a channel's own brightness"),
    (0x800278b0, "sw $v0, 36($sp)", "handed to its record"),
    (0x80027608, "lui $v0, 0x00a0", "the vanishing block's faces a quarter brighter"),
    (0x8002760c, "ori $v0, $v0, 41120", "in every channel"),
    (0x80027638, "sw $v0, 36($sp)", "the same way"),
    (0x80028e64, "lw $v0, 6($s0)", "and the word the record carries"),
    (0x80028e6c, "sw $v0, 0($s1)", "is laid at 12 of the face"),
    (0x80027000, "lw $v1, 13324($v1)", "a level with no key runs its faces through colour cycles the world word"),
    (0x8002701c, "subu $v1, $v1, $v0", "picks by its parity"),
    (0x80027020, "sll $v0, $a3, 1", "twice a cycle's length"),
    (0x80027024, "mult $v1, $v0", "times the parity is the first table's offset"),
    (0x80027064, "sw $v0, 24($sp)", "handed to the chain first"),
    (0x8002702c, "sll $v1, $v1, 1", "twice the parity"),
    (0x80027030, "addiu $v1, $v1, 1", "and one"),
    (0x80027034, "mult $v1, $a3", "times the length is the second table's offset"),
    (0x80027078, "sw $v0, 28($sp)", "handed after it"),
    (0x80027040, "addu $a2, $zero, $zero", "to a chain of faces with no frames"),
    (0x8002704c, "sw $zero, 16($sp)", "and no frame table"),
    (0x800270dc, "subu $a2, $a2, $v0", "and to the swirl's chain, with the count of its frames"),
    (0x800270e0, "sw $v0, 16($sp)", "and their table"),
    (0x800270f8, "sw $v0, 24($sp)", "the same first colour table"),
    (0x8002710c, "sw $v0, 28($sp)", "and the same second"),
    (0x800274e8, "addiu $a0, $a0, 4444", "the face builder sends the crumbling block's faces to the chain with no frames"),
    (0x80027704, "slti $v0, $s1, 20", "a face of a type short of 20"),
    (0x80027708, "bne $v0, $zero, 0x80027788", "the same way"),
    (0x800277b0, "addiu $a0, $a0, 4444", "to that chain"),
    (0x8002800c, "addiu $a0, $a0, 4444", "and a platform's faces too"),
    (0x8002a41c, "jal 0x8004f3b8", "the frame's draw runs the animator over the fire's chain"),
    (0x8002a42c, "jal 0x8004f3b8", "the invisible block's chain"),
    (0x8002a450, "jal 0x8004f3b8", "and on a level with no key the chain of the faces with no frames"),
    (0x8002a460, "jal 0x8004f3b8", "and the swirl's chain"),
    (0x8002a468, "jal 0x8002deac", "then the marked faces' fade"),
    (0x8004f460, "lui $at, 0x0001", "the animator picks a face's frame table by bit 16 of its flags"),
    (0x8004f464, "and $s2, $s1, $at", "read off the face"),
    (0x8004f468, "bne $s2, $zero, 0x8004f484", "the second where it is set"),
    (0x8004f478, "lbu $s2, 0($s2)", "the first table's frame"),
    (0x8004f48c, "lbu $s2, 0($s2)", "or the second table's frame"),
    (0x8004f494, "sb $s2, 3($t6)", "written the same way"),
    (0x8004f498, "lui $at, 0x0006", "and its colour table by bits 17 and 18"),
    (0x8004f49c, "and $s2, $s1, $at", "of the same"),
    (0x8004f4a0, "beq $s2, $zero, 0x8004f4c0", "the first where both are clear"),
    (0x8004f4a4, "lui $s3, 0x0002", "the second"),
    (0x8004f4a8, "beq $s2, $s3, 0x8004f4d4", "on bit 17 alone"),
    (0x8004f4ac, "lui $s3, 0x0004", "the third"),
    (0x8004f4b0, "beq $s2, $s3, 0x8004f4e8", "on bit 18 alone, else the fourth"),
    (0x8004f4d0, "sw $s2, 12($t6)", "each written as the face's colour"),
    (0x8004f4e4, "sw $s2, 12($t6)", "the same"),
    (0x8004f4f8, "sw $s2, 12($t6)", "the same"),
    (0x8004f50c, "sw $s2, 12($t6)", "the same"),
    (0x8002de04, "lbu $v0, 48($v1)", "a marked block's face keeps the mark in a byte of its own"),
    (0x8002de0c, "beq $v0, $a1, 0x8002dea4", "and is left where it holds it"),
    (0x8002de1c, "sb $a1, 48($v1)", "else takes it"),
    (0x8002de20, "lw $a2, 0($v0)", "and its quad"),
    (0x8002de28, "beq $a2, $t0, 0x8002dea4", "and is done where there is none"),
    (0x8002de2c, "sll $v0, $a1, 1", "twice the mark"),
    (0x8002de30, "lbu $v1, 2($a2)", "goes into the third byte of the quad's flags"),
    (0x8002de34, "andi $v0, $v0, 6", "in bits 1 and 2"),
    (0x8002de38, "andi $v1, $v1, 249", "over what was there"),
    (0x8002de3c, "or $v1, $v1, $v0", "put together"),
    (0x8002de48, "sb $v1, 2($a2)", "and written back"),
    (0x8002de54, "bne $v0, $t0, 0x8002dea4", "a face in the fade's list keeps its entry"),
    (0x8002de80, "slti $v0, $v1, 32", "else the first free of 32"),
    (0x8002de78, "sll $v0, $v1, 4", "16 bytes each"),
    (0x8002de88, "addiu $a0, $a0, 16", "stepped the same"),
    (0x8002de94, "sw $v0, 0($a1)", "is linked from the face"),
    (0x8002de98, "sw $a1, 0($v0)", "and back"),
    (0x8002de9c, "sw $a2, 4($v0)", "with the quad"),
    (0x8002dea0, "sw $zero, 8($v0)", "and a count of nothing"),
    (0x8002dec8, "beq $a0, $t3, 0x8002df68", "the fade passes an entry with no link"),
    (0x8002dee0, "bne $v0, $zero, 0x8002def4", "fades one short of its full count"),
    (0x8002dee8, "sw $t3, 0($a0)", "and else frees the face's link"),
    (0x8002def0, "sw $t3, 0($t1)", "and the entry"),
    (0x8002def8, "sw $v1, 4($t0)", "the count kept"),
    (0x8002defc, "lw $a2, 12($a0)", "the face's colour taken"),
    (0x8002df08, "addiu $v0, $a3, -160", "a channel less the grey"),
    (0x8002df0c, "mult $v0, $v1", "times the count"),
    (0x8002df38, "sra $v0, $a3, 12", "over the full count"),
    (0x8002df64, "sw $a2, 12($a0)", "and the word written back"),
    (0x8002df70, "slti $v0, $t2, 32", "over the 32 entries"),
]

# A number that is the immediate of one instruction.
IMMEDIATES = [
    ("faces", "plain.from", "a type from here stands on a plain face", 0x80027344, "slti $v0, $s1, {}"),
    ("faces", "clock.alias", "a type drawn like the clock", 0x8002733c, "addiu $v0, $zero, {}"),
    ("faces", "clock.type", "the clock's type", 0x80027348, "addiu $s1, $zero, {}"),
    ("faces", "invisible", "an invisible block's model in its set", 0x80027420, "addiu $a2, $a2, {}"),
    ("faces", "crumbling", "a crumbling block's model", 0x80027568, "addiu $a2, $a2, {}"),
    ("faces", "laser", "a laser's near end's model", 0x800282c8, "addiu $a2, $a2, {}"),
    ("faces", "laser.far", "and its far end's model", 0x80028a38, "addiu $a2, $a2, {}"),
    ("faces", "invisible.flags", "an invisible face's flags", 0x800273f0, "addiu $a3, $zero, {}"),
    ("faces", "shadow.plain", "a type from here shows its second quad on a plain face", 0x800276d4, "slti $v0, $s1, {}"),
    ("faces", "shadow.from", "on ice, a type from here", 0x80027834, "addiu $v0, $v1, {}"),
    ("faces", "shadow.span", "for this many types", 0x80027838, "sltiu $v0, $v0, {}"),
    ("faces", "shadow.not.a", "except this one", 0x80027840, "addiu $v0, $zero, {}"),
    ("faces", "shadow.not.b", "this one", 0x80027848, "addiu $v0, $zero, {}"),
    ("faces", "shadow.not.c", "and this one", 0x80027850, "addiu $v0, $zero, {}"),
    ("faces", "shadow.quad", "shows this quad, in the flags' top byte", 0x80027858, "lui $v0, {}"),
    ("faces", "turn.half.of", "a stone is turned a half turn, one time in", 0x80027afc, "addiu $a0, $zero, {}"),
    ("faces", "turn.half", "which is this many quarters", 0x80027b0c, "addiu $v0, $zero, {}"),
    ("faces", "turn.quarters", "or any of this many quarters", 0x80027b14, "addiu $a0, $zero, {}"),
    ("faces", "phase.unit", "an animation's phase steps every this many units", 0x80027430, "addiu $t1, $zero, {}"),
    ("faces", "fire.of", "the fire's cycle runs on a face whose selector is", 0x800278cc, "addiu $s0, $zero, {}"),

    ("sets", "key.type", "a level without this type draws the second set", 0x80027b4c, "addiu $t0, $zero, {}"),
    ("sets", "keys.below", "counting keys on records of kinds below", 0x80027b64, "sltiu $v0, $v0, {}"),
    ("sets", "hidden.kind", "the record whose first slot flags a hidden level", 0x80027c34, "addiu $t2, $zero, {}"),
    ("sets", "hidden.flag", "by this type", 0x80027c38, "addiu $a0, $zero, {}"),
    ("sets", "copycat.mode", "the mode that draws the first set whatever the keys", 0x80027cb8, "addiu $v0, $zero, {}"),
    ("sets", "copycat.names", "the mode that names its own pack", 0x8004cd14, "addiu $v0, $zero, {}"),
    ("sets", "copycat.pak", "when the file wanted is the extension", 0x8004cd20, "addiu $v0, $zero, {}"),
    ("sets", "copycat.world", "taking the path of this world", 0x8004cd2c, "addiu $a0, $zero, {}"),
    ("sets", "copycat.steps", "the mode whose rooms step through the worlds", 0x80042620, "addiu $v0, $zero, {}"),
    ("sets", "bonus.mode", "a level without a key plays in this mode", 0x80027bd8, "addiu $v0, $zero, {}"),

    ("lights", "light.arcade", "a thing's light is this far into the header past its shade's offset", 0x8002d3bc,
     "addiu $v0, $v0, {}"),
    ("lights", "light.bonus", "or this far in this mode", 0x8002d394, "addiu $v0, $v0, {}"),
    ("lights", "light.mode", "the mode", 0x8002d334, "addiu $a0, $zero, {}"),

    ("hiding", "path.crumbling", "the selector that takes the crumbling block's path", 0x80027390, "addiu $v0, $zero, {}"),
    ("hiding", "path.vanishing", "the vanishing block's path", 0x800273a0, "addiu $v0, $zero, {}"),
    ("hiding", "path.invisible", "the invisible block's path", 0x800273b4, "addiu $v0, $zero, {}"),
    ("hiding", "hide.below", "any other face is not built toward a neighbour of a kind below", 0x800273a8, "sltiu $v0, $s2, {}"),
    ("hiding", "hide.also.a", "nor toward this kind", 0x8002767c, "addiu $t1, $zero, {}"),
    ("hiding", "hide.also.b", "or this", 0x80027684, "addiu $v0, $zero, {}"),
    ("hiding", "hide.while", "and is hidden while a neighbour of this kind stands", 0x800277cc, "addiu $v0, $zero, {}"),
    ("hiding", "invisible.below", "an invisible face is not built toward a kind below", 0x800273bc, "sltiu $v0, $s2, {}"),
    ("hiding", "invisible.from", "nor toward one from minus this", 0x800273c4, "addiu $v0, $s2, {}"),
    ("hiding", "invisible.span", "for this many kinds", 0x800273c8, "sltiu $v0, $v0, {}"),
    ("hiding", "invisible.also", "nor toward this kind", 0x800273d0, "addiu $v0, $zero, {}"),
    ("hiding", "crumbling.below", "a crumbling face is hidden toward a kind below", 0x80027484, "sltiu $v0, $s2, {}"),
    ("hiding", "crumbling.a", "and toward this kind", 0x80027490, "addiu $t1, $zero, {}"),
    ("hiding", "crumbling.b", "this", 0x80027498, "addiu $v0, $zero, {}"),
    ("hiding", "crumbling.c", "and this", 0x800274a0, "addiu $v0, $zero, {}"),

    ("platform", "platform.stone", "a face drawn as a stone at random", 0x80027ec8, "addiu $v0, $zero, {}"),
    ("platform", "platform.none", "a face not drawn", 0x80027ec0, "addiu $v0, $zero, {}"),

    ("marked", "marked.step", "a marked face's fade counts up this much a pass", 0x8002ded8, "addiu $v1, $v1, {}"),
    ("marked", "marked.full", "and is done at this", 0x8002dedc, "slti $v0, $v1, {}"),
    ("marked", "marked.grey", "from a channel of this", 0x8002df3c, "addiu $a3, $v0, {}"),
]

# An address the code builds from a lui and an addiu, and the table there.
PLATFORM_TABLES = {
    "single": (0x80027e40, 0x80027e44),
    "first": (0x80027e58, 0x80027e5c),
    "middle": (0x80027e80, 0x80027e84),
    "last": (0x80027e90, 0x80027e94),
}
PLATFORM_AXIS_STRIDE = (0x80027e08, 3, "v1", "s5")
PLATFORM_AXES = "xyz"
PLATFORM_MODELS = 4  # the platform's own models open a set

# The animation lists: the frame table's start and end, its second table for
# a face with a pickup on it, and the brightness cycle's start and end.
CYCLES = {
    "fire": {"frames": ((0x80026f4c, 0x80026f50), (0x80026f44, 0x80026f48))},
    "invisible": {"frames": ((0x80026fac, 0x80026fb0), (0x80026fa4, 0x80026fa8)),
                  "level": ((0x80026fc0, 0x80026fc4), (0x80026fb8, 0x80026fbc))},
    "bonus": {"frames": ((0x800270d4, 0x800270d8), (0x800270c4, 0x800270c8)),
              "shadowed": (0x800270e4, 0x800270e8),
              "level": ((0x80027044, 0x80027048), (0x80027004, 0x80027008))},
}
# The tables the game builds a file's path out of: a path per world, and the
# extensions.
PATH_TABLE = (0x8004cd68, 0x8004cd70)
EXT_TABLE = (0x8004cdd0, 0x8004cdd8)
MIRROR = 0x80000000   # the tables hold addresses without RAM's mirror bit

PHASE_SPREAD = (0x80027a98, 3, "t0", "v0")     # the phase divides the face's position by unit times this
BONUS_CYCLES = 4     # colour cycles on a level with no key: a pair per world parity, a face as built then one the ball has marked
FACE_TABLE = (0x80028e90, 0x80028e98)
LIGHT_STRIDES = ((0x8002d384, 3, "v1", "v0"), (0x8002d3b0, 3, "v1", "v0"))   # a shade's light is this many words on

NAMED = {"PLATFORM_TABLES": ("pair", PLATFORM_TABLES), "PLATFORM_AXIS_STRIDE": ("run", PLATFORM_AXIS_STRIDE),
         "CYCLES": ("pair", CYCLES), "PATH_TABLE": ("pair", PATH_TABLE), "EXT_TABLE": ("pair", EXT_TABLE),
         "PHASE_SPREAD": ("run", PHASE_SPREAD), "FACE_TABLE": ("pair", FACE_TABLE), "LIGHT_STRIDES": ("run", LIGHT_STRIDES)}


def text_at(code, addr):
    p = addr - code.base
    end = code.blob.index(b"\0", p)
    return code.blob[p:end].decode("ascii")


def entry(code, table, i):
    return code.word(table + 4 * i) | MIRROR


def copycat_pack(code, r):
    """The pack the game loads in the mode that draws the first set whatever
    the keys, in the form the disc's directory gives it.

    In that mode, and only for the level pack, the game takes the path one
    past the worlds' paths.
    """
    if r["copycat.mode"] != r["copycat.names"]:
        sys.exit("the mode that names its own pack is not the one that keeps the first set")
    path = text_at(code, entry(code, code.address(*PATH_TABLE), r["copycat.world"]))
    ext = text_at(code, entry(code, code.address(*EXT_TABLE), r["copycat.pak"]))
    return (path + ext).replace("\\", "/").split(";")[0]


def copycat_worlds(code):
    """The world each room of the copycat pack is played in on the mode's
    first round, by its number: the mode steps the world word with the room
    from the first, and the word picks the world's path out of the table,
    which keeps the worlds' paths before the pack's own path."""
    r = readings(code)
    if r["copycat.steps"] != r["copycat.mode"]:
        sys.exit("the mode whose rooms step through the worlds is not the one that names its own pack")
    paths = code.address(*PATH_TABLE)
    worlds = [text_at(code, entry(code, paths, w)).split("\\")[1] for w in range(r["copycat.world"])]
    unknown = [w for w in worlds if w not in THEMES]
    if unknown:
        sys.exit(f"the rooms step through {', '.join(unknown)}, which is no world on the disc")
    return worlds


def halfword(v):
    return v - 0x10000 if v & 0x8000 else v


def face_corners(code):
    """Where each of the six face routines puts a texture's four corners, top
    left, top right, bottom left and bottom right, for each of the four turns,
    as corners of the unit block.

    A routine takes the face's record, the block's size and centre and a
    turn, and writes the four vertices at bytes 32 to 52 of the record, in
    the order the renderer pairs them with the texture's corners.
    """
    table = code.address(*FACE_TABLE)
    m = Machine(code)
    centre = (BLOCK * 3, BLOCK * 5, BLOCK * 7)
    low = [c - BLOCK // 2 for c in centre]
    out = []
    for face in range(FACES):
        routine = 0x80000000 | code.word(table + 4 * face)
        turns = []
        for turn in range(TURNS):
            m.run(routine, [STRUCT, BLOCK, centre[0], centre[1]], [centre[2], turn], laid=[(STRUCT, UNSET)])
            if m.word(STRUCT + 4) >> 16 & 0xFF != turn:
                sys.exit(f"the routine for face {face} did not keep its turn")
            words = [m.word(STRUCT + o) for o in (32, 36, 40, 44, 48, 52)]
            zs = [words[4] & 0xFFFF, words[4] >> 16, words[5] & 0xFFFF, words[5] >> 16]
            corners = []
            for k in range(4):
                p = (halfword(words[k] & 0xFFFF), halfword(words[k] >> 16), halfword(zs[k]))
                c = [(v - lo) // BLOCK for v, lo in zip(p, low)]
                if any(v not in (0, 1) for v in c):
                    sys.exit(f"face {face}, turn {turn}: a corner landed at {p}, off the block")
                corners.append(c)
            turns.append(corners)
        out.append(turns)
    return out


def platform_table(code, r):
    """The (model, turn) each face of a moving platform's blocks draws, by the
    axis it runs along and whether the block is the only one, the first, one
    between or the last, with the model that stands for a stone at random."""
    stride = code.multiplier(*PLATFORM_AXIS_STRIDE)
    if stride != 2 * FACES * 2 * len(PLATFORM_TABLES):
        sys.exit(f"the platform tables are {stride} bytes an axis, not {2 * FACES * 2 * len(PLATFORM_TABLES)}")
    out = {"stone": r["platform.stone"]}
    for a, axis in enumerate(PLATFORM_AXES):
        out[axis] = {}
        for role, (lui, addiu) in PLATFORM_TABLES.items():
            at = code.address(lui, addiu) + a * stride
            pairs = struct.unpack(f"<{FACES * 2}h", code.read(at, FACES * 4))
            faces = []
            for f in range(FACES):
                model, turn = pairs[2 * f], pairs[2 * f + 1]
                if model == r["platform.none"]:
                    faces.append(None)
                elif model == r["platform.stone"] or 0 <= model < PLATFORM_MODELS:
                    faces.append([model, turn % TURNS])
                else:
                    sys.exit(f"a platform face names model {model}, not one of the platform's models")
            out[axis][role] = faces
    return out


def marked(r):
    """How a face the ball has marked comes to its cycle's colour: the count
    its fade steps a pass, the count it is done at and the grey it fades from."""
    if r["marked.full"] % r["marked.step"]:
        sys.exit("a marked face's fade does not come to its full count in whole passes")
    if not 0 <= r["marked.grey"] <= 255:
        sys.exit("a marked face's grey is past a channel's byte")
    return {"step": r["marked.step"], "full": r["marked.full"], "grey": r["marked.grey"]}


def cycles(code, r):
    """The animator's tables: a frame index per game frame and, where a face
    has one, a colour per frame of a second cycle to draw the texture through,
    on a level with no key a pair a world parity whose second a marked face
    takes, fading to it as `marked` says."""
    def span(start, end):
        a, b = code.address(*start), code.address(*end)
        return code.read(a, b - a)

    def colours(raw):
        words = struct.unpack_from(f"<{len(raw) // 4}I", raw)
        return [[w & 0xFF, (w >> 8) & 0xFF, (w >> 16) & 0xFF] for w in words]

    def grey(rgb):
        if any(c[0] != c[1] or c[1] != c[2] for c in rgb):
            sys.exit("a brightness cycle is not grey")
        return [c[0] for c in rgb]

    inv = CYCLES["invisible"]
    bonus = CYCLES["bonus"]
    frames = list(span(*bonus["frames"]))
    shadowed_at = code.address(*bonus["shadowed"])
    base = code.address(*bonus["level"][0])
    length_at = code.address(*bonus["level"][1])
    length = code.word(length_at)
    palette = colours(code.read(base, BONUS_CYCLES * length * 4))
    return {
        "fire": {"of": r["fire.of"], "frames": list(span(*CYCLES["fire"]["frames"]))},
        "invisible": {"frames": list(span(*inv["frames"])), "level": grey(colours(span(*inv["level"])))},
        "bonus": {"frames": frames,
                  "shadowed": list(code.read(shadowed_at, len(frames))),
                  "colour": [palette[i * length:(i + 1) * length] for i in range(BONUS_CYCLES)],
                  "marked": marked(r)},
        "spread": r["phase.unit"] * code.multiplier(*PHASE_SPREAD),
    }


def hiding(r):
    """The neighbours a face is hidden behind, not built or built unseen, by
    the kind of the block it belongs to, which picks the path the game takes.
    Of the kinds the path for every other face names, the ones it builds a
    face unseen behind rather than not at all are given apart. A single kind
    the path has no instruction for adds nothing."""
    read = lambda *keys: {r.get(k) for k in keys} - {None}
    below = lambda key: set(range(r[key]))
    start, span = r.get("invisible.from"), r.get("invisible.span")
    if (start is None) != (span is None):
        sys.exit(f"{'invisible.from' if start is None else 'invisible.span'} has no instruction on this executable "
                 "while the other end of the invisible block's range is read")
    other = below("hide.below") | read("hide.also.a", "hide.also.b", "hide.while")
    invisible = below("invisible.below") | read("invisible.also")
    if start is not None:
        invisible |= set(range(-start, -start + span))
    crumbling = below("crumbling.below") | read("crumbling.a", "crumbling.b", "crumbling.c")
    return {
        "other": sorted(other),
        "unseen": sorted(read("hide.while")),
        "kinds": {
            str(r["path.invisible"]): sorted(invisible),
            str(-r["path.crumbling"]): sorted(crumbling),
            str(-r["path.vanishing"]): [],
        },
    }


def readings(code):
    """Every number, by its id, after the checks have passed."""
    for addr, pattern, _ in CHECKS:
        code.check(addr, pattern)
    out = Readings()
    for _, key, _, addr, pattern in IMMEDIATES:
        out[key] = code.immediate(addr, pattern)
    if out["laser"] != out["laser.far"]:
        sys.exit("a laser's two ends wear different plates")
    if out["light.mode"] != out["bonus.mode"]:
        sys.exit(f"the second set of lights is for mode {out['light.mode']}, not the mode a level without a key plays in")
    for run in LIGHT_STRIDES:
        if code.multiplier(*run) != 4 * CHANNELS:
            sys.exit("a light is not three words to a shade")
    quad = (out["shadow.quad"] << 16) >> 24
    if quad != 1:
        sys.exit(f"a shadowed face shows quad {quad}, not the second")
    return out


def header(blob):
    """The header words the loader reads: a shade per face, how a stone may be
    turned, and the sizes of the model table's groups."""
    shade = struct.unpack_from(f"<{FACES}I", blob, HEADER["shade"])
    turn = struct.unpack_from("<I", blob, HEADER["turn"])[0]
    groups = struct.unpack_from(f"<{GROUPS}I", blob, HEADER["groups"])
    return {"shade": list(shade), "turn": turn, "groups": list(groups)}


def lights(blob, r):
    """The light a thing on a face takes by the face's shade, in 4096ths a
    channel: the set every mode lights from but one, and that mode's set."""
    def at(offset):
        return [list(struct.unpack_from(f"<{CHANNELS}i", blob, offset + 4 * CHANNELS * k)) for k in range(SHADES)]
    return {"arcade": at(r["light.arcade"]), "bonus": at(r["light.bonus"])}


def sets(models, groups, r):
    """The two sets of models a level draws from, resolved to texture lists:
    the first for a level with a key, the second for one without.

    A set is a group of special models, then the world's stones, then one
    model per type; the second set has the same shape with the group sizes the
    header gives it.
    """
    out = {}
    first = 0
    for name, (n_special, n_stone, n_types) in (("arcade", (groups[0], groups[1], groups[2])),
                                                 ("bonus", (groups[0], groups[3], groups[4]))):
        special = models[first:first + n_special]
        stones = models[first + n_special:first + n_special + n_stone]
        typed = models[first + n_special + n_stone:first + n_special + n_stone + n_types]
        if len(typed) != TYPES:
            sys.exit(f"the {name} set has {len(typed)} models past its stones, not {TYPES}")
        types = {}
        for t in range(1, TYPES):
            types[str(t)] = typed[r["clock.type"] if t == r["clock.alias"] else t]
        kinds = {"1": typed[1], "2": typed[2], "3": special[r["invisible"]], "4": typed[4],
                 "6": special[r["crumbling"]], "7": stones[0]}
        out[name] = {"stone": stones, "kinds": kinds, "types": types,
                     "laser": special[r["laser"]], "platform": special[:PLATFORM_MODELS]}
        first += n_special + n_stone + n_types
    return out


def tint(blob, stones, shade):
    """The one colour a world's blocks wear until their textures arrive: the mean
    of the world's stones, each as its model's first quad shows it, in the shade
    the header gives the top face."""
    return mean(blob, [stone[0] for stone in stones], shade[FACE.index("-z")])


def table(code, tgis):
    """The table the build ships under "skins" in public/objects.json.

    `tgis` maps a world id to its .TGI. The model table has to be the same in
    every world for the sets to mean anything.
    """
    r = readings(code)
    models = None
    worlds = {}
    for world, blob in tgis.items():
        m = tgi.models(blob)
        if models is None:
            models = m
        elif m != models:
            sys.exit(f"{world} names different textures for its models")
        worlds[world] = {**header(blob), "light": lights(blob, r)}
        if any(not 0 <= v < SHADES for v in worlds[world]["shade"]):
            sys.exit(f"{world} gives a face a shade past its {SHADES} lights")
    groups = next(iter(worlds.values()))["groups"]
    if any(h["groups"] != groups for h in worlds.values()):
        sys.exit("the worlds do not agree on the model table's groups")
    shadow_from = -r["shadow.from"]
    if shadow_from != r["shadow.plain"]:
        sys.exit("plain and ice faces shadow different types")
    faces = sets(models, groups, r)
    return {
        "textures": len(tgi.textures(next(iter(tgis.values())))),
        "shade": {w: h["shade"] for w, h in worlds.items()},
        "turn": {w: h["turn"] for w, h in worlds.items()},
        "turns": {"half": {"of": r["turn.half.of"], "quarters": r["turn.half"]}, "quarters": r["turn.quarters"]},
        "corners": face_corners(code),
        "sets": faces,
        "keys": {"type": r["key.type"], "kinds": r["keys.below"]},
        "copycat": copycat_pack(code, r),
        "clock": {"alias": r["clock.alias"], "type": r["clock.type"]},
        "hides": hiding(r),
        "hidden": {"kind": r["hidden.kind"], "type": r["hidden.flag"]},
        "light": {w: h["light"] for w, h in worlds.items()},
        "tint": {w: tint(tgis[w], faces["arcade"]["stone"], h["shade"]) for w, h in worlds.items()},
        "plainFrom": r["plain.from"],
        "shadow": {"from": shadow_from, "to": shadow_from + r["shadow.span"] - 1,
                   "except": [r["shadow.not.a"], r["shadow.not.b"], r["shadow.not.c"]]},
        "blend": {"3": (r["invisible.flags"] >> 8) & 3},
        "platform": platform_table(code, r),
        "cycles": cycles(code, r),
    }


def read(release=BASE, disc=None):
    """The release's executable off its image, read through its map where it has one, and its worlds' artwork."""
    d = open_release(release, disc)
    code = Code.of(release, d.read_file(RELEASES[release]["exe"]), Map.load(release) if Map.exists(release) else None)
    return code, {w: d.read_file(f"/{w}/{w}.TGI") for w in THEMES}


def show_readings(code, tgis):
    for addr, pattern, what in CHECKS:
        code.check(addr, pattern)
        print(f"  0x{code.at(addr):08x}  {what}")
    last = None
    for group, key, what, addr, pattern in IMMEDIATES:
        if group != last:
            print(f"\n{group}")
            last = group
        value = code.immediate(addr, pattern)
        print(f"  0x{code.at(addr):08x}  {'absent' if value is None else value:>6}  {what}")
    r = readings(code)
    print("\nthe corners a face routine lays a texture's top left, top right, bottom left and bottom right on")
    for face, turns in enumerate(face_corners(code)):
        for turn, corners in enumerate(turns):
            print(f"  face {face} {FACE[face]:3} turn {turn}: " + "  ".join("".join(map(str, c)) for c in corners))
    table = platform_table(code, r)
    print(f"\na moving platform's faces, (model, turn) by axis and place in the run; "
          f"model {table['stone']} is a stone at random")
    for axis in PLATFORM_AXES:
        for role, faces in table[axis].items():
            print(f"  {axis} {role:6}: " + "  ".join("-" if f is None else f"{f[0]},{f[1]}" for f in faces))
    print(f"\nthe pack that keeps the first set whatever the keys: {copycat_pack(code, r)}")
    print(f"its rooms by number, in the worlds its first round plays them in: {' '.join(copycat_worlds(code))}")
    cyc = cycles(code, r)
    fade = cyc["bonus"]["marked"]
    print(f"\nfire runs {len(cyc['fire']['frames'])} frames over its quads, the invisible block "
          f"{len(cyc['invisible']['frames'])} with a brightness cycle of {len(cyc['invisible']['level'])}, "
          f"the swirl {len(cyc['bonus']['frames'])}; a level with no key runs every face on its two chains through one of "
          f"{len(cyc['bonus']['colour'])} colour cycles of {len(cyc['bonus']['colour'][0])}, a pair a world "
          f"parity, a face as built then one the ball has marked, which fades in from a grey of {fade['grey']} "
          f"by {fade['step']} a pass to {fade['full']}; a phase steps every {cyc['spread']} units of position")
    for world, blob in tgis.items():
        h = header(blob)
        print(f"  {world:7} shade per face {h['shade']}  turn {h['turn']}  groups {h['groups']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", choices=list(RELEASES), default=BASE, help="the release whose executable is read")
    ap.add_argument("--disc", default=None, help="raw PS1 image; defaults to the release's own variable")
    ap.add_argument("--table", action="store_true", help="print the table the build ships")
    args = ap.parse_args()
    code, tgis = read(args.release, args.disc)
    if args.table:
        print(json.dumps(table(code, tgis), indent=1))
    else:
        show_readings(code, tgis)


if __name__ == "__main__":
    main()
