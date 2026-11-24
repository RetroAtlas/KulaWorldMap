"""The moments of a level the game sounds, each a call of the sound routine
read at its site as a number and a volume, by what plays it: those heard at
the ball, each handed a vector of nothing, and the loops fire and ice play
under it, each under a tag of its own, fire's held on by a count and ice's
by a flag: "The moments heard at the ball" and "Fire and ice under the
ball" in docs/sound.md.
"""
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_motion_blocks import CRUMBLING
from kula_motion_code import FIRE, ICE
from kula_motion_sound import UNTAGGED

CHECKS = [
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
MULTIPLIERS = []
DIVISORS = []
GREYS = []
SCANS = []

FIRE_COUNT = (0x800a4ca8, 7536)             # the fire's count, and its offset from gp
NAMED = {"FIRE_COUNT": ("offset", FIRE_COUNT)}
FIRE_STORES = (0x80035d80, 0x8003abb0, 0x8003ac40)      # the load's clear of the fire's count, its hold and its fall
HALVES = 3                # the halfwords of a position the call reads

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
