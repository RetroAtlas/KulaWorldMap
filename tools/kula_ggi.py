#!/usr/bin/env python3
"""The objects' geometry: /HIRO/HIRO.GGI, as the game itself reads it.

A header, then sections laid end to end whose sizes in u16 the header gives,
and two model tables inside the first section that the header places: entries
of four u32, and models of four rows of four u32. An entry's words are byte
offsets from its own table's start, -1 for absent. In the second table the
model index is the object type, the row is the level of detail and the slot is
the colour or tier a type's varying field picks; the first holds the ball
designs and, at its end, the things that move.

A model is a header of `i16 x, z, y` for its centre, `u16 radius`, an `i16`
whose two low bits are the blend of its translucent polygons, `u16 flags` that
say how its polygons are drawn, and three or four block offsets, the first of
which says how long the header is, then the blocks. Polygons of four u8 vertex indices, as many as
the colour block has records, and a triangle's fourth byte is whatever it
is. Then three blocks that each open with `u32 count, u32 bytes per item`:
vertices, packed three at a time as three (x, z) i16 pairs, three y i16 and
a pad, with y up and one item per animation frame; one 16-byte colour record
per polygon, four corners of `u8 r, g, b, flags`, the flags on the first
corner only; and, where there is a fourth block, normals packed like the
vertices. The meshes carry no texture coordinates: every polygon is coloured,
and the shading is baked into the colours.

After the models come the sprites and the lettering the game draws flat, as
VRAM uploads with their palettes.

For another release, `overlay` gives what its file changes from the committed
base, the model lists of the types it draws otherwise and the arc where that
differs, and refuses a file that changes anything else the build ships.

    python3 tools/kula_ggi.py --sections
    python3 tools/kula_ggi.py --tables
    python3 tools/kula_ggi.py --sheet                  # out/ggi/models.png and models.md
    python3 tools/kula_ggi.py --textures               # out/ggi/textures.png and textures.md
    python3 tools/kula_ggi.py --release jp --overlay   # which types and whether the arc the Japanese disc's file changes, and the overlay's size, as JSON
"""
import argparse
import json
import math
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kula_disc import BASE, RELEASE_FILES, RELEASES, open_release
from png import read_png, write_png

FILE = "/HIRO/HIRO.GGI"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "ggi"
OBJECTS = ROOT / "public" / "objects.json"
SPARKS = ROOT / "public" / "tex" / "sparks.png"

HEADER_WORDS = 19
SECTIONS_AT = 6          # header word holding the first section's size
SECTIONS = 7
BODY = 52                # the first section starts after the 13-word header
TABLE_AT = (13, 14)      # header words placing the two tables inside section 0
SINGLES = 25             # entries in the first table
TYPES = 50               # models in the second table, one per object type
ROWS = 4                 # levels of detail per model
SLOTS = 4                # variants per level of detail
ABSENT = 0xFFFFFFFF
GROUP = 20               # bytes per three packed vertices
BLOCK = 512              # a lattice cell in model units
PREFIX = 8               # the count and length that open a packed block
# The flags a colour record carries in its first corner's fourth byte.
GOURAUD = 0x10
QUAD = 0x08
BLEND = 0x02
# The header's flags of a model drawn in the order of its polygons' depths, and
# the blends of a translucent polygon the viewer draws.
SORTED = 1
DRAWN_BLENDS = (0, 1, 3)


