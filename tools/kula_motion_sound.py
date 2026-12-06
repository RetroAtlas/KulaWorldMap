"""The sound call, the voices it plays on and its table: the loader that lays
every sample of the bank out as a record of a voice's attributes, the
envelope the library packs from it and the pitch the library's own routine
turns a note into, in whichever of its two versions a disc links, the call
that takes a sound's number through its table to a sample, finds it one of
the voices, sets its two sides from the options' level, the distance and the
way the position lies, the root of the distance taken through the library's
table, lowers its note a semitone by its tag, keys it on and sends it to the
reverb under the lethargy pill, the helpers that follow a tagged voice,
lower it, cut it, cut every tagged voice or every voice, and free each voice
whose sound has ended, and the hall the loader lays the reverb out as, its
mode's preset of the SPU's reverb registers, its work area and its depth, read
in the library's routines at the disc's own addresses: "The voices", "The
pitch", "The sound call", "The helpers" and "The hall under the lethargy pill"
in docs/sound.md.
"""
import re
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

CHECKS = [
    # The loader.
    (0x8004da80, "sw $v0, 12220($gp)", "the loader starts the options' level the sound call reads"),
    (0x8004dbc8, "bne $v0, $zero, 0x8004dbf0", "a sample whose note word has the switch's bit"),
    (0x8004dbf8, "sh $t5, 13726($at)", "takes the sample note as its note"),
    (0x8004dc04, "sh $v0, 13728($at)", "and the word's other bits as its sample note"),
    (0x8004dbd8, "sh $v1, 13726($at)", "any other takes its word as its note"),
    (0x8004dbe4, "sh $t5, 13728($at)", "against the sample note"),
    (0x8004dc44, "sh $t3, 0($a3)", "every sample's record starts its left side"),
    (0x8004dc48, "sh $t3, 0($a1)", "and its right at full"),
    (0x8004dc9c, "sw $t4, 13740($at)", "its attack in the attack's mode"),
    (0x8004dca8, "sw $t2, 13744($at)", "its sustain"),
    (0x8004dcb4, "sw $t2, 13748($at)", "and its release in the other mode"),
    (0x8004dcc0, "sh $zero, 13752($at)", "its attack at a rate of nothing"),
    (0x8004dccc, "sh $t1, 13754($at)", "its decay"),
    (0x8004dcd8, "sh $t1, 13756($at)", "and its sustain at the one rate"),
    (0x8004dc80, "sh $v0, 13758($at)", "its release at its own"),
    (0x8004dce4, "sh $v0, 13760($at)", "its sustain level"),
    (0x8004dcf0, "sh $zero, 13762($at)", "and its two envelope words at nothing"),
    (0x8004dcfc, "sh $zero, 13764($at)", ""),
    # The library's attributes.
    (0x8006c204, "sltiu $s2, $s1, 1", "the library sets every attribute of a record whose mask is nothing"),
    (0x8006c248, "sh $a0, 4($v0)", "the pitch word into the voice's pitch"),
    (0x8006c264, "sh $v0, 0($s5)", "keeps the sample note"),
    (0x8006c28c, "jal 0x8006c7d0", "turns the note against it into a pitch"),
    (0x8006c2a4, "sh $v0, 4($v1)", "and writes that over the pitch word"),
    (0x8006c4cc, "sh $a0, 8($v0)", "writes the record's two envelope words"),
    (0x8006c4f8, "sh $a0, 10($v0)", ""),
    (0x8006c53c, "addiu $v0, $zero, 5", "an attack in this mode alone is exponential"),
    (0x8006c574, "sh $v1, 8($a0)", "the attack's rate over the first word"),
    (0x8006c5c0, "sh $v0, 8($a0)", "the decay's rate"),
    (0x8006c604, "addiu $v0, $zero, 5", "a sustain in this mode rises exponentially"),
    (0x8006c614, "addiu $v0, $zero, 1", "in this mode linearly"),
    (0x8006c628, "addiu $v0, $zero, 7", "and in this mode falls exponentially"),
    (0x8006c678, "sh $v1, 10($a0)", "the sustain's rate over the second word"),
    (0x8006c6bc, "addiu $v0, $zero, 3", "a release in this mode adds no bit"),
    (0x8006c6f4, "sh $v0, 10($a0)", "the release's rate"),
    (0x8006c740, "sh $v0, 8($v1)", "and the sustain level over the first"),
    # The sound call.
    (0x8004ddd8, "sw $a0, 8400($gp)", "the sound call takes its number for the sample"),
    (0x8004dde0, "beq $v0, $zero, 0x8004de00", "and keeps it so at the bound or past it"),
    (0x8004ddfc, "sw $v0, 8400($gp)", "else takes the sample the table's halfword for the number gives"),
    (0x8004de08, "bltz $v0, 0x8004e16c", "plays nothing for a sample below nothing"),
    (0x8004de30, "lw $v0, -17272($at)", "at each voice's sample word"),
    (0x8004de38, "beq $v0, $a0, 0x8004de70", "for one that is free"),
    (0x8004de68, "bne $v1, $v0, 0x8004e16c", "and with none free plays nothing"),
    (0x8004de70, "lh $v0, 0($a2)", "copies the position it is handed"),
    (0x8004de80, "lh $v0, 2($a2)", "three halfwords"),
    (0x8004de8c, "lh $v0, 4($a2)", ""),
    (0x8004de98, "jal 0x80060890", "squares each axis"),
    (0x8004dea0, "lw $v1, 12220($gp)", "reads the options' level"),
    (0x8004dea8, "mult $s1, $v1", "times the volume it is handed"),
    (0x8004dee0, "jal 0x800600b8", "takes the root of the squares' sum"),
    (0x8004dee4, "subu $s1, $v0, $v1", "and the level, over the divisor toward nothing"),
    (0x8004def4, "slt $v1, $s1, $v1", "the fall-off is the root times three"),
    (0x8004df00, "sw $s1, 8392($gp)", "or the level where that is less"),
    (0x8004df0c, "bne $a2, $zero, 0x8004df40", "at a fall-off of nothing"),
    (0x8004df28, "sh $s1, 13714($at)", "both sides are the level"),
    (0x8004df34, "sh $s1, 13712($at)", ""),
    (0x8004df40, "lw $v0, 12232($gp)", "else at a swap word of nothing"),
    (0x8004df48, "beq $v0, $zero, 0x8004dfd0", ""),
    (0x8004df4c, "subu $v1, $s1, $a2", "the level less the fall-off"),
    (0x8004dfd8, "lw $v0, 0($a1)", "times the position's x"),
    (0x8004dfe0, "mult $v0, $v1", ""),
    (0x8004dff0, "div $v0, $a2", "over the fall-off"),
    (0x8004e004, "addu $v0, $v1, $v0", "is added for the right side"),
    (0x8004e010, "sh $v0, 13714($at)", ""),
    (0x8004e038, "subu $v1, $v1, $v0", "and taken off for the left"),
    (0x8004e044, "sh $v1, 13712($at)", ""),
    (0x8004df90, "sh $v0, 13712($at)", "where the swap word stands the sum goes to the left"),
    (0x8004dfc4, "sh $v1, 13714($at)", "and the difference to the right"),
    (0x8004e064, "sw $zero, 13708($at)", "the call sets every attribute of the sample's record"),
    (0x8004e074, "sw $v0, 13704($at)", "on the voice found"),
    (0x8004e07c, "slt $s0, $v0, $s3", "a tag past the threshold"),
    (0x8004e0a4, "sh $v0, 13726($at)", "lowers the record's note"),
    (0x8004e0b8, "jal 0x8006c1d0", "for the voice's attributes"),
    (0x8004e0f0, "sh $v0, 13726($at)", "and puts it back"),
    (0x8004e0f8, "addiu $a0, $zero, 1", "the call keys the voice on"),
    (0x8004e0fc, "jal 0x8006b9b0", ""),
    (0x8004e110, "bne $v0, $zero, 0x8004e124", "and where the lethargy pill's mode word stands"),
    (0x8004e120, "addu $a0, $zero, $zero", "or does not"),
    (0x8004e128, "jal 0x8006b510", "turns the voice's reverb on or off"),
    (0x8004e12c, "sllv $a1, $s2, $a1", "by the voice's own bit"),
    (0x8004e150, "sw $s3, -17280($at)", "and keeps the tag"),
    (0x8004e15c, "sw $s1, -17276($at)", "the level"),
    (0x8004e168, "sw $v0, -17272($at)", "and the sample in the voice's entry"),
    # The helpers.
    (0x8004e2f4, "beq $v0, $a0, 0x8004e330", "the follow finds the voice whose tag it is handed"),
    (0x8004e344, "lw $s1, -17276($at)", "takes the level the call kept, and sets the two sides from it as the call does"),
    (0x8004e464, "addiu $v0, $zero, 3", "set as the voice's two sides alone"),
    (0x8004e474, "jal 0x8006c1d0", ""),
    (0x8004e584, "beq $v0, $a0, 0x8004e5c0", "the fade finds the voice whose tag it is handed"),
    (0x8004e5c8, "jal 0x8006c9d0", "reads its two sides"),
    (0x8004e5ec, "sh $zero, 16($sp)", "no lower than nothing"),
    (0x8004e60c, "sh $zero, 18($sp)", ""),
    (0x8004e658, "sh $a1, 13714($at)", "and writes the left into the right side"),
    (0x8004e664, "sh $a2, 13712($at)", "and the right into the left"),
    (0x8004e6b0, "beq $v0, $a0, 0x8004e6ec", "the cut finds the voice whose tag it is handed"),
    (0x8004e708, "sw $v1, -17272($at)", "frees its sample word"),
    (0x8004e718, "jal 0x8006b9b0", "and keys it off"),
    (0x8004e74c, "jal 0x8006c144", "the cut of the tagged voices reads every voice's key status"),
    (0x8004e770, "beq $v0, $zero, 0x8004e7b0", "passes over one that is off"),
    (0x8004e788, "beq $v0, $zero, 0x8004e7b0", "and one whose tag is nothing"),
    (0x8004e798, "sw $s4, -17272($at)", "frees the rest"),
    (0x8004e7a8, "jal 0x8006b9b0", "and keys them off"),
    (0x8004e804, "jal 0x8006c144", "the cut of every voice reads their key status"),
    (0x8004e828, "beq $v0, $zero, 0x8004e850", "passes over one that is off"),
    (0x8004e838, "sw $s4, -17272($at)", "frees the rest"),
    (0x8004e848, "jal 0x8006b9b0", "and keys them off"),
    (0x8004e1b4, "jal 0x8006c144", "the reaper reads every voice's key status"),
    (0x8004e1e8, "bne $v0, $zero, 0x8004e1fc", "frees a voice whose status is off"),
    (0x8004e1f0, "sw $s6, 0($s0)", ""),
    (0x8004e200, "bne $v0, $s5, 0x8004e210", "keys off one keyed on whose envelope has ended"),
    (0x8004e208, "jal 0x8006b9b0", ""),
    (0x8004e218, "bne $v1, $v0, 0x8004e274", "and one keyed off whose envelope is on"),
    (0x8004e228, "sw $s6, 0($s0)", "it frees"),
    (0x8004e230, "lw $v0, 0($s0)", "reads its sample word back"),
    (0x8004e244, "sh $zero, 13714($at)", "and writes nothing through it into both sides"),
    (0x8004e250, "sh $zero, 13712($at)", ""),
    (0x8004e268, "sw $s5, 13708($at)", "as the voice's two sides alone"),
    (0x8004e26c, "jal 0x8006c1d0", ""),
    (0x80040ca4, "jal 0x8004e18c", "the level's loop runs the reaper once a pass"),
    (0x800371dc, "jal 0x8004e730", "a press of Start, which asks the pause, cuts the tagged voices"),
    (0x80041ba0, "jal 0x8004e730", "as the outcome's first frame does"),
    (0x8004069c, "jal 0x8004e7e8", "and once the level's loop returns every voice is cut"),
    # The hall.
    (0x8004dab8, "sw $v0, 23392($at)", "the loader lays the reverb's mode in its attributes"),
    (0x8004dac4, "sh $v0, 23396($at)", "its depth on the left"),
    (0x8004dacc, "sh $v0, 23398($at)", "and on the right"),
    (0x8004db0c, "sw $zero, 11300($gp)", "and their mask at nothing, which sets every one"),
    (0x8004db08, "sw $zero, 20856($at)", "the CD's reverb word at nothing in the common attributes"),
    (0x8004db50, "lw $a0, 23392($a0)", "clears the work area of the mode it reads back"),
    (0x8004db58, "jal 0x8006b800", ""),
    (0x8004dd38, "lui $a0, 0x000a", "hands the common attributes to the library"),
    (0x8004dd3c, "addiu $a0, $a0, 20836", ""),
    (0x8004dd54, "jal 0x8006bcf0", ""),
    (0x8004dd5c, "lui $a0, 0x000a", "the reverb's call to its mode"),
    (0x8004dd60, "addiu $a0, $a0, 23388", ""),
    (0x8004dd64, "jal 0x8006aae0", ""),
    (0x8004dd74, "lui $a0, 0x000a", "then to its depth"),
    (0x8004dd78, "addiu $a0, $a0, 23388", ""),
    (0x8004dd7c, "jal 0x8006b490", ""),
    (0x8004dd84, "jal 0x8006a900", "and turns the reverb on"),
]
IMMEDIATES = [
    ("the voices", "sound.level", "the loader starts the options' level at this", 0x8004da7c, "addiu $v0, $zero, {}"),
    ("the voices", "sound.sample", "and plays every sample against this sample note", 0x8004db78, "addiu $t5, $zero, {}"),
    ("the voices", "sound.full", "its two sides starting at this, the SPU's full", 0x8004db80, "addiu $t3, $zero, {}"),
    ("the voices", "sound.switch", "a note word with this bit is the sample note", 0x8004dbc4, "andi $v0, $v1, {}"),
    ("the voices", "sound.switch.rest", "in its bits under it", 0x8004dbcc, "andi $v0, $v1, {}"),
    ("the voices", "sound.attack", "every record's attack in this mode, linear and rising", 0x8004db7c, "addiu $t4, $zero, {}"),
    ("the voices", "sound.falls", "its sustain and its release in this mode, linear and falling", 0x8004db84,
     "addiu $t2, $zero, {}"),
    ("the voices", "sound.rate", "its decay and its sustain at this rate", 0x8004db88, "addiu $t1, $zero, {}"),
    ("the voices", "sound.release", "its release at this rate", 0x8004dc74, "addiu $v0, $zero, {}"),
    ("the voices", "sound.sustain", "and its sustain level this", 0x8004dc84, "addiu $v0, $zero, {}"),
    ("the voices", "spu.attack.shift", "the library lays the attack's rate this many bits up the first envelope word",
     0x8006c56c, "sll $v0, $v0, {}"),
    ("the voices", "spu.decay.most", "takes a decay's rate past this as this", 0x8006c59c, "addiu $a1, $zero, {}"),
    ("the voices", "spu.decay.shift", "and lays it this many bits up", 0x8006c5b4, "sll $v1, $a1, {}"),
    ("the voices", "spu.sustain.most", "a sustain's rate past this as this", 0x8006c5e8, "addiu $a1, $zero, {}"),
    ("the voices", "spu.sustain.falls", "a sustain in a mode it does not test falls linearly, the bit this",
     0x8006c5f0, "addiu $a2, $zero, {}"),
    ("the voices", "spu.sustain.shift", "laid this many bits up the second word", 0x8006c670, "sll $v0, $v0, {}"),
    ("the voices", "spu.release.most", "a release's rate past this as this", 0x8006c6a0, "addiu $a1, $zero, {}"),
    ("the voices", "spu.level.most", "and a sustain level past this as this", 0x8006c71c, "addiu $a1, $zero, {}"),

    ("the sound call", "sound.bound", "the call takes a number under this through its table", 0x8004dddc,
     "slti $v0, $a0, {}"),
    ("the sound call", "sound.free", "a voice whose sample word is this is free", 0x8004de0c, "addiu $a0, $zero, {}"),
    ("the sound call", "sound.search", "its search's loop tests the voices under this, and the one past them after",
     0x8004de44, "slti $v0, $v1, {}"),
    ("the sound call", "sound.tag", "a tag past this lowers the voice's note", 0x8004e078, "ori $v0, $zero, {}"),
    ("the sound call", "sound.tag.down", "by this", 0x8004e098, "addiu $v0, $v0, {}"),
    ("the sound call", "sound.tag.back", "and puts it back by this after", 0x8004e0e4, "addiu $v0, $v0, {}"),

    ("the helpers", "follow.centred", "at a fall-off of nothing the follow's two sides are the kept level shifted "
     "down by this", 0x8004e3b0, "sra $v0, $s1, {}"),
    ("the helpers", "follow.right", "else its right side the call's shifted down by this", 0x8004e3fc,
     "sra $v0, $v0, {}"),
    ("the helpers", "follow.left", "and its left by this", 0x8004e434, "sra $v1, $v1, {}"),
    ("the helpers", "fade.left", "the fade lowers the left side by this", 0x8004e5d8, "addiu $v0, $v0, {}"),
    ("the helpers", "fade.right", "and the right", 0x8004e5f8, "addiu $v0, $v0, {}"),
    ("the helpers", "cut.free", "the cut frees a voice's sample word with this", 0x8004e6f4, "addiu $v1, $zero, {}"),
    ("the helpers", "cut.tagged.free", "as the cut of the tagged voices does", 0x8004e758, "addiu $s4, $zero, {}"),
    ("the helpers", "cut.all.free", "and the cut of every voice", 0x8004e810, "addiu $s4, $zero, {}"),
    ("the helpers", "reap.ended", "the reaper keys off a voice whose status is this", 0x8004e1c4,
     "addiu $s5, $zero, {}"),
    ("the helpers", "reap.cut", "and silences and frees one whose status is this", 0x8004e214, "addiu $v0, $zero, {}"),
    ("the helpers", "reap.voices", "over this many voices", 0x8004e280, "slti $v0, $s2, {}"),

    ("the hall", "reverb.mode", "the loader lays the reverb's mode at this", 0x8004dab0, "addiu $v0, $zero, {}"),
    ("the hall", "reverb.depth", "and its depth at this", 0x8004dabc, "addiu $v0, $zero, {}"),
    ("the hall", "reverb.on", "turning it on with this", 0x8004dd88, "addiu $a0, $zero, {}"),
    ("the hall", "reverb.send", "the call sends a voice to it with this where the lethargy pill's mode word stands",
     0x8004e114, "addiu $a0, $zero, {}"),
]
MULTIPLIERS = [
    ("the sound call", "sound.falloff", "the fall-off is the root of the squares' sum times this", 0x8004dee8, 2,
     "v0", "v1"),
    ("the helpers", "follow.falloff", "as the follow's fall-off is", 0x8004e38c, 2, "v0", "a1"),
]
DIVISORS = [
    ("the sound call", "sound.over", "the volume times the options' level over this is the level", 0x8004deb0,
     "lui $v0, {}", 0x8004deb4, "ori $v0, $v0, {}", 0x8004dedc, "sra $v0, $t0, {}"),
]
GREYS = []
SCANS = []

