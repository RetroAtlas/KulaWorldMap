"""The moments of a level the game sounds, each a call of the sound routine
read at its site as a number and a volume, by what plays it: those heard at
the ball, each handed a vector of nothing, the loops fire and ice play under
it, each under a tag of its own, one held on by a count and the other by a
flag, what moves, each handed where it stands, through the view to the eye
or less the ball's centre, on the frames its own motion gives, the clock's
last seconds, as the clock crosses each count of its ticks, the calls a
release alone makes, where the base has no instruction for them, read at
that release's own addresses, the Japanese disc's endings by the outcome on
an ending's first pass and its failed Simon room, and the end screen as it
turns to the game's end, on the pass its fade falls below nothing: "The
moments heard at the ball", "Fire and ice under the ball", "What moves,
heard from where it stands", "The clock's last seconds", "The endings on the
Japanese disc" and "The game's end" in docs/sound.md.
"""
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_level import RECORD
from kula_motion_blocks import CRUMBLING, PLATFORM
from kula_motion_code import BLOCK, FIRE, ICE, PHASES, TURN
from kula_motion_light import MVMVA_SF, spike_cycle
from kula_motion_run import PAIR
from kula_motion_sound import UNTAGGED

CHECKS = [
    # The moments heard at the ball.
    (0x800387fc, "j 0x80038a90", "the lethargy pill's take goes on to the call a key's take makes while keys are left"),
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
    (0x800388d0, "addu $a1, $zero, $zero", "the sunglasses' take"),
    (0x800388d4, "lui $a2, 0x000a", ""),
    (0x800388d8, "addiu $a2, $a2, 13148", ""),
    (0x800388dc, "jal 0x8004ddbc", ""),
    (0x80038a48, "addu $a1, $zero, $zero", "the last key's take"),
    (0x80038a4c, "lui $a2, 0x000a", ""),
    (0x80038a50, "addiu $a2, $a2, 13148", ""),
    (0x80038a80, "jal 0x8004ddbc", ""),
    (0x80038ae8, "addu $a1, $zero, $zero", "a gem's take"),
    (0x80038aec, "lui $a2, 0x000a", ""),
    (0x80038af0, "addiu $a2, $a2, 13148", ""),
    (0x80038b0c, "jal 0x8004ddbc", ""),
    (0x80038b58, "addu $a1, $zero, $zero", "a coin's take"),
    (0x80038b5c, "lui $a2, 0x000a", ""),
    (0x80038b60, "addiu $a2, $a2, 13148", ""),
    (0x80038b64, "jal 0x8004ddbc", ""),
    (0x80038c68, "addu $a1, $zero, $zero", "each fruit's take"),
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
    (0x8003904c, "addu $a1, $zero, $zero", "and the hourglass's take"),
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
    (0x800367b8, "beq $v0, $s0, 0x80036820", "a captivator's catch, passing over a ball whose ending is a catch already"),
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
    (0x80040618, "lw $v1, 1280($gp)", "a level's start first reads the word the game's end tells the game's loop"),
    (0x80040620, "beq $v1, $zero, 0x80040674", "calling nowhere it is nothing"),
    (0x80040628, "beq $v1, $v0, 0x80040674", "or the value of the game's end"),
    (0x80040634, "lw $v1, 13232($v1)", "and then reads the game's mode word"),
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
    # What moves, heard from where it stands.
    (0x8002bc88, "lh $v0, 0($a3)", "the moving spikes' rise takes their block's cell"),
    (0x8002bc7c, "lui $v1, 0x000a", "and turns it by the view"),
    (0x8002bc80, "addiu $v1, $v1, 22884", ""),
    (0x8002bc8c, "lui $a0, 0x000a", "a word picks"),
    (0x8002bc90, "lw $a0, 13264($a0)", ""),
    (0x8002bcb8, "jal 0x800606b8", "through the library's turn"),
    (0x800606ec, "mvmva", "which multiplies the vector by the rotation"),
    (0x8002bd84, "lh $v0, 0($a3)", "as the retraction's start does"),
    (0x8002bdb4, "jal 0x800606b8", ""),
    (0x8002bdd8, "lw $a2, 22904($at)", "then adds the view's translation"),
    (0x8002bdf0, "lw $a3, 22908($at)", ""),
    (0x8002be0c, "lw $v1, 22912($at)", ""),
    (0x8002bddc, "addu $a1, $zero, $zero", "and calls with no tag"),
    (0x8002bdf8, "addiu $a2, $sp, 16", "and the turned cell"),
    (0x8002be1c, "jal 0x8004ddbc", ""),
    (0x80034e58, "lui $at, 0x000a", "the view in play builds the view the spikes are turned by"),
    (0x80036660, "lhu $a3, -24240($a3)", "the ball's routine hands the platforms the ball's position"),
    (0x80036668, "lhu $v0, -24216($v0)", "with its travel"),
    (0x80036680, "addu $a3, $a3, $v0", "added"),
    (0x80036694, "sh $a3, 7060($gp)", "keeping the sum"),
    (0x800366d8, "lhu $v0, 7060($gp)", "which the captivators are handed"),
    (0x80032ab8, "lhu $v0, 1044($gp)", "the platforms' load hands their routine the halfwords off gp"),
    (0x80032ac0, "lhu $a0, 1046($gp)", ""),
    (0x80032abc, "lhu $v1, 1048($gp)", "in the ball's position's place as it runs it"),
    (0x80032b5c, "sh $v0, 38($a0)", "a platform counts its dwell down"),
    (0x80032b74, "lh $v0, 38($a2)", "and where the count"),
    (0x80032b7c, "bne $v0, $s0, 0x80032bcc", "stands at the 1 kept"),
    (0x80032b6c, "sll $v1, $a1, 1", "takes the routine's halfwords to the record"),
    (0x80032b84, "lhu $v0, 238($a2)", "and hums from its position"),
    (0x80032b88, "lhu $v1, 32($sp)", "less the ball's position"),
    (0x80032b94, "sh $v0, 6500($gp)", ""),
    (0x80032ba8, "sh $v0, 6502($gp)", ""),
    (0x80032bc0, "sh $v0, 6504($gp)", ""),
    (0x80032bb4, "lui $a2, 0x000a", "handing the call that vector"),
    (0x80032bb8, "addiu $a2, $a2, 18588", ""),
    (0x80032bc4, "jal 0x8004ddbc", ""),
    (0x80032be8, "bne $v0, $zero, 0x80032e48", "while the count is nothing"),
    (0x80032c00, "sh $v0, 6500($gp)", "the vector is laid again"),
    (0x80032c14, "sh $v0, 6502($gp)", ""),
    (0x80032c2c, "sh $v0, 6504($gp)", ""),
    (0x80032c20, "lui $a1, 0x000a", "and handed the follow"),
    (0x80032c24, "addiu $a1, $a1, 18588", ""),
    (0x80032c30, "jal 0x8004e2b8", ""),
    (0x80032e50, "beq $v0, $zero, 0x80032e8c", "and as the platform arrives"),
    (0x80032e5c, "jal 0x8004e690", "its voice is cut"),
    (0x8003c0ec, "lw $a1, 7552($gp)", "the fast star keeps its entry's index"),
    (0x8003c190, "sh $v0, -23414($at)", "steps its angle"),
    (0x8003c19c, "lhu $v0, -23564($at)", "and lays its position"),
    (0x8003c1a0, "lhu $v1, 40($sp)", "less the ball's position"),
    (0x8003c1ac, "sh $v0, 7588($gp)", ""),
    (0x8003c1c8, "sh $v0, 7590($gp)", ""),
    (0x8003c1e8, "sh $v0, 7592($gp)", ""),
    (0x8003c1dc, "lui $a3, 0x000a", "into a vector"),
    (0x8003c1e0, "addiu $a3, $a3, 19676", ""),
    (0x8003c1f4, "lh $v1, -23414($at)", "where its angle"),
    (0x8003c1fc, "beq $v1, $v0, 0x8003c20c", "is the one"),
    (0x8003c204, "bne $v1, $v0, 0x8003c228", "or the other"),
    (0x8003c218, "jal 0x8004ddbc", "it calls"),
    (0x8003c228, "jal 0x8004e2b8", "and on any other frame follows its voice"),
    (0x8003c2a8, "addu $a1, $zero, $zero", "the corkscrew's landing calls with no tag"),
    (0x8003c2b0, "sh $v0, 7588($gp)", "from its position less the ball's position"),
    (0x8003c2d0, "sh $v0, 7590($gp)", ""),
    (0x8003c2ec, "sh $v0, 7592($gp)", ""),
    (0x8003c2c4, "lui $a2, 0x000a", ""),
    (0x8003c2c8, "addiu $a2, $a2, 19676", ""),
    (0x8003cb18, "bne $v0, $zero, 0x8003cbd0", "the wandering ball's shake run out"),
    (0x8003cb80, "addu $a1, $zero, $zero", "it calls with no tag"),
    (0x8003cb88, "sh $v0, 7588($gp)", "from its position less the ball's position"),
    (0x8003cba8, "sh $v0, 7590($gp)", ""),
    (0x8003cbc4, "sh $v0, 7592($gp)", ""),
    (0x8003cb9c, "lui $a2, 0x000a", ""),
    (0x8003cba0, "addiu $a2, $a2, 19676", ""),
    (0x8003cbc8, "jal 0x8004ddbc", ""),
    # The clock's last seconds.
    (0x8004137c, "lui $a3, 0x000a", "the level's loop reads the clock"),
    (0x80041380, "lw $a3, 22332($a3)", ""),
    (0x8003b4b0, "lui $at, 0x000a", "the clock's routine ticks"),
    (0x8004138c, "beq $v0, $zero, 0x8004149c", "and under the bound"),
    (0x80041398, "mult $a3, $a1", "takes its remainder"),
    (0x800413c4, "bne $v0, $zero, 0x8004149c", "where that is past the one"),
    (0x800413cc, "lw $a0, 1216($gp)", "and the clock the pass before"),
    (0x800413d4, "mult $a0, $a1", "by the same reciprocal"),
    (0x80041400, "beq $a0, $zero, 0x8004149c", "had its remainder under the other"),
    (0x80041408, "blez $a3, 0x8004149c", "with time left"),
    (0x80041410, "lui $v0, 0x000a", "the pause's word"),
    (0x80041414, "lw $v0, 14500($v0)", ""),
    (0x8004141c, "bne $v0, $zero, 0x8004149c", "clear"),
    (0x80041424, "lw $v0, 11976($gp)", "and no outcome"),
    (0x8004142c, "bne $v0, $zero, 0x8004149c", ""),
    (0x80041438, "mult $a3, $v0", "it takes the clock's remainder by the hundred"),
    (0x80041464, "beq $v0, $zero, 0x80041474", "and where it is past the low one"),
    (0x80041470, "addu $a1, $zero, $zero", "calls with no tag under it"),
    (0x80041478, "lui $a2, 0x000a", "and the level's start's vector of nothing"),
    (0x8004147c, "addiu $a2, $a2, 13408", ""),
    (0x80041498, "subu $a3, $v0, $a3", "at a volume less for each tick of the clock past the mark"),
    (0x80041494, "jal 0x8004ddbc", ""),
    (0x800414a8, "sw $v0, 1216($gp)", "then keeps the clock for the pass after"),
    # The game's end.
    (0x800157c0, "lw $v0, 256($gp)", "a death that ends the game reads the end screen's state"),
    (0x800157c8, "bne $v0, $zero, 0x800157d4", "and where it stands at nothing"),
    (0x800157d0, "sw $v0, 256($gp)", "starts it"),
    (0x80015e64, "sh $s3, 21606($at)", "the loader lays the line the word is drawn on"),
    (0x8004d28c, "jal 0x80015fe8", "a world's load calls the end screen"),
    (0x80016004, "bne $s0, $v0, 0x80016014", "which, handed the load's word"),
    (0x8001600c, "sw $zero, 11156($gp)", "lays its count at nothing"),
    (0x80016010, "sw $zero, 260($gp)", "and its fade"),
    (0x8003fee8, "jal 0x80015f60", "the load's draw takes the count down as the level is read"),
    (0x80015f68, "addiu $v0, $v0, -20", "a blank at a time"),
    (0x80015f70, "bgez $v0, 0x80015f7c", "and below nothing"),
    (0x80015f78, "sw $zero, 11156($gp)", "holds it at nothing"),
    (0x80040610, "jal 0x80011458", "just ahead of a level's start the game's loop calls a routine"),
    (0x80011480, "jal 0x800156c8", "whose last call is the end screen's reset"),
    (0x800156d0, "sw $zero, 256($gp)", "which lays its state"),
    (0x800156d4, "sw $zero, 11156($gp)", "and its count at nothing"),
    (0x80016014, "lw $v1, 11156($gp)", "on each pass the count"),
    (0x80016030, "sw $v0, 11156($gp)", "rises"),
    (0x80016090, "lw $v1, 256($gp)", "and by the state"),
    (0x800160c4, "lhu $v0, 21606($at)", "the fade is the count less the word's line"),
    (0x800160e8, "subu $v0, $v0, $v1", "cut"),
    (0x800160f0, "bne $v1, $v0, 0x80016104", "or in the state that falls"),
    (0x80016110, "sw $v0, 260($gp)", "falls"),
    (0x8001611c, "bgez $v0, 0x80016160", "below nothing"),
    (0x8001612c, "sw $zero, 260($gp)", "it is held at nothing"),
    (0x80016130, "bne $v1, $v0, 0x80016154", "and in the state that falls"),
    (0x80016138, "sw $v0, 256($gp)", "the state turns to the game's end"),
    (0x80016140, "addu $a1, $zero, $zero", "with a call with no tag"),
    (0x80016144, "lui $a2, 0x000a", "and a vector of nothing"),
    (0x80016148, "addiu $a2, $a2, 12300", ""),
    (0x8001614c, "jal 0x8004ddbc", ""),
    (0x8001615c, "slti $v0, $v0, 129", "past its full"),
    (0x80016168, "sw $v0, 260($gp)", "the fade is held at it"),
    (0x80016174, "bne $v1, $v0, 0x80016194", "and in the state that rises"),
    (0x80016190, "sw $v0, 256($gp)", "turns the state to the fall"),
]
IMMEDIATES = [
    ("the moments heard at the ball", "heard.lethargy", "the lethargy pill's take plays this", 0x80038800,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key", "a key's take while keys are left this", 0x80038a40, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key.volume", "the two at this volume", 0x80038aa0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.invincible", "the invincibility pill's take this", 0x8003883c,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.invincible.volume", "at this volume", 0x8003885c, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.bouncy", "the bouncy pill's take this", 0x800388a0, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.bouncy.volume", "at this volume", 0x800388c0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.sunglasses", "the sunglasses' take this", 0x800388cc, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.sunglasses.volume", "at this volume", 0x800388e0, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.key.last", "the last key's take, as the exits open, this", 0x80038a44,
     "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.key.last.volume", "at this volume", 0x80038a54, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.gem", "a gem's take this", 0x80038ae4, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.gem.volume", "at this volume", 0x80038b10, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.coin", "a coin's take this", 0x80038b54, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.coin.volume", "at this volume", 0x80038b68, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.43", "the take of a fruit of type 43 this", 0x80038c64, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.43.volume", "at this volume", 0x80038c78, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.44", "of type 44 this", 0x80038d0c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.44.volume", "at this volume", 0x80038d20, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.45", "of type 45 this", 0x80038db4, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.45.volume", "at this volume", 0x80038dc8, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.46", "of type 46 this", 0x80038e5c, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.46.volume", "at this volume", 0x80038e70, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.47", "and of type 47 this", 0x80038f04, "addiu $a0, $zero, {}"),
    ("the moments heard at the ball", "heard.fruit.47.volume", "at this volume", 0x80038f18, "addiu $a3, $zero, {}"),
    ("the moments heard at the ball", "heard.hourglass", "the hourglass's take this", 0x80039048, "addiu $a0, $zero, {}"),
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
    ("the moments heard at the ball", "start.quit", "the start calls nowhere its first word is this", 0x80040624,
     "addiu $v0, $zero, {}"),
    ("the moments heard at the ball", "end.quit", "which the game's end tells the game's loop", 0x80041ec0,
     "addiu $v0, $zero, {}"),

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

    ("what moves", "heard.rise", "the moving spikes play this as they start to rise", 0x8002bcc4, "addiu $a0, $zero, {}"),
    ("what moves", "heard.retract", "and this as they start to retract", 0x8002bdbc, "addiu $a0, $zero, {}"),
    ("what moves", "heard.spikes.volume", "both at this volume", 0x8002be14, "addiu $a3, $zero, {}"),
    ("what moves", "eye.shift", "each from their block's cell shifted up by this", 0x8002bc94, "sll $v0, $v0, {}"),
    ("what moves", "eye.shift.retract", "the retraction's cell by this", 0x8002bd90, "sll $v0, $v0, {}"),
    ("what moves", "hum.at", "a platform hums as its dwell's count stands at this", 0x80032b14, "addiu $s0, $zero, {}"),
    ("what moves", "heard.hum", "playing this", 0x80032b80, "addiu $a0, $zero, {}"),
    ("what moves", "hum.tag", "under the routine's halfwords to its record plus this", 0x80032b8c,
     "addiu $a1, $a1, {}"),
    ("what moves", "heard.hum.volume", "at this volume", 0x80032bc8, "addiu $a3, $zero, {}"),
    ("what moves", "hum.follow.tag", "following it under the same", 0x80032c34, "addiu $a0, $a0, {}"),
    ("what moves", "hum.cut.tag", "and cutting it under the same", 0x80032e60, "addiu $a0, $a0, {}"),
    ("what moves", "hum.per", "the halfwords stepping this a record", 0x80032e98, "addiu $v0, $v0, {}"),
    ("what moves", "sway.at", "the fast star sounds where its angle is this", 0x8003c1f8, "addiu $v0, $zero, {}"),
    ("what moves", "sway.at.back", "or this", 0x8003c200, "addiu $v0, $zero, {}"),
    ("what moves", "heard.sway", "playing this", 0x8003c20c, "addiu $a0, $zero, {}"),
    ("what moves", "sway.tag", "under its entry's index plus this", 0x8003c210, "addiu $a1, $a1, {}"),
    ("what moves", "heard.sway.volume", "at this volume", 0x8003c21c, "addiu $a3, $zero, {}"),
    ("what moves", "sway.follow.tag", "following it under the same", 0x8003c208, "addiu $a0, $a1, {}"),
    ("what moves", "sway.per", "the index stepping this an entry", 0x8003cf34, "addiu $v0, $v0, {}"),
    ("what moves", "heard.bounce", "the corkscrew plays this as it lands", 0x8003c294, "addiu $a0, $zero, {}"),
    ("what moves", "heard.bounce.volume", "at this volume", 0x8003c2f4, "addiu $a3, $zero, {}"),
    ("what moves", "heard.dash", "the wandering ball this as its shake runs out", 0x8003cb54, "addiu $a0, $zero, {}"),
    ("what moves", "heard.dash.volume", "at this volume", 0x8003cbcc, "addiu $a3, $zero, {}"),

    ("the clock's last seconds", "clock.below", "the level's loop sounds the clock under this", 0x80041388,
     "slti $v0, $a3, {}"),
    ("the clock's last seconds", "clock.past", "where its remainder is this or more", 0x800413c0, "slti $v0, $v0, {}"),
    ("the clock's last seconds", "clock.before", "and that of the pass before was under this", 0x800413fc, "slti $a0, $a0, {}"),
    ("the clock's last seconds", "heard.clock", "playing this", 0x80041468, "addiu $a0, $zero, {}"),
    ("the clock's last seconds", "clock.low", "under a tag where its remainder by the hundred is this or more",
     0x80041460, "slti $v0, $v0, {}"),
    ("the clock's last seconds", "clock.tag", "this tag", 0x80041474, "ori $a1, $zero, {}"),
    ("the clock's last seconds", "heard.clock.volume", "at this volume", 0x80041490, "addiu $v0, $zero, {}"),
    ("the clock's last seconds", "clock.mark", "where the clock with this added is nothing", 0x80041480,
     "addiu $v0, $a3, {}"),

    ("the game's end", "over.begun", "a death that ends the game starts the end screen's state at this", 0x800157cc,
     "addiu $v0, $zero, {}"),
    ("the game's end", "over.down", "the loader draws a death's word this many lines down the screen", 0x80015b38,
     "addiu $s3, $zero, {}"),
    ("the game's end", "over.down.at", "and the word at this index", 0x80015b68, "addiu $v0, $zero, {}"),
    ("the game's end", "over.down.lower", "this many", 0x80015b74, "addiu $s3, $zero, {}"),
    ("the game's end", "over.reset.load", "a world's load hands the end screen this", 0x8004d290, "addiu $a0, $zero, {}"),
    ("the game's end", "over.reset", "which lays its count and its fade at nothing handed this", 0x80016000,
     "addiu $v0, $zero, {}"),
    ("the game's end", "over.bound", "the count rises on each pass while under this", 0x8001601c, "slti $v0, $v1, {}"),
    ("the game's end", "over.rise", "by this", 0x80016024, "addiu $v0, $v1, {}"),
    ("the game's end", "over.counted", "and in the states under this the fade is the count", 0x80016098,
     "slti $v0, $v1, {}"),
    ("the game's end", "over.half", "less the word's line shifted down by this", 0x800160e0, "sra $v1, $v1, {}"),
    ("the game's end", "over.falls", "in this state the fade falls", 0x800160ec, "addiu $v0, $zero, {}"),
    ("the game's end", "over.fall", "by this a pass", 0x80016100, "addiu $v0, $v0, {}"),
    ("the game's end", "over.state", "and below nothing the state turns to this", 0x80016134, "addiu $v0, $zero, {}"),
    ("the game's end", "heard.over", "playing this", 0x8001613c, "addiu $a0, $zero, {}"),
    ("the game's end", "heard.over.volume", "at this volume", 0x80016150, "addiu $a3, $zero, {}"),
    ("the game's end", "over.full.gate", "the fade is held under this", 0x80016120, "slti $v0, $v0, {}"),
    ("the game's end", "over.full", "at this", 0x80016164, "addiu $v0, $zero, {}"),
    ("the game's end", "over.rising", "in this state", 0x80016170, "addiu $v0, $zero, {}"),
    ("the game's end", "over.full.turn", "the fade at this", 0x80016184, "slti $v0, $v0, {}"),
    ("the game's end", "over.falling", "turns the state to this", 0x8001618c, "addiu $v0, $zero, {}"),
]
MULTIPLIERS = [
    ("the clock's last seconds", "clock.every", "the remainder taking this times the quotient off the clock",
     0x800413b0, 3, "v1", "v0"),
    ("the clock's last seconds", "clock.every.before", "and off the clock of the pass before", 0x800413ec, 3, "v1", "v0"),
    ("the clock's last seconds", "clock.of", "the remainder by the hundred taking this times its quotient", 0x80041448,
     5, "v1", "v0"),
    ("the clock's last seconds", "clock.louder", "the volume less this for each tick past the mark", 0x80041484, 3,
     "v0", "a3"),
]
DIVISORS = [
    ("the clock's last seconds", "clock.every.by", "the quotient by the reciprocal of this", 0x80041390,
     "lui $a1, {}", 0x80041394, "ori $a1, $a1, {}", 0x800413a8, "sra $v1, $v1, {}"),
]
GREYS = []
SCANS = []

FIRE_COUNT = (0x800a4ca8, 7536)             # the fire's count, and its offset from gp
NAMED = {"FIRE_COUNT": ("offset", FIRE_COUNT)}
FIRE_STORES = (0x80035d80, 0x8003abb0, 0x8003ac40)      # the load's clear of the fire's count, its hold and its fall
HALVES = 3                # the halfwords of a position the call reads

# A moment's call to the lui and the addiu building its vector, the marking's call to those of the vector it copies.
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
    0x8003ad20: (0x8003ad18, 0x8003ad1c), 0x80041494: (0x80041478, 0x8004147c), 0x8001614c: (0x80016144, 0x80016148),
}
CLOCK_READ = (0x8004137c, 0x80041380)       # the level's loop's read of the clock for its last seconds
CLOCK_TICKED = (0x8003b4b0, 0x8003b4b4)     # the clock's routine's store of the clock it ticks
KEPT = (0x800413cc, 0x800414a8)             # the read of the clock the pass before, and the store that keeps it
OVER_AHEAD = (0x80040610, 0x80011458)       # the game's loop's call just ahead of a level's start, and the routine it calls
OVER_RESET = (0x80011480, 0x800156c8)       # that routine's call of the end screen's reset, and the reset
START_READ = 0x80040618                     # a level's start's first read
OVER_LAID = 0x800156d4                      # the reset's store of the end screen's count
OVER_READ = 0x80016014                      # the end screen's read of its count

