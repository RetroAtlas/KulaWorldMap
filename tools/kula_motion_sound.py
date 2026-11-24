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
whose sound has ended, the moments of a level heard at the ball, each a
call handed a vector of nothing, read at its site as a number and a volume
by what plays it, and the loops fire and ice play under the ball, each
under a tag of its own, fire's held on by a count and ice's by a flag:
"The voices", "The pitch", "The sound call", "The helpers", "The moments
heard at the ball" and "Fire and ice under the ball" in docs/sound.md.
"""
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_motion_blocks import CRUMBLING
from kula_motion_code import FIRE, ICE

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
    # The moments heard at the ball.
    (0x800387fc, "j 0x80038a90", "the lethargy pill's take goes on to the call a key's makes while keys are left"),
    (0x80038a90, "addu $a1, $zero, $zero", "with no tag"),
    (0x80038a94, "lui $a2, 0x000a", "and a vector of nothing for the position"),
    (0x80038a98, "addiu $a2, $a2, 13148", ""),
    (0x80038a9c, "jal 0x8004ddbc", ""),
    (0x80038840, "addu $a1, $zero, $zero", "the invincibility pill's take calls with no tag"),
    (0x80038844, "lui $a2, 0x000a", "and the vector"),
    (0x80038848, "addiu $a2, $a2, 13148", ""),
    (0x80038858, "jal 0x8004ddbc", ""),
    (0x800388a4, "addu $a1, $zero, $zero", "as the bouncy pill's take does"),
    (0x800388a8, "lui $a2, 0x000a", ""),
    (0x800388ac, "addiu $a2, $a2, 13148", ""),
    (0x800388bc, "jal 0x8004ddbc", ""),
    (0x800388d0, "addu $a1, $zero, $zero", "the sunglasses'"),
    (0x800388d4, "lui $a2, 0x000a", ""),
    (0x800388d8, "addiu $a2, $a2, 13148", ""),
    (0x800388dc, "jal 0x8004ddbc", ""),
    (0x80038a48, "addu $a1, $zero, $zero", "the last key's"),
    (0x80038a4c, "lui $a2, 0x000a", ""),
    (0x80038a50, "addiu $a2, $a2, 13148", ""),
    (0x80038a80, "jal 0x8004ddbc", ""),
    (0x80038ae8, "addu $a1, $zero, $zero", "a gem's"),
    (0x80038aec, "lui $a2, 0x000a", ""),
    (0x80038af0, "addiu $a2, $a2, 13148", ""),
    (0x80038b0c, "jal 0x8004ddbc", ""),
    (0x80038b58, "addu $a1, $zero, $zero", "a coin's"),
    (0x80038b5c, "lui $a2, 0x000a", ""),
    (0x80038b60, "addiu $a2, $a2, 13148", ""),
    (0x80038b64, "jal 0x8004ddbc", ""),
    (0x80038c68, "addu $a1, $zero, $zero", "each fruit's"),
    (0x80038c6c, "lui $a2, 0x000a", ""),
    (0x80038c70, "addiu $a2, $a2, 13148", ""),
    (0x80038c74, "jal 0x8004ddbc", ""),
    (0x80038d10, "addu $a1, $zero, $zero", ""),
    (0x80038d14, "lui $a2, 0x000a", ""),
    (0x80038d18, "addiu $a2, $a2, 13148", ""),
    (0x80038d1c, "jal 0x8004ddbc", ""),
    (0x80038db8, "addu $a1, $zero, $zero", ""),
    (0x80038dbc, "lui $a2, 0x000a", ""),
    (0x80038dc0, "addiu $a2, $a2, 13148", ""),
    (0x80038dc4, "jal 0x8004ddbc", ""),
    (0x80038e60, "addu $a1, $zero, $zero", ""),
    (0x80038e64, "lui $a2, 0x000a", ""),
    (0x80038e68, "addiu $a2, $a2, 13148", ""),
    (0x80038e6c, "jal 0x8004ddbc", ""),
    (0x80038f08, "addu $a1, $zero, $zero", ""),
    (0x80038f0c, "lui $a2, 0x000a", ""),
    (0x80038f10, "addiu $a2, $a2, 13148", ""),
    (0x80038f14, "jal 0x8004ddbc", ""),
    (0x8003904c, "addu $a1, $zero, $zero", "and the hourglass's"),
    (0x80039050, "lui $a2, 0x000a", ""),
    (0x80039054, "addiu $a2, $a2, 13148", ""),
    (0x80039058, "jal 0x8004ddbc", ""),
    (0x8003a418, "lh $v1, 8($v0)", "a switch's throw reads its own f4"),
    (0x8003a420, "bne $v1, $v0, 0x8003a42c", "and where it is not the lit one keeps the number in the branch's delay slot"),
    (0x8003a42c, "addu $a1, $zero, $zero", "calling with no tag"),
    (0x8003a430, "lui $a2, 0x000a", "and the vector"),
    (0x8003a434, "addiu $a2, $a2, 13148", ""),
    (0x8003a438, "jal 0x8004ddbc", ""),
    (0x8003a69c, "addu $a1, $zero, $zero", "as a teleporter's send does"),
    (0x8003a6a0, "lui $a2, 0x000a", ""),
    (0x8003a6a4, "addiu $a2, $a2, 13148", ""),
    (0x8003a6b0, "jal 0x8004ddbc", ""),
    (0x8003afe4, "addu $a1, $zero, $zero", "a crumbling block's break"),
    (0x8003afe8, "lui $a2, 0x000a", ""),
    (0x8003afec, "addiu $a2, $a2, 13148", ""),
    (0x8003aff0, "jal 0x8004ddbc", ""),
    (0x8003b060, "addu $a1, $zero, $zero", "the spikes' kill"),
    (0x8003b064, "lui $a2, 0x000a", ""),
    (0x8003b068, "addiu $a2, $a2, 13148", ""),
    (0x8003b06c, "jal 0x8004ddbc", ""),
    (0x8003b138, "addu $a1, $zero, $zero", "the moving spikes' kill of a ball that has just landed"),
    (0x8003b13c, "lui $a2, 0x000a", ""),
    (0x8003b140, "addiu $a2, $a2, 13148", ""),
    (0x8003b144, "jal 0x8004ddbc", ""),
    (0x8003b1ac, "addu $a1, $zero, $zero", "and of one that stands"),
    (0x8003b1b0, "lui $a2, 0x000a", ""),
    (0x8003b1b4, "addiu $a2, $a2, 13148", ""),
    (0x8003b1b8, "jal 0x8004ddbc", ""),
    (0x8003b284, "addu $a1, $zero, $zero", "a boost button's launch"),
    (0x8003b288, "lui $a2, 0x000a", ""),
    (0x8003b28c, "addiu $a2, $a2, 13148", ""),
    (0x8003b290, "jal 0x8004ddbc", ""),
    (0x800367b8, "beq $v0, $s0, 0x80036820", "a captivator's catch, passing over a ball whose ending is the catch's already"),
    (0x800367bc, "addu $a1, $zero, $zero", ""),
    (0x800367c4, "lui $a2, 0x000a", ""),
    (0x800367c8, "addiu $a2, $a2, 13148", ""),
    (0x800367cc, "jal 0x8004ddbc", ""),
    (0x80030c44, "beq $v1, $v0, 0x80030c84", "a landing calls where no teleporter's mark stands"),
    (0x80030c54, "bne $v0, $s1, 0x80030c84", "the ball is live"),
    (0x80030c68, "bne $v0, $zero, 0x80030c84", "and the start's guard is down"),
    (0x80030c70, "addu $a1, $zero, $zero", "with no tag"),
    (0x80030c74, "lui $a2, 0x000a", "and a vector of nothing"),
    (0x80030c78, "addiu $a2, $a2, 13120", ""),
    (0x80030c7c, "jal 0x8004ddbc", ""),
    (0x800301f8, "addu $a1, $zero, $zero", "as a hop's end on a block does"),
    (0x800301fc, "lui $a2, 0x000a", ""),
    (0x80030200, "addiu $a2, $a2, 13120", ""),
    (0x80030204, "jal 0x8004ddbc", ""),
    (0x80030908, "addu $a1, $zero, $zero", "a block met in the air"),
    (0x8003090c, "lui $a2, 0x000a", ""),
    (0x80030910, "addiu $a2, $a2, 13120", ""),
    (0x80030914, "jal 0x8004ddbc", ""),
    (0x80030a38, "addu $a1, $zero, $zero", "a block above, on the paths past its delay slot"),
    (0x80030a78, "addu $a1, $zero, $zero", "and on the others"),
    (0x80030a7c, "lui $a2, 0x000a", ""),
    (0x80030a80, "addiu $a2, $a2, 13120", ""),
    (0x80030a84, "jal 0x8004ddbc", ""),
    (0x800330c4, "addu $a1, $zero, $zero", "a landing on a platform"),
    (0x800330c8, "lui $a2, 0x000a", "with a vector of nothing"),
    (0x800330cc, "addiu $a2, $a2, 13132", ""),
    (0x800330d0, "jal 0x8004ddbc", ""),
    (0x80033244, "addu $a1, $zero, $zero", "and against its end"),
    (0x80033248, "lui $a2, 0x000a", ""),
    (0x8003324c, "addiu $a2, $a2, 13132", ""),
    (0x80033250, "jal 0x8004ddbc", ""),
    (0x8002dc5c, "lui $a1, 0x000a", "the marking copies a vector of nothing"),
    (0x8002dc60, "addiu $a1, $a1, 13112", ""),
    (0x8002dc64, "lwl $v0, 3($a1)", ""),
    (0x8002dc68, "lwr $v0, 0($a1)", ""),
    (0x8002dc6c, "lwl $v1, 7($a1)", ""),
    (0x8002dc70, "lwr $v1, 4($a1)", ""),
    (0x8002dc74, "swl $v0, 27($sp)", "onto its stack"),
    (0x8002dc78, "swr $v0, 24($sp)", ""),
    (0x8002dc7c, "swl $v1, 31($sp)", ""),
    (0x8002dc80, "swr $v1, 28($sp)", ""),
    (0x8002dcc4, "addiu $a2, $sp, 24", "for the position"),
    (0x8002dd2c, "beq $s1, $zero, 0x8002dd5c", "and where it marks a block"),
    (0x8002dd38, "addu $a1, $zero, $zero", "calls with no tag"),
    (0x8002dd54, "jal 0x8004ddbc", ""),
    (0x800401f0, "addiu $s0, $zero, 1", "the main routine keeps 1"),
    (0x80040634, "lw $v1, 13232($v1)", "and a level's start reads the game's mode word"),
    (0x8004063c, "beq $v1, $zero, 0x8004065c", "calling in the arcade's mode"),
    (0x80040640, "addiu $v0, $zero, 2", ""),
    (0x80040644, "bne $v1, $v0, 0x80040674", "or in this one"),
    (0x8004064c, "lw $v0, 10736($gp)", "where a word"),
    (0x80040654, "bne $v0, $s0, 0x80040674", "is the 1 kept"),
    (0x80040660, "addu $a1, $zero, $zero", "with no tag"),
    (0x80040664, "lui $a2, 0x000a", "and a vector of nothing"),
    (0x80040668, "addiu $a2, $a2, 13408", ""),
    (0x8004066c, "jal 0x8004ddbc", ""),
    # Fire and ice under the ball.
    (0x80035d80, "sh $zero, 7536($gp)", "the level's load clears the fire's count"),
    (0x8003ab84, "lh $v0, 7536($gp)", "which on fire on the ground is read"),
    (0x8003ab8c, "bne $v0, $zero, 0x8003abb0", "and at nothing first calls the fire's loop"),
    (0x8003ab9c, "lui $a2, 0x000a", "with a vector of nothing"),
    (0x8003aba0, "addiu $a2, $a2, 13148", ""),
    (0x8003aba4, "jal 0x8004ddbc", ""),
    (0x8003abb0, "sh $v0, 7536($gp)", "and is kept at the hold"),
    (0x8003ac2c, "lh $v0, 7536($gp)", "off fire the count"),
    (0x8003ac34, "beq $v0, $zero, 0x8003ac58", "not at nothing already"),
    (0x8003ac40, "sh $v0, 7536($gp)", "falls"),
    (0x8003ac48, "bne $v0, $zero, 0x8003ac58", "and as it reaches nothing"),
    (0x8003ac50, "jal 0x8004e690", "the loop is cut by its tag"),
    (0x80035e48, "lui $at, 0x000c", "the level's load clears the ice's flag"),
    (0x80035e4c, "sw $zero, -23740($at)", ""),
    (0x8003aac4, "lui $v1, 0x000c", "which off ice"),
    (0x8003aac8, "addiu $v1, $v1, -23740", ""),
    (0x8003aacc, "lw $v0, 0($v1)", ""),
    (0x8003aad4, "beq $v0, $zero, 0x8003aae8", "where it stands"),
    (0x8003aadc, "sw $zero, 0($v1)", "is cleared"),
    (0x8003aae0, "jal 0x8004e690", "and the ice's loop cut by its tag"),
    (0x8003acf4, "lui $v1, 0x000c", "and on ice on the ground"),
    (0x8003acf8, "addiu $v1, $v1, -23740", ""),
    (0x8003acfc, "lw $v0, 0($v1)", ""),
    (0x8003ad04, "bne $v0, $zero, 0x8003ad28", "where it is clear"),
    (0x8003ad08, "addiu $v0, $zero, 1", ""),
    (0x8003ad0c, "sw $v0, 0($v1)", "is set"),
    (0x8003ad18, "lui $a2, 0x000a", "and the ice's loop called with the vector"),
    (0x8003ad1c, "addiu $a2, $a2, 13148", ""),
    (0x8003ad20, "jal 0x8004ddbc", ""),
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

    ("the moments heard at the ball", "heard.lethargy", "the lethargy pill's take plays this", 0x80038800,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key", "a key's while keys are left this", 0x80038a40, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key.volume", "the two at this volume", 0x80038aa0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.invincible", "the invincibility pill's this", 0x8003883c,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.invincible.volume", "at this volume", 0x8003885c, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.bouncy", "the bouncy pill's this", 0x800388a0, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.bouncy.volume", "at this volume", 0x800388c0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.sunglasses", "the sunglasses' this", 0x800388cc, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.sunglasses.volume", "at this volume", 0x800388e0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.key.last", "the last key's, as the exits open, this", 0x80038a44,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key.last.volume", "at this volume", 0x80038a54, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.gem", "a gem's this", 0x80038ae4, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.gem.volume", "at this volume", 0x80038b10, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.coin", "a coin's this", 0x80038b54, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.coin.volume", "at this volume", 0x80038b68, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.43", "a fruit of type 43's this", 0x80038c64, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.43.volume", "at this volume", 0x80038c78, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.44", "44's this", 0x80038d0c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.44.volume", "at this volume", 0x80038d20, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.45", "45's this", 0x80038db4, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.45.volume", "at this volume", 0x80038dc8, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.46", "46's this", 0x80038e5c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.46.volume", "at this volume", 0x80038e70, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.47", "and 47's this", 0x80038f04, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.47.volume", "at this volume", 0x80038f18, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.hourglass", "the hourglass's this", 0x80039048, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.hourglass.volume", "at this volume", 0x8003905c, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.switch.lit", "a switch's throw tells by its own f4 at this, lit",
     0x8003a41c, "addiu $v0, $zero, {}"),
    ("the moments heard at the ball", "heard.switch.off", "one thrown off from lit plays this", 0x8003a428,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.switch.on", "one thrown on from any other this", 0x8003a424,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.switch.volume", "both at this volume", 0x8003a43c, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.send", "a teleporter's send plays this", 0x8003a698, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.send.volume", "at this volume", 0x8003a6ac, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.crumble", "a crumbling block's break this", 0x8003afe0,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.crumble.volume", "at this volume", 0x8003aff4, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes12", "the spikes' kill this", 0x8003b05c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes12.volume", "at this volume", 0x8003b070, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes11.landing", "the moving spikes' kill of a ball that has just "
     "landed this", 0x8003b134, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes11.landing.volume", "at this volume", 0x8003b148,
     "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes11.standing", "and of one that stands this", 0x8003b1a8,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.spikes11.standing.volume", "at this volume", 0x8003b1bc,
     "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.boost", "a boost button's launch this", 0x8003b280, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.boost.volume", "at this volume", 0x8003b294, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.catch", "a captivator's catch this", 0x800367c0, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.catch.volume", "at this volume", 0x800367d0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.land", "a landing this", 0x80030c6c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.land.volume", "at this volume", 0x80030c80, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.hop", "a hop's end on a block this", 0x800301f4, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.hop.volume", "at this volume", 0x80030208, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.wall", "a block met in the air this, from a block ahead or the arrow's "
     "last axis", 0x80030904, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.wall.above", "from one ahead and above", 0x80030840, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.wall.floor", "from the floor ahead", 0x8003085c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.wall.arrow", "from the arrow's first two axes", 0x800308d0,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.wall.volume", "at this volume", 0x80030918, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.drop", "a block above this", 0x80030a28, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.drop.behind", "and again from one behind", 0x80030a74,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.drop.volume", "at this volume", 0x80030a88, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.ride", "a landing on a platform this", 0x800330c0, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.ride.volume", "at this volume", 0x800330d4, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.ride.end", "and against its end this", 0x80033240, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.ride.end.volume", "at this volume", 0x80033254, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.mark", "a block marked this", 0x8002dd34, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.mark.volume", "at this volume", 0x8002dd58, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.start", "and a level's start this", 0x8004065c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.start.volume", "at this volume", 0x80040670, "addiu $a3, $zero, {}"),

    ("fire and ice under the ball", "fire.hold", "on fire on the ground the count is set to this", 0x8003ab90,
     "addiu $v0, $zero, {}"),
    ("fire and ice under the ball", "heard.burn", "where it was nothing the fire's loop is this", 0x8003ab94,
     "addiu $a0, $zero, {}"),
    ("fire and ice under the ball", "heard.burn.tag", "under this tag", 0x8003ab98, "addiu $a1, $zero, {}"),
    ("fire and ice under the ball", "heard.burn.volume", "at this volume", 0x8003aba8, "addiu $a3, $zero, {}"),
    ("fire and ice under the ball", "fire.hold.start", "and the count set to this after the call", 0x8003abac,
     "addiu $v0, $zero, {}"),
    ("fire and ice under the ball", "fire.fade", "off fire the count steps by this a frame", 0x8003ac3c,
     "addiu $v0, $v1, {}"),
    ("fire and ice under the ball", "heard.burn.cut", "and at nothing cuts the voice under this tag", 0x8003ac54,
     "addiu $a0, $zero, {}"),
    ("fire and ice under the ball", "heard.slide.cut", "off ice the flag cleared cuts the voice under this tag", 0x8003aae4,
     "addiu $a0, $zero, {}"),
    ("fire and ice under the ball", "heard.slide", "and on ice on the ground the ice's loop is this", 0x8003ad10,
     "addiu $a0, $zero, {}"),
    ("fire and ice under the ball", "heard.slide.tag", "under this tag", 0x8003ad14, "addiu $a1, $zero, {}"),
    ("fire and ice under the ball", "heard.slide.volume", "at this volume", 0x8003ad24, "addiu $a3, $zero, {}"),
]
MULTIPLIERS = [
    ("the sound call", "sound.falloff", "the fall-off is the root of the squares' sum times this", 0x8004dee8, 2,
     "v0", "v1"),
    ("the helpers", "follow.falloff", "as the follow's is", 0x8004e38c, 2, "v0", "a1"),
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
FIRE_COUNT = (0x800a4ca8, 7536)             # the fire's count, and its offset from gp
NAMED = {"SOUND_TABLE": ("pair", SOUND_TABLE), "SOUND_REVERB": ("pair", SOUND_REVERB),
         "SOUND_SWAP": ("offset", SOUND_SWAP), "FIRE_COUNT": ("offset", FIRE_COUNT)}
FIRE_STORES = (0x80035d80, 0x8003abb0, 0x8003ac40)      # the load's clear of the fire's count, its hold and its fall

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
HALVES = 3                # the halfwords of a position the call reads
UNTAGGED = 0              # the tag of a call made with none, which the cuts of the tagged voices pass over

# A moment's call to the lui and the addiu building its vector, the marking's to those of the vector it copies.
HEARD_AT = {
    0x80038a9c: (0x80038a94, 0x80038a98), 0x80038858: (0x80038844, 0x80038848), 0x800388bc: (0x800388a8, 0x800388ac),
    0x800388dc: (0x800388d4, 0x800388d8), 0x80038a80: (0x80038a4c, 0x80038a50), 0x80038b0c: (0x80038aec, 0x80038af0),
    0x80038b64: (0x80038b5c, 0x80038b60), 0x80038c74: (0x80038c6c, 0x80038c70), 0x80038d1c: (0x80038d14, 0x80038d18),
    0x80038dc4: (0x80038dbc, 0x80038dc0), 0x80038e6c: (0x80038e64, 0x80038e68), 0x80038f14: (0x80038f0c, 0x80038f10),
    0x80039058: (0x80039050, 0x80039054), 0x8003a438: (0x8003a430, 0x8003a434), 0x8003a6b0: (0x8003a6a0, 0x8003a6a4),
    0x8003aff0: (0x8003afe8, 0x8003afec), 0x8003b06c: (0x8003b064, 0x8003b068), 0x8003b144: (0x8003b13c, 0x8003b140),
    0x8003b1b8: (0x8003b1b0, 0x8003b1b4), 0x8003b290: (0x8003b288, 0x8003b28c), 0x800367cc: (0x800367c4, 0x800367c8),
    0x80030c7c: (0x80030c74, 0x80030c78), 0x80030204: (0x800301fc, 0x80030200), 0x80030914: (0x8003090c, 0x80030910),
    0x80030a84: (0x80030a7c, 0x80030a80), 0x800330d0: (0x800330c8, 0x800330cc), 0x80033250: (0x80033248, 0x8003324c),
    0x8002dd54: (0x8002dc5c, 0x8002dc60), 0x8004066c: (0x80040664, 0x80040668), 0x8003aba4: (0x8003ab9c, 0x8003aba0),
    0x8003ad20: (0x8003ad18, 0x8003ad1c),
}

# A moment, the one a meeting plays first, to the keys of its number, of its volume and of any other figure it ships.
BURN = {"burn": (("heard.burn",), ("heard.burn.volume",),
                 {"tag": ("heard.burn.tag", "heard.burn.cut"), "hold": ("fire.hold", "fire.hold.start")})}
SLIDE = {"slide": (("heard.slide",), ("heard.slide.volume",), {"tag": ("heard.slide.tag", "heard.slide.cut")})}
TYPE_MOMENTS = {
    FIRE: BURN,
    ICE: SLIDE,
    5: {"send": (("heard.send",), ("heard.send.volume",))},
    9: {"off": (("heard.switch.off",), ("heard.switch.volume",)),
        "on": (("heard.switch.on",), ("heard.switch.volume",))},
    10: {"launch": (("heard.boost",), ("heard.boost.volume",))},
    11: {"catch": (("heard.spikes11.landing", "heard.spikes11.standing"),
                   ("heard.spikes11.landing.volume", "heard.spikes11.standing.volume"))},
    12: {"catch": (("heard.spikes12",), ("heard.spikes12.volume",))},
    31: {"take": (("heard.key",), ("heard.key.volume",)), "last": (("heard.key.last",), ("heard.key.last.volume",))},
    32: {"take": (("heard.lethargy",), ("heard.key.volume",))},
    33: {"take": (("heard.bouncy",), ("heard.bouncy.volume",))},
    34: {"take": (("heard.invincible",), ("heard.invincible.volume",))},
    35: {"take": (("heard.hourglass",), ("heard.hourglass.volume",))},
    36: {"take": (("heard.gem",), ("heard.gem.volume",))},
    37: {"take": (("heard.coin",), ("heard.coin.volume",))},
    38: {"take": (("heard.sunglasses",), ("heard.sunglasses.volume",))},
    **{t: {"take": ((f"heard.fruit.{t}",), (f"heard.fruit.{t}.volume",))} for t in range(43, 48)},
    **dict.fromkeys((50, 51, 52, 53, 56), {"catch": (("heard.catch",), ("heard.catch.volume",))}),
}
KIND_MOMENTS = {FIRE: BURN, ICE: SLIDE, CRUMBLING: {"break": (("heard.crumble",), ("heard.crumble.volume",))}}
OWN_MOMENTS = {
    "land": (("heard.land", "heard.hop", "heard.wall", "heard.wall.above", "heard.wall.floor", "heard.wall.arrow",
              "heard.drop", "heard.drop.behind", "heard.ride", "heard.ride.end"),
             ("heard.land.volume", "heard.hop.volume", "heard.wall.volume", "heard.drop.volume", "heard.ride.volume",
              "heard.ride.end.volume")),
    "start": (("heard.start",), ("heard.start.volume",)),
    "mark": (("heard.mark",), ("heard.mark.volume",)),
}


def immediates(own, at, rows, listing):
    """The readings of a routine at its entry `at`, every instruction of `listing` matched at its offset, a check where
    it names no key, its row kept for the printout."""
    out = {}
    for offset, pattern, key, what in listing:
        value = own.immediate_at(at + offset, pattern)
        if key is not None:
            out[key] = value
            rows.append((what, at + offset, value))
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
    (0x18, "subu $a2, $a2, $a0", None, "less the sample note's"),
    (0x28, "andi $a3, $v1, {}", "fine", "the sum's bits under the carry pick the fine step"),
    (0x3c, "addiu $a2, $a1, {}", "base", "the octaves the semitones make, less this, is the shift"),
    (0x5c, "addiu $v1, $a0, {}", "wrap", "a remainder under nothing takes this"),
    (0x60, "addiu $a2, $a1, {}", "below", "and the shift this"),
    (0x90, "mult $v1, $v0", None, "the semitone's entry times the fine step's"),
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
    the two low bytes' sum, less the sample note's is the semitones, split into octaves toward minus infinity, and the
    semitone's entry of one table times the fine step's of the other, shifted down, then shifted down by the octaves'
    distance under the base with the bit under that shift added first, is the pitch, the most at the base or past it."""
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
    (0x18, "sll $a2, $a2, {}", "fine.note", "and the note's"),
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