SOUND_TABLE = (0x8004ddec, 0x8004ddf4)      # the table of samples by number, a lui and the load after it
SOUND_REVERB = (0x8004e104, 0x8004e108)     # the lethargy pill's mode word the reverb send reads
SOUND_SWAP = (0x800a5f00, 12232)            # the swap word the sides read, and its offset from gp
NAMED = {"SOUND_TABLE": ("pair", SOUND_TABLE), "SOUND_REVERB": ("pair", SOUND_REVERB),
         "SOUND_SWAP": ("offset", SOUND_SWAP)}

# The calls whose routines are read at their own addresses, past the map.
NOTE_CALL = 0x8006c28c
ROOT_CALL = 0x8004dee0
ENVELOPE_AT = (0x8006c4cc, 0x8006c4f8)     # the library writes the record's two envelope words
SWAP_READ = 0x8004df40

EXPONENTIAL_ATTACK = 5    # the library's one attack mode that is not linear
SUSTAINS_TESTED = (5, 1, 7)
EXPONENTIAL_RELEASE = 7
ENDED, RELEASED = 3, 2    # the SPU's key statuses: keyed on with the envelope ended, keyed off with it on
KEYED_OFF = 1             # the reaper's pass that keys off a voice whose sound has ended, which the next frees
SILENCED = 1              # and the pass that silences a voice keyed off
HIGH = 128                # a note word's high bytes under the switch's bit
HALFWORD = 0xFFFF
UNTAGGED = 0              # the tag of a call made with none, which the cuts of the tagged voices pass over