# What a release alone calls, read at its own addresses: a check's sentence and text, or those of a reading, each by release.
ALONE_CHECKS = [
    # The endings.
    ("the level's routine keeps 1 before its loop", "addiu $s2, $zero, 1", {"jp": 0x80040564}),
    ("on an ending's first pass the loop asks the perfect routine", "jal 0x80042e84", {"jp": 0x80041aa4}),
    ("then sounds a way out", "blez $v0, 0x80041b74", {"jp": 0x80041ae0}),
    ("by the game's mode word", "bne $v1, $zero, 0x80041b0c", {"jp": 0x80041af4}),
    ("and the perfect word at the 1 kept", "beq $v0, $s2, 0x80041b5c", {"jp": 0x80041b04}),
    ("or the trial's mode", "bne $v1, $v0, 0x80041b60", {"jp": 0x80041b0c}),
    ("the trial reads the player's word", "lw $v1, 11904($gp)", {"jp": 0x80041b14}),
    ("and over 60, by the reciprocal", "lui $a0, 0x8888", {"jp": 0x80041b18}),
    ("the time its table keeps for the player", "addiu $v0, $v0, 7888", {"jp": 0x80041b24}),
    ("", "ori $a0, $a0, 34953", {"jp": 0x80041b30}),
    ("plus the difficulty's word", "lw $a0, 1280($gp)", {"jp": 0x80041b38}),
    ("and the shift", "sra $v0, $v0, 5", {"jp": 0x80041b44}),
    ("past nothing sounding as any other way out", "bgtz $v0, 0x80041b60", {"jp": 0x80041b54}),
    ("with no tag", "addu $a1, $zero, $zero", {"jp": 0x80041b60}),
    ("and then sounds a death", "bgez $v1, 0x80041ba0", {"jp": 0x80041b7c}),
    ("the clock's death alone", "bne $v1, $v0, 0x80041ba0", {"jp": 0x80041b84}),
    ("with no tag", "addu $a1, $zero, $zero", {"jp": 0x80041b8c}),
    # A failed Simon room.
    ("a failed Simon room calls with no tag", "addu $a1, $zero, $zero", {"jp": 0x800366bc}),
]
ALONE_IMMEDIATES = [
    ("the endings", "ending.word.kept", "on an ending's first pass the loop keeps the perfect routine's answer this far "
     "past gp", "sw $v0, {}($gp)", {"jp": 0x80041aac}),
    ("the endings", "ending.outcome", "and reads the outcome this far", "lw $v0, {}($gp)", {"jp": 0x80041ad8}),
    ("the endings", "ending.trial", "the trial's mode is this", "addiu $v0, $zero, {}", {"jp": 0x80041af8}),
    ("the endings", "ending.word", "the perfect word, read this far", "lw $v0, {}($gp)", {"jp": 0x80041afc}),
    ("the endings", "ending.trial.again", "on its path too", "addiu $v0, $zero, {}", {"jp": 0x80041b08}),
    ("the endings", "heard.done", "any other way out plays this", "addiu $a0, $zero, {}", {"jp": 0x80041b10}),
    ("the endings", "heard.done.trial", "as the trial past its time does", "addiu $a0, $zero, {}", {"jp": 0x80041b58}),
    ("the endings", "heard.perfect", "a perfect way out in the game's first mode this", "addiu $a0, $zero, {}",
     {"jp": 0x80041b5c}),
    ("the endings", "heard.done.volume", "at this volume", "addiu $a3, $zero, {}", {"jp": 0x80041b70}),
    ("the endings", "ending.outcome.death", "the outcome read again this far", "lw $v1, {}($gp)", {"jp": 0x80041b74}),
    ("the endings", "ending.clock", "where it is this, the clock's death", "addiu $v0, $zero, {}", {"jp": 0x80041b80}),
    ("the endings", "heard.time", "plays this", "addiu $a0, $zero, {}", {"jp": 0x80041b88}),
    ("the endings", "heard.time.volume", "at this volume", "addiu $a3, $zero, {}", {"jp": 0x80041b9c}),
    ("a failed Simon room", "heard.wrong", "a failed Simon room plays this", "addiu $a0, $zero, {}",
     {"jp": 0x800366b8}),
    ("a failed Simon room", "heard.wrong.volume", "at this volume", "addiu $a3, $zero, {}", {"jp": 0x800366c8}),
]
# A call a release alone makes, by what it sounds, to its address and the lui and the addiu building its vector.
ENDING_CALLS = {"way out": {"jp": (0x80041b6c, (0x80041b64, 0x80041b68))},
                "clock": {"jp": (0x80041b98, (0x80041b90, 0x80041b94))}}