def sound(r):
    """The sound call and its voices: the table, a sample a number, none where it is under nothing, the pitch every
    whole note word plays at against the sample note, the voices, the full level of a side, the options' level and its
    divisor, the fall-off, the tag that lowers a note and by how much and the tag of a call made with none, which the
    cuts of the tagged voices pass over, the follow's shift down, the root, and the
    reaper's passes from a one-shot's end until its voice is free, and from a cut until the voice is silent and until
    its entry is free, which is at once where the cut frees it and with the silence where it leaves that to the reaper;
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
                       "free": 0 if r.get("cut.free") is not None else SILENCED}}


def handed(code):
    """The vectors the moments' calls are handed, each to the calls handed it, a call whose vector this executable
    builds otherwise passed over."""
    out = {}
    for call, (lui, addiu) in HEARD_AT.items():
        if not code.absent(lui):
            out.setdefault(code.address(lui, addiu), []).append(call)
    return out


def still(code):
    """The vectors the moments' calls are handed, by address, each as the halfwords the call reads, and every store
    through gp or $at to any of their bytes."""
    out = {}
    for at, calls in handed(code).items():
        if not code.holds(at, 2 * HALVES):
            sys.exit(f"the call at 0x{code.at(calls[0]):08x} is handed 0x{at:08x}, outside the executable")
        out[at] = list(struct.unpack(f"<{HALVES}h", code.read(at, 2 * HALVES)))
    stores = sorted(a for at in out for byte in range(at, at + 2 * HALVES) for a, _ in code.stores_to(byte))
    return out, stores


def fire_count(code):
    """The fire's count, which the level's load, the hold and the fall alone write through gp."""
    count = code.named("FIRE_COUNT")[0]
    stores = sorted(a for a, _ in code.stores_to(count))
    if stores != sorted(code.at(a) for a in FIRE_STORES):
        sys.exit(f"the fire's count at 0x{count:08x} is written at {', '.join(f'0x{a:08x}' for a in stores)}, not by "
                 "the level's load, the hold and the fall alone")
    return count


def moments(r):
    """The moments of a level the game sounds, each a number and a volume and a loop's tag besides, and the fire's
    hold: by type and by kind, each keyed by its number as the table's own types and kinds are, the one the ball's
    meeting a thing plays first, and the ball's and the level's own; each held against the others: every path's number,
    every call's volume and every figure's instructions one, the number one the call's table takes to a sample, every
    vector a call is handed nothing in every halfword and written by no store, the switch thrown off where its own f4
    is the one an exit opens with, a loop's tag one the cuts of the tagged voices take and the fire's count falling by
    one a frame."""
    if any(any(v) for v in r["heard.at"].values()) or r["heard.writes"]:
        sys.exit("a moment's call is handed a vector that is not nothing, or that a store writes")
    if r["heard.switch.lit"] != r["take.open"]:
        sys.exit("a switch is thrown off from an f4 other than the one an exit opens with")
    if r["fire.fade"] != -1:
        sys.exit("the fire's count does not fall by one a frame off fire")
    table = r["sound.table"]

    def one(keys, what):
        values = {r[k] for k in keys}
        if len(values) != 1:
            sys.exit(f"{', '.join(keys)} give otherwise {what}")
        return next(iter(values))

    def heard(numbers, volumes, figures=None):
        n = one(numbers, "from one path to the next")
        if not 0 <= n < len(table) or table[n] < 0:
            sys.exit(f"{numbers[0]} plays {n}, which the call's table takes to no sample")
        moment = {"number": n, "volume": one(volumes, "from one call to the next")}
        moment.update({name: one(keys, "from one instruction to the next") for name, keys in (figures or {}).items()})
        if moment.get("tag", 1) == UNTAGGED:
            sys.exit(f"{numbers[0]} is a loop called with no tag, which no cut of the tagged voices takes")
        return moment

    return {"types": {str(t): {name: heard(*keys) for name, keys in TYPE_MOMENTS[t].items()} for t in sorted(TYPE_MOMENTS)},
            "kinds": {str(k): {name: heard(*keys) for name, keys in KIND_MOMENTS[k].items()} for k in sorted(KIND_MOMENTS)},
            "moments": {name: heard(*keys) for name, keys in OWN_MOMENTS.items()}}
