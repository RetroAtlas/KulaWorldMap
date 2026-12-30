#!/usr/bin/env python3
"""Disassemble the game's MIPS code, assemble a routine to go into it, and run it.

    python3 tools/mips.py --at 0x80033f6c --count 60

The executable is a PS-EXE whose text sits at 0x80010000. A file that carries
no such header is loaded wherever its own `jal`s point, which --base says.
--disc defaults to $KULA_DISC.
"""
import argparse
import re
import struct
import sys
from pathlib import Path

REG = ["zero", "at", "v0", "v1", "a0", "a1", "a2", "a3",
       "t0", "t1", "t2", "t3", "t4", "t5", "t6", "t7",
       "s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7",
       "t8", "t9", "k0", "k1", "gp", "sp", "fp", "ra"]

SPECIAL = {0x00: "sll", 0x02: "srl", 0x03: "sra", 0x04: "sllv", 0x06: "srlv", 0x07: "srav",
           0x08: "jr", 0x09: "jalr", 0x0c: "syscall", 0x0d: "break",
           0x10: "mfhi", 0x11: "mthi", 0x12: "mflo", 0x13: "mtlo",
           0x18: "mult", 0x19: "multu", 0x1a: "div", 0x1b: "divu",
           0x20: "add", 0x21: "addu", 0x22: "sub", 0x23: "subu",
           0x24: "and", 0x25: "or", 0x26: "xor", 0x27: "nor",
           0x2a: "slt", 0x2b: "sltu"}

OPS = {0x02: "j", 0x03: "jal", 0x04: "beq", 0x05: "bne", 0x06: "blez", 0x07: "bgtz",
       0x08: "addi", 0x09: "addiu", 0x0a: "slti", 0x0b: "sltiu", 0x0c: "andi",
       0x0d: "ori", 0x0e: "xori", 0x0f: "lui",
       0x20: "lb", 0x21: "lh", 0x22: "lwl", 0x23: "lw", 0x24: "lbu", 0x25: "lhu",
       0x26: "lwr", 0x28: "sb", 0x29: "sh", 0x2a: "swl", 0x2b: "sw", 0x2e: "swr"}

LOADS = {"lb", "lh", "lwl", "lw", "lbu", "lhu", "lwr", "sb", "sh", "swl", "sw", "swr"}
LOGIC = {"andi", "ori", "xori"}      # the immediates MIPS zero-extends

# The geometry coprocessor: its data and control registers, the four moves
# between them and the CPU's registers, and its commands by their low six bits.
GTE_DATA = ["vxy0", "vz0", "vxy1", "vz1", "vxy2", "vz2", "rgbc", "otz",
            "ir0", "ir1", "ir2", "ir3", "sxy0", "sxy1", "sxy2", "sxyp",
            "sz0", "sz1", "sz2", "sz3", "rgb0", "rgb1", "rgb2", "res1",
            "mac0", "mac1", "mac2", "mac3", "irgb", "orgb", "lzcs", "lzcr"]
GTE_CONTROL = ["rt11rt12", "rt13rt21", "rt22rt23", "rt31rt32", "rt33", "trx", "try", "trz",
               "l11l12", "l13l21", "l22l23", "l31l32", "l33", "rbk", "gbk", "bbk",
               "lr1lr2", "lr3lg1", "lg2lg3", "lb1lb2", "lb3", "rfc", "gfc", "bfc",
               "ofx", "ofy", "h", "dqa", "dqb", "zsf3", "zsf4", "flag"]
GTE_MOVES = {0: ("mfc2", GTE_DATA), 2: ("cfc2", GTE_CONTROL),
             4: ("mtc2", GTE_DATA), 6: ("ctc2", GTE_CONTROL)}
GTE_COMMANDS = {0x01: "rtps", 0x06: "nclip", 0x0c: "op", 0x10: "dpcs", 0x11: "intpl",
                0x12: "mvmva", 0x13: "ncds", 0x14: "cdp", 0x16: "ncdt", 0x1b: "nccs",
                0x1c: "cc", 0x1e: "ncs", 0x20: "nct", 0x28: "sqr", 0x29: "dcpl",
                0x2a: "dpct", 0x2d: "avsz3", 0x2e: "avsz4", 0x30: "rtpt", 0x3d: "gpf",
                0x3e: "gpl", 0x3f: "ncct"}