class Model:
    __slots__ = ("at", "size", "centre", "radius", "blend", "flags", "blocks",
                 "quads", "frames", "colours", "normals")

    def __init__(self, blob, at, size):
        self.at, self.size = at, size
        cx, cz, cy, self.radius, self.blend, self.flags, first = struct.unpack_from(
            "<hhhHhHI", blob, at)
        self.centre = (cx, cy, cz)
        if first % 4 or first < 24:
            raise ValueError(f"no model at {at}")
        n = (first - 12) // 4
        self.blocks = list(struct.unpack_from(f"<{n}I", blob, at + 12)) + [size]
        body = blob[at:at + size]
        self.colours = self._colours(body, self.blocks[2])
        self.quads = self._quads(body, self.blocks[0], len(self.colours))
        self.frames = self._packed(body, self.blocks[1], self.blocks[2])
        self.normals = self._packed(body, self.blocks[3], self.blocks[4]) if n == 4 else []

    def polygons(self):
        return [q if c["flags"] & QUAD else q[:3] for q, c in zip(self.quads, self.colours)]

    def points(self):
        return sorted({i for q in self.polygons() for i in q})

    @staticmethod
    def _quads(body, a, count):
        return [tuple(body[a + 4 * i:a + 4 * i + 4]) for i in range(count)]

    @staticmethod
    def _packed(body, a, b):
        """The frames of a packed block, each a list of (x, y, z) triples."""
        count, per = struct.unpack_from("<II", body, a)
        frames = []
        for f in range(count):
            p = a + PREFIX + f * per
            if p + per > b:
                break
            words = struct.unpack_from(f"<{per // 2}h", body, p)
            frame = []
            for k in range(per // GROUP):
                g = words[k * 10:(k + 1) * 10]
                for j in range(3):
                    frame.append((g[2 * j], g[6 + j], g[2 * j + 1]))
            frames.append(frame)
        return frames

    @staticmethod
    def _colours(body, a):
        one, length = struct.unpack_from("<II", body, a)
        out = []
        for i in range(length // 16):
            b = struct.unpack_from("<16B", body, a + PREFIX + i * 16)
            out.append({"rgb": [tuple(b[k:k + 3]) for k in range(0, 16, 4)], "flags": b[3]})
        return out

    def bbox(self, frame=0):
        pts = self.frames[frame] if self.frames else [(0, 0, 0)]
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        return lo, hi


class Ggi:
    def __init__(self, blob):
        self.blob = blob
        self.header = struct.unpack_from(f"<{HEADER_WORDS}I", blob, 0)
        self.bounds = [BODY]
        for c in self.header[SECTIONS_AT:SECTIONS_AT + SECTIONS]:
            self.bounds.append(self.bounds[-1] + 2 * c)
        self.table_at = [BODY + self.header[w] for w in TABLE_AT]
        t1, t2 = self.table_at
        self.singles = [struct.unpack_from(f"<{SLOTS}I", blob, t1 + 4 * SLOTS * i)
                        for i in range(SINGLES)]
        self.types = [[struct.unpack_from(f"<{SLOTS}I", blob, t2 + 4 * SLOTS * (ROWS * m + r))
                       for r in range(ROWS)] for m in range(TYPES)]
        self.models = {}
        starts = sorted(self.every())
        end = self.bounds[1]
        for at in starts:
            after = [s for s in starts if s > at]
            self.models[at] = Model(blob, at, (after[0] if after else end) - at)

    def every(self):
        """Every model start the two tables name, as a file offset."""
        t1, t2 = self.table_at
        out = set()
        for e in self.singles:
            out |= {t1 + v for v in e if v != ABSENT}
        for rows in self.types:
            for r in rows:
                out |= {t2 + v for v in r if v != ABSENT}
        return out

    def named(self):
        """(labels, model) for every distinct model, labelled by where the tables put it."""
        seen = {}
        t1, t2 = self.table_at
        for m, rows in enumerate(self.types):
            for r, row in enumerate(rows):
                for s, v in enumerate(row):
                    if v != ABSENT:
                        seen.setdefault(t2 + v, []).append(f"type {m}/{s} lod {r}")
        for i, e in enumerate(self.singles):
            for s, v in enumerate(e):
                if v != ABSENT:
                    seen.setdefault(t1 + v, []).append(f"single {i}/{s}")
        return [(labels, self.models[at]) for at, labels in sorted(seen.items())]


# The last section is the sprites: `u32 count`, then per sprite `i16 bpp, i16 abr`,
# `u16 x, y` of its palette in VRAM, unset for a 16-bit one, `i16 inline, u16 late`,
# a paletted one's palette where `inline` is 0, and then `u16 x, y, w, h` of
# the image with its pixels where `late` is 0, w in pixels and the data padded
# to four bytes. Everything is a VRAM upload, like the artwork's uploads.
TEXTURES = 6
VRAM_W, VRAM_H = 1024, 512


def textures(g):
    blob, p, end = g.blob, g.bounds[TEXTURES], g.bounds[TEXTURES + 1]
    count = struct.unpack_from("<I", blob, p)[0]
    p += 4
    out = []
    for i in range(count):
        bpp, abr = struct.unpack_from("<hh", blob, p)
        p += 4
        if bpp == -1:
            p += 2
            out.append(None)
            continue
        t = {"bpp": bpp, "abr": abr, "clut": None, "palette": None}
        px, py, inline, late = struct.unpack_from("<HHhH", blob, p)
        p += 8
        if bpp != 16:
            t["clut"] = (px, py)
            if inline == 0:
                n = (1 << bpp) * 2
                t["palette"] = (px, py, p, n)
                p += n
        x, y, w, h = struct.unpack_from("<4H", blob, p)
        p += 8
        words = (w * bpp) >> 4
        t.update({"x": x, "y": y, "w": w, "h": h, "words": words, "at": None})
        if late == 0:
            t["at"] = p
            p += words * h * 2
            if (words * h) & 1:
                p += 2
        out.append(t)
    return out, p == end


def vram(g):
    """Replay every upload into a VRAM page of 16-bit words."""
    page = bytearray(VRAM_W * VRAM_H * 2)
    for i, t in enumerate(textures(g)[0]):
        if t is None:
            continue
        if t["palette"]:
            px, py, at, n = t["palette"]
            if py >= VRAM_H or (px + n // 2) > VRAM_W:
                sys.exit(f"sprite {i}'s palette at {px},{py} lies outside the page")
            dst = (py * VRAM_W + px) * 2
            page[dst:dst + n] = g.blob[at:at + n]
        if t["at"] is not None:
            if t["y"] + t["h"] > VRAM_H or t["x"] + t["words"] > VRAM_W:
                sys.exit(f"sprite {i} at {t['x']},{t['y']} lies outside the page")
            for row in range(t["h"]):
                src = t["at"] + row * t["words"] * 2
                dst = ((t["y"] + row) * VRAM_W + t["x"]) * 2
                page[dst:dst + t["words"] * 2] = g.blob[src:src + t["words"] * 2]
    return page


def rgb(word):
    return ((word & 31) << 3, ((word >> 5) & 31) << 3, ((word >> 10) & 31) << 3, 255)


def texel(page, t, u, v):
    """The colour of one pixel of a texture, read the way the GPU would."""
    if u < 0 or v < 0 or u >= t["w"] or v >= t["h"]:
        return (0, 0, 0, 0)
    row = (t["y"] + v) * VRAM_W
    if t["bpp"] == 16:
        word = struct.unpack_from("<H", page, (row + t["x"] + u) * 2)[0]
        return rgb(word) if word else (0, 0, 0, 0)
    if t["bpp"] == 8:
        index = page[(row + t["x"]) * 2 + u]
    else:
        byte = page[(row + t["x"]) * 2 + u // 2]
        index = byte & 15 if u % 2 == 0 else byte >> 4
    px, py = t["clut"]
    word = struct.unpack_from("<H", page, (py * VRAM_W + px + index) * 2)[0]
    return rgb(word) if word else (0, 0, 0, 0)


def palette_word(page, t, u, v):
    """The palette word a paletted texture's pixel names, flags and all."""
    row = (t["y"] + v) * VRAM_W
    if t["bpp"] == 8:
        index = page[(row + t["x"]) * 2 + u]
    else:
        byte = page[(row + t["x"]) * 2 + u // 2]
        index = byte & 15 if u % 2 == 0 else byte >> 4
    px, py = t["clut"]
    return struct.unpack_from("<H", page, (py * VRAM_W + px + index) * 2)[0]


# The shadows are sprites counted past the group the header's six bounds end
# on, drawn in the blend that takes each texel away from what is behind it.
# Each is written as rows of a character a texel, in base 32, what the texel
# takes off every channel; the game's shadows are grey, and semi-transparent wherever
# they are not nothing.
SUBTRACT = 2
BASE32 = "0123456789abcdefghijklmnopqrstuv"
STP = 0x8000


def shadows(g, past, count):
    tex, exact = textures(g)
    if not exact:
        sys.exit("the sprites do not fill their section exactly, so they are not being read right")
    page = vram(g)
    first = sum(g.header[:6]) + past
    out = []
    for i in range(first, first + count):
        t = tex[i]
        if t is None or t["bpp"] == 16 or t["abr"] != SUBTRACT:
            sys.exit(f"sprite {i} is not a paletted one drawn in the blend that subtracts")
        rows = []
        for v in range(t["h"]):
            row = ""
            for u in range(t["w"]):
                word = palette_word(page, t, u, v)
                level = word & 31
                if word and (word & ~STP != level * 0x421 or not word & STP):
                    sys.exit(f"sprite {i} has a texel {word:#06x}, not a semi-transparent grey")
                row += BASE32[level]
            rows.append(row)
        out.append(rows)
    return out


# The effects' sprites are the ones the header's first word names on, its
# second counting them, each drawn in the blend that adds its texels to what
# is behind it. They ship on one sheet, a square a sprite laid in a row, as
# RGB with black wherever a texel adds nothing.
ADD = 1


def sparks(g, count):
    """The side of an effect's sprite and the sheet's pixels, `count`
    squares across and one high, in the header's order."""
    tex, exact = textures(g)
    if not exact:
        sys.exit("the sprites do not fill their section exactly, so they are not being read right")
    page = vram(g)
    first, named = g.header[:2]
    if named != count:
        sys.exit(f"the .GGI header counts {named} sprites for the effects, not the {count} the game lays quads for")
    picked = tex[first:first + count]
    last = first + count - 1
    if len(picked) < count or any(t is None or t["bpp"] == 16 or t["abr"] != ADD for t in picked):
        sys.exit(f"sprites {first} to {last} are not all paletted ones drawn in the blend that adds")
    side = picked[0]["w"]
    if any(t["w"] != side or t["h"] != side for t in picked):
        sys.exit(f"sprites {first} to {last} are not all squares of one size: "
                 + ", ".join(f"{t['w']}x{t['h']}" for t in picked))
    w = side * count
    px = bytearray(w * side * 4)
    for i, t in enumerate(picked):
        for v in range(side):
            o = (v * w + i * side) * 4
            for u in range(side):
                word = palette_word(page, t, u, v)
                if word and not word & STP:
                    sys.exit(f"sprite {first + i} has a texel {word:#06x} that is drawn opaque, not added")
                px[o:o + 4] = bytes(rgb(word)) if word else b"\0\0\0\xff"
                o += 4
    return side, bytes(px)


def texture_sheet(g):
    tex, exact = textures(g)
    page = vram(g)
    cell = 72
    cols = 12
    rows = math.ceil(len(tex) / cols)
    w, h = cols * cell, rows * cell
    buf = bytearray(b"\x11\x17\x25\xff" * (w * h))
    for i, t in enumerate(tex):
        ox, oy = (i % cols) * cell + 4, (i // cols) * cell + 12
        label(buf, w, h, str(i), (i % cols) * cell + 3, (i // cols) * cell + 2)
        if t is None:
            continue
        sx = min(1.0, (cell - 8) / max(t["w"], t["h"]))
        for v in range(t["h"]):
            for u in range(t["w"]):
                c = texel(page, t, u, v)
                if not c[3]:
                    continue
                x, y = ox + int(u * sx), oy + int(v * sx)
                if x < w and y < h:
                    k = (y * w + x) * 4
                    buf[k:k + 4] = bytes(c)
    OUT.mkdir(parents=True, exist_ok=True)
    write_png(OUT / "textures.png", w, h, buf)
    lines = ["# Sprites in HIRO.GGI", "",
             f"Generated by `tools/kula_ggi.py --textures`; {len(tex)} uploads in the last section, "
             f"{'walked exactly' if exact else 'NOT walked exactly'}. The sheet is `textures.png`.", "",
             "| # | bpp | abr | palette at | image at | size |", "| --- | --- | --- | --- | --- | --- |"]
    for i, t in enumerate(tex):
        if t is None:
            lines.append(f"| {i} | - | | | | |")
            continue
        lines.append(f"| {i} | {t['bpp']} | {t['abr']} | {t['clut'] or ''}"
                     f"{' (inline)' if t['palette'] else ''} | {t['x']},{t['y']} | {t['w']}x{t['h']} |")
    (OUT / "textures.md").write_text("\n".join(lines) + "\n")
    print(f"{len(tex)} sprites -> {OUT / 'textures.png'} and textures.md")


# Section 5, counted from 0, is the jump's arc: a count, three pads, then rows of i16 height, right and back.
ARC = 5
ARC_HEAD = 8
ROW = 6


def jump(g, skip):
    """The jump's count and rows. The game runs the count down by one a
    frame, and from one past `skip` straight to nothing where there is a
    skip, taking a row a frame while the count stands, so the jump reads the
    rows up to `count - 2 - skip` from the first, which must lie within the
    section, and the hop, which takes a row and the next, the one after
    those too. The rows are every full row the section holds and, where the
    hop's last row lies past them, that row from the bytes where it stands,
    as the game reads it."""
    blob, a, b = g.blob, g.bounds[ARC], g.bounds[ARC + 1]
    count, *pads = struct.unpack_from("<4h", blob, a)
    if count <= 0 or any(pads):
        sys.exit(f"the jump's section opens with {count} and {pads}, not a count and three pads")
    held = (b - a - ARC_HEAD) // ROW
    last = count - 1 - (skip or 0)
    if last > held:
        sys.exit(f"the jump's section holds {held} rows for a count of {count}")
    rows = [list(struct.unpack_from("<3h", blob, a + ARC_HEAD + ROW * i)) for i in range(max(held, last + 1))]
    return {"count": count, "rows": rows}


# The first table's entries for the things that move, by their type.
MOVING = {50: 20, 51: 21, 52: 22, 53: 23, 56: 24}
# The ball designs, one an entry from the first table's start.
BALLS = 14


def objects(g, placed=None):
    """Every object type's models at full detail, one per variant. `placed`
    keeps it to the types some level places."""
    t1, t2 = g.table_at
    out = {}
    for t, rows in enumerate(g.types):
        models = [g.models[t2 + v] for v in rows[0] if v != ABSENT]
        if models and (placed is None or t in placed):
            out[str(t)] = [as_dict(m) for m in models]
    for t, e in MOVING.items():
        if placed is None or t in placed:
            out[str(t)] = [as_dict(g.models[t1 + g.singles[e][0]])]
    balls = [as_dict(g.models[t1 + g.singles[e][0]]) for e in range(BALLS)]
    return {"block": BLOCK, "types": out, "balls": balls}


def as_dict(m):
    used = max(max(q) for q in m.polygons()) + 1
    out = {
        "box": list(m.bbox()),
        "frames": [[c for p in f[:used] for c in p] for f in m.frames],
        "polys": [list(q) for q in m.polygons()],
        "rgb": [[c for rgb in col["rgb"][:len(q)] for c in rgb]
                for q, col in zip(m.polygons(), m.colours)],
        "flags": [col["flags"] & (GOURAUD | BLEND) for col in m.colours],
    }
    if m.normals:
        out["normals"] = [c for p in m.normals[0][:used] for c in p]
    if m.flags == SORTED:
        out["sorted"] = True
    if any(col["flags"] & BLEND for col in m.colours):
        out["blend"] = m.blend & 3
        if out["blend"] not in DRAWN_BLENDS:
            sys.exit(f"the model at {m.at} blends its translucent polygons in mode {out['blend']}, "
                     "which takes them away from what is behind")
    return out


def write_objects(g, path, placed=None, motion=None, skins=None, shadows=None, arc=None, sparks=None):
    """A model, a shadow, the jump's arc, the effects' sheet, a motion entry
    or a skins reading to a line, so a rebuild diffs by line."""
    data = objects(g, placed)
    lines = ["{", f' "block": {data["block"]},', ' "types": {']
    types = list(data["types"].items())
    for i, (t, models) in enumerate(types):
        body = ",\n".join("   " + json.dumps(m, separators=(",", ":")) for m in models)
        lines.append(f'  "{t}": [\n{body}\n  ]' + ("," if i < len(types) - 1 else ""))
    lines += [" },", ' "balls": [']
    lines.append(",\n".join("  " + json.dumps(m, separators=(",", ":")) for m in data["balls"]))
    lines += [" ]" + ("," if shadows or arc or sparks or motion or skins else "")]
    if shadows:
        data["shadows"] = shadows
        lines.append(' "shadows": [')
        lines.append(",\n".join("  " + json.dumps(s, separators=(",", ":")) for s in shadows))
        lines.append(" ]" + ("," if arc or sparks or motion or skins else ""))
    if arc:
        data["jump"] = arc
        lines.append(' "jump": ' + json.dumps(arc, separators=(",", ":")) + ("," if sparks or motion or skins else ""))
    if sparks:
        data["sparks"] = sparks
        lines.append(' "sparks": ' + json.dumps(sparks, separators=(",", ":")) + ("," if motion or skins else ""))
    if motion:
        data["motion"] = motion
        head = {k: v for k, v in motion.items() if k not in ("types", "kinds")}
        lines.append(' "motion": {' + json.dumps(head, separators=(",", ":"))[1:-1] + ",")
        for group in ("types", "kinds"):
            entries = list(motion[group].items())
            lines.append(f'  "{group}": {{')
            for i, (k, v) in enumerate(entries):
                lines.append(f'   "{k}": ' + json.dumps(v, separators=(",", ":"))
                             + ("," if i < len(entries) - 1 else ""))
            lines.append("  }" + ("," if group == "types" else ""))
        lines.append(" }" + ("," if skins else ""))
    if skins:
        data["skins"] = skins
        entries = list(skins.items())
        lines.append(' "skins": {')
        for i, (k, v) in enumerate(entries):
            lines.append(f'  "{k}": ' + json.dumps(v, separators=(",", ":"))
                         + ("," if i < len(entries) - 1 else ""))
        lines.append(" }")
    lines += ["}", ""]
    Path(path).write_text("\n".join(lines))
    return data


def overlay(g, base, readings, sheet=None):
    """What a release's file changes from `base`, the committed objects parsed:
    under `types` the whole model list of every placed type whose models are
    not the base's, and under `jump` the arc where its count or rows are not,
    else `{}`. `readings` are the executable's `jump.skip`, `shadow.sprite`,
    `shadow.sprites` and `effect.sprites`, and `sheet` the committed effects'
    sheet as `read_png` gives it, read from its place when not given. The
    writer stops where the file is not the base's in what it does not ship: a
    type missing, a ball that is none of the base's, a shadow or an effects'
    sprite drawn otherwise, or another block size."""
    theirs = objects(g, {int(t) for t in base["types"]})
    if theirs["block"] != base["block"]:
        sys.exit(f"a block is {theirs['block']} units, not the base's {base['block']}")
    apart = set(theirs["types"]) ^ set(base["types"])
    if apart:
        sys.exit(f"the types with models are not the base's: {', '.join(sorted(apart, key=int))}")
    strange = [str(i) for i, b in enumerate(theirs["balls"]) if b not in base["balls"]]
    if strange:
        sys.exit(f"ball entries {', '.join(strange)} name no model of the base's {len(base['balls'])}")
    if shadows(g, readings["shadow.sprite"], readings["shadow.sprites"]) != base["shadows"]:
        sys.exit("the shadows are not the base's")
    count = readings["effect.sprites"]
    side, px = sparks(g, count)
    if (sheet or read_png(SPARKS)) != (side * count, side, px):
        sys.exit("the effects' sprites are not the committed sheet's")
    arc = jump(g, readings["jump.skip"])
    return {"types": {t: m for t, m in theirs["types"].items() if m != base["types"][t]},
            "jump": arc if arc != base["jump"] else {}}


def read(release=BASE, disc=None):
    return Ggi(open_release(release, disc).read_file(FILE))


def show_sections(g):
    print(f"header: {' '.join(str(w) for w in g.header[:6])} | "
          f"sections {' '.join(str(w) for w in g.header[6:13])} | tables at "
          f"{' '.join(str(w) for w in g.header[13:15])} | {' '.join(hex(w) for w in g.header[15:])}")
    for i, (a, b) in enumerate(zip(g.bounds, g.bounds[1:])):
        print(f"S{i}: {a:#8x} .. {b:#8x}  {b - a:7} bytes")
    print(f"tables at {g.table_at[0]:#x} and {g.table_at[1]:#x}; "
          f"{len(g.models)} distinct models, {sum(m.size for m in g.models.values())} bytes")


def show_tables(g):
    def cell(base, v):
        return "      -" if v == ABSENT else f"{v:7}"
    t1, t2 = g.table_at
    print("singles (offsets from the first table):")
    for i, e in enumerate(g.singles):
        print(f"  {i:2}: " + " ".join(cell(t1, v) for v in e))
    print("\ntypes (offsets from the second table; a row is a level of detail, a slot a variant):")
    for m, rows in enumerate(g.types):
        if all(v == ABSENT for r in rows for v in r):
            continue
        for r, row in enumerate(rows):
            if all(v == ABSENT for v in row):
                continue
            print(f"  type {m:2} lod {r}: " + " ".join(cell(t2, v) for v in row))
    print("\nmodels:")
    for labels, m in g.named():
        lo, hi = m.bbox()
        print(f"  {m.at:#7x} {m.size:5} B  centre {m.centre} radius {m.radius:3} blend {m.blend & 3} "
              f"flags {m.flags}  quads {len(m.quads):3}  vertices {len(m.points()):3}  "
              f"frames {len(m.frames):2}  normals {'yes' if m.normals else 'no '}  "
              f"box {lo}..{hi}  {'; '.join(labels)}")


def readings_of(release, files=RELEASE_FILES):
    """The readings the release's meshes are read with, as the build recorded
    them: off the release's own file where it is built, else off the base's."""
    path = files[release] if files[release].exists() else files[BASE]
    if not path.exists():
        sys.exit(f"no {path.name} to read the meshes of {RELEASES[release]['name']} with; build the base first")
    data = json.loads(path.read_text())
    if "objects" not in data:
        sys.exit(f"{path.name} carries no readings of its executable to read the meshes of "
                 f"{RELEASES[release]['name']} with; build it again")
    return data["objects"]["readings"]


def show_overlay(g, release):
    """Which types and whether the arc the release's file changes from the
    committed base, and the overlay's size in bytes as compact JSON, the arc
    read with the readings the build recorded for the release."""
    if not OBJECTS.exists():
        sys.exit(f"no {OBJECTS.name} to write {release} against; build the base first")
    out = overlay(g, json.loads(OBJECTS.read_text()), readings_of(release))
    print(json.dumps({"types": list(out["types"]), "jump": bool(out["jump"]),
                      "bytes": len(json.dumps(out, separators=(",", ":")))}))


CELL = 128
COLS = 12


def basis(yaw=35, pitch=28):
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    right = (cy, 0, -sy)
    up = (-sp * sy, cp, -sp * cy)
    toward = (cp * sy, sp, cp * cy)
    return right, up, toward


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


GLASS = 0.55


def raster(buf, w, h, pts, colour, cover=1.0):
    """Fill one triangle of screen points into an RGBA buffer, mixing it over
    what is there by `cover`."""
    (x0, y0), (x1, y1), (x2, y2) = pts
    ymin, ymax = max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1)
    area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if not area:
        return
    for y in range(ymin, ymax + 1):
        xs = []
        for (ax, ay), (bx, by) in (((x0, y0), (x1, y1)), ((x1, y1), (x2, y2)), ((x2, y2), (x0, y0))):
            if (ay <= y + 0.5) != (by <= y + 0.5):
                xs.append(ax + (y + 0.5 - ay) * (bx - ax) / (by - ay))
        if len(xs) < 2:
            continue
        for x in range(max(0, int(min(xs))), min(w - 1, int(max(xs))) + 1):
            i = (y * w + x) * 4
            if cover >= 1:
                buf[i:i + 4] = colour
            else:
                buf[i:i + 3] = bytes(int(buf[i + k] + (colour[k] - buf[i + k]) * cover)
                                     for k in range(3))


def draw(buf, w, h, model, ox, oy, scale):
    right, up, toward = basis()
    pts = model.frames[0] if model.frames else []
    if not pts:
        return
    tris = []
    for q, c in zip(model.polygons(), model.colours):
        corners = ((0, 1, 2), (1, 3, 2)) if len(q) == 4 else ((0, 1, 2),)
        for i, j, k in corners:
            tri = (pts[q[i]], pts[q[j]], pts[q[k]])
            if len({q[i], q[j], q[k]}) < 3:
                continue
            rgb = [c["rgb"][i], c["rgb"][j], c["rgb"][k]]
            mean = tuple(sum(x[n] for x in rgb) // 3 for n in range(3))
            depth = sum(dot(p, toward) for p in tri) / 3
            tris.append((depth, mean, tri, GLASS if c["flags"] & BLEND else 1.0))
    tris.sort(key=lambda t: t[0])
    for _, rgb, tri, cover in tris:
        screen = [(ox + dot(p, right) * scale, oy - dot(p, up) * scale) for p in tri]
        raster(buf, w, h, screen, bytes(rgb + (255,)), cover)


def label(buf, w, h, text, x, y):
    glyphs = {
        "0": "01110 10001 10011 10101 11001 10001 01110", "1": "00100 01100 00100 00100 00100 00100 01110",
        "2": "01110 10001 00001 00010 00100 01000 11111", "3": "11110 00001 00001 01110 00001 00001 11110",
        "4": "00010 00110 01010 10010 11111 00010 00010", "5": "11111 10000 11110 00001 00001 10001 01110",
        "6": "00110 01000 10000 11110 10001 10001 01110", "7": "11111 00001 00010 00100 01000 01000 01000",
        "8": "01110 10001 10001 01110 10001 10001 01110", "9": "01110 10001 10001 01111 00001 00010 01100",
        "t": "01000 01000 11100 01000 01000 01001 00110", "s": "01111 10000 10000 01110 00001 00001 11110",
        "/": "00001 00010 00010 00100 01000 01000 10000", " ": "00000 00000 00000 00000 00000 00000 00000",
    }
    for ch in text:
        rows = glyphs.get(ch, glyphs[" "]).split()
        for r, row in enumerate(rows):
            for c, bit in enumerate(row):
                if bit == "1" and 0 <= x + c < w and 0 <= y + r < h:
                    i = ((y + r) * w + x + c) * 4
                    buf[i:i + 4] = b"\xe8\xee\xfb\xff"
        x += 6


def sheet(g):
    named = g.named()
    rows = math.ceil(len(named) / COLS)
    w, h = COLS * CELL, rows * CELL
    buf = bytearray(b"\x11\x17\x25\xff" * (w * h))
    scale = CELL / (BLOCK * 1.1)
    lines = ["# Models in HIRO.GGI", "",
             "Generated by `tools/kula_ggi.py --sheet`; the sheet is `models.png`, one cell per "
             "distinct model, numbered left to right, and every cell is drawn at the same scale "
             "with the game's y up. A block is 512 units across. Names go in "
             "`public/annotations.json`, not here.", "",
             "| # | table | centre | radius | blend | flags | quads | vertices | frames | normals | box | bytes |",
             "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for i, (labels, m) in enumerate(named):
        ox = (i % COLS) * CELL + CELL // 2
        oy = (i // COLS) * CELL + CELL // 2 + 12
        draw(buf, w, h, m, ox, oy, scale)
        head = labels[0].replace("type ", "t").replace("single ", "s").replace(" lod ", "/")
        label(buf, w, h, f"{i} {head}", (i % COLS) * CELL + 3, (i // COLS) * CELL + 3)
        lo, hi = m.bbox()
        lines.append(f"| {i} | {'; '.join(labels)} | {m.centre} | {m.radius} | {m.blend & 3} | {m.flags} | "
                     f"{len(m.quads)} | {len(m.points())} | {len(m.frames)} | "
                     f"{'yes' if m.normals else 'no'} | {lo} .. {hi} | {m.size} |")
    OUT.mkdir(parents=True, exist_ok=True)
    write_png(OUT / "models.png", w, h, buf)
    (OUT / "models.md").write_text("\n".join(lines) + "\n")
    print(f"{len(named)} models -> {OUT / 'models.png'} and models.md")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", choices=list(RELEASES), default=BASE, help="the release whose disc is read")
    ap.add_argument("--disc", default=None, help="raw PS1 image; defaults to the release's own variable")
    ap.add_argument("--sections", action="store_true", help="the header and the seven sections")
    ap.add_argument("--tables", action="store_true", help="both model tables and every model")
    ap.add_argument("--sheet", action="store_true", help="draw every model to out/ggi/")
    ap.add_argument("--textures", action="store_true", help="draw every sprite to out/ggi/")
    ap.add_argument("--overlay", action="store_true",
                    help="the types and whether the arc the release's file changes from the committed base, as JSON")
    args = ap.parse_args()
    g = read(args.release, args.disc)
    if args.sections or not (args.tables or args.sheet or args.textures or args.overlay):
        show_sections(g)
    if args.tables:
        show_tables(g)
    if args.sheet:
        sheet(g)
    if args.textures:
        texture_sheet(g)
    if args.overlay:
        show_overlay(g, args.release)


if __name__ == "__main__":
    main()
