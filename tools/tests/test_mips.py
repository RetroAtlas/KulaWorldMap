"""Unit tests for the disassembler: python3 -m unittest discover -s tools/tests

Nothing here needs the disc.
"""

import struct
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kula_disc import EXE_BASE  # noqa: E402
from kula_motion_code import Code  # noqa: E402
from mips import DOES, GOES, LAPS, RAM, Machine, assemble, decode, encode  # noqa: E402

R = {"zero": 0, "at": 1, "v0": 2, "v1": 3, "a0": 4, "a1": 5, "a2": 6, "a3": 7,
     "t0": 8, "t1": 9, "sp": 29, "ra": 31}
AT = EXE_BASE + 0x800
BLOCK = 512
OUT = 0x80190000     # memory the executable does not fill


def code(*words):
    blob = bytearray(0x800) + b"".join(struct.pack("<I", w) for w in words)
    return Code(bytes(blob))


def addiu(rt, rs, imm):
    return (9 << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


def lw(rt, rs, imm):
    return (0x23 << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


def sw(rt, rs, imm):
    return (0x2B << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


def sb(rt, rs, imm):
    return (0x28 << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


def lbu(rt, rs, imm):
    return (0x24 << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


def sll(rd, rt, sa):
    return (R[rt] << 16) | (R[rd] << 11) | (sa << 6)


def or_(rd, rs, rt):
    return (R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | 0x25


def addu(rd, rs, rt):
    return (R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | 0x21


def beq(rs, rt, at, target):
    return (4 << 26) | (R[rs] << 21) | (R[rt] << 16) | (((target - at - 4) >> 2) & 0xFFFF)


def bne(rs, rt, at, target):
    return (5 << 26) | (R[rs] << 21) | (R[rt] << 16) | (((target - at - 4) >> 2) & 0xFFFF)


def j(target):
    return (2 << 26) | ((target >> 2) & 0x3FFFFFF)


def jr(rs):
    return (R[rs] << 21) | 8


def jalr(rs):
    return (R[rs] << 21) | (R["ra"] << 11) | 9


def jal(target):
    return (3 << 26) | ((target >> 2) & 0x3FFFFFF)


def lui(rt, imm):
    return (0x0F << 26) | (R[rt] << 16) | (imm & 0xFFFF)


def sltiu(rt, rs, imm):
    return (0x0B << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xFFFF)


class Assembled(unittest.TestCase):
    def test_a_line_is_the_word_the_disassembler_prints_as_it(self):
        for word in (0, addiu("sp", "sp", -32), lw("v0", "sp", -4), sw("ra", "sp", 16), sb("a0", "at", 0x7FFF),
                     lbu("a0", "at", -0x8000), sll("v0", "v1", 31), or_("v0", "a0", "a1"), addu("a2", "v0", "zero"),
                     beq("v0", "zero", AT, AT + 64), bne("v0", "v1", AT, AT - 64), j(AT + 0x1000), jr("ra"),
                     0x0C000000 | j(AT) & 0x3FFFFFF, 0x3C018007, 0x3442FFFF, 0x18400003, 0x1C40FFFF):
            line = decode(word, AT)[0]
            self.assertEqual(encode(line, AT), word, line)

    def test_a_line_no_word_reads_as_stops_the_assembler_and_is_named(self):
        for line in ("addiu $v0, $v0, 65536", "lw $v0, 4", "move $v0, $a0", "addu $v0, $v1", "beq $v0, $zero, there",
                     "sll $v0, $v0, 32", "mult $v0, $v1"):
            with self.assertRaises(SystemExit) as stop:
                encode(line, AT)
            self.assertEqual(str(stop.exception), f"no word reads as `{line}` at 0x{AT:08x}")

    def test_a_label_is_the_address_of_the_line_after_it_wherever_a_line_names_it(self):
        words, labels = assemble("""
over:   addiu $a0, $a0, -1
        bne $a0, $zero, over
        nop
        beq $v0, $zero, out
        nop
        jal over
        nop
out:    jr $ra
        nop
""", AT)
        self.assertEqual(labels, {"over": AT, "out": AT + 28})
        self.assertEqual(words, [addiu("a0", "a0", -1), bne("a0", "zero", AT + 4, AT), 0, beq("v0", "zero", AT + 12, AT + 28), 0,
                                 0x0C000000 | j(AT) & 0x3FFFFFF, 0, jr("ra"), 0])


class Shifts(unittest.TestCase):
    def test_a_variable_shift_names_the_value_before_the_amount(self):
        # rd = rt shifted by rs, so the value is named before the amount
        self.assertEqual(decode(0x0276B006, 0)[0], "srlv $s6, $s6, $s3")
        self.assertEqual(decode(0x00A62804, 0)[0], "sllv $a1, $a2, $a1")
        self.assertEqual(decode(0x00A62807, 0)[0], "srav $a1, $a2, $a1")
        self.assertEqual(decode(0x00062880, 0)[0], "sll $a1, $a2, 2")


class Gte(unittest.TestCase):
    def test_a_command_is_named_by_its_low_six_bits(self):
        self.assertEqual(decode(0x4A180001, 0)[0], "rtps")
        self.assertEqual(decode(0x4A280030, 0)[0], "rtpt")

    def test_a_move_names_the_coprocessor_register(self):
        self.assertEqual(decode(0x480F6000, 0)[0], "mfc2 $t7, sxy0")
        self.assertEqual(decode(0x488B0800, 0)[0], "mtc2 $t3, vz0")
        self.assertEqual(decode(0x48C6E800, 0)[0], "ctc2 $a2, zsf3")

    def test_a_load_names_the_data_register_it_fills(self):
        self.assertEqual(decode(0xC900FFD0, 0)[0], "lwc2 vxy0, -48($t0)")


class Immediates(unittest.TestCase):
    def test_a_logical_immediate_is_unsigned_and_an_arithmetic_one_signed(self):
        self.assertEqual(decode(0x34848E39, 0)[0], "ori $a0, $a0, 36409")
        self.assertEqual(decode(0x3062FFFF, 0)[0], "andi $v0, $v1, 65535")
        self.assertEqual(decode(0x3842FFFF, 0)[0], "xori $v0, $v0, 65535")
        self.assertEqual(decode(0x2442FFFF, 0)[0], "addiu $v0, $v0, -1")
        self.assertEqual(decode(0x2C42FFFF, 0)[0], "sltiu $v0, $v0, -1")


def register(funct, shift=0):
    """An instruction over registers alone, of a0 and a1 into v0."""
    return (R["a0"] << 21) | (R["a1"] << 16) | (R["v0"] << 11) | (shift << 6) | funct


def immediate(op, imm):
    """An instruction with an immediate, of a0 into v0."""
    return (op << 26) | (R["a0"] << 21) | (R["v0"] << 16) | (imm & 0xFFFF)


class Instructions(unittest.TestCase):
    MINUS = 0xFFFFFFFF
    # An instruction, its word, a0, a1 and what v0 holds after it.
    VALUES = [
        ("sll $v0, $a1, 4", register(0x00, 4), 0, 0xF0000001, 0x00000010),
        ("srl $v0, $a1, 4", register(0x02, 4), 0, 0xF0000001, 0x0F000000),
        ("sra $v0, $a1, 4", register(0x03, 4), 0, 0xF0000001, 0xFF000000),
        ("sllv $v0, $a1, $a0", register(0x04), 36, 0xF0000001, 0x00000010),
        ("srlv $v0, $a1, $a0", register(0x06), 36, 0xF0000001, 0x0F000000),
        ("srav $v0, $a1, $a0", register(0x07), 36, 0xF0000001, 0xFF000000),
        ("add $v0, $a0, $a1", register(0x20), MINUS, 3, 2),
        ("addu $v0, $a0, $a1", register(0x21), MINUS, 3, 2),
        ("sub $v0, $a0, $a1", register(0x22), 2, 3, MINUS),
        ("subu $v0, $a0, $a1", register(0x23), 2, 3, MINUS),
        ("and $v0, $a0, $a1", register(0x24), 0xFF00FF00, 0x0FF00FF0, 0x0F000F00),
        ("or $v0, $a0, $a1", register(0x25), 0xFF00FF00, 0x0FF00FF0, 0xFFF0FFF0),
        ("xor $v0, $a0, $a1", register(0x26), 0xFF00FF00, 0x0FF00FF0, 0xF0F0F0F0),
        ("nor $v0, $a0, $a1", register(0x27), 0xFF00FF00, 0x0FF00FF0, 0x000F000F),
        ("slt $v0, $a0, $a1", register(0x2A), MINUS, 1, 1),
        ("slt $v0, $a0, $a1", register(0x2A), 1, 1, 0),
        ("sltu $v0, $a0, $a1", register(0x2B), MINUS, 1, 0),
        ("sltu $v0, $a0, $a1", register(0x2B), 1, MINUS, 1),
        ("addi $v0, $a0, -1", immediate(0x08, -1), 0, 0, MINUS),
        ("addiu $v0, $a0, -1", immediate(0x09, -1), 0, 0, MINUS),
        ("slti $v0, $a0, -4", immediate(0x0A, -4), MINUS - 4, 0, 1),
        ("slti $v0, $a0, -4", immediate(0x0A, -4), 0, 0, 0),
        ("sltiu $v0, $a0, -4", immediate(0x0B, -4), 0, 0, 1),
        ("sltiu $v0, $a0, -4", immediate(0x0B, -4), MINUS, 0, 0),
        ("andi $v0, $a0, 65280", immediate(0x0C, 0xFF00), 0xFFFF0FF0, 0, 0x00000F00),
        ("ori $v0, $a0, 65280", immediate(0x0D, 0xFF00), 0xFFFF0FF0, 0, 0xFFFFFFF0),
        ("xori $v0, $a0, 65280", immediate(0x0E, 0xFF00), 0xFFFF0FF0, 0, 0xFFFFF0F0),
        ("lui $v0, 0x8001", 0x3C028001, 0, 0, 0x80010000),
    ]
    # A multiplication or a division, its word, a0, a1 and what hi and lo hold after it.
    PAIRS = [
        ("mult $a0, $a1", 0x00850018, MINUS - 2, 5, MINUS, MINUS - 14),
        ("multu $a0, $a1", 0x00850019, MINUS, 5, 4, MINUS - 4),
        ("div $a0, $a1", 0x0085001A, MINUS - 6, 2, MINUS, MINUS - 2),
        ("div $a0, $a1", 0x0085001A, 7, MINUS - 1, 1, MINUS - 2),
        ("div $a0, $a1", 0x0085001A, MINUS - 6, MINUS - 1, MINUS, 3),
        ("divu $a0, $a1", 0x0085001B, MINUS, 2, 1, 0x7FFFFFFF),
    ]
    # A load, its word and what v0 holds after it, from a0 two bytes into the word 0x80FF7F01 and the word 0x11223344.
    LOADS = [
        ("lb $v0, 1($a0)", immediate(0x20, 1), 0xFFFFFF80),
        ("lbu $v0, 1($a0)", immediate(0x24, 1), 0x00000080),
        ("lh $v0, 0($a0)", immediate(0x21, 0), 0xFFFF80FF),
        ("lhu $v0, 0($a0)", immediate(0x25, 0), 0x000080FF),
        ("lw $v0, 2($a0)", immediate(0x23, 2), 0x11223344),
        ("lw $v0, -2($a0)", immediate(0x23, -2), 0x80FF7F01),
    ]
    # A store, its word and the word it leaves of 0x80FF7F01, from a0 two bytes into it and 0x11223344 in v0.
    STORES = [
        ("sb $v0, 1($a0)", immediate(0x28, 1), 0x44FF7F01),
        ("sh $v0, 0($a0)", immediate(0x29, 0), 0x33447F01),
        ("sw $v0, -2($a0)", immediate(0x2B, -2), 0x11223344),
    ]
    # A branch, its word, a0, a1 and whether it is taken.
    BRANCHES = [
        (name, word, a0, a1, taken)
        for name, word, cases in [
            ("beq $a0, $a1", 0x10850003, [(5, 5, True), (5, 6, False)]),
            ("bne $a0, $a1", 0x14850003, [(5, 5, False), (5, 6, True)]),
            ("blez $a0", 0x18800003, [(MINUS, 0, True), (0, 0, True), (1, 0, False)]),
            ("bgtz $a0", 0x1C800003, [(MINUS, 0, False), (0, 0, False), (1, 0, True)]),
            ("bltz $a0", 0x04800003, [(MINUS, 0, True), (0, 0, False), (1, 0, False)]),
            ("bgez $a0", 0x04810003, [(MINUS, 0, False), (0, 0, True), (1, 0, True)]),
        ]
        for a0, a1, taken in cases
    ]

    def says(self, text, word):
        self.assertEqual(decode(word, AT)[0], text)

    def test_a_value_is_worked_out_as_the_instruction_says(self):
        for text, word, a0, a1, value in self.VALUES:
            with self.subTest(text, a0=a0, a1=a1):
                self.says(text, word)
                m = Machine(code(word, jr("ra"), sw("v0", "a2", 0)))
                m.run(AT, [a0, a1, OUT], [])
                self.assertEqual(m.word(OUT), value)

    def test_a_multiplication_and_a_division_leave_hi_and_lo(self):
        for text, word, a0, a1, hi, lo in self.PAIRS:
            with self.subTest(text, a0=a0, a1=a1):
                self.says(text, word)
                m = Machine(code(word, 0x00001010, 0x00001812, sw("v0", "a2", 0), jr("ra"), sw("v1", "a2", 4)))
                m.run(AT, [a0, a1, OUT], [])
                self.assertEqual((m.word(OUT), m.word(OUT + 4)), (hi, lo))
        self.says("mfhi $v0", 0x00001010)
        self.says("mflo $v1", 0x00001812)

    def test_a_load_takes_its_bytes_and_their_sign_as_its_name_says(self):
        held = struct.pack("<II", 0x80FF7F01, 0x11223344)
        for text, word, value in self.LOADS:
            with self.subTest(text):
                self.says(text, word)
                m = Machine(code(word, jr("ra"), sw("v0", "a2", 0)))
                m.run(AT, [OUT + 18, 0, OUT], [], laid=[(OUT + 16, held)])
                self.assertEqual(m.word(OUT), value)

    def test_a_store_leaves_the_bytes_beside_its_own(self):
        for text, word, left in self.STORES:
            with self.subTest(text):
                self.says(text, word)
                m = Machine(code(addu("v0", "a1", "zero"), word, jr("ra"), 0))
                m.run(AT, [OUT + 2, 0x11223344], [], laid=[(OUT, struct.pack("<I", 0x80FF7F01))])
                self.assertEqual(m.word(OUT), left)

    def test_a_branch_is_taken_as_its_name_says(self):
        for text, word, a0, a1, taken in self.BRANCHES:
            with self.subTest(text, a0=a0, a1=a1):
                self.says(f"{text}, 0x{AT + 16:08x}", word)
                m = Machine(code(word, 0, jr("ra"), sw("zero", "a2", 0), jr("ra"), sw("a2", "a2", 0)))
                m.run(AT, [a0, a1, OUT], [], laid=[(OUT, b"\xff" * 4)])
                self.assertEqual(m.word(OUT), OUT if taken else 0)

    def test_every_instruction_the_machine_runs_is_held_here(self):
        rows = self.VALUES + self.PAIRS + self.LOADS + self.STORES + self.BRANCHES
        held = {row[0].split()[0] for row in rows} | {"nop", "mfhi", "mflo", "j", "jal", "jr", "jalr"}
        self.assertEqual(set(DOES) | set(GOES), held)


class TheMachine(unittest.TestCase):
    def test_a_routine_runs_to_its_return_with_its_delay_slots(self):
        # Stores the turn at byte 6, packs x and y into a word at 32 by the
        # turn, and returns with a store in the delay slot of the jump home.
        c = code(
            lw("v1", "sp", 20),          # the turn
            sb("v1", "a0", 6),
            beq("v1", "zero", AT + 8, AT + 24),
            sll("v0", "a3", 16),         # y << 16, in the delay slot either way
            addiu("a2", "a2", 512),      # turned: x + size
            j(AT + 28),
            or_("v0", "v0", "a2"),
            or_("v0", "v0", "a2"),       # not turned: x
            jr("ra"),
            sw("v0", "a0", 32),
        )
        m = Machine(c)
        m.run(AT, [OUT, BLOCK, 1000, 2000], [3000, 0])
        self.assertEqual((m.word(OUT + 4) >> 16, m.word(OUT + 32)), (0, 2000 << 16 | 1000))
        m.run(AT, [OUT, BLOCK, 1000, 2000], [3000, 1])
        self.assertEqual((m.word(OUT + 4) >> 16, m.word(OUT + 32)), (1, 2000 << 16 | 1512))

    def test_a_byte_of_the_executable_is_read_as_a_word_of_it_is(self):
        m = Machine(code(lbu("v0", "a0", 2), jr("ra"), sw("v0", "a1", 0), 0x44332211))
        m.run(AT, [AT + 12, OUT], [])
        self.assertEqual(m.word(OUT), 0x33)

    def test_a_word_partly_stored_over_the_executable_keeps_its_other_bytes(self):
        m = Machine(code(sb("a2", "a0", 1), lw("v1", "a0", 0), jr("ra"), sw("v1", "a1", 0), 0x44332211))
        m.run(AT, [AT + 16, OUT, 0xAA], [])
        self.assertEqual(m.word(OUT), 0x4433AA11)

    def test_every_run_starts_from_the_executable_and_what_is_laid(self):
        # Adds one to a word of the executable and one to a word past it.
        m = Machine(code(
            lw("v0", "a0", 0), lw("v1", "a1", 0), addiu("v0", "v0", 1), addiu("v1", "v1", 1),
            sw("v0", "a0", 0), jr("ra"), sw("v1", "a1", 0), 40))
        for laid, after in (((), 1), ([(OUT, struct.pack("<I", 6))], 7), ((), 1)):
            m.run(AT, [AT + 28, OUT], [], laid=laid)
            self.assertEqual((m.word(AT + 28), m.word(OUT)), (41, after))

    def test_an_address_names_the_same_memory_through_each_mirror(self):
        m = Machine(code(sw("a1", "a0", 0), jr("ra"), 0))
        for mirror in (0, 0x80000000, 0xA0000000):
            m.run(AT, [mirror | OUT & 0x1FFFFFFF, 5], [])
            self.assertEqual([m.word(top | OUT & 0x1FFFFFFF) for top in (0, 0x80000000, 0xA0000000)], [5, 5, 5])

    def test_a_loop_turns_as_often_as_its_code_says(self):
        for turns in (1, LAPS - 1, LAPS, LAPS + 1, 5 * LAPS):
            m = Machine(code(addiu("a0", "a0", -1), bne("a0", "zero", AT + 4, AT), addiu("v0", "v0", 2),
                             jr("ra"), sw("v0", "a1", 0)))
            m.run(AT, [turns, OUT], [])
            self.assertEqual(m.word(OUT), 2 * turns)

    def test_a_call_is_answered_from_its_arguments_and_stack_words(self):
        # Calls a routine with a0 + 1 and a word on the stack, and returns
        # what the answer gave it, stored where a1 points.
        called = AT + 0x100
        m = Machine(code(
            addiu("t0", "ra", 0),
            addiu("t1", "zero", 7),
            sw("t1", "sp", 16),
            jal(called),
            addiu("a0", "a0", 1),        # in the delay slot, so before the call
            jr("t0"),
            sw("v0", "a1", 0),
        ))
        seen = []
        m.run(AT, [41, OUT], [], {called: lambda a, w: seen.append((a, w)) or 99})
        self.assertEqual(seen, [([42, OUT - (1 << 32), 0, 0], [7, 0, 0, 0])])
        self.assertEqual(m.word(OUT), 99)

    def test_a_call_nothing_answers_stops_it(self):
        m = Machine(code(jal(AT + 0x100), 0, jr("ra"), 0))
        with self.assertRaisesRegex(SystemExit, f"0x{AT:08x} calls 0x{AT + 0x100:08x}, which nothing answers"):
            m.run(AT, [], [])

    def test_a_run_to_an_address_goes_through_the_calls_on_its_way(self):
        # Calls a routine by its address and by a register, each adding a
        # word to the last, and runs on past where it is told to stop.
        adds = AT + 0x20
        m = Machine(code(
            lui("a0", OUT >> 16), jal(adds), addiu("a1", "zero", 3),
            lui("t0", adds >> 16), addiu("t0", "t0", adds & 0xFFFF), jalr("t0"), addiu("a1", "zero", 4),
            sw("zero", "a0", 0),
            lw("v0", "a0", 0), addu("v0", "v0", "a1"), jr("ra"), sw("v0", "a0", 0),
        ))
        for stop, total in ((AT + 12, 3), (AT + 28, 7)):
            m.run_to(AT, stop)
            self.assertEqual(m.word(OUT), total)
        m.run_to(AT, AT + 28, [(OUT, struct.pack("<I", 100))])
        self.assertEqual(m.word(OUT), 107)

    def test_a_jump_through_a_table_in_the_executable_lands_on_its_case(self):
        # Picks case a0 of two from a table of addresses the executable holds,
        # in the mirror that leaves off the top bit, and returns its number.
        table = AT + 0x40
        words = [
            sltiu("v0", "a0", 2),
            lui("at", (table >> 16) & 0x1FFF),
            sll("v1", "a0", 2),
            addiu("at", "at", table & 0xFFFF),
            or_("at", "at", "v1"),
            lw("v1", "at", 0),
            0,
            jr("v1"),
            0,
        ]
        cases = [AT + 0x60, AT + 0x70]
        blob = words + [0] * (16 - len(words)) + [a & 0x1FFFFFFF for a in cases] + [0] * 6
        blob += [addiu("v0", "zero", 10), jr("ra"), sw("v0", "a1", 0), 0]
        blob += [addiu("v0", "zero", 20), jr("ra"), sw("v0", "a1", 0), 0]
        m = Machine(code(*blob))
        for case, value in ((0, 10), (1, 20)):
            m.run(AT, [case, OUT], [])
            self.assertEqual(m.word(OUT), value)

    def test_what_the_machine_cannot_run_stops_it_and_says_where(self):
        at, slot = f"0x{AT:08x}", f"0x{AT + 4:08x}"
        for words, why in (
            ([0x4A180001], f"{at} reads `rtps`, which the machine does not run there"),
            ([jr("ra"), jr("ra")], f"{slot} reads `jr \\$ra`, which the machine does not run there"),
            ([0, 0], f"0x{AT + 8:08x} lies outside the executable"),
            ([lui("v0", RAM >> 16), lw("v0", "v0", 0), jr("ra"), 0], f"the code at {at} reaches past the memory"),
            ([sb("zero", "zero", -1), jr("ra"), 0], f"the code at {at} reaches past the memory"),
            ([0x0085001B, jr("ra"), 0], f"the code at {at} divides by nought"),
        ):
            with self.subTest(why), self.assertRaisesRegex(SystemExit, why):
                Machine(code(*words)).run(AT, [], [])

    def test_a_run_that_does_not_end_is_stopped(self):
        for words in ([j(AT), 0], [j(AT + 8), 0, j(AT), 0]):
            with mock.patch("mips.RUNAWAY", 100), self.assertRaisesRegex(SystemExit, "does not come to 0x80000000"):
                Machine(code(*words)).run(AT, [], [])


if __name__ == "__main__":
    unittest.main()