SEND_CALL = 0x8004e128    # the call hands the library's send a voice
MODE_CALL = 0x8004dd64    # the loader hands its attributes to the library's mode
DEPTH_CALL = 0x8004dd7c   # and to its depth
SWITCH_CALL = 0x8004dd84  # and turns the reverb on
CLEAR_CALL = 0x8004db58   # having cleared the mode's work area
COMMON_CALL = 0x8004dd54  # and handed the library its common attributes
HALL_PAIRS = ((0x8004dd5c, 0x8004dd60), (0x8004dd74, 0x8004dd78))     # the attributes handed the mode and the depth
COMMON_PAIR = (0x8004dd38, 0x8004dd3c)
MODE_STORE, MASK_STORE, CD_STORE = 0x8004dab8, 0x8004db0c, 0x8004db08
DEPTH_STORES = (0x8004dac4, 0x8004dacc)
RESET = {"jp": (0x8003fc70, 0x8003fc98)}    # a release's main routine's call of a reset ahead of its call of the loader

SPU = 0x1F801C00          # the SPU's registers, each below by its offset from here
SPU_DEPTH = (0x184, 0x186)    # the reverb's output volumes
SPU_SEND = (0x198, 0x19A)     # the voices sent to it, a bit a voice
SPU_START = 0x1A2         # its work area's start
SPU_REGISTERS = 0x1C0     # the first of its 32 registers
SPU_CONTROL = 0x1AA
REVERB_ON, CD_REVERB = 0x80, 0x04     # the control word's bits for the reverb and for the CD's reverb
REGISTERS = ("dAPF1", "dAPF2", "vIIR", "vCOMB1", "vCOMB2", "vCOMB3", "vCOMB4", "vWALL", "vAPF1", "vAPF2", "mLSAME",
             "mRSAME", "mLCOMB1", "mRCOMB1", "mLCOMB2", "mRCOMB2", "dLSAME", "dRSAME", "mLDIFF", "mRDIFF", "mLCOMB3",
             "mRCOMB3", "mLCOMB4", "mRCOMB4", "dLDIFF", "dRDIFF", "mLAPF1", "mRAPF1", "mLAPF2", "mRAPF2", "vLIN", "vRIN")