FAILED_CALL = {"failed room": {"jp": (0x800366d8, (0x800366c0, 0x800366c4))}}
ENDING_MODE = {"jp": (0x80041ae8, 0x80041aec)}     # the lui and the load of the mode word an ending's first pass reads
OUTCOME_READ = 0x80041424     # the clock's last seconds' read of the outcome word
START_CALL = 0x8004066c       # the level's start's call of the sound routine
FIRST_CUT = 0x80041ba0        # the cut of the tagged voices on the outcome's first frame
FIRST_GATE = 0x80041b10       # the branch past the ending's first pass where the pass before kept an outcome
FAILED = (0x800363d4, 0x800363e0)     # a failed Simon room's stores of its ending and of its wait

EYE, BALL = "eye", "ball"     # where a moving moment is heard from: through the view, or less the ball's centre
VIEW_INDEX = (0x8002bc8c, 0x8002bc90)       # the word that picks the view the spikes' cell is turned by
VIEW_TURNED = (0x8002bc7c, 0x8002bc80)      # that view
VIEW_BUILT = (0x80034e58, 0x80034e60)       # and the view the view in play builds
TURN_AT = 0x800606ec      # the library's command that turns the cell
TURN_ONLY = {"sf": 1, "mx": 0, "v": 0, "cv": 3}     # products down by 12, the rotation, the first vector, nothing added
LOAD_FROM = ((0x80032ab8, "v0"), (0x80032ac0, "a0"), (0x80032abc, "v1"))    # the load's reads off gp, x, y and z
# A moving moment's calls, each to the lui and the addiu building the vector it is handed and the stores laying it.
LAID = {
    "hum": (((0x80032bb4, 0x80032bb8), (0x80032b94, 0x80032ba8, 0x80032bc0)),
            ((0x80032c20, 0x80032c24), (0x80032c00, 0x80032c14, 0x80032c2c))),
    "sway": (((0x8003c1dc, 0x8003c1e0), (0x8003c1ac, 0x8003c1c8, 0x8003c1e8)),),
    "bounce": (((0x8003c2c4, 0x8003c2c8), (0x8003c2b0, 0x8003c2d0, 0x8003c2ec)),),
    "dash": (((0x8003cb9c, 0x8003cba0), (0x8003cb88, 0x8003cba8, 0x8003cbc4)),),
}

