"""The ball's breath at rest and its position in its cell, its moves against
the walls, the edges and the cells about it, its frame and the pad, the roll,
the turn in place, the camera over a turn and a face change, the way round an
edge, the fall and the landing, which the landings try by the state the
frame's state left, so on the frame a ball drops, the landing's shudder of
the pad and shake of the screen, its squash and the spin, and the body's
orientation: "The ball", "The ball's moves" and "The ball's roll" in
docs/motion.md.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_level import SIDE
from kula_motion_code import BLOCK, ICE, ONE, TURN

CHECKS = [
    # The ball's position.
    (0x800361d0, "sll $v0, $v0, 9", "the start puts the ball's position at its cell"),
    (0x800361c0, "lh $v1, -24272($v1)", "and along its face's normal"),
    (0x800361cc, "sll $v1, $v1, 8", "half a block, where it touches the face"),
    (0x80039b74, "lh $v1, -24240($v1)", "a boost button measures its reach from that position"),
    (0x800368f0, "lh $v0, -24240($v0)", "and the light from it and a platform's travel"),
    # The ball's moves.
    (0x8003688c, "addiu $s0, $s0, -24300", "the ball's routine hands its record"),
    (0x80036540, "jal 0x80036af8", "first to the input routine"),
    (0x80036838, "jal 0x8002f86c", "then to the ball's state"),
    (0x80036840, "jal 0x80037430", "to the reading of the cells about it"),
    (0x80036848, "jal 0x80037a98", "to the measure of where it is within its cell"),
    (0x80036890, "jal 0x8003023c", "to the move step"),
    (0x800368dc, "jal 0x8003431c", "and to the camera"),
    (0x80034380, "jal 0x80034a50", "which runs the view routine"),
    (0x80036260, "jal 0x80034a50", "as the start does once"),
    (0x80038288, "swr $v0, 12($a2)", "the frame layer writes the heading at 12 of the record"),
    (0x80038260, "swr $v0, 20($a2)", "the side at 20"),
    (0x800382b0, "swr $v0, 28($a2)", "and the normal at 28"),
    (0x80038400, "sh $v0, 212($a0)", "the frame matrix at 212 takes the side as its first column"),
    (0x80038440, "subu $v1, $zero, $v1", "the heading turned round"),
    (0x80038454, "sh $v1, 214($a0)", "as its second"),
    (0x80038438, "sh $v0, 216($a0)", "and the normal as its third"),
    (0x80037464, "lh $v1, 60($s0)", "the position is at 60"),
    (0x8003746c, "addiu $v1, $v1, 256", "and lies in the cell"),
    (0x80037470, "sra $v1, $v1, 9", "whose 512 units hold it"),
    (0x8002f8e8, "jal 0x80037e70", "at rest the ball's state lays its centre"),
    (0x80037e94, "addu $v0, $v0, $a1", "off the face along the normal"),
    (0x80037bc4, "sh $v0, 334($a2)", "and how far off it is is kept at 334"),
    (0x8002f8bc, "addiu $v1, $v0, 1", "the states dispatch by the state plus one"),
    (0x8002f8d4, "lw $v0, 308($at)", "through the states' table"),
    (0x8002f9d8, "mult $v1, $v0", "rolling, the state multiplies the speed by the heading"),
    (0x8002fa0c, "addu $v0, $v0, $t0", "and adds that to the position"),
    (0x8002fa10, "sh $v0, 60($s0)", "so the heading is the way the ball travels"),
    (0x80037aa8, "andi $v0, $v0, 511", "how far the centre is into its cell"),
    (0x80037b10, "sh $v0, 336($a2)", "along the heading is the progress at 336"),
    (0x80037b2c, "subu $v0, $v0, $v1", "taken from the far side for a heading the other way"),
    (0x80037af4, "swr $v1, 344($a2)", "with the last frame's progress kept at 344"),
    (0x80037d6c, "addu $v0, $v0, $a1", "and a progress is laid by moving the centre along the heading"),
    (0x80037d74, "sh $v0, 60($a0)", "from the edge behind it"),
    (0x80030264, "bne $v1, $v0, 0x8003060c", "the move step runs in the rolling state alone"),
    (0x8003026c, "jal 0x80030e44", "and asks whether the ball has come to the middle of its cell"),
    (0x80030e58, "lh $v0, 344($a0)", "since the last frame"),
    (0x80030284, "beq $v0, $zero, 0x8003029c", "stopping there where the forward request is gone"),
    (0x80030294, "beq $v0, $zero, 0x800302bc", "or a turn is asked"),
    (0x800302ac, "jal 0x80037d48", "with the centre laid at the middle"),
    (0x800302a0, "addiu $v0, $zero, -1", "at rest"),
    (0x800302b0, "sw $v0, 408($a0)", "by its state"),
    (0x800302bc, "jal 0x80030dfc", "else it asks whether the ball may roll on"),
    (0x80030dfc, "lw $v0, 132($a0)", "which it may where the floor ahead, at 132"),
    (0x80030e04, "bgez $v0, 0x80030e3c", "is there"),
    (0x80030e0c, "lw $v0, 116($a0)", "or where the cell beside the block under at 116"),
    (0x80030e14, "bgez $v0, 0x80030e2c", "is empty"),
    (0x80030e1c, "lw $v0, 124($a0)", "and the one at 124"),
    (0x80030e24, "bltz $v0, 0x80030e3c", "is too"),
    (0x80030e2c, "lw $v0, 356($a0)", "or where what it stands on"),
    (0x80030e38, "sltiu $v0, $v0, 1", "is ice"),
    (0x800302c4, "bne $v0, $zero, 0x80030388", "where it may, the step goes on to the two face changes"),
    (0x800302e8, "beq $v1, $v0, 0x8003060c", "where it may not, a ball on ice slides on"),
    (0x800302f0, "jal 0x80030e44", "one at the middle stops there"),
    (0x80030350, "subu $v0, $v0, $t1", "and one past it has the frame's advance taken off the position"),
    (0x80030354, "sh $v0, 60($s0)", "again"),
    (0x8003037c, "sh $zero, 312($s0)", "and stops"),
    (0x80030388, "lw $v0, 168($s0)", "a block in the cell ahead at the ball's own level, at 168"),
    (0x80030390, "bltz $v0, 0x800304c4", "is a wall"),
    (0x800303a4, "bne $v0, $zero, 0x800304c4", "which takes the ball once its progress reaches it"),
    (0x800304b4, "jal 0x80037d48", "laying the centre touching the wall"),
    (0x800304a0, "addiu $v0, $zero, -1", "and telling the view routine"),
    (0x800304a4, "sw $v0, 428($s0)", "at 428"),
    (0x80034cdc, "bne $v1, $v0, 0x80034d74", "which finds the word that frame"),
    (0x80034d00, "lwr $v0, 52($s0)", "takes the normal it saved at 52"),
    (0x80034d24, "subu $v0, $zero, $v0", "turns the heading round"),
    (0x80034d28, "sh $v0, 28($s0)", "into the normal"),
    (0x80034d5c, "swr $v0, 12($s0)", "and puts the saved normal into the heading"),
    (0x80034de0, "bne $v0, $zero, 0x80034e44", "the normal being saved as a ramp ends"),
    (0x80034e14, "swr $v0, 52($s0)", "from 28"),
    (0x80030500, "lw $v0, 120($s0)", "with no block under the ball's cell, at 120"),
    (0x80030508, "bgez $v0, 0x8003060c", "once the centre is past the edge"),
    (0x80030510, "lw $v0, 104($s0)", "and none beside the block it leaves, at 104"),
    (0x80030518, "bgez $v0, 0x8003060c", "nor"),
    (0x80030520, "lw $v0, 112($s0)", "at 112"),
    (0x80030528, "bgez $v0, 0x8003060c", "the edge takes the ball round"),
    (0x80030530, "lh $v0, 344($s0)", "where the last frame's progress"),
    (0x8003053c, "addu $v0, $v0, $v1", "plus the speed"),
    (0x80030544, "bne $v0, $zero, 0x8003060c", "reaches the cell's far edge"),
    (0x80030560, "addiu $v0, $zero, 7", "in a state of its own"),
    (0x80030564, "sw $v0, 408($s0)", "that runs the ball round the edge"),
    (0x8002fc44, "sw $a2, 408($a0)", "and puts it back rolling"),
    (0x8003055c, "addu $a1, $zero, $zero", "the progress laid at nothing"),
    (0x8003058c, "jal 0x80037d48", "along the heading"),
    (0x8003059c, "subu $v0, $zero, $v0", "the normal turned round"),
    (0x800305a0, "sh $v0, 6428($gp)", "kept in a word of its own"),
    (0x800305d8, "swr $v0, 28($s0)", "the heading put into the normal"),
    (0x800305e8, "addiu $a1, $a1, 18516", "and the turned normal"),
    (0x80030600, "swr $v0, 12($s0)", "into the heading"),
    (0x80037444, "lh $v0, 486($s0)", "the cells about a ball on a platform"),
    (0x80037454, "jal 0x80033930", "are read otherwise"),
    (0x800374a8, "subu $v1, $v1, $v0", "the others are read from the cell under the ball's own cell"),
    (0x800374b4, "addu $v0, $v0, $v1", "one over to the side"),
    (0x800374bc, "subu $v0, $v0, $a2", "and one back"),
    (0x80037590, "addu $a0, $a0, $t7", "a cell up for each along the normal"),
    (0x80037594, "addu $a0, $a0, $v1", "a cell on for each along the heading"),
    (0x800375a8, "subu $a0, $a0, $t4", "and a cell over for each the side is taken off"),
    (0x80037798, "slti $v0, $v0, 3", "three each way"),
    (0x8003762c, "addiu $v1, $v1, 104", "into words from 104 of the record"),
    (0x8003764c, "sra $a1, $a1, 14", "a word a cell"),
    (0x800375e0, "blez $t0, 0x800376f4", "a cell at the lattice's edge or past it"),
    (0x80037450, "addiu $s1, $zero, -1", "reads empty"),
    (0x80037730, "sw $s1, 0($v1)", "as a cell with nothing in it does"),
    (0x80037688, "lh $v0, 0($v1)", "and any other reads what the lattice holds"),
    (0x80037694, "sw $v0, 0($a0)", "as it is"),
    (0x800376c0, "bne $v1, $v0, 0x80037738", "unless it holds a moving platform"),
    (0x800377a4, "lw $a0, 120($s0)", "the word at 120 being the block under"),
    (0x8003700c, "lw $v1, 96($s0)", "the input routine reads the forward request at 96"),
    (0x80037014, "bne $v1, $v0, 0x80037060", "where it is made"),
    (0x8003701c, "lw $v0, 100($s0)", "with no jump"),
    (0x80037024, "bne $v0, $zero, 0x80037060", "asked"),
    (0x8003702c, "lw $v0, 132($s0)", "and lets it stand where the floor ahead"),
    (0x80037034, "bgez $v0, 0x80037060", "is there"),
    (0x8003703c, "lw $v0, 116($s0)", "else drops it where a block stands beside the block under"),
    (0x80037044, "bgez $v0, 0x8003705c", "on one side"),
    (0x8003704c, "lw $v0, 124($s0)", "or the other"),
    (0x80037054, "bltz $v0, 0x80037060", "and lets it stand where neither does"),
    (0x8003705c, "sw $zero, 96($s0)", "dropped"),
    (0x8002f560, "jal 0x8002f688", "at rest the request starts the roll"),
    (0x8002f698, "lw $v0, 120($s0)", "where a block is under the ball"),
    (0x8002f6a8, "jal 0x80030dfc", "and it may roll on"),
    (0x8002f6d0, "sw $v0, 408($s0)", "into the rolling state"),
    (0x8002f6cc, "sw $v0, 0($s0)", "writing the word at the record's start"),
    (0x8002f6d4, "sh $zero, 494($s0)", "and the landed flag, and no speed"),
    # The ball's frame, and the pad.
    (0x800362f8, "jal 0x8003b468", "the ball's routine runs the clock first"),
    (0x800364dc, "beq $v0, $zero, 0x80036508", "then, on every frame the count at 372 is not nothing"),
    (0x800364e4, "addiu $v0, $v1, -1", "takes one off it"),
    (0x800364e8, "sh $v0, 0($a0)", "and keeps it"),
    (0x800364f4, "sw $v0, -24204($at)", "asks the roll"),
    (0x800364fc, "sw $zero, -24208($at)", "drops the turn"),
    (0x80036504, "sw $zero, -24200($at)", "and the jump"),
    (0x80036514, "bgtz $v0, 0x80036548", "and reads the pad unless a countdown at 370 runs"),
    (0x8003651c, "lh $v0, 0($a0)", "or the count at 372, read again after the one came off"),
    (0x80036524, "bgtz $v0, 0x80036548", "still stands"),
    (0x80036528, "addiu $v0, $zero, 10", "or the ball stands on a boost button"),
    (0x80036538, "beq $v1, $v0, 0x80036548", "by the word at 356"),
    (0x80036b44, "sw $zero, 100($s0)", "the pad routine first drops the jump's request"),
    (0x80036b98, "sw $zero, 96($s0)", "the roll's request"),
    (0x80036b9c, "sw $zero, 92($s0)", "and the turn's request"),
    (0x800366bc, "jal 0x80032aec", "the input routine, then the platforms"),
    (0x8003670c, "jal 0x8003a928", "the hazards"),
    (0x8003679c, "jal 0x8003d570", "the captivators' reach"),
    (0x80036830, "jal 0x8002f3f4", "the intents"),
    (0x80036898, "jal 0x80030620", "and after the move step the landings"),
    (0x800368a0, "jal 0x8002f3c0", "the view's target"),
    (0x8002f3d4, "sh $v0, 388($a0)", "which is the centre with a platform's travel added"),
    (0x80034f38, "sw $v0, 6828($gp)", "and which the view routine aims at"),
    (0x800368cc, "jal 0x80038468", "and the contact"),
    (0x800368e4, "jal 0x800383ec", "and after the camera the frame matrix"),
    (0x800369ac, "jal 0x80031024", "the draw draws the ball"),
    (0x800369b4, "jal 0x80039200", "then the things on the blocks"),
    (0x800369dc, "addiu $a0, $a0, 256", "and takes the cell the ball is in"),
    (0x800369e0, "sra $a0, $a0, 9", "on each axis"),
    (0x800369ec, "addiu $a0, $a0, 1", "plus one"),
    (0x80036a34, "beq $a0, $zero, 0x80036a5c", "and where that is out of range"),
    (0x80036a64, "sw $v0, 24064($at)", "the ball is lost in the level's outcome word"),
    (0x80036af8, "lh $v0, 1148($gp)", "the input routine reads an option"),
    (0x80036b14, "sh $v0, 7080($gp)", "that sets the repeat's wait"),
    (0x80036b20, "sh $zero, 7080($gp)", "or none"),
    (0x80040cc0, "sw $v0, 21808($at)", "the loop keeps every frame's pad as the last frame's pad, read or not"),
    (0x80036be4, "lw $v0, 9720($gp)", "which the input routine takes as it runs"),
    (0x80036bf0, "sw $v0, 7504($gp)", "to tell a new press from a held one"),
    (0x80036bf8, "beq $v1, $v0, 0x80036e4c", "the Simon rooms' mode reads the pad another way"),
    (0x80036c2c, "beq $v0, $zero, 0x80037178", "and nothing is read until the view has run"),
    (0x80034a6c, "sh $v0, 460($s0)", "which marks the ball live at 460"),
    (0x80034348, "sh $zero, 460($s2)", "and the fly-in unmarks"),
    (0x80036c4c, "addiu $v0, $v0, 1", "a count at 364 runs while no turn does"),
    (0x80036c5c, "slt $v1, $v1, $v0", "and past the wait"),
    (0x80036c68, "sw $zero, 7504($gp)", "the last frame's pad is forgotten, so a held turn presses again"),
    (0x80036cac, "nor $v0, $zero, $v0", "a new press is held and not held before"),
    (0x80036cc8, "sw $a0, 92($s0)", "Left asks a turn of 1"),
    (0x80036cf4, "sw $v0, 92($s0)", "Right of -1"),
    (0x80036d18, "sh $v0, 360($s0)", "a Left pressed while a turn runs waits at 360"),
    (0x80036d38, "sh $v0, 362($s0)", "a Right at 362"),
    (0x80036c84, "sw $a0, 92($s0)", "and is asked as the turn ends"),
    (0x80036d48, "bltz $v0, 0x80036e18", "with no bouncy pill in effect"),
    (0x80036e2c, "sw $v0, 96($s0)", "Up held asks the roll"),
    (0x80036e48, "sw $v0, 100($s0)", "and Cross held the jump"),
    (0x80036bbc, "sw $v0, 100($s0)", "which the bouncy pill asks on every frame"),
    (0x80036d50, "lw $v1, 10976($gp)", "under the pill the pad is read again"),
    (0x80036d58, "andi $v0, $v1, 16", "Up held"),
    (0x80036d64, "sh $v0, 1152($gp)", "sets a latch"),
    (0x80036d68, "andi $v0, $v1, 16384", "and Cross held"),
    (0x80036d74, "sh $v0, 1150($gp)", "one of its own"),
    (0x80036d80, "beq $v0, $v1, 0x80036d98", "while the Up latch stands"),
    (0x80036d90, "bne $v0, $v1, 0x80036db0", "or the Cross latch"),
    (0x80036da4, "sh $v0, 7512($gp)", "the latch's count steps"),
    (0x80036db0, "sh $zero, 7512($gp)", "and is put at nothing otherwise"),
    (0x80036dc0, "bne $v0, $zero, 0x80037178", "under the latch's count nothing more of Up or Cross is read"),
    (0x80036dd8, "sw $v1, 96($s0)", "from it the roll's request is the Up latch"),
    (0x80036dd4, "bne $a0, $v0, 0x80036e08", "and where Cross is latched"),
    (0x80036ddc, "bne $v1, $a0, 0x80036e08", "with Up"),
    (0x80036dec, "bne $v0, $zero, 0x80036e08", "the long jump's word is nothing"),
    (0x80036dfc, "beq $v0, $v1, 0x80036e08", "and the state is not the forward jump's state, the word is armed"),
    (0x80036e08, "sh $zero, 1150($gp)", "both latches are cleared"),
    (0x80036e0c, "sh $zero, 1152($gp)", "either way"),
    (0x80036e10, "j 0x80037178", "and the count kept"),
    (0x80035d38, "bne $v1, $v0, 0x80035d80", "the level's start, in the Simon rooms' mode alone"),
    (0x80035d60, "sh $zero, 7512($gp)", "puts the count at nothing"),
    (0x800371a4, "sh $v0, 496($s0)", "and R2 and R1 set the word at 496"),
    (0x8002f4a8, "lw $s1, 408($s0)", "the intents read the state"),
    (0x8002f4b0, "bne $s1, $v0, 0x8002f5c8", "and take the requests at rest alone"),
    (0x8002f4c0, "beq $v0, $v1, 0x8002f530", "where a jump is asked"),
    (0x8002f530, "lw $v0, 96($s0)", "reads the roll's request"),
    (0x8002f538, "beq $v0, $v1, 0x8002f5c0", "with the roll"),
    (0x8002f5c0, "jal 0x8002f5e0", "it is the forward jump"),
    (0x8002f540, "jal 0x8002f6ec", "and alone the hop"),
    (0x8002f488, "bne $v1, $v0, 0x8002f4a8", "rolling"),
    (0x8002f490, "lw $v0, 100($s0)", "a jump"),
    (0x8002f498, "bne $v0, $a0, 0x8002f4a8", "asked"),
    (0x8002f4a0, "jal 0x8002f5e0", "is the forward jump at once, whatever the roll's request"),
    (0x8002f4e8, "jal 0x8002f7f4", "at rest a turn of 1 is a turn left"),
    (0x8002f500, "jal 0x8002f77c", "and one of -1 a turn right"),
    (0x8002f468, "jal 0x8002f7f4", "as during a hop"),
    # The roll.
    (0x8002f8f8, "bgez $v0, 0x8002f928", "at rest, with no block under the ball's cell"),
    (0x8002f910, "sw $v0, 408($s0)", "the ball falls"),
    (0x8002f934, "jal 0x80030e6c", "rolling, the state first moves the centre across toward the middle"),
    (0x80030e78, "slt $v0, $v1, $v0", "where it is further off than the step"),
    (0x8002f944, "bgez $v0, 0x8002f98c", "then, with no block under the ball's cell"),
    (0x8002f974, "sw $v0, 408($s0)", "within the window, falls"),
    (0x8002f984, "sh $zero, 312($s0)", "with the speed at nothing"),
    (0x8002f988, "sh $v0, 310($s0)", "its speed down written last"),
    (0x8002f98c, "lh $v0, 336($s0)", "and runs on as a roll that does not fall runs on"),
    (0x8002f9a0, "sh $zero, 708($s0)", "lets the next edge be taken once the progress has passed the mark"),
    (0x8002f9b0, "sh $v0, 312($s0)", "the speed grows"),
    (0x8002f9c8, "sh $v0, 312($s0)", "to its top"),
    (0x8002fa18, "sh $v1, 320($s0)", "and is kept at 320 for the spin"),
    (0x8002f92c, "sh $zero, 320($s0)", "which the rest state puts at nothing on every frame it runs"),
    (0x800302a8, "sh $zero, 312($a0)", "a stop at the middle drops the speed"),
    # The turn in place.
    (0x8002f804, "bne $v0, $zero, 0x8002f85c", "a turn is refused while one runs"),
    (0x8002f814, "bne $v0, $zero, 0x8002f85c", "or a face change's ramp"),
    (0x8002f820, "sw $v0, 420($a0)", "Left tells the view at 420"),
    (0x8002f828, "sh $v0, 434($a0)", "sets the view's count"),
    (0x8002f830, "sh $v0, 442($a0)", "and its step"),
    (0x8002f7bc, "sw $a0, 420($a1)", "and Right tells the view"),
    (0x8002f7b0, "sh $v0, 434($a1)", "sets the count"),
    (0x8002f7c0, "sh $v0, 442($a1)", "and the step the other way"),
    (0x80034a74, "bne $v1, $v0, 0x80034b20", "the view routine finds a turn right"),
    (0x80034acc, "subu $v0, $zero, $v0", "turns the heading round"),
    (0x80034ad0, "sh $v0, 20($s0)", "into the side"),
    (0x80034b04, "swr $v0, 12($s0)", "and puts the old side into the heading"),
    (0x80034b28, "bne $v1, $v0, 0x80034bd8", "a turn left"),
    (0x80034b94, "swr $v0, 20($s0)", "puts the heading into the side"),
    (0x80034b58, "subu $v0, $zero, $v0", "and the old side turned round"),
    (0x80034bbc, "swr $v0, 12($s0)", "into the heading"),
    (0x80034b1c, "sw $v0, 420($s0)", "and marks the turn running"),
    (0x80034bf8, "addiu $a0, $a0, -1", "each frame of the count"),
    (0x80034bfc, "addu $v0, $v0, $a1", "the yaw grows by the step"),
    (0x80034c04, "sh $v0, 450($s0)", "at 450"),
    (0x80034c14, "sh $v0, 312($s0)", "and the speed is clamped"),
    (0x80034c20, "bne $v0, $zero, 0x80034cd4", "as the count runs out"),
    (0x80034c60, "sh $zero, 450($s0)", "the yaw is nothing again"),
    (0x80034c78, "swr $v0, 44($s0)", "the view takes the side"),
    (0x80034c98, "swr $v0, 36($s0)", "and the heading"),
    (0x80034ccc, "sw $zero, 420($s0)", "and the turn is over"),
    # The camera over a turn and a face change.
    (0x80034e60, "sh $v0, 22884($at)", "the camera's first row is the side the view holds at 44"),
    (0x80034e9c, "subu $v0, $zero, $v0", "its second the normal it holds at 52, turned round"),
    (0x80034efc, "sh $v0, 22896($at)", "and its third the heading it holds at 36"),
    (0x80035238, "addu $a0, $v0, $a0", "the yaw at 450"),
    (0x80035240, "jal 0x800610f8", "turns the camera about its down axis"),
    (0x8006115c, "lh $t2, 0($a1)", "mixing its first row"),
    (0x80061160, "lh $t5, 12($a1)", "with its third"),
    (0x80061154, "subu $t1, $zero, $t7", "by the sine turned round, so a positive yaw turns it left"),
    (0x80035250, "lh $a0, 452($s0)", "and the pitch at 452"),
    (0x80035258, "jal 0x80060f58", "about its right axis"),
    (0x80060fbc, "lh $t2, 6($a1)", "mixing its second row"),
    (0x80060fc0, "lh $t5, 12($a1)", "with its third"),
    (0x80060fb4, "sra $t1, $t8, 16", "by the sine as it is, so a positive pitch turns it down"),
    (0x80034d7c, "bne $a0, $v0, 0x80034d9c", "the view finds a wrap at 428"),
    (0x80034d98, "sw $a0, 456($s0)", "and marks a ramp running at 456"),
    (0x80034da4, "blez $v0, 0x80034dd8", "while the count at 436 runs"),
    (0x80034dcc, "addu $v0, $v0, $a0", "the pitch grows by the step at 444"),
    (0x80034dd0, "sh $v0, 452($s0)", "at 452"),
    (0x80034dfc, "sh $zero, 452($s0)", "and as the count runs out the pitch is nothing again"),
    (0x80034e34, "swr $v0, 36($s0)", "the view taking the heading with the normal"),
    (0x80034e40, "sw $zero, 456($s0)", "and the ramp is over"),
    (0x80030574, "sw $v0, 428($s0)", "an edge tells the view of a wrap"),
    (0x8003057c, "sh $v0, 436($s0)", "with a count"),
    (0x80030590, "sh $v0, 444($s0)", "and a step"),
    (0x8003054c, "lh $v0, 708($s0)", "and is not taken"),
    (0x80030554, "bne $v0, $zero, 0x8003060c", "while the last wrap's flag stands"),
    (0x80030588, "sw $zero, 404($s0)", "the arc's count starts at nothing"),
    (0x800304ac, "sh $v0, 436($s0)", "a wall tells the view with a count"),
    (0x800304b8, "sh $v0, 444($s0)", "and a step the other way"),
    # Round the edge.
    (0x8002fa40, "sh $v1, 708($s0)", "round an edge the state holds the flag at 708"),
    (0x8002fa48, "sw $v0, 404($s0)", "counts its frame at 404"),
    (0x8002fa54, "bne $v1, $v0, 0x8002faf0", "and on the first"),
    (0x8002faa0, "sh $v1, 60($s0)", "moves the centre along the new normal and heading"),
    (0x8002faf8, "bne $v0, $a2, 0x8002fb90", "on the second"),
    (0x8002fb30, "sh $v1, 60($s0)", "again"),
    (0x8002fb98, "bne $v1, $v0, 0x8002fc3c", "on the third"),
    (0x8002fbe4, "sh $v1, 60($s0)", "again"),
    (0x8002fc3c, "bne $v1, $v0, 0x80030228", "and on the fourth"),
    (0x8002fc74, "sh $v1, 60($a0)", "once more"),
    (0x8002fcd0, "jal 0x80037e70", "and lays the centre off the new face"),
    (0x80037e8c, "sra $v0, $v0, 25", "which is the face plane nearest the centre"),
    (0x80037e98, "addiu $v0, $v0, 256", "along the normal"),
    (0x80037ec4, "subu $v0, $v0, $a1", "or against it, where the normal points the other way"),
    # The fall and the landing.
    (0x8002ff20, "beq $v0, $zero, 0x8002ff54", "falling, the spin's speed grows while the roll is asked"),
    (0x8002ff34, "sh $v0, 320($s0)", "at 320"),
    (0x8002ff60, "sh $v0, 320($s0)", "and wanes otherwise"),
    (0x8002ff74, "lh $v0, 312($s0)", "the speed along the heading"),
    (0x8002ff7c, "blez $v0, 0x8002ff8c", "where it is forward"),
    (0x8002ff84, "sh $zero, 312($s0)", "is dropped on every frame of the fall"),
    (0x8002ff90, "bgez $v0, 0x8002ffb0", "and where it is back, a bounce's speed"),
    (0x8002ff9c, "sh $v0, 312($s0)", "decays"),
    (0x8002ffac, "sh $zero, 312($s0)", "to nothing"),
    (0x8002ffbc, "sh $v0, 310($s0)", "the speed down at 310 grows"),
    (0x8002ffd4, "sh $v0, 310($s0)", "to its top"),
    (0x8002ffe4, "mult $v1, $v0", "and the centre moves by it along the normal"),
    (0x8002fff8, "mult $v1, $v0", "and by the speed at 312 along the heading"),
    (0x80030640, "lw $v1, 408($s0)", "the landings take the state as the state and the move step left it"),
    (0x80030658, "beq $v1, $zero, 0x8003078c", "a hop's state to its branch"),
    (0x80030668, "addiu $v0, $zero, 6", "and a fall's state"),
    (0x8003066c, "beq $v1, $v0, 0x8003070c", "to its own, whatever turned the ball to the fall that frame"),
    (0x8003070c, "jal 0x80033078", "the landings try a platform under a falling ball"),
    (0x80030714, "bne $v0, $zero, 0x800307c8", "which taking the ball ends them"),
    (0x8003071c, "jal 0x80030b48", "then a block"),
    (0x80030724, "bne $v0, $zero, 0x800307c8", "as the block does, before the holds off a wall"),
    (0x80030b5c, "lh $v1, 28($s0)", "the landing takes the normal"),
    (0x80030b80, "sh $v1, 6020($gp)", "to the point under the centre"),
    (0x80030bd8, "jal 0x800379e8", "and looks up the cell it lies in"),
    (0x800379e8, "lh $v0, 0($a0)", "the lookup takes the point's first coordinate"),
    (0x800379f0, "addiu $v0, $v0, 256", "adds half a block"),
    (0x800379f4, "sra $a1, $v0, 9", "and shifts it down to its cell, so a point on a face plane lies in the cell on the plane's positive side"),
    (0x800379f8, "addiu $v1, $v1, 256", "the second coordinate the same"),
    (0x80037a00, "sra $a0, $v1, 9", "to its cell"),
    (0x80037a0c, "addiu $v0, $v0, 256", "and the third"),
    (0x80037a10, "sra $a2, $v0, 9", "to its cell"),
    (0x80030c0c, "beq $v1, $v0, 0x80030db8", "a moving platform's record lands nothing here"),
    (0x80030c14, "bgez $a0, 0x80030c24", "nor does an empty cell"),
    (0x80030c84, "lh $v1, 310($s0)", "the landing reads the speed the ball came down at"),
    (0x80030c8c, "bne $v1, $v0, 0x80030cb8", "and where it is the fall's top"),
    (0x80030c9c, "jal 0x8004f108", "shudders the pad"),
    (0x80030cac, "jal 0x800227f4", "and shakes the screen"),
    (0x80030d24, "jal 0x80037e70", "else the centre is laid off the face"),
    (0x80030d30, "sw $v0, 408($s0)", "at rest"),
    (0x80030d40, "beq $v0, $zero, 0x80030d50", "at the top speed where the roll is asked"),
    (0x80030d88, "beq $v0, $zero, 0x80030db8", "and where it landed short of the gate"),
    (0x80030da0, "sw $v0, 96($s0)", "the roll is asked for it"),
    (0x80030da8, "sh $s1, 372($s0)", "with a count of one at 372, lost to the pad"),
    (0x80030db0, "sh $v0, 312($s0)", "and the top speed left for the next roll"),
    (0x80030748, "bltz $v0, 0x80030758", "a falling ball with a block ahead at its level"),
    (0x80030750, "jal 0x80037d48", "is held off it"),
    (0x80030774, "bltz $v0, 0x800307c8", "and with one behind"),
    (0x8003077c, "jal 0x80037d48", "held off that"),
    # The landing's squash, and the spin.
    (0x80030d54, "sh $v0, 6468($gp)", "a landing starts the squash's rise"),
    (0x80030d5c, "sh $v0, 6460($gp)", "by this a frame"),
    (0x80030d6c, "sh $zero, 6464($gp)", "from nothing"),
    (0x80030d70, "sh $v0, 6472($gp)", "with its fall to come"),
    (0x800325f0, "blez $v0, 0x80032620", "the draw counts the rise down"),
    (0x80032614, "sh $v1, 6464($gp)", "adding the rise"),
    (0x80032628, "blez $v0, 0x80032680", "then while any squash is left"),
    (0x8003263c, "sh $v0, 6472($gp)", "eases the fall"),
    (0x80032664, "sh $v0, 6464($gp)", "and takes it off"),
    (0x80032718, "sh $v0, 702($s0)", "the squash and the breath drawn as one"),
    # The body's orientation.
    (0x80031044, "lw $v0, 536($s3)", "the ball's draw reads the mark at 536"),
    (0x8003104c, "bne $v0, $zero, 0x80031160", "and where one stands takes no spin step and no rebuild"),
    (0x8003105c, "bne $v1, $v0, 0x80031074", "else the spin step is the jump's spin step in the jump's state"),
    (0x80031064, "jal 0x800324f8", "there"),
    (0x80031074, "jal 0x800325c0", "and the rest's spin step otherwise"),
    (0x80032508, "lh $v0, 320($s0)", "the jump's spin step turns by the spin's speed at 320"),
    (0x8003250c, "addiu $a1, $s0, 596", "the body's matrix at 596"),
    (0x80032518, "jal 0x80060f58", "about x"),
    (0x800325d0, "lh $v0, 320($s0)", "and the rest's spin step by the same word"),
    (0x800325d4, "addiu $a1, $s0, 596", "the same matrix"),
    (0x800325e0, "jal 0x80060f58", "about the same axis"),
    (0x80060ff8, "sh $t8, 6($a1)", "the turn mixing the matrix's second row"),
    (0x80061088, "sh $t8, 12($a1)", "and its third, so it is laid on from the left"),
    (0x80031084, "jal 0x80060308", "the draw straightens the body's matrix on every frame"),
    (0x800310a4, "addiu $s0, $s3, 564", "and the frame's matrix, at 564"),
    (0x800310ac, "jal 0x80060308", "the same way"),
    (0x800310cc, "lw $v0, 456($s3)", "and while no ramp runs"),
    (0x800310d4, "bne $v0, $zero, 0x80031160", "rebuilds the frame's matrix"),
    (0x800310e8, "sh $v0, 564($s3)", "from the side"),
    (0x80031100, "subu $v1, $zero, $v1", "the heading turned round"),
    (0x80031138, "subu $v0, $zero, $v0", "and the normal turned round"),
    (0x8003115c, "sh $v0, 580($s3)", "its columns"),
    (0x800313b4, "addiu $a0, $s3, 564", "the model is drawn through the frame's matrix"),
    (0x800313f0, "jal 0x800603f8", "times the squash"),
    (0x8003141c, "addiu $a1, $s3, 596", "times the body's matrix"),
    (0x80031420, "jal 0x800603f8", "in that order"),
    (0x800314bc, "jal 0x800603f8", "and the camera's matrix over all"),
    (0x800314c4, "lh $v1, 702($s3)", "and takes the squash's word for the position"),
    (0x80031428, "lhu $v0, 6292($gp)", "and copies the product"),
    (0x80031430, "sh $v0, 660($s3)", "into a fourth matrix at 660"),
    (0x8003149c, "sh $v0, 676($s3)", "to its last halfword"),
    (0x80036258, "jal 0x8002f2e8", "the level's start lays the ball's matrices"),
    (0x80034b14, "sw $v0, 536($s0)", "a turn right marks the frame's own draw"),
    (0x80034bcc, "sw $v0, 536($s0)", "as a turn left does"),
    (0x800304c0, "sw $v0, 692($s0)", "a wall marks the next frame's draw at 692"),
    (0x8002fa58, "sw $v0, 692($s0)", "as each frame round an edge does"),
    (0x800324bc, "lw $v0, 692($s3)", "the draw's end copies 692"),
    (0x800324c4, "sw $v0, 536($s3)", "into 536"),
    (0x8002f888, "sw $zero, 692($s0)", "which the states' dispatcher clears on every frame"),
    (0x80031168, "bne $v1, $v0, 0x800311b4", "the edge's mark"),
    (0x80031190, "jal 0x80060a38", "builds a turn from three angles"),
    (0x80031198, "addiu $a0, $s3, 564", "and lays it on the frame's matrix"),
    (0x800311a4, "jal 0x800603f8", "from the right, the body's matrix untouched"),
    (0x800311b4, "bne $v1, $v0, 0x80031250", "a turn right's mark"),
    (0x80031208, "jal 0x800603f8", "lays its turn on the body's matrix from the left"),
    (0x80031220, "jal 0x800609f8", "and the turn's transpose"),
    (0x80031234, "jal 0x800603f8", "on the frame's matrix from the right"),
    (0x80031320, "jal 0x800609f8", "the wall's turn transposed for the frame"),
    (0x80031258, "bne $v1, $v0, 0x800312d0", "a turn left's mark"),
    (0x80031294, "jal 0x800603f8", "the same"),
    (0x800312c0, "jal 0x800603f8", "on both"),
    (0x800312d0, "bne $v1, $v0, 0x8003133c", "and a wall's mark"),
    (0x80031308, "jal 0x800603f8", "the same"),
    (0x80031334, "jal 0x800603f8", "on both"),
    (0x8002f358, "sh $v0, 564($a0)", "the start lays the frame's matrix as the identity"),
    (0x8002f35c, "sh $v0, 596($a0)", "and the body's matrix"),
    (0x8002f360, "sh $v0, 628($a0)", "and a third at 628"),
    (0x80030c18, "addiu $s1, $zero, 1", "which a landing from the jump's state"),
    (0x80030c34, "jal 0x80032730", "takes"),
    (0x80032740, "addiu $a0, $s0, 628", "from 628"),
    (0x80032748, "jal 0x800603f8", "times the body's matrix"),
    (0x80032774, "sh $v0, 628($s0)", "and lays as the identity again"),
]
IMMEDIATES = [
    ("the ball", "ball.breathe", "breathes at this angle a frame at least", 0x800326b4, "addiu $v0, $v1, {}"),
    ("the ball", "ball.breathe.full", "and faster by the ticks its time is short of this", 0x80032690, "addiu $v0, $zero, {}"),
    ("the ball", "ball.light.down", "its light takes the camera's row down the screen shifted up this far", 0x800315f4,
     "sll $v0, $v0, {}"),
    ("the ball", "ball.light.into", "and its row into the screen this far", 0x800315fc, "sll $v1, $v1, {}"),
    ("the ball", "ball.light.background", "a corner's light stands on this background", 0x8003240c,
     "addiu $v0, $zero, {}"),
    ("the ball", "ball.light.colour", "with this of 4096 of how squarely the light falls", 0x80032414,
     "addiu $v0, $zero, {}"),
    ("the ball", "ball.light.base", "times this base", 0x800324a0, "addiu $v0, $zero, {}"),
    ("the ball", "ball.rest", "rests with its centre this far off its face, units", 0x8002f8ec, "addiu $a1, $zero, {}"),
    ("the ball", "move.middle", "has come to the middle of its cell at this progress, units from the edge behind",
     0x80030e4c, "slti $v1, $v1, {}"),
    ("the ball", "move.middle.last", "where the last frame's progress was short of this", 0x80030e60, "slti $v0, $v0, {}"),
    ("the ball", "move.middle.past", "and a roll that may not go on is past the middle from this", 0x800302d4,
     "slti $v0, $v0, {}"),
    ("the ball", "move.stop", "a stop at the middle lays the centre at this", 0x8003029c, "addiu $a1, $zero, {}"),
    ("the ball", "move.stop.refused", "as does a refused roll's stop", 0x80030304, "addiu $a1, $zero, {}"),
    ("the ball", "move.ice", "may roll over an edge beside a neighbour on this kind alone", 0x80030e34, "xori $v0, $v0, {}"),
    ("the ball", "move.ice.slide", "and slides on past the middle on it", 0x800302dc, "addiu $v0, $zero, {}"),
    ("the ball", "move.climb", "a wall ahead takes the ball up it at this progress", 0x800303a0, "slti $v0, $v0, {}"),
    ("the ball", "move.touch", "laying its centre at this, touching the wall", 0x8003049c, "addiu $a1, $zero, {}"),
    ("the ball", "move.wrap", "an edge takes it round at this progress", 0x80030540, "slti $v0, $v0, {}"),
    ("the ball", "move.lattice", "a cell at this or past it on an axis reads empty", 0x800375fc, "slti $v0, $t0, {}"),

    ("the ball's roll", "pad.up", "the pad's bit for Up, which asks the roll while held", 0x80036e20, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.cross", "and for Cross, which asks the jump while held", 0x80036e38, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.left", "and for Left, which asks a turn as it is pressed", 0x80036cb0, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.right", "and for Right", 0x80036cd8, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.r1", "and for R1, which pitches the view down", 0x80037180, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.r2", "and for R2, which pitches it up", 0x80037198, "andi $v0, $v0, {}"),
    ("the ball's roll", "pad.turn.left", "a turn asked by Left is this", 0x80036c70, "addiu $a0, $zero, {}"),
    ("the ball's roll", "pad.turn.right", "and by Right this", 0x80036ce4, "addiu $v0, $zero, {}"),
    ("the ball's roll", "pad.repeat", "a held Left or Right presses again this many frames after a turn", 0x80036b10,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "roll.gain", "rolling, the speed grows by this a frame, units", 0x8002f9ac, "addiu $v0, $v0, {}"),
    ("the ball's roll", "roll.top.gate", "while under this", 0x8002f9bc, "slti $v0, $v0, {}"),
    ("the ball's roll", "roll.top", "to this", 0x8002f9c4, "addiu $v0, $zero, {}"),
    ("the ball's roll", "roll.recentre", "and the centre moves across toward the middle by this a frame", 0x8002f938,
     "addiu $a1, $zero, {}"),
    ("the ball's roll", "roll.fall.from", "over nothing the ball falls from this progress", 0x8002f954, "addiu $v0, $v0, {}"),
    ("the ball's roll", "roll.fall.span", "for this many units of it", 0x8002f958, "sltiu $v0, $v0, {}"),
    ("the ball's roll", "roll.fall", "starting down at this a frame", 0x8002f980, "addiu $v0, $zero, {}"),
    ("the ball's roll", "roll.fall.rest", "as from rest", 0x8002f91c, "addiu $v0, $zero, {}"),
    ("the ball's roll", "roll.resume", "the last wrap's flag stands until this progress", 0x8002f994, "slti $v0, $v0, {}"),
    ("the ball's roll", "turn.frames", "a turn left runs the view's yaw for this many frames", 0x8002f824,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "turn.step", "by this a frame", 0x8002f82c, "addiu $v0, $zero, {}"),
    ("the ball's roll", "turn.frames.right", "a turn right for this many", 0x8002f7ac, "addiu $v0, $zero, {}"),
    ("the ball's roll", "turn.step.right", "by this", 0x8002f7b4, "addiu $v0, $zero, {}"),
    ("the ball's roll", "turn.left", "the view is told of a turn left by this", 0x8002f818, "addiu $v0, $zero, {}"),
    ("the ball's roll", "turn.right", "and of a turn right by this", 0x8002f7a4, "addiu $a0, $zero, {}"),
    ("the ball's roll", "turn.clamp.gate", "while the yaw runs a speed at this or more", 0x80034c00, "slti $v1, $v1, {}"),
    ("the ball's roll", "turn.clamp", "is clamped to this", 0x80034c10, "addiu $v0, $zero, {}"),
    ("the ball's roll", "wrap.frames", "an edge runs the view's pitch for this many frames", 0x80030578,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "wrap.step", "by this a frame", 0x80030580, "addiu $v0, $zero, {}"),
    ("the ball's roll", "wrap.resume", "and the arc ends with the centre this far off the new face, units", 0x8002fca0,
     "addiu $a1, $zero, {}"),
    ("the ball's roll", "climb.frames", "a wall runs the view's pitch for this many frames", 0x800304a8,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "climb.step", "by this a frame", 0x800304b0, "addiu $v0, $zero, {}"),
    ("the ball's roll", "fall.gain", "falling, the speed down grows by this a frame, units", 0x8002ffb8, "addiu $v0, $v0, {}"),
    ("the ball's roll", "fall.top.gate", "while over this", 0x8002ffc8, "slti $v0, $v0, {}"),
    ("the ball's roll", "fall.top", "to this", 0x8002ffd0, "addiu $v0, $zero, {}"),
    ("the ball's roll", "fall.hop", "a hop over nothing starts down at this", 0x800301e0, "addiu $v0, $zero, {}"),
    ("the ball's roll", "fall.spin.gain", "the spin's speed grows by this a frame while the roll is asked", 0x8002ff30,
     "addiu $v0, $v0, {}"),
    ("the ball's roll", "fall.spin.top.gate", "while under this", 0x8002ff40, "slti $v0, $v0, {}"),
    ("the ball's roll", "fall.spin.top", "to this", 0x8002ff48, "addiu $v0, $zero, {}"),
    ("the ball's roll", "fall.spin.wane", "and wanes by this otherwise", 0x8002ff5c, "addiu $v0, $v0, {}"),
    ("the ball's roll", "fall.back", "a bounce's speed back decays by this a frame", 0x8002ff98, "addiu $v0, $v1, {}"),
    ("the ball's roll", "fall.wall.gate", "a falling ball at this progress or past it, with a block ahead", 0x80030734,
     "slti $v0, $v0, {}"),
    ("the ball's roll", "fall.wall", "is held at this", 0x80030754, "addiu $a1, $zero, {}"),
    ("the ball's roll", "fall.behind.gate", "and short of this, with a block behind", 0x80030760, "slti $v0, $v0, {}"),
    ("the ball's roll", "fall.behind", "at this", 0x80030780, "addiu $a1, $zero, {}"),
    ("the ball's roll", "land.speed", "a landing with the roll asked takes this speed at once", 0x80030d48,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "land.off", "lays the centre this far off the face, units", 0x80030cb8, "addiu $a1, $zero, {}"),
    ("the ball's roll", "land.short", "and short of this progress asks the roll, lost to the pad the frame after", 0x80030d84,
     "slti $v0, $v0, {}"),
    ("the ball's roll", "land.short.speed", "at this speed", 0x80030da4, "addiu $v0, $zero, {}"),
    ("the ball's roll", "land.thud", "the ground shakes under a ball that falls at this", 0x80030c88, "addiu $v0, $zero, {}"),
    ("the ball's roll", "land.shake.magnitude", "and the screen shakes with this magnitude, pixels", 0x80030ca4,
     "addiu $a0, $zero, {}"),
    ("the ball's roll", "land.shake.frames", "for this many frames", 0x80030ca8, "addiu $a1, $zero, {}"),
    ("the ball's roll", "land.shake.axes", "on the axes of this mask, down the screen alone", 0x80030cb0,
     "addiu $a2, $zero, {}"),
    ("the ball's roll", "lost", "the ball is lost where its cell plus one is this or more on an axis", 0x80036a18,
     "sltiu $a0, $a0, {}"),
    ("the ball's roll", "squash.frames", "a landing squashes the ball over this many frames", 0x80030d50,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.rise", "by this each, of 4096", 0x80030d58, "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.fall", "and the squash comes off by this a frame", 0x80030d60, "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.ease", "less this each frame", 0x80032638, "addiu $v0, $v0, {}"),
    ("the ball's roll", "squash.least.gate", "while over this", 0x80032648, "slti $v0, $v0, {}"),
    ("the ball's roll", "squash.least", "to no less than this", 0x80032650, "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.fall.reset", "the fall starting again from this while the rise runs", 0x80032608,
     "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.hop.frames", "a hop's end squashes over this many frames", 0x8003020c, "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.hop.rise", "by this", 0x80030214, "addiu $v0, $zero, {}"),
    ("the ball's roll", "squash.hop.fall", "coming off from this", 0x8003021c, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.rate", "over a block the extra pitch's rate stands at this", 0x8003505c, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.rate.jump", "as it does in a jump", 0x80035070, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.rows", "until the arc's count is under this", 0x80035068, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.near", "over nothing the pitch grows by the rate up to this", 0x80035088, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.to.gate", "the rate growing by one a frame while under this", 0x800350b4, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.to", "to this", 0x800350bc, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.least.gate", "and past the near mark waning while over this", 0x800350ec, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.least", "to this", 0x800350f4, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.far.gate", "the pitch going on while under this", 0x80035118, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.far", "to this", 0x80035120, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.back", "and coming back by this a frame", 0x80035180, "addiu $v0, $v1, {}"),
    ("the ball's roll", "look.back.up", "from either side", 0x800351a8, "addiu $v0, $v1, {}"),
    ("the ball's roll", "look.held", "R1 held adds this a frame", 0x80034f90, "addiu $v0, $v0, {}"),
    ("the ball's roll", "look.held.gate", "while under this", 0x80034fa0, "slti $v0, $v0, {}"),
    ("the ball's roll", "look.held.far", "to this", 0x80034fa8, "addiu $v0, $zero, {}"),
    ("the ball's roll", "look.up", "and R2 held adds this a frame to a word of its own", 0x80034fd8, "addiu $v0, $v0, {}"),
    ("the ball's roll", "look.up.back", "which comes back by this", 0x8003514c, "addiu $v0, $v0, {}"),
    ("the ball's roll", "look.pitch", "over the view's own pitch down of this", 0x800354cc, "addiu $a0, $a0, {}"),
    ("the ball's roll", "look.below", "the view puts its target this below the middle", 0x80035528, "addiu $v0, $v0, {}"),
    ("the ball's roll", "look.ahead", "and this ahead of the eye", 0x80035544, "addiu $v0, $v0, {}"),

    ("the body's orientation", "body.one", "the matrices' unit, the identity's diagonal", 0x8002f304, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.one.landing", "as a landing lays the third matrix", 0x80032750, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.mark.wrap", "a frame round an edge marks the next frame's draw with this", 0x8002fa50,
     "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.mark.wall", "a wall with this", 0x800304bc, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.mark.right", "a turn right marks the frame's own draw with this", 0x80034b10,
     "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.mark.left", "and a turn left with this", 0x80034bc8, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.test.wrap", "the draw takes this mark as the edge's mark", 0x80031164, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.test.right", "this as a turn right's mark", 0x8003116c, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.test.left", "this as a turn left's mark", 0x80031254, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.test.wall", "and this as a wall's mark", 0x8003125c, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.wrap", "round an edge the frame's matrix turns by this a frame about its x, the side",
     0x80031180, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.right", "a turn right turns the body's matrix by this about the frame's z, its down",
     0x800311cc, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.left", "a turn left by this", 0x80031270, "addiu $v0, $zero, {}"),
    ("the body's orientation", "body.wall", "and a wall by this about the frame's x, the frame's matrix each time the other way",
     0x800312d4, "addiu $v0, $zero, {}"),
]
MULTIPLIERS = [
    ("the ball", "ball.breathe.reach", "breathes this much of 4096 wider and twice as much shorter", 0x800326e0, 5, "v0", "v0"),
    ("the ball", "time.tick", "the level's time is this many ticks a second", 0x80035f90, 6, "v1", "v0"),
    ("the ball", "move.cells.up", "the cells about the ball: bytes from a layer's words to the layer above", 0x8003761c, 3,
     "t2", "v1"),
    ("the ball", "move.cells.on", "and from a row's words to the row ahead", 0x80037638, 3, "t1", "a0"),
    ("the ball's roll", "arc.1.normal", "round an edge, the first frame moves the centre this far along the new normal",
     0x8002fa64, 6, "v1", "v0"),
    ("the ball's roll", "arc.1.heading", "and this far along the new heading", 0x8002fa7c, 1, "v1", "v1"),
    ("the ball's roll", "arc.2.normal", "the second this far along the normal", 0x8002fb08, 1, "a0", "a0"),
    ("the ball's roll", "arc.2.heading", "and this far along the heading", 0x8002fb0c, 5, "v1", "v0"),
    ("the ball's roll", "arc.3.normal", "the third this far along the normal", 0x8002fba8, 6, "v1", "v0"),
    ("the ball's roll", "arc.3.heading", "and this far along the heading", 0x8002fbc0, 1, "v1", "v1"),
    ("the ball's roll", "arc.4.normal", "the fourth this far along the normal", 0x8002fc50, 1, "a2", "a2"),
    ("the ball's roll", "arc.4.heading", "and this far along the heading", 0x8002fc54, 4, "v1", "v0"),
    ("the ball's roll", "land.under", "a landing looks this far under the centre along the normal, units",
     0x80030b64, 6, "v1", "v0"),
    ("the ball's roll", "land.lift", "and lifts the centre this far before laying it", 0x80030cc4, 6, "v1", "v0"),
    ("the ball's roll", "spin", "the body spins by this times the speed a frame, angle", 0x80032510, 4, "v0", "a0"),
    ("the ball's roll", "spin.rest", "as it does at rest", 0x800325d8, 4, "v0", "a0"),
]
DIVISORS = [
    ("the ball", "ball.breathe.over", "over this", 0x80032680, "lui $a0, {}", 0x80032684, "ori $a0, $a0, {}",
     0x800326a8, "sra $v1, $a2, {}"),
]
GREYS = []
SCANS = []

# The ball's states, dispatched through a table by the state plus one, and
# the three the moves run in: at rest, rolling and round an edge.
STATES = (0x80010134, -1, 9)
STATE_AT = {-1: 0x8002f8e4, 0: 0x8003007c, 1: 0x8002fce0, 2: 0x8002f930, 6: 0x8002ff18, 7: 0x8002fa38}
NAMED = {"STATES": ("table", STATES), "STATE_AT": ("routine", STATE_AT)}
ARC_STEPS = 4             # frames the ball takes round an edge

ABOUT = 3                 # cells each way about the ball


def moves(code, r):
    """What the move step holds the ball's moves to, each against the others:
    the middle of a cell is half a block in, a wall takes the ball where its
    side touches the wall, an edge where its centre reaches the cell's far
    side, and the states the moves run in are the ones the table names."""
    at, first, count = code.named("STATES")
    cases = code.named("STATE_AT")
    for state in range(first, first + count):
        case = 0x80000000 | code.word(at + 4 * (state - first))
        if cases.get(state, case) != case:
            sys.exit(f"the ball's state {state} runs at 0x{case:08x}")
    middles = {r[k] for k in ("move.middle", "move.middle.past", "move.stop", "move.stop.refused")}
    if middles != {BLOCK // 2} or r["move.middle.last"] != BLOCK // 2 + 1:
        sys.exit(f"the move step's middle of a cell is {sorted(middles)}, not half a block in")
    if r["move.wrap"] != BLOCK:
        sys.exit(f"an edge takes the ball round at {r['move.wrap']}, not at the cell's far side")
    if r["move.touch"] != BLOCK - r["ball.rest"] or r["move.climb"] != r["move.touch"] + 1:
        sys.exit(f"a wall takes the ball at {r['move.climb']} and lays it at {r['move.touch']}, not touching it")
    if r["move.ice"] != ICE or r["move.ice.slide"] != ICE:
        sys.exit("the ball slides over an edge on another kind than ice")
    if r["move.lattice"] != SIDE - 1:
        sys.exit(f"a cell reads empty from {r['move.lattice']}, not from the lattice's edge")
    if r["move.cells.on"] != ABOUT * 4 or r["move.cells.up"] != ABOUT * r["move.cells.on"]:
        sys.exit("the cells about the ball are not three by three by three words")


def roll(r):
    """How the ball rolls, turns, goes round an edge and up a wall, falls
    and lands, each number held against the others: the one top speed
    wherever the roll takes it, the arc ending where the ball rests off a
    face, the view's ramps each stepping by the quarter turn over their
    frames, cut toward nothing, round an edge, in a turn and up a wall, the
    last frame snapping the rest, the thud at the fall's top speed with a
    shake of the screen, and every gate one past the value it gates."""
    if len({r["roll.top"], r["roll.top.gate"], r["land.speed"], r["land.short.speed"], r["fall.spin.top"]}) != 1 \
            or r["fall.spin.top.gate"] != r["roll.top"] + 1:
        sys.exit("the roll's top speed is not one speed wherever it is taken")
    if r["roll.gain"] != r["fall.back"]:
        sys.exit("the roll's speed does not grow and decay by one step")
    if r["roll.fall"] != r["roll.fall.rest"]:
        sys.exit("a fall from rest does not start as one from a roll")
    if r["fall.top.gate"] != r["fall.top"] + 1 or r["turn.clamp.gate"] != r["turn.clamp"] + 1:
        sys.exit("a fall's top speed or a turn's clamp is not gated at itself")
    if r["land.thud"] != r["fall.top"]:
        sys.exit("the ground shakes under a ball that comes down otherwise than at the fall's top speed")
    if r["land.shake.magnitude"] <= 0 or r["land.shake.frames"] <= 0 or not 1 <= r["land.shake.axes"] <= 3:
        sys.exit("the landing's shake has no magnitude, no frames or no axis")
    if r["fall.wall"] + r["fall.behind"] != BLOCK or r["fall.wall.gate"] != r["fall.wall"] + 2 \
            or r["fall.behind.gate"] != r["fall.behind"] - 1:
        sys.exit("a falling ball is not held off the walls by about its radius")
    arc = [[r[f"arc.{i}.normal"], r[f"arc.{i}.heading"]] for i in range(1, ARC_STEPS + 1)]
    if sum(n for n, _ in arc) != r["wrap.resume"] or r["wrap.resume"] != r["ball.rest"] or r["land.off"] != r["ball.rest"]:
        sys.exit(f"the arc {arc} does not end with the ball resting off the new face")
    if not r["ball.rest"] <= r["land.under"] < r["ball.rest"] + BLOCK or r["land.lift"] != r["ball.rest"]:
        sys.exit("a landing does not look into the block under the face, a radius or more under the centre, or does not lift it a radius")
    quarter = TURN // 4
    if r["turn.frames"] != r["turn.frames.right"] or r["turn.step"] != -r["turn.step.right"] \
            or r["turn.step"] != quarter // r["turn.frames"]:
        sys.exit("a turn's yaw does not step by the quarter turn over its frames")
    if r["wrap.step"] != quarter // r["wrap.frames"]:
        sys.exit("an edge's pitch does not step by the quarter turn over its frames")
    if r["climb.step"] != -(quarter // r["climb.frames"]):
        sys.exit("a wall's pitch does not step by the quarter turn over its frames")
    if r["spin"] != r["spin.rest"]:
        sys.exit("the body spins otherwise in the air than on a face")
    for key in ("frames", "rise", "fall"):
        if r[f"squash.{key}"] != r[f"squash.hop.{key}"]:
            sys.exit("a hop's end does not squash the ball as a landing does")
    if r["squash.fall.reset"] != r["squash.fall"] or r["squash.least.gate"] != r["squash.least"]:
        sys.exit("the squash does not come off from its fall to its least")
    if r["look.rate"] != r["look.rate.jump"] or r["look.to.gate"] != r["look.to"] + 1 \
            or r["look.least.gate"] != r["look.least"] or r["look.far.gate"] != r["look.far"] + 1 \
            or r["look.held.gate"] != r["look.far"] + 1 or r["look.held.far"] != r["look.far"] \
            or r["look.back"] != -r["look.back.up"] or r["look.up"] != r["look.held"] or r["look.up.back"] != r["look.back"]:
        sys.exit("the view's extra pitch is not gated at its marks")
    bits = [r[k] for k in ("pad.up", "pad.right", "pad.left", "pad.cross", "pad.r1", "pad.r2")]
    if len(set(bits)) != len(bits) or any(b & (b - 1) for b in bits):
        sys.exit(f"the pad's bits {bits} are not one bit each")
    if r["pad.turn.left"] != -r["pad.turn.right"]:
        sys.exit("Left and Right do not ask opposite turns")
    cell = r["lost"] - 1
    return {
        "rolling": {"gain": r["roll.gain"], "top": r["roll.top"], "middle": r["move.middle"], "wrap": r["move.wrap"],
                 "climb": r["move.climb"], "touch": r["move.touch"], "resume": r["ball.rest"],
                 "recentre": r["roll.recentre"], "repeat": r.get("pad.repeat"),
                 "over": [-r["roll.fall.from"], -r["roll.fall.from"] + r["roll.fall.span"] - 1]},
        "quarter": {"frames": r["turn.frames"], "step": r["turn.step"], "clamp": r["turn.clamp"]},
        "wrap": {"frames": r["wrap.frames"], "step": r["wrap.step"], "arc": arc},
        "climb": {"frames": r["climb.frames"], "step": r["climb.step"]},
        "fall": {"start": r["roll.fall"], "hop": r.get("fall.hop"), "gain": r["fall.gain"], "top": r["fall.top"],
                 "short": r["land.short"], "wall": r["fall.wall"], "behind": r["fall.behind"],
                 "hold": [r["fall.wall.gate"], r["fall.behind.gate"]], "lost": [-2, cell],
                 "spin": {"gain": r["fall.spin.gain"], "wane": -r["fall.spin.wane"]},
                 "shake": {"magnitude": r["land.shake.magnitude"], "frames": r["land.shake.frames"],
                           "axes": r["land.shake.axes"]}},
        "spin": r["spin"],
        "squash": {"frames": r["squash.frames"], "rise": r["squash.rise"], "fall": r["squash.fall"],
                   "ease": -r["squash.ease"], "least": r["squash.least"]},
        "look": {"from": r["look.rate"], "to": r["look.to"], "near": r["look.near"], "far": r["look.far"],
                 "least": r["look.least"], "back": -r["look.back"], "held": r["look.held"], "pitch": r["look.pitch"],
                 "below": r["look.below"], "ahead": r["look.ahead"], "rows": r["look.rows"]},
    }


def body(r):
    """The body's orientation, each number against the others: the draw's
    four marks the ones the routines that set them are tested for, each its
    own and none the cleared word; a turn in place and a wall turning the
    body's matrix a quarter turn, which the frame's matrix takes back; the arc's
    frames turning the frame's matrix a quarter turn in all; and the
    matrices in the one fixed point. Returns the arc's turn a frame."""
    marks = {k: r[f"body.mark.{k}"] for k in ("wrap", "wall", "right", "left")}
    if any(r[f"body.test.{k}"] != m for k, m in marks.items()) or len(set(marks.values())) != len(marks) \
            or 0 in marks.values():
        sys.exit(f"the draw's marks {marks} are not the ones the draw tests for, each its own")
    quarter = TURN // 4
    if r["body.right"] != -quarter or r["body.left"] != quarter or r["body.wall"] != -quarter:
        sys.exit("a turn in place or a wall does not turn the body's matrix by a quarter turn")
    if r["body.wrap"] * ARC_STEPS != -quarter:
        sys.exit("the arc's frames do not turn the frame's matrix by a quarter turn in all")
    if r["body.one"] != ONE or r["body.one.landing"] != ONE:
        sys.exit("the matrices are not laid in the one fixed point")
    return r["body.wrap"]