def decode(word, pc):
    op = word >> 26
    rs, rt, rd = (word >> 21) & 31, (word >> 16) & 31, (word >> 11) & 31
    sa, funct = (word >> 6) & 31, word & 63
    imm = word & 0xFFFF
    simm = imm - 0x10000 if imm & 0x8000 else imm
    R = lambda n: f"${REG[n]}"

    if word == 0:
        return "nop", None
    if op == 0:
        name = SPECIAL.get(funct)
        if not name:
            return f".word 0x{word:08x}", None
        if name in ("sll", "srl", "sra"):
            return f"{name} {R(rd)}, {R(rt)}, {sa}", None
        if name in ("sllv", "srlv", "srav"):
            return f"{name} {R(rd)}, {R(rt)}, {R(rs)}", None
        if name == "jr":
            return f"jr {R(rs)}", None
        if name == "jalr":
            return f"jalr {R(rd)}, {R(rs)}", None
        if name in ("mfhi", "mflo"):
            return f"{name} {R(rd)}", None
        if name in ("mthi", "mtlo"):
            return f"{name} {R(rs)}", None
        if name in ("mult", "multu", "div", "divu"):
            return f"{name} {R(rs)}, {R(rt)}", None
        return f"{name} {R(rd)}, {R(rs)}, {R(rt)}", None
    if op == 0x12:
        if word & 0x02000000:
            return GTE_COMMANDS.get(funct, f".word 0x{word:08x}"), None
        if rs not in GTE_MOVES:
            return f".word 0x{word:08x}", None
        name, regs = GTE_MOVES[rs]
        return f"{name} {R(rt)}, {regs[rd]}", None
    if op in (0x32, 0x3a):
        return f"{'lwc2' if op == 0x32 else 'swc2'} {GTE_DATA[rt]}, {simm}({R(rs)})", None
    if op == 1:
        name = {0: "bltz", 1: "bgez", 16: "bltzal", 17: "bgezal"}.get(rt, f"regimm{rt}")
        t = pc + 4 + simm * 4
        return f"{name} {R(rs)}, 0x{t:08x}", t
    name = OPS.get(op)
    if not name:
        return f".word 0x{word:08x}", None
    if name in ("j", "jal"):
        t = (pc & 0xF0000000) | ((word & 0x3FFFFFF) << 2)
        return f"{name} 0x{t:08x}", t
    if name in ("beq", "bne"):
        t = pc + 4 + simm * 4
        return f"{name} {R(rs)}, {R(rt)}, 0x{t:08x}", t
    if name in ("blez", "bgtz"):
        t = pc + 4 + simm * 4
        return f"{name} {R(rs)}, 0x{t:08x}", t
    if name == "lui":
        return f"lui {R(rt)}, 0x{imm:04x}", None
    if name in LOADS:
        return f"{name} {R(rt)}, {simm}({R(rs)})", None
    if name in LOGIC:
        return f"{name} {R(rt)}, {R(rs)}, {imm}", None
    return f"{name} {R(rt)}, {R(rs)}, {simm}", None


FUNCTS = {name: n for n, name in SPECIAL.items()}
CODES = {name: n for n, name in OPS.items()}