# A moment, the one a meeting plays first, to the keys of its number, its volume and each figure, keys, a function or a word.
BURN = {"burn": (("heard.burn",), ("heard.burn.volume",),
                 {"tag": ("heard.burn.tag", "heard.burn.cut"), "hold": ("fire.hold", "fire.hold.start")})}
SLIDE = {"slide": (("heard.slide",), ("heard.slide.volume",), {"tag": ("heard.slide.tag", "heard.slide.cut")})}
CATCH = {"catch": (("heard.catch",), ("heard.catch.volume",))}
TYPE_MOMENTS = {
    FIRE: BURN,
    ICE: SLIDE,
    5: {"send": (("heard.send",), ("heard.send.volume",))},
    9: {"off": (("heard.switch.off",), ("heard.switch.volume",)),
        "on": (("heard.switch.on",), ("heard.switch.volume",))},
    10: {"launch": (("heard.boost",), ("heard.boost.volume",))},
    11: {"catch": (("heard.spikes11.landing", "heard.spikes11.standing"),
                   ("heard.spikes11.landing.volume", "heard.spikes11.standing.volume")),
         "rise": (("heard.rise",), ("heard.spikes.volume",), {"from": EYE, "frames": lambda r: spike_calls(r, "rise")}),
         "retract": (("heard.retract",), ("heard.spikes.volume",),
                     {"from": EYE, "frames": lambda r: spike_calls(r, "retract")})},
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
    50: CATCH,
    51: CATCH,
    52: {**CATCH, "sway": (("heard.sway",), ("heard.sway.volume",),
                           {"from": BALL, "tag": ("sway.tag", "sway.follow.tag"),
                            "per": lambda r: {"entry": r["sway.per"]}, "follows": True,
                            "angles": lambda r: [r["sway.at"], r["sway.at.back"]]})},
    53: {**CATCH, "dash": (("heard.dash",), ("heard.dash.volume",), {"from": BALL})},
    56: {**CATCH, "bounce": (("heard.bounce",), ("heard.bounce.volume",), {"from": BALL})},
}
KIND_MOMENTS = {FIRE: BURN, ICE: SLIDE,
                PLATFORM: {"hum": (("heard.hum",), ("heard.hum.volume",),
                                   {"from": BALL, "tag": ("hum.tag", "hum.follow.tag", "hum.cut.tag"),
                                    "per": lambda r: {"record": r["hum.per"]}, "follows": True, "dwell": ("hum.at",),
                                    "loader": lambda r: r["heard.at"][r["hum.loaded"]]})},
                CRUMBLING: {"break": (("heard.crumble",), ("heard.crumble.volume",))}}