VOLUME = "v"              # a register named so is a signed volume, the rest offsets in the work area's units
JUMPS = re.compile(r"(b\w+|j|jr|jalr) ")    # an instruction that leaves the straight line
BRANCHES = re.compile(r"(b\w+|j) ")         # one that goes to a place in its own routine


def immediates(own, at, rows, listing):
    """The readings of a routine at its entry `at`, every instruction of `listing` matched at its offset, a check where
    it names no key, its row kept for the printout where it says what it is and is no branch, a call's routine as an
    address."""
    out = {}
    for offset, pattern, key, what in listing:
        value = own.immediate_at(at + offset, pattern)
        if key is not None:
            out[key] = value
            if what and not BRANCHES.match(pattern):
                rows.append((what, at + offset, f"0x{value:08x}" if pattern.startswith("jal ") else value))
    return out


def divided(own, at, rows, hi, lo, sa, what, regs):
    """The divisor a routine's reciprocal at its two offsets and its shift stand for, its row kept."""
    word = own.joined(at + hi, f"lui ${regs[0]}, {{}}", at + lo, f"ori ${regs[0]}, ${regs[0]}, {{}}")
    value = round(2 ** (32 + own.immediate_at(at + sa, f"sra ${regs[1]}, ${regs[2]}, {{}}")) / word)
    rows.append((what, at + hi, value))
    return value


def halves(own, at, rows, hi, lo, count, what, signed):
    """The `count` halfwords a routine's lui and its load at their offsets reach, its row kept."""
    where = own.address(at + hi, at + lo)
    if not own.holds(where, 2 * count):
        sys.exit(f"0x{at + hi:08x} reaches 0x{where:08x}, where {count} halfwords run past the executable")
    rows.append((f"{what}, at 0x{where:08x}", at + hi, count))
    return list(struct.unpack(f"<{count}{'h' if signed else 'H'}", own.read(where, 2 * count)))


TABLED = (
    (0x00, "addu $a3, $a3, $a1", None, "the tabled version sums the two notes' low bytes"),
    (0x10, "srl $v0, $v1, {}", "carry", "the sum carries a semitone at this many bits"),
    (0x14, "addu $a2, $a2, $v0", None, "into the note's high byte"),
    (0x18, "subu $a2, $a2, $a0", None, "less the sample note's high byte"),
    (0x28, "andi $a3, $v1, {}", "fine", "the sum's bits under the carry pick the fine step"),
    (0x3c, "addiu $a2, $a1, {}", "base", "the octaves the semitones make, less this, is the shift"),
    (0x5c, "addiu $v1, $a0, {}", "wrap", "a remainder under nothing takes this"),
    (0x60, "addiu $a2, $a1, {}", "below", "and the shift this"),
    (0x90, "mult $v1, $v0", None, "the semitone's entry times the fine step's entry"),
    (0xa4, "sra $a1, $t0, {}", "shift", "shifted down by this"),
    (0xac, "addiu $a1, $zero, {}", "most", "a shift of nothing or more gives this"),
    (0xbc, "sllv $v0, $v0, $v1", None, "else the bit under the shift"),
    (0xc0, "addu $a1, $a1, $v0", None, "is added"),
    (0xc4, "srlv $a1, $a1, $a0", None, "before the shift down"),
)


def tabled_routine(own, at, rows):
    """The tabled version's readings and its two tables, held to each other: the octave twelve semitones, its carry
    the fine table's size, and a remainder under nothing taken an octave up with the shift one more."""
    t = immediates(own, at, rows, TABLED)
    t["semitones"] = divided(own, at, rows, 0x04, 0x08, 0x34, "semitones to an octave, by the reciprocal",
                             ("a1", "v0", "t0"))
    t["notes"] = halves(own, at, rows, 0x74, 0x7c, t["semitones"], "the semitones' table", False)
    t["fines"] = halves(own, at, rows, 0x80, 0x88, 1 << t["carry"], "the fine steps' table", False)
    if t["fine"] != (1 << t["carry"]) - 1 or t["wrap"] != t["semitones"] or t["below"] != t["base"] - 1:
        sys.exit(f"the routine at 0x{at:08x} does not split a note into its octave, its semitone and its fine step")
    return t


def tabled_pitch(t, sample, note):
    """The pitch the tabled version gives a note word against the sample note: the note's high byte, with the carry of
    the two low bytes' sum, less the sample note's high byte is the semitones, split into octaves toward minus infinity,
    and the semitone's entry of one table times the fine step's entry of the other, shifted down, then shifted down by
    the octaves' distance under the base with the bit under that shift added first, is the pitch, the most at the base
    or past it."""
    low = (note & 0xFF) + (sample & 0xFF)
    octave, semitone = divmod((note >> 8) + (low >> t["carry"]) - (sample >> 8), t["semitones"])
    shift = -t["base"] - octave
    if shift <= 0:
        return t["most"]
    product = t["notes"][semitone] * t["fines"][low & t["fine"]] >> t["shift"]
    return (product + (1 << (shift - 1))) >> shift