def encode(line, pc):
    """The word the disassembler prints as the line at `pc`, or the tool's exit where it is none of the plain
    instructions of the CPU."""
    name, *fields = re.findall(r"[\w-]+", line)
    regs = [REG.index(f) for f in fields if f in REG]
    word = None
    try:
        n = next((int(f, 0) for f in fields if f not in REG), 0)
        near = n - pc - 4 >> 2 & 0xFFFF
        if name == "nop":
            word = 0
        elif name in ("sll", "srl", "sra"):
            word = regs[1] << 16 | regs[0] << 11 | n << 6 | FUNCTS[name]
        elif name == "jr":
            word = regs[0] << 21 | FUNCTS[name]
        elif name in FUNCTS:
            word = regs[1] << 21 | regs[2] << 16 | regs[0] << 11 | FUNCTS[name]
        elif name in ("j", "jal"):
            word = CODES[name] << 26 | n >> 2 & 0x3FFFFFF
        elif name in ("beq", "bne"):
            word = CODES[name] << 26 | regs[0] << 21 | regs[1] << 16 | near
        elif name in ("blez", "bgtz"):
            word = CODES[name] << 26 | regs[0] << 21 | near
        elif name == "lui":
            word = CODES[name] << 26 | regs[0] << 16 | n & 0xFFFF
        else:
            word = CODES[name] << 26 | regs[1] << 21 | regs[0] << 16 | n & 0xFFFF
    except (KeyError, IndexError, ValueError):
        pass
    if word is None or decode(word, pc)[0] != line:
        sys.exit(f"no word reads as `{line}` at 0x{pc:08x}")
    return word


def assemble(text, at):
    """The words of a routine that goes in at `at`, and the address of each label in it: a line an instruction as the
    disassembler prints it, a label and a colon before the line it names and its name where a branch or a jump gives
    an address."""
    lines, labels = [], {}
    for raw in text.splitlines():
        label, colon, line = raw.rpartition(":")
        if colon:
            labels[label.strip()] = at + 4 * len(lines)
        if line.strip():
            lines.append(line.strip())
    words = []
    for i, line in enumerate(lines):
        head, _, last = line.rpartition(" ")
        words.append(encode(f"{head} 0x{labels[last]:08x}" if last in labels else line, at + 4 * i))
    return words, labels


def listing(blob, base, start, count, mark=()):
    out = []
    for i in range(count):
        pc = start + i * 4
        p = pc - base
        if p < 0 or p + 4 > len(blob):
            break
        word = struct.unpack_from("<I", blob, p)[0]
        text, target = decode(word, pc)
        flag = " <--" if pc in mark else ""
        out.append(f"  0x{pc:08x}  {word:08x}  {text}{flag}")
    return "\n".join(out)