OWN_MOMENTS = {
    "land": (("heard.land", "heard.hop", "heard.wall", "heard.wall.above", "heard.wall.floor", "heard.wall.arrow",
              "heard.drop", "heard.drop.behind", "heard.ride", "heard.ride.end"),
             ("heard.land.volume", "heard.hop.volume", "heard.wall.volume", "heard.drop.volume", "heard.ride.volume",
              "heard.ride.end.volume")),
    "start": (("heard.start",), ("heard.start.volume",)),
    "mark": (("heard.mark",), ("heard.mark.volume",)),
    "clock": (("heard.clock",), ("heard.clock.volume",),
              {"louder": lambda r: {"under": -r["clock.mark"], "per": r["clock.louder"]}, "tag": ("clock.tag",),
               "tagged": lambda r: {"of": r["clock.of"], "from": r["clock.low"]}, "below": ("clock.below",),
               "every": ("clock.every", "clock.every.before", "clock.every.by"), "past": ("clock.past",),
               "before": ("clock.before",)}),
    "over": (("heard.over",), ("heard.over.volume",),
             {"laid": ("over.laid",), "rise": ("over.rise",), "full": ("over.full", "over.full.turn"),
              "fall": lambda r: -r["over.fall"], "lag": lambda r: lags(r)}),
}
DEATHS = ("spikes", "time", "lost", "fire", "captivator", "acid", "laser")    # the endings a game in the arcade can end on
ALONE_MOMENTS = {
    "done": (("heard.done", "heard.done.trial"), ("heard.done.volume",)),
    "perfect": (("heard.perfect",), ("heard.done.volume",)),
    "time": (("heard.time",), ("heard.time.volume",)),
    "wrong": (("heard.wrong",), ("heard.wrong.volume",)),
}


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