STEPPED = (
    (0x00, "addiu $sp, $sp, -8", None, "the stepped version"),
    (0x08, "sll $a0, $a0, {}", "fine", "lays the sample note's high byte this many bits up its low byte"),
    (0x18, "sll $a2, $a2, {}", "fine.note", "and the note's high byte"),
    (0x24, "subu $a2, $a2, $a0", None, "takes their difference"),
    (0x30, "subu $a1, $zero, $a2", None, "and its size"),
    (0x64, "subu $v1, $a1, $v0", None, "less the octaves is the rest"),
    (0x68, "addiu $v0, $zero, {}", "one", "a note above starts from this"),
    (0x70, "sllv $v0, $v0, $a0", None, "shifted up by the octaves"),
    (0x78, "addiu $v0, $zero, {}", "octave.rest", "a note under with a rest takes it from this"),
    (0x7c, "addiu $a0, $a0, 1", None, "an octave further down"),
    (0x84, "addiu $v0, $zero, {}", "one.under", "and starts from this"),
    (0x88, "srav $v0, $v0, $a0", None, "shifted down by the octaves"),
    (0x8c, "andi $a2, $v0, {}", "base", "the base kept to these bits"),
    (0x90, "addiu $a0, $zero, {}", "step", "the multiplier starts at this"),
    (0x98, "sll $a3, $a2, {}", "shift", "the base at one is shifted up by this"),
    (0xac, "srl $v1, $v0, {}", "quarter", "the rest shifted down by this is the steps"),
    (0xb0, "andi $t0, $v0, {}", "part", "and its bits under them the part of a step"),
    (0xe0, "srl $a0, $a0, {}", "shift.step", "each step the multiplier times the step's ratio, shifted down by this"),
    (0x108, "srl $v0, $v0, {}", "quarter.part", "the step's gain shifted down by this"),
    (0x10c, "mult $v0, $t0", None, "times the part"),
    (0x114, "addu $v0, $a3, $t1", None, "added to the base times the multiplier"),
    (0x118, "srl $v1, $v0, {}", "shift.out", "shifted down by this is the pitch"),
    (0x11c, "sltiu $v0, $v1, {}", "past", "under this"),
    (0x128, "addiu $v1, $zero, {}", "most", "or this"),
)


def stepped_routine(own, at, rows):
    """The stepped version's readings, held to each other: the octave twelve semitones of a note's low byte's steps,
    one shift for the note and the sample note, one start, one step and its ratio, one shift for the multiplier and the
    pitch, the steps a quarter of a semitone and the most the one under what it tests."""
    t = immediates(own, at, rows, STEPPED)
    t["octave"] = divided(own, at, rows, 0x34, 0x38, 0x48, "steps to an octave, by the reciprocal", ("v0", "v1", "t1"))
    octave = own.multiplier(at + 0x54, 3, "a0", "v0")
    ratio = own.multiplier(at + 0xc4, 7, "a0", "a0")
    rows.append(("an octave's steps, as the octaves are taken off", at + 0x54, octave))
    rows.append(("the step's ratio, as a run of shifts and adds", at + 0xc4, ratio))
    if len({t["fine"], t["fine.note"]}) != 1 or len({t["octave"], octave, t["octave.rest"]}) != 1 \
            or t["octave"] != 12 << t["fine"] or len({t["one"], t["one.under"], 1 << t["shift"]}) != 1 \
            or ratio != t["step"] or len({t["shift"], t["shift.step"], t["shift.out"]}) != 1 \
            or len({t["quarter"], t["quarter.part"]}) != 1 or t["part"] != (1 << t["quarter"]) - 1 \
            or 1 << t["quarter"] != 1 << t["fine"] >> 2 or t["base"] != HALFWORD or t["past"] != t["most"] + 1:
        sys.exit(f"the routine at 0x{at:08x} does not step a note up from its octave a quarter of a semitone at a time")
    return t


def stepped_pitch(t, sample, note):
    """The pitch the stepped version gives a note word against the sample note: the note less the sample note, in a
    note's low byte's steps, gives octaves and a rest, one shifted up by the octaves of a note above or down by those of
    a note under is the base, kept to a halfword, an octave further down with the rest taken from the octave where a
    note under does not end on one, and the base times a multiplier stepped up by the step's ratio a quarter of a
    semitone at a time, from the quarter the rest reaches toward the next by the part of a step left, is the pitch, at
    the most."""
    fine = t["fine"]
    gap = ((note >> 8) << fine) + (note & 0xFF) - ((sample >> 8) << fine) - (sample & 0xFF)
    octaves, rest = divmod(abs(gap), t["octave"])
    if gap < 0 and rest:
        octaves, rest = octaves + 1, t["octave"] - rest
    base = (t["one"] << octaves if gap >= 0 else t["one"] >> octaves) & t["base"]
    below, step = base << t["shift"], t["step"]
    above = base * step
    for _ in range(rest >> t["quarter"]):
        below = base * step
        step = t["step"] * step >> t["shift"]
        above = base * step
    pitch = (below + ((above - below) >> t["quarter"]) * (rest & t["part"])) >> t["shift"]
    return min(pitch, t["most"])


VERSIONS = {"addu $a3, $a3, $a1": ("tabled", tabled_routine, tabled_pitch),
            "addiu $sp, $sp, -8": ("stepped", stepped_routine, stepped_pitch)}


def note_routine(code):
    """The library's routine that turns a note into a pitch on this executable, which the attributes' routine calls,
    read at its own address: its version by the instruction it opens with, the readings the version rests on, the rows
    of the printout and the function that gives a note's pitch."""
    at = code.immediate(NOTE_CALL, "jal {}")
    own = code.own()
    if not own.holds(at) or own.text(at) not in VERSIONS:
        sys.exit(f"the attributes' routine turns a note into a pitch at 0x{at:08x}, which opens with neither version "
                 "of the library's routine this reads")
    name, reader, pitch = VERSIONS[own.text(at)]
    rows = []
    return name, reader(own, at, rows), rows, pitch


def pitches(code, sample):
    """The pitch every whole note word under the switch's bit plays at against the sample note, by its high byte."""
    _, t, _, pitch = note_routine(code)
    return [pitch(t, sample, high << 8) for high in range(HIGH)]


ROOT = (
    (0x00, "mtc2 $a0, lzcs", None, "the root has the sum's leading zeros counted"),
    (0x10, "addiu $at, $zero, {}", "none", "a count of this, a sum of nothing, is a root of nothing"),
    (0x20, "addiu $at, $zero, {}", "even", "the count is taken down to even"),
    (0x28, "addiu $t1, $zero, {}", "top", "the shift up is this less the count"),
    (0x30, "sra $t1, $t1, {}", "half", "shifted down by this"),
    (0x34, "addi $t3, $t2, {}", "lay", "the sum is shifted up by the count less this"),
    (0x48, "addiu $t3, $zero, {}", "lay.down", "or down by this less the count"),
    (0x54, "addi $t4, $t4, {}", "first", "and what that leaves less this is the entry"),
    (0x6c, "sllv $t5, $t5, $t1", None, "the entry is shifted up"),
    (0x70, "srl $v0, $t5, {}", "shift", "and down by this"),
)