# What an instruction does, as Python over the registers its fields name, s, t and d, its shift n and its immediate, i
# signed and u unsigned. B, H and W are the memory by the byte, the halfword and the word and `at` the address a load or
# a store reaches; r32 and r33 are hi and lo, M a word of ones and S a word's sign bit.
DOES = {
    "nop": "pass",
    "sll": "{d} = {t} << {n} & M", "srl": "{d} = {t} >> {n}", "sra": "{d} = ({t} ^ S) - S >> {n} & M",
    "sllv": "{d} = {t} << ({s} & 31) & M", "srlv": "{d} = {t} >> ({s} & 31)",
    "srav": "{d} = ({t} ^ S) - S >> ({s} & 31) & M",
    "add": "{d} = {s} + {t} & M", "addu": "{d} = {s} + {t} & M",
    "sub": "{d} = {s} - {t} & M", "subu": "{d} = {s} - {t} & M",
    "and": "{d} = {s} & {t}", "or": "{d} = {s} | {t}", "xor": "{d} = {s} ^ {t}", "nor": "{d} = ({s} | {t}) ^ M",
    "slt": "{d} = +(({s} ^ S) < ({t} ^ S))", "sltu": "{d} = +({s} < {t})",
    "mult": "r33 = (({s} ^ S) - S) * (({t} ^ S) - S); r32 = r33 >> 32 & M; r33 &= M",
    "multu": "r33 = {s} * {t}; r32 = r33 >> 32; r33 &= M",
    "div": "a, b = ({s} ^ S) - S, ({t} ^ S) - S; r33 = abs(a) // abs(b) * (1 if a ^ b >= 0 else -1); "
           "r32 = a - r33 * b & M; r33 &= M",
    "divu": "r32 = {s} % {t}; r33 = {s} // {t}",
    "mfhi": "{d} = r32", "mflo": "{d} = r33",
    "addi": "{d} = {s} + {i} & M", "addiu": "{d} = {s} + {i} & M",
    "slti": "{d} = +(({s} ^ S) - S < {i})", "sltiu": "{d} = +({s} < ({i} & M))",
    "andi": "{d} = {s} & {u}", "ori": "{d} = {s} | {u}", "xori": "{d} = {s} ^ {u}", "lui": "{d} = {u} << 16",
    "lb": "{d} = (B[{at}] ^ 0x80) - 0x80 & M", "lbu": "{d} = B[{at}]",
    "lh": "{d} = (H[{at} >> 1] ^ 0x8000) - 0x8000 & M", "lhu": "{d} = H[{at} >> 1]", "lw": "{d} = W[{at} >> 2]",
    "sb": "B[{at}] = {t} & 0xFF", "sh": "H[{at} >> 1] = {t} & 0xFFFF", "sw": "W[{at} >> 2] = {t}",
}
# Where a jump or a branch goes: `to` is its target and `back` the address past the instruction after it. An address out
# of a register is taken in the mirror of the RAM the code runs in, since a table of cases leaves off its top bit.
GOES = {
    "j": "go = {to}", "jal": "go = {to}; r31 = {back}", "jr": "go = {s} | S", "jalr": "go = {s} | S; {d} = {back}",
    "beq": "go = {to} if {s} == {t} else {back}", "bne": "go = {to} if {s} != {t} else {back}",
    "blez": "go = {back} if 0 < {s} < S else {to}", "bgtz": "go = {to} if 0 < {s} < S else {back}",
    "bltz": "go = {to} if {s} >= S else {back}", "bgez": "go = {to} if {s} < S else {back}",
}
RAM = 0x200000
PHYSICAL = 0x1FFFFFFF    # what every mirror of an address has in common
STACK = 0x801FF000
HOME = 0x80000000        # where a routine is told to return to, which no code stands at
LAPS = 64                # the turns a loop takes inside its function before the machine has it back
RUNAWAY = 2_000_000      # the stretches a run may go through before it is taken never to end