def view_index(code):
    """The word that picks the view the spikes' cell is turned by, which the executable loads as nothing and no store
    through gp or $at writes."""
    at = code.address(*VIEW_INDEX)
    stores = [a for byte in range(at, at + 4) for a, _ in code.stores_to(byte)]
    if code.word(at) != 0 or stores:
        sys.exit(f"the word at 0x{at:08x} that picks the spikes' view loads as {code.word(at)} or is written")
    return at


def view(code):
    """The view the spikes' cell is turned by, the one the view in play builds."""
    turned, built = code.address(*VIEW_TURNED), code.address(*VIEW_BUILT)
    if turned != built:
        sys.exit(f"the spikes' cell is turned by the view at 0x{turned:08x}, not the view in play's at 0x{built:08x}")
    return turned


def turn(code):
    """The library's command that turns the spikes' cell, the rotation times the vector with nothing added."""
    word = code.word(code.at(TURN_AT))
    fields = {"sf": int(bool(word & MVMVA_SF)), "mx": word >> 17 & 3, "v": word >> 15 & 3, "cv": word >> 13 & 3}
    if fields != TURN_ONLY:
        sys.exit(f"the library turns the spikes' cell by the command 0x{word:08x}, not the rotation alone")
    return word


def laid(code):
    """The vectors the moving moments' calls are handed, by address, each to the moments handed it, every one laid
    by its moment's three stores through gp just before the call."""
    out = {}
    for name, calls in LAID.items():
        built = {code.address(*pair) for pair, _ in calls}
        if len(built) != 1:
            sys.exit(f"{name}'s calls are handed the vectors at {', '.join(f'0x{a:08x}' for a in sorted(built))}")
        at = built.pop()
        for _, stores in calls:
            for axis, store in enumerate(stores):
                if code.at(store) not in [a for a, _ in code.stores_to(at + 2 * axis)]:
                    sys.exit(f"0x{code.at(store):08x} does not lay halfword {axis} of the vector at 0x{at:08x} {name} is handed")
        out.setdefault(at, []).append(name)
    return out