def root_routine(code):
    """The library's square root on this executable, which the call takes the distance by, read at its own address:
    the sum's leading zeros, taken down to even, lay it so that its highest bits less a first index are an entry of a
    table, and the entry shifted up by half the zeros under the top and down again is the root, a sum of nothing having
    none. Its readings are held to each other, a count of 32 none, the count taken down to even, the shift up the top
    bit's place halved and the sum laid both ways at one place; with them come its table, an entry a value of those
    bits from the first index, and the rows of the printout."""
    at = code.immediate(ROOT_CALL, "jal {}")
    own = code.own()
    rows = []
    t = immediates(own, at, rows, ROOT)
    if t["none"] != 32 or t["even"] != -2 or t["top"] != 31 or t["half"] != 1 or t["lay.down"] != -t["lay"]:
        sys.exit(f"the routine at 0x{at:08x} does not take a root by the sum's leading zeros")
    bits = t["none"] + t["lay"]
    t["table"] = halves(own, at, rows, 0x5c, 0x64, (1 << bits) + t["first"], "the root's table", True)
    return t, rows


def root(r):
    """The square root as the call takes it: the bits of the sum the table is indexed by, the first index, the shift
    down and the table."""
    t = r["sound.root"]
    return {"bits": t["none"] + t["lay"], "from": -t["first"], "shift": t["shift"], "table": t["table"]}


SEND = (
    (0x08, "addiu $a2, $zero, {}", "low", "the library's send names the register a voice's bit goes into"),
    (0x0c, "jal {}", "bits", "for the routine that writes it"),
    (0x10, "addiu $a3, $zero, {}", "high", "and the one its bits past a halfword go into"),
)
BITS = (
    (0x00, "addu $t1, $a0, $zero", None, "which keeps the word it is handed"),
    (0x4c, "addiu $t3, $zero, {}", "on", "at this"),
    (0x50, "beq $t1, $t3, {}", "set", "sets the voice's bit"),
    (0x64, "beq $t1, $zero, {}", "clear", "and at nothing clears it"),
    (0x110, "or $v0, $v0, $t0", None, "or-ing it into the register"),
    (0x1d0, "nor $a0, $zero, $t0", None, "or masking it out"),
    (0x1d4, "and $v0, $v0, $a0", None, ""),
)
MODE = (
    (0x40, "lw $s3, 0($s2)", None, "the library's mode reads the attributes' mask"),
    (0x48, "sltiu $s5, $s3, 1", None, "a mask of nothing setting every one"),
    (0x60, "lw $s0, {}($s2)", "field", "and the mode at this offset in them"),
    (0x80, "sltiu $v0, $s0, {}", "modes", "one of this many"),
    (0x9c, "jal {}", "check", "refused where the area check finds its work area allocated"),
    (0xa4, "beq $v0, $zero, {}", "free", ""),
    (0xb4, "addiu $a2, $sp, {}", "copy", "copies the mode's preset onto its stack, this far up it"),
    (0xb8, "addiu $a1, $zero, {}", "count", "this many bytes and one"),
    (0x35c, "beq $s4, $zero, {}", "kept", "and where it sets the mode, past the depth the attributes give"),
    (0x380, "beq $s7, $zero, {}", "off", "with the reverb off or on"),
    (0x394, "j {}", "on", ""),
    (0x40c, "sh $zero, {}($v0)", "left", "lays the reverb's depth at nothing on the left"),
    (0x410, "sh $zero, {}($v0)", "right", "and on the right"),
    (0x43c, "jal {}", "writer", "hands the copy to the writer of the reverb's registers"),
    (0x440, "addiu $a0, $sp, {}", "handed", ""),
    (0x468, "addiu $a0, $zero, {}", "start", "and writes the mode's start into this register"),
    (0x474, "jal {}", "register", ""),
)
REGISTER = (
    (0x00, "bne $a2, $zero, {}", None, "through the library's write of a register"),
    (0x04, "sll $v0, $a0, 1", None, "by its number"),
    (0x1c, "sh $a1, 0($v0)", None, "of the value as it stands"),
)
DEPTH = (
    (0x08, "sltiu $a2, $a1, 1", None, "the library's depth sets both sides at a mask of nothing"),
    (0x24, "lhu $v1, {}($a0)", "left", "the left from this offset in the attributes"),
    (0x2c, "sh $v1, {}($v0)", "out.left", "into this register"),
    (0x58, "lhu $v1, {}($a0)", "right", "and the right from this"),
    (0x60, "sh $v1, {}($v0)", "out.right", "into this one"),
)
SWITCH = (
    (0x14, "addiu $v0, $zero, {}", "on", "the library's switch turns the reverb on at this"),
    (0x18, "beq $s0, $v0, {}", "turn", ""),
    (0x64, "jal {}", "check", "where the area check finds its work area free"),
    (0x6c, "beq $v0, $zero, {}", "free", ""),
    (0xa0, "lhu $v0, {}($v1)", "control", "setting a bit of the control word"),
    (0xac, "ori $v0, $v0, {}", "bit", "this one"),
    (0xb0, "sh $v0, {}($v1)", "written", ""),
)
AREA = (
    (0x14, "bne $v1, $zero, {}", None, "the area check, finding no table of allocated blocks"),
    (0x1c, "j {}", "back", "returns"),
    (0x20, "addu $v0, $zero, $zero", None, "nothing, the area free"),
)
CLEAR = (
    (0x64, "lui $v0, {}", "end", "the library's clear runs the work area to this, shifted up 16"),
    (0x84, "lw $a0, 0($s1)", None, "from the mode's start"),
    (0x90, "subu $v0, $v0, $a0", None, "the end less the start"),
    (0x94, "sllv $s1, $v0, $v1", None, "shifted up by the library's unit"),
)
COMMON = (
    (0x234, "lw $v0, {}($a0)", "cd", "the library's common attributes take the CD's reverb from this offset"),
    (0x23c, "bne $v0, $zero, {}", None, ""),
    (0x258, "andi $v0, $v0, {}", "off", "masking the control word by this where it is nothing"),
    (0x270, "ori $v0, $v0, {}", "bit", "and setting this bit otherwise"),
)


def reaches(t, at, targets, what):
    """Each branch of a routine's readings reaches the offset from its entry given, or the tool's exit."""
    if any(t[key] != at + offset for key, offset in targets.items()):
        sys.exit(f"the routine at 0x{at:08x} {what}")


def within(own, entry, at):
    """Whether `at` lies in the routine from `entry` to its first return."""
    end = entry
    while own.holds(end) and own.text(end) != "jr $ra":
        end += 4
    return entry <= at < end


def calls_of(own, routine):
    """Every call of the routine in the executable, by its address."""
    words = struct.unpack_from(f"<{len(own.blob) // 4}I", own.blob)
    jal = (3 << 26) | ((routine >> 2) & 0x3FFFFFF)
    return [own.base + 4 * i for i, w in enumerate(words) if w == jal]


def written(own, at):
    """The halfwords the writer of the reverb's registers copies, each the offset in the copy it reads and the offset
    from the SPU's base it writes, in its order to its return."""
    pairs, read = [], None
    while own.text(at) != "jr $ra":
        load = re.match(r"lhu \$v0, (\d+)\(\$a0\)$", own.text(at))
        store = re.match(r"sh \$v0, (\d+)\(\$v1\)$", own.text(at))
        if load:
            read = int(load.group(1))
        elif store and read is not None:
            pairs.append((read, int(store.group(1))))
            read = None
        at += 4
    return pairs