class Machine:
    """A MIPS that runs the executable's code over a memory of its own, which every run starts from the executable's
    bytes and zeros. The first time it comes to a stretch of code, up to a jump or a branch and the instruction after
    it, it turns the stretch into a Python function, and a loop of one stretch turns inside its function. It has the RAM
    and the instructions above and nothing else of the console, and stops at whatever would need more."""

    def __init__(self, code):
        self.code = code
        self.ram = bytearray(RAM)
        self.lay(code.base, code.blob)
        self.clean = bytes(self.ram)
        self.words = memoryview(self.ram).cast("I")
        self.registers = [0] * 34
        self.names = {"R": self.registers, "B": self.ram, "H": memoryview(self.ram).cast("H"), "W": self.words,
                      "M": 0xFFFFFFFF, "S": 1 << 31}
        self.stretches = {}

    def lay(self, at, data):
        at &= PHYSICAL
        self.ram[at:at + len(data)] = data

    def word(self, at):
        return self.words[(at & PHYSICAL) >> 2]

    def run(self, pc, args, stack, calls=None, laid=()):
        """Run a routine to its return, from its arguments and the words of them on the stack, with the bytes `laid`
        gives by their address in the memory. A call it makes is answered by `calls`, by the address called, from the
        four arguments and four stack words the call is made with."""
        self.afresh([*laid, (STACK + 16, struct.pack(f"<{len(stack)}I", *stack))])
        self.registers[4:4 + len(args)] = args
        self.go(pc, HOME, calls or {})

    def run_to(self, pc, stop, laid=()):
        """Run the code from `pc`, with what it calls, until it jumps or returns to `stop`."""
        self.afresh(laid)
        self.go(pc, stop)

    def afresh(self, laid):
        self.ram[:] = self.clean
        for at, data in laid:
            self.lay(at, data)
        self.registers[:] = [0] * len(self.registers)
        self.registers[28], self.registers[29], self.registers[31] = self.code.gp, STACK, HOME

    def go(self, pc, stop, calls=None):
        start = pc
        for _ in range(RUNAWAY):
            if pc == stop:
                return
            run, calling = self.stretches.get(pc) or self.stretch(pc)
            try:
                pc = run()
            except IndexError:
                sys.exit(f"the code at 0x{pc:08x} reaches past the memory")
            except ZeroDivisionError:
                sys.exit(f"the code at 0x{pc:08x} divides by nought")
            if calling and calls is not None:
                pc = self.answer(pc, calls)
        sys.exit(f"the code from 0x{start:08x} does not come to 0x{stop:08x}")

    def answer(self, called, calls):
        """Give a call its answer, and say where it returns to."""
        R = self.registers
        if called not in calls:
            sys.exit(f"0x{R[31] - 8:08x} calls 0x{called:08x}, which nothing answers")
        words = [signed(self.word(R[29] + 16 + 4 * i)) for i in range(4)]
        R[2] = calls[called]([signed(v) for v in R[4:8]], words) & 0xFFFFFFFF
        return R[31]

    def stretch(self, start):
        """The stretch of code from `start` as a function that runs it and gives the address it goes to, and whether
        that is by a call."""
        lines, pc, name = [], start, None
        while name not in GOES:
            name, to, line = self.line(pc, DOES | GOES)
            lines.append(line)
            pc += 4
        lines.append(self.line(pc, DOES)[2])
        if to == start:
            lines = [f"for _ in range({LAPS}):", *(f"    {line}" for line in lines), f"    if go != {start}: break"]
        text = "\n".join(lines)
        used = sorted(set(re.findall(r"r(\d+)", text)))
        changed = sorted(set(re.findall(r"r(\d+) &?= ", text)))
        lines = [*(f"r{n} = R[{n}]" for n in used), *lines, *(f"R[{n}] = r{n}" for n in changed), "return go"]
        scope = dict(self.names)
        exec("\n    ".join(["def run():", *lines]), scope)
        self.stretches[start] = scope["run"], name in ("jal", "jalr")
        return self.stretches[start]

    def line(self, pc, table):
        """The instruction at `pc` by its name, the address it goes to if it names one and its Python out of `table`."""
        if not self.code.holds(pc):
            sys.exit(f"0x{pc:08x} lies outside the executable")
        word = self.code.word(pc)
        text, to = decode(word, pc)
        name = text.split()[0]
        if name not in table:
            sys.exit(f"0x{pc:08x} reads `{text}`, which the machine does not run there")
        rs, rt = word >> 21 & 31, word >> 16 & 31
        rd = rt if word >> 26 else word >> 11 & 31
        s, t = (f"r{n}" if n else "0" for n in (rs, rt))
        u = word & 0xFFFF
        i = u - (u >> 15 << 16)
        return name, to, table[name].format(s=s, t=t, d=f"r{rd}" if rd else "_", n=word >> 6 & 31, i=i, u=u,
                                            at=f"({s} + {i} & {PHYSICAL})", to=to, back=pc + 8)


def signed(v):
    return v - 0x100000000 if v & 0x80000000 else v


def main():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from kula_disc import EXE, EXE_BASE, open_disc

    ap = argparse.ArgumentParser()
    ap.add_argument("--disc", default=None, help="raw PS1 image; defaults to $KULA_DISC")
    ap.add_argument("--file", default=EXE, help="file on the disc to disassemble")
    ap.add_argument("--base", type=lambda v: int(v, 0), default=None,
                    help="load address of the file (default: the executable's load address)")
    ap.add_argument("--at", type=lambda v: int(v, 0), required=True, help="address to start at")
    ap.add_argument("--count", type=int, default=32, help="instructions to print")
    args = ap.parse_args()

    disc = open_disc(args.disc)
    name = args.file.upper()
    blob = disc.read_file(name)
    base = args.base if args.base is not None else (EXE_BASE if name == EXE.upper() else 0)
    print(listing(blob, base, args.at, args.count))


if __name__ == "__main__":
    main()