def loaded(code):
    """The vector the platforms' load hands their routine in the ball's position's place as it runs it, the halfwords
    its reads take off gp one after another."""
    x, y, z = (code.immediate(at, f"lhu ${reg}, {{}}($gp)") for at, reg in LOAD_FROM)
    if (y - x, z - x) != (2, 2 * (HALVES - 1)):
        sys.exit(f"the platforms' load hands their routine the halfwords {x}, {y} and {z} past gp, not those of one vector")
    return code.gp + x


def clock_words(code):
    """The clock the level's loop sounds the last seconds of, the one the clock's routine ticks, and the word it keeps
    the clock in for the pass after, which that store alone writes and the executable loads as nothing."""
    read, ticked = code.address(*CLOCK_READ), code.address(*CLOCK_TICKED)
    if read != ticked:
        sys.exit(f"the level's loop sounds the clock at 0x{read:08x}, not the one ticked at 0x{ticked:08x}")
    kept = code.gp + code.immediate_at(code.at(KEPT[0]), "lw $a0, {}($gp)")
    stores = sorted(a for byte in range(kept, kept + 4) for a, _ in code.stores_to(byte))
    if stores != [code.at(KEPT[1])] or code.word(kept) != 0:
        sys.exit(f"the clock the pass before, at 0x{kept:08x}, is not kept by the loop's store alone from nothing")
    return read, kept


def over_laid(code):
    """The end screen's count as a level's start lays it: what the end screen's reset stores at the word the end
    screen counts, the reset called by the routine the game's loop calls just ahead of the start's first read, each
    call and the store standing where it does on the base."""
    ahead, reset = (code.immediate(call, "jal {}") for call, _ in (OVER_AHEAD, OVER_RESET))
    count = code.gp + code.immediate(OVER_READ, "lw $v1, {}($gp)")
    if code.at(START_READ) - code.at(OVER_AHEAD[0]) != START_READ - OVER_AHEAD[0] \
            or code.at(OVER_RESET[0]) - ahead != OVER_RESET[0] - OVER_AHEAD[1] \
            or code.at(OVER_LAID) - reset != OVER_LAID - OVER_RESET[1] \
            or code.at(OVER_LAID) not in [a for a, _ in code.stores_to(count)]:
        sys.exit("the end screen's count is not laid by the routine the game's loop calls just ahead of a level's start")
    return code.stored(OVER_LAID)


def alone_calls(release):
    """The calls the release alone makes, by what each sounds, to its address and the lui and the addiu building its
    vector."""
    return {name: where[release] for calls in (ENDING_CALLS, FAILED_CALL) for name, where in calls.items()
            if release in where}


def alone(code, r):
    """The readings the release alone has, each read at its own address once the checks it has pass, and the vectors
    its calls are handed, each to the calls handed it, every one None on a release that has none: an ending's first
    pass reading the outcome the clock's last seconds read and the game's mode word, each call the sound call the
    level's start makes, an ending's call made on its first pass once the tagged voices are cut and a failed Simon
    room's call where its ending is written, its wait stored in the call's delay slot."""
    release = code.release
    out = {key: None for _, key, *_ in ALONE_IMMEDIATES}
    calls = alone_calls(release)
    if not calls:
        return {**out, "heard.alone": None}
    own = code.own()
    for _, pattern, where in ALONE_CHECKS:
        if release in where:
            own.immediate_at(where[release], pattern)
    for _, key, _, pattern, where in ALONE_IMMEDIATES:
        if release in where:
            out[key] = own.immediate_at(where[release], pattern)
    if {out["ending.outcome"], out["ending.outcome.death"]} != {code.immediate(OUTCOME_READ, "lw $v0, {}($gp)")}:
        sys.exit("an ending's first pass reads another word than the outcome the clock's last seconds read")
    if own.address(*ENDING_MODE[release]) != r["game.mode.word"]:
        sys.exit("an ending's first pass reads another word than the game's mode word")
    sound, cut = code.immediate(START_CALL, "jal {}"), code.at(FIRST_CUT)
    gate, past = code.at(FIRST_GATE), code.immediate(FIRST_GATE, "bne $v0, $zero, {}")
    ended, waited = (code.at(a) for a in FAILED)
    heard = {}
    for name, (at, pair) in calls.items():
        if own.immediate_at(at, "jal {}") != sound:
            sys.exit(f"0x{at:08x} calls another routine than the sound call the level's start makes")
        placed = gate < cut < at < past if name in ENDING_CALLS else ended < at and at + 4 == waited
        if not placed:
            sys.exit(f"0x{at:08x} is not made on an ending's first pass after its cut, or where a failed room's ending "
                     "is written")
        heard.setdefault(own.address(*pair), []).append(name)
    return {**out, "heard.alone": heard}


def lags(r):
    """How far the end screen's fade lags its count while it follows it, half the line the loader draws a death's word
    on, by the death's outcome: its word's index twice the outcome's negation, the one index drawn lower apart."""
    out = {}
    for name in DEATHS:
        code = r[f"end.{name}"]
        down = r["over.down.lower"] if -PAIR * code == r["over.down.at"] else r["over.down"]
        out[str(code)] = down >> r["over.half"]
    return out


def spike_calls(r, name):
    """The frame of the moving spikes' cycle, by phase, on whose step they call `name`, once a cycle."""
    out = []
    for phase in range(PHASES):
        frames = [i for i, (_, _, called) in enumerate(spike_cycle(r, phase, calls=True)) if called == name]
        if len(frames) != 1:
            sys.exit(f"the moving spikes call {name} on {len(frames)} frames of a cycle from phase {phase}")
        out.append(frames[0])
    return out