def switched(code, own, switch, on, rows):
    """Every call of the library's switch turns the reverb on, but where a release resets the sound ahead of the
    loader: its main routine's call of the reset, with nothing but calls between it and the call of the loader, whose
    routine turns the reverb on, the reset's own calls turning it off."""
    calls = calls_of(own, switch)
    off = set()
    if code.release in RESET:
        call, loader = RESET[code.release]
        reset = own.immediate_at(call, "jal {}")
        if any(JUMPS.match(own.text(pc)) for pc in range(call + 8, loader, 4)) \
                or not within(own, own.immediate_at(loader, "jal {}"), code.at(SWITCH_CALL)):
            sys.exit(f"0x{call:08x} resets the sound otherwise than just ahead of the loader")
        off = {a for a in calls if within(own, reset, a)}
        for a in off:
            own.immediate_at(a + 4, "addu $a0, $zero, $zero")
        rows.append(("the main routine resets the sound ahead of the loader, turning the reverb off", call, len(off)))
    for a in calls:
        if a not in off and own.immediate_at(a + 4, "addiu $a0, $zero, {}") != on:
            sys.exit(f"0x{a:08x} hands the reverb's switch another word than the loader's word")
    rows.append(("calls of the switch, every one turning the reverb on", switch, len(calls) - len(off)))


def hall(code, r):
    """The hall the call sends a voice to, read at the library's own addresses: the send by the voice's bit, the mode
    the loader lays in its attributes, whose preset of the reverb's 32 registers the library's mode copies from its
    table and writes, with the mode's start from its table, laying the depth at nothing, the depth the library's depth
    then writes from them, and the switch that turns it on, every call of it doing so but a release's reset ahead of
    the loader, the library refusing neither, its table of allocated blocks never laid; with the end of the work area
    and the library's unit by its clear, and the CD's reverb word laid at nothing and never written otherwise. Its
    readings, the preset's registers, the mode's start, the work area's end and the unit's shift, and the rows of
    the printout."""
    own = code.own()
    rows = []
    at = code.immediate(SEND_CALL, "jal {}")
    send = immediates(own, at, rows, SEND)
    bits = immediates(own, send["bits"], rows, BITS)
    reaches(bits, send["bits"], {"set": 0x84, "clear": 0x140}, "does not set a voice's bit at its word and clear it at nothing")
    if (2 * send["low"], 2 * send["high"]) != SPU_SEND or bits["on"] != r["reverb.send"]:
        sys.exit("the call's send does not set the voice's bit of the SPU's reverb where the pill's mode word stands")
    records = {code.address(*pair) for pair in HALL_PAIRS}
    if len(records) != 1:
        sys.exit("the loader hands the library's mode and its depth other attributes")
    record = records.pop()

    at = code.immediate(MODE_CALL, "jal {}")
    mode = immediates(own, at, rows, MODE)
    reaches(mode, at, {"free": 0xb4, "kept": 0x39c, "off": 0x400, "on": 0x400},
            "does not copy the preset of a mode it may set and lay the depth at nothing as it sets it")
    starts, presets = own.address(at + 0x8c, at + 0x94), own.address(at + 0xe4, at + 0xe8)
    size = own.multiplier(at + 0xd8, 3, "v1", "v0")
    rows += [(f"the modes' starts at 0x{starts:08x}, a word for each", at + 0x8c, mode["modes"]),
             (f"and their presets at 0x{presets:08x}, this many bytes each", at + 0xe4, size)]
    if not 0 <= r["reverb.mode"] < mode["modes"] or size != mode["count"] + 1 or size != 4 + 2 * len(REGISTERS) \
            or mode["copy"] != mode["handed"] or (mode["left"], mode["right"]) != SPU_DEPTH:
        sys.exit("the library's mode does not copy a mask and the reverb's registers for a mode it has, or does not "
                 "lay the reverb's depth at nothing")
    if written(own, mode["writer"]) != [(4 + 2 * k, SPU_REGISTERS + 2 * k) for k in range(len(REGISTERS))]:
        sys.exit(f"0x{mode['writer']:08x} does not write the preset's halfwords into the reverb's registers in order")
    immediates(own, mode["register"], rows, REGISTER)
    if 2 * mode["start"] != SPU_START:
        sys.exit("the library's mode does not write the mode's start into the reverb's work area's register")
    entry = presets + size * r["reverb.mode"]
    if own.word(entry) != 0:
        sys.exit("the mode's preset names some of the reverb's registers alone")
    registers = list(struct.unpack(f"<{len(REGISTERS)}H", own.read(entry + 4, 2 * len(REGISTERS))))
    start = own.word(starts + 4 * r["reverb.mode"])
    rows += [("the mode's preset, its registers from dAPF1 to vRIN", entry + 4, ",".join(f"0x{v:04x}" for v in registers)),
             ("and its start, in the library's units", starts + 4 * r["reverb.mode"], f"0x{start:04x}")]

    at = code.immediate(DEPTH_CALL, "jal {}")
    depth = immediates(own, at, rows, DEPTH)
    pointer = own.address(at + 0x1c, at + 0x20)
    if (depth["out.left"], depth["out.right"]) != SPU_DEPTH or own.word(pointer) != SPU or own.stores_to(pointer):
        sys.exit("the library's depth does not write the reverb's output volumes through a base nothing writes")
    for store, field, value in ((MODE_STORE, mode["field"], r["reverb.mode"]),
                                (DEPTH_STORES[0], depth["left"], r["reverb.depth"]),
                                (DEPTH_STORES[1], depth["right"], r["reverb.depth"]), (MASK_STORE, 0, 0)):
        stores = [a for a, _ in own.stores_to(record + field)]
        if code.at(store) not in stores or own.stored(code.at(store)) != value \
                or (store != MASK_STORE and any(own.stored(a) != value for a in stores)):
            sys.exit(f"the reverb's attributes at 0x{record + field:08x} are laid otherwise than by the loader")

    at = code.immediate(CLEAR_CALL, "jal {}")
    clear = immediates(own, at, rows, CLEAR)
    unit = [own.stored(a) for a, _ in own.stores_to(own.address(at + 0x88, at + 0x8c))]
    if own.address(at + 0x34, at + 0x38) != starts or len(unit) != 1:
        sys.exit("the library's clear does not take the modes' starts by one unit")
    end = clear["end"] << 16
    if not 0 < start < end:
        sys.exit(f"the mode's start, {start}, lies past the end of the SPU's memory")
    rows.append(("the mode's work area runs this many bytes from its start to the end of the SPU's memory",
                 starts + 4 * r["reverb.mode"], (end - start) << unit[0]))

    at = code.immediate(SWITCH_CALL, "jal {}")
    switch = immediates(own, at, rows, SWITCH)
    reaches(switch, at, {"turn": 0x48, "free": 0x94}, "does not turn the reverb on where its work area is free")
    if (switch["control"], switch["written"], switch["bit"]) != (SPU_CONTROL, SPU_CONTROL, REVERB_ON) \
            or switch["on"] != r["reverb.on"] or switch["check"] != mode["check"]:
        sys.exit("the library's switch does not turn on the reverb's bit of the control word at the loader's word")
    check = switch["check"]
    area = immediates(own, check, rows, AREA)
    table = own.address(check + 0x08, check + 0x0c)
    if own.text(area["back"]) != "jr $ra" or any(rt for _, rt in own.stores_to(table)) \
            or (own.holds(table) and own.word(table)):
        sys.exit("the area check may find a table of allocated blocks, and refuse the mode or the switch")
    switched(code, own, at, switch["on"], rows)

    common = code.address(*COMMON_PAIR)
    c = immediates(own, code.immediate(COMMON_CALL, "jal {}"), rows, COMMON)
    if (c["bit"], c["off"]) != (CD_REVERB, HALFWORD ^ CD_REVERB) \
            or [a for a, _ in own.stores_to(common + c["cd"])] != [code.at(CD_STORE)] or own.stored(code.at(CD_STORE)):
        sys.exit("the CD's reverb word is laid otherwise than at nothing, by the loader alone")
    return {"registers": registers, "start": start, "end": end, "shift": unit[0]}, rows


def envelope(r):
    """The two words the library packs every voice's envelope into from the loader's record: the attack's rate, which
    is nothing, laid up the first word, the decay's rate and the sustain level in its low bits, the sustain's rate and
    its fall up the second word and the release's rate in its low bits, each rate no further than the library's most."""
    first = (min(r["sound.rate"], r["spu.decay.most"]) << r["spu.decay.shift"]) | min(r["sound.sustain"],
                                                                                      r["spu.level.most"])
    second = ((min(r["sound.rate"], r["spu.sustain.most"]) | r["spu.sustain.falls"]) << r["spu.sustain.shift"]) \
        | min(r["sound.release"], r["spu.release.most"])
    return first, second


def table_of(code, bound):
    """The call's table, a halfword sample a number under the bound."""
    at = code.address(*SOUND_TABLE)
    if not code.holds(at, 2 * bound):
        sys.exit(f"the call's table at 0x{at:08x} runs past the executable")
    return list(struct.unpack(f"<{bound}h", code.read(at, 2 * bound)))


def reverb(r):
    """The hall a voice is sent to while the lethargy pill's mode word stands: the mode the loader lays, the depth it
    lays on both sides, its work area's bytes from the mode's start to the end of the SPU's memory, the bytes of a unit the
    offsets count, and the mode's preset of the reverb's registers by name, each volume signed and each offset in
    units; held to each other: 32 registers, the start under the end and every offset inside the work area."""
    h = r["sound.hall"]
    if len(h["registers"]) != len(REGISTERS) or not 0 < h["start"] < h["end"]:
        sys.exit("the hall is not the reverb's 32 registers over a work area")
    unit = 1 << h["shift"]
    area = (h["end"] - h["start"]) * unit
    registers = {name: v - 0x10000 if name.startswith(VOLUME) and v & 0x8000 else v
                 for name, v in zip(REGISTERS, h["registers"])}
    if any(v * unit >= area for name, v in registers.items() if not name.startswith(VOLUME)):
        sys.exit("an offset of the hall's registers runs past its work area")
    return {"mode": r["reverb.mode"], "depth": r["reverb.depth"], "area": area, "unit": unit, "registers": registers}


def sound(r):
    """The sound call and its voices: the table, a sample a number, none where it is under nothing, the pitch every
    whole note word plays at against the sample note, the voices, the full level of a side, the options' level and its
    divisor, the fall-off, the tag that lowers a note and by how much and the tag of a call made with none, which the
    cuts of the tagged voices pass over, the follow's shift down, the root, the
    reaper's passes from a one-shot's end until its voice is free, and from a cut until the voice is silent and until
    its entry is free, which is at once where the cut frees it and with the silence where it leaves that to the reaper,
    and the hall the call sends a voice to under the lethargy pill;
    each held against the others: the table as long as the bound and every entry the free mark or a sample, the switch's
    bit over the bits taken, the voices the search's and the reaper's, the follow's fall-off and its shifts the call's
    and one, the fade's steps one, the reverb word the lethargy pill's mode word, the swap word never written, the
    reaper's statuses the SPU's, every cut freeing an entry or none, and an envelope at full at once that never falls,
    so a voice keyed off sounds on and only the reaper's silence ends it."""
    table = r["sound.table"]
    if len(table) != r["sound.bound"] or any(s < 0 and s != r["sound.free"] for s in table):
        sys.exit("the call's table is not a sample or the free mark for every number under its bound")
    if r["sound.switch.rest"] != r["sound.switch"] - 1 or len(r["sound.notes"]) != HIGH \
            or HIGH << 8 != r["sound.switch"]:
        sys.exit("the note word's switch is not its top bit over the bits a note is taken from")
    voices = r["sound.search"] + 1
    if voices != r["reap.voices"]:
        sys.exit("the call's search and the reaper walk other voices")
    if r["follow.falloff"] != r["sound.falloff"] or len({r["follow.centred"], r["follow.right"], r["follow.left"]}) != 1 \
            or r["fade.left"] != r["fade.right"] or r["sound.tag.back"] != -r["sound.tag.down"]:
        sys.exit("the follow does not take the call's fall-off and one shift, the fade one step or the tag one semitone")
    if r["sound.reverb"] != r["names"]["MODE_WORD"][0] or r["sound.swaps"]:
        sys.exit("the call's reverb send does not read the lethargy pill's mode word, or its swap word is written")
    if (r["reap.ended"], r["reap.cut"]) != (ENDED, RELEASED):
        sys.exit("the reaper does not key off a voice whose envelope has ended and silence one keyed off")
    frees = {r.get(k) for k in ("cut.free", "cut.tagged.free", "cut.all.free")}
    if frees not in ({r["sound.free"]}, {None}):
        sys.exit("the cuts do not all free a voice's entry, or all leave it to the reaper")
    if r["sound.attack"] == EXPONENTIAL_ATTACK or r["sound.falls"] in SUSTAINS_TESTED \
            or r["sound.falls"] == EXPONENTIAL_RELEASE or r["sound.sustain"] < r["spu.level.most"] \
            or r["sound.rate"] < r["spu.sustain.most"] or r["sound.release"] < r["spu.release.most"]:
        sys.exit("a voice's envelope is not at full from its key-on and does not hold there")
    return {"table": table,
            "pitch": {"sample": r["sound.sample"], "switch": r["sound.switch"], "notes": r["sound.notes"]},
            "voices": voices, "full": r["sound.full"], "level": {"options": r["sound.level"], "over": r["sound.over"]},
            "falloff": r["sound.falloff"], "root": root(r),
            "tag": {"over": r["sound.tag"], "step": r["sound.tag.back"], "none": UNTAGGED},
            "follow": {"shift": r["follow.right"]},
            "passes": {"ended": KEYED_OFF + 1, "silent": SILENCED,
                       "free": 0 if r.get("cut.free") is not None else SILENCED},
            "reverb": reverb(r)}