def moments(r):
    """The moments of a level the game sounds, each a number and a volume, a tagged voice's tag, the fire's hold, and
    for what moves where it is heard from, how its tag runs on from one to the next, whether its voice is followed
    and on what frames it calls: by type and by kind, each keyed by its number as the table's own types and kinds are,
    the one the ball's meeting a thing plays first, the ball's and the level's own, the release's own among them, each
    None where the release makes no such call, and the two places a moving moment is heard from; each held against the
    others: every path's number, every call's volume and every figure's instructions one, the number one the call's
    table takes to a sample, every vector a still call is handed nothing in every halfword and written by no store,
    the switch thrown off where its own f4 is the one an exit opens with, a tag one the cuts of the tagged voices take,
    the fire's count falling by one a frame, the spikes' cell shifted to its block's centre, a platform humming within
    its dwell under a tag that steps a record at a time, from the vector of a still call where the load runs its
    routine, the fast star sounding at its sway's two ends under one that
    steps an entry at a time, the clock's last seconds sounding as the clock crosses a count under their bound, by one
    reciprocal and one multiple, under a tag that lowers the note, a level's start called nowhere at the word the
    game's end tells the game's loop, the game's end sounding as the end screen's fade, full at the value it is held at
    before its count's bound, falls below nothing in the state a death's state turns to, into the state the loader
    letters the game's end in, and the release's own read whole or not at all, an
    ending's perfect word the one the loop keeps the perfect routine's answer in, its trial the mode the end screen
    letters the trial's words in, its death the clock's death and every call of them handed a still call's vector."""
    if any(any(v) for v in r["heard.at"].values()) or r["heard.writes"]:
        sys.exit("a moment's call is handed a vector that is not nothing, or that a store writes")
    absent = {r.get(key) is None for _, key, *_ in ALONE_IMMEDIATES} | {r.get("heard.alone") is None}
    if len(absent) != 1:
        sys.exit("the executable reads some of the calls it alone makes and not others")
    alone_heard = absent == {False}
    if alone_heard:
        if r["ending.word"] != r["ending.word.kept"]:
            sys.exit("an ending's first pass reads another word than the one it keeps the perfect routine's answer in")
        if {r["ending.trial"], r["ending.trial.again"]} != {r["words.trial"]}:
            sys.exit("an ending's first pass tells the trial by another mode than the one the end screen letters it in")
        if r["ending.clock"] != r["end.time"]:
            sys.exit("an ending's first pass sounds another death than the clock's death")
        if not set(r["heard.alone"]) <= set(r["heard.at"]):
            sys.exit("a call the executable alone makes is handed a vector no still call is handed")
    if r["heard.switch.lit"] != r["take.open"]:
        sys.exit("a switch is thrown off from an f4 other than the one an exit opens with")
    if r["fire.fade"] != -1:
        sys.exit("the fire's count does not fall by one a frame off fire")
    if 1 << r["eye.shift"] != BLOCK or r["eye.shift.retract"] != r["eye.shift"]:
        sys.exit("the moving spikes' cell is not shifted to its block's centre in units as they rise and retract")
    if not 0 < r["hum.at"] < r["platform.dwell"]:
        sys.exit(f"a platform hums as its dwell's count stands at {r['hum.at']}, outside its dwell")
    if r["hum.loaded"] not in r["heard.at"]:
        sys.exit(f"the platforms' load hands their routine the vector at 0x{r['hum.loaded']:08x}, which no still call "
                 "is handed")
    if 2 * r["hum.per"] != RECORD:
        sys.exit(f"the platforms' routine steps {r['hum.per']} halfwords a record, not a record's {RECORD // 2}")
    if (r["sway.at"], r["sway.at.back"]) != (TURN // 4, 3 * TURN // 4) or r["sway.per"] != 1:
        sys.exit("the fast star sounds at angles other than its sway's two ends, or under a tag not its own")
    if not r["clock.before"] < r["clock.past"] < r["clock.every"] < r["clock.below"] or r["clock.mark"] >= 0:
        sys.exit("the clock's last seconds take no crossing of their count, or no mark for their volume")
    if not 0 < r["clock.low"] < r["clock.of"] or r["clock.tag"] <= r["sound.tag"]:
        sys.exit("the clock's last seconds are tagged by no remainder, or under a tag that does not lower the note")
    if r["start.quit"] != r["end.quit"]:
        sys.exit("a level's start calls nowhere at another word than the one the game's end tells the game's loop")
    if r["over.state"] != r["words.over.state"] or r["over.begun"] != r["over.rising"] \
            or len({r["over.counted"], r["over.falls"], r["over.falling"]}) != 1 or r["over.begun"] >= r["over.falling"]:
        sys.exit("the end screen's state does not run from the one a death starts through the fall to the game's end's")
    if r["over.reset"] != r["over.reset.load"] or r["over.down.at"] != r["words.final"]:
        sys.exit("a world's load hands the end screen another word than the one that lays its count at nothing, or the "
                 "word drawn lower is not the one the last final's completion picks")
    if r["over.full.gate"] != r["over.full"] + 1 or r["over.full.turn"] != r["over.full"] or r["over.rise"] <= 0 \
            or r["over.fall"] >= 0 or r["over.full"] + max(lags(r).values()) >= r["over.bound"]:
        sys.exit("the end screen's fade turns at another full than it is held at, does not rise and fall, or comes full "
                 "only past its count's bound")
    table = r["sound.table"]

    def one(keys, what):
        values = {r[k] for k in keys}
        if len(values) != 1:
            sys.exit(f"{', '.join(keys)} give otherwise {what}")
        return next(iter(values))

    def figure(keys):
        if isinstance(keys, tuple):
            return one(keys, "from one instruction to the next")
        return keys(r) if callable(keys) else keys

    def heard(numbers, volumes, figures=None):
        n = one(numbers, "from one path to the next")
        if not 0 <= n < len(table) or table[n] < 0:
            sys.exit(f"{numbers[0]} plays {n}, which the call's table takes to no sample")
        moment = {"number": n, "volume": one(volumes, "from one call to the next")}
        moment.update({name: figure(keys) for name, keys in (figures or {}).items()})
        if moment.get("tag", 1) == UNTAGGED:
            sys.exit(f"{numbers[0]} is called under a tag of nothing, which no cut of the tagged voices takes")
        return moment

    return {"types": {str(t): {name: heard(*keys) for name, keys in TYPE_MOMENTS[t].items()} for t in sorted(TYPE_MOMENTS)},
            "kinds": {str(k): {name: heard(*keys) for name, keys in KIND_MOMENTS[k].items()} for k in sorted(KIND_MOMENTS)},
            "moments": {**{name: heard(*keys) for name, keys in OWN_MOMENTS.items()},
                        **{name: heard(*keys) if alone_heard else None for name, keys in ALONE_MOMENTS.items()}},
            "from": {BALL: {"axes": "world"}, EYE: {"axes": "view", "shift": r["eye.shift"]}}}
