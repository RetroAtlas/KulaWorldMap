#!/usr/bin/env python3
"""Put a level's compressed stream, or several, into the packs on a disc image.

    from kula_place import place, place_all
    placed = place(image, "/HIRO/HIRO.PAK", 0, stream, out, title="Spiral")
    planned = place_all(image, [("/HIRO/HIRO.PAK", 0, stream, "Spiral"),
                                ("/HIRO/HIRO.PAK", 1, other, "Tower")], out,
                        looks={("/HIRO/HIRO.PAK", 1): "HELL"}, ending=2)

The game reads a pack by its directory record's size into a 32,768-byte
buffer and takes each record by the offset and size the pack's table gives,
so a stream goes in by one of three paths. In place, when it is no longer
than the record it replaces: it is written over the old bytes and the table's
size is set, and nothing else moves. By a rebuild, when the pack laid out
again fits the sectors it has, first with the other records as they are and
then with them recompressed at level 9 to win room, which also rewrites the
directory record's size. By a move, otherwise, into the zero sectors of
/3.00, the one room on the disc, with the directory record's extent and size
rewritten. Every sector written is built whole, EDC and ECC included, and the
result is read back through the same readers that read the disc.

Several streams go in together, each placed over the image as the earlier
ones left it, in the order given: two levels in one pack go in place where
each fits its own slot's bytes, and otherwise the later one rebuilds the pack
carrying the earlier one's new stream; a level placed in place keeps its
slot's name even when a later placement renames another slot; and a pack
moved once may be rebuilt in its new place or moved again. The sectors of
every placement are merged, a later one replacing an earlier at the same
address, so the set is one patch.

A level shows the look of the world its slot is in unless `looks` gives its
place another world, and `ending` says how many of the campaign's levels the
game ends after, 0 for its own end past the last of them. Either is written
over the executable by kula_looks and the release's `program` entry, once
every level is placed; what neither names stays as the image has it, and an
executable that shows all of it already is left alone. One that is neither the
release's own nor one a patch has written is left alone too, with a warning
where a look or an end was asked for.

The image is known by its structure, not by a hash: a raw image of 2352-byte
sectors with the volume descriptor at sector 16, the system identifier the
console looks for, a SYSTEM.CNF whose boot line names one of the three
releases' executables, that release's sector count and the 21 packs by path.
What is missing is a warning, so a synthetic image drives the tests.
"""
import json
import shutil
import struct
import sys
import zlib
from pathlib import Path
from typing import NamedTuple

sys.path.insert(0, str(Path(__file__).resolve().parent))
from disc import Disc, record, set_record
from kula_disc import RELEASE_FILES, RELEASES, THEMES, release_of
from kula_kwl import FORMAT, VERSION, canonical
from kula_looks import OWN, TABLE, Looks, looks_of, own_look, place_after, place_of, with_looks
from kula_pak import Pak, pack
from kula_sector import (
    DATA_SUBMODE,
    EOF_SUBMODE,
    SECTOR_RAW,
    USER,
    USER_OFF,
    check,
    crc,
    raw_sector,
    rewrite,
    sector,
    sectors_of,
)

IN_PLACE, REBUILD, RELOCATE = "in place", "rebuild", "relocate"
BUFFER = 32768         # the game reads a pack into this much memory
LARGEST = BUFFER - 1   # it reads (size >> 11) + 1 sectors, which fills the buffer at this size
RECOMPRESS = 9
ROOM = "/3.00"         # the file whose sectors are all zero, where a pack can move to
PVD = 16
SYSTEM_ID = b"PLAYSTATION"
PACKS = ([f"/{t}/{t}.PAK" for t in THEMES] + [f"/{t}/{t}FI.PAK" for t in THEMES]
         + ["/HIRO/COPYCAT.PAK"])
CHANGED = "the image's program is not the disc's, so each level wears its slot's artwork and the game goes on after the last"
CUE = 'FILE "{}" BINARY\n  TRACK 01 MODE2/2352\n    INDEX 01 00:00:00\n'


def cue(name):
    """The cue sheet naming the image, one Mode 2 track, a quote in the name escaped."""
    return CUE.format(name.replace('"', '\\"'))


class Fit(NamedTuple):
    """The path a stream takes into a pack, every slot's record and name as the
    pack will carry them, the pack's size afterwards, the bytes to spare on
    that path, and whether the other records were recompressed to make room."""
    path: str
    streams: list
    names: list
    size: int
    room: int
    recompressed: bool


class Placed(NamedTuple):
    """A fit, where the pack lies afterwards, the sectors to write as (lba, raw
    sector) in address order, and what says the image is not an image of the disc."""
    fit: Fit
    lba: int
    writes: list
    warnings: list


class Planned(NamedTuple):
    """Several placements: each item's Placed in the order given, the sectors
    to write merged in address order, a later one replacing an earlier at the
    same address, what says the image is not an image of the disc, the looks
    its program shows afterwards, None where the program is not one a patch
    can change, and the path and the bytes of that program where the patch
    writes it, else None."""
    placed: list
    writes: list
    warnings: list
    looks: object
    program: object


def pack_name(title, old):
    """The name a slot takes from a level's title: upper-case ASCII no longer
    than the name it replaces, or that name where the title gives nothing."""
    text = "".join(c for c in title.upper() if " " <= c <= "~")[:len(old)].strip()
    return text or old


def _recompressed(names, streams, slot):
    """The other records at level 9, each from its level."""
    out = []
    for i, s in enumerate(streams):
        if i == slot:
            out.append(s)
            continue
        try:
            level = zlib.decompress(s)
        except zlib.error as e:
            raise ValueError(f"the record of {names[i]} is not one the game inflates: {e}") from None
        out.append(zlib.compress(level, RECOMPRESS))
    return out


def fit(pak, capacity, slot, stream, title=None):
    """How the stream goes into the slot of a pack with so many bytes of sectors."""
    if not 0 <= slot < len(pak):
        raise ValueError(f"the pack has {len(pak)} slots, so #{slot} is not one of them")
    names, streams = pak.names(), pak.streams()
    old = len(streams[slot])
    streams[slot] = stream
    if len(stream) <= old:
        return Fit(IN_PLACE, streams, names, pak.size, old - len(stream), False)
    if title is not None:
        names[slot] = pack_name(title, names[slot])
    limit = min(capacity, LARGEST)
    size = len(pack(names, streams))
    if size <= limit:
        return Fit(REBUILD, streams, names, size, limit - size, False)
    again = _recompressed(names, streams, slot)
    size9 = len(pack(names, again))
    if size9 <= limit:
        return Fit(REBUILD, again, names, size9, limit - size9, True)
    for streams_, size_, recompressed in ((streams, size, False), (again, size9, True)):
        if size_ <= LARGEST:
            return Fit(RELOCATE, streams_, names, size_, LARGEST - size_, recompressed)
    raise ValueError(f"a pack of {size9} bytes is more than the game reads")


def identify(disc):
    """What says the image is not an image of one of the three discs, each a warning rather than a refusal."""
    out = []
    entry = RELEASES.get(release_of(disc))
    disc.f.seek(0, 2)
    size = disc.f.tell()
    if size % SECTOR_RAW:
        out.append(f"the image is {size:,} bytes, which is not whole sectors of {SECTOR_RAW}")
    elif entry and size != entry["sectors"] * SECTOR_RAW:
        out.append(f"the image has {size // SECTOR_RAW:,} sectors, not the {entry['sectors']:,} of the {entry['name']} disc")
    pvd = disc.sector(PVD)
    system = pvd[8:40].rstrip()
    if system != SYSTEM_ID:
        out.append(f"the system identifier is {system.decode('ascii', 'replace')!r}, not {SYSTEM_ID.decode()}")
    if entry is None:
        out.append("SYSTEM.CNF names none of the three releases' executables")
    missing = [p for p in PACKS if p not in disc.files]
    if missing:
        out.append(f"{len(missing)} of the {len(PACKS)} packs are missing")
    return out


def _sectors(disc, lba, user, size):
    """The sectors of a file's run that differ once it holds the user data given,
    each built whole: data within the file, end of file on its last sector."""
    last = len(sectors_of(lba, size)) - 1
    out = []
    for i in range(len(user) // USER):
        raw = sector(lba + i, user[i * USER:(i + 1) * USER], EOF_SUBMODE if i == last else DATA_SUBMODE)
        if raw != disc.raw(lba + i):
            out.append((lba + i, raw))
    return out


def _directory(disc, key, extent, size):
    """The directory sector with the file's record naming a new extent and size,
    its own subheader kept."""
    at, pos = disc.records[key]
    raw = disc.raw(at)
    user = bytearray(raw[USER_OFF:USER_OFF + USER])
    set_record(user, pos, extent, size)
    new = rewrite(raw, user)
    return [] if new == raw else [(at, new)]


def _room(disc, size):
    """Where a pack of this size can move to: the first run of zero sectors in
    /3.00 that holds it with a clear sector after it, since the game reads one
    sector past a pack, and one before it where the run is not the head."""
    if ROOM not in disc.files:
        raise ValueError(f"the image has no {ROOM} to move the pack into")
    lba, room = disc.files[ROOM]
    need = len(sectors_of(lba, size)) + 1
    sectors = len(sectors_of(lba, room))
    if need > sectors:
        raise ValueError(f"{ROOM} has {sectors} sectors and the pack needs {need}")
    run = 0
    for i in range(sectors):
        run = 0 if any(disc.sector(lba + i)) else run + 1
        start = lba + i + 1 - need
        if (run == need and start == lba) or run == need + 1:
            return start
    raise ValueError(f"{ROOM} has no run of {need} zero sectors left for the pack")


def _plan(disc, pack_path, slot, stream, title):
    """The fit, where the pack lies afterwards and the sectors to write, read off the image."""
    key = pack_path.upper()
    if key not in disc.files:
        raise ValueError(f"no such pack on the disc: {pack_path}")
    try:
        zlib.decompress(stream)
    except zlib.error as e:
        raise ValueError(f"the stream is not one the game inflates: {e}") from None
    lba, size = disc.files[key]
    capacity = len(sectors_of(lba, size)) * USER
    pak = Pak(disc.read_file(key), key)
    f = fit(pak, capacity, slot, stream, title)
    if f.path == IN_PLACE:
        user = bytearray(disc.read(lba, capacity))
        at = pak.entries[slot]["offset"]
        user[at:at + len(stream)] = stream
        struct.pack_into("<I", user, 4 + slot * 8 + 4, len(stream))
        writes, where = _sectors(disc, lba, user, size), lba
    elif f.path == REBUILD:
        user = pack(f.names, f.streams).ljust(len(sectors_of(lba, f.size)) * USER, b"\0")
        writes, where = _sectors(disc, lba, user, f.size), lba
        if f.size != size:
            writes += _directory(disc, key, lba, f.size)
    else:
        blob = pack(f.names, f.streams)
        where = _room(disc, len(blob))
        user = blob.ljust(len(sectors_of(where, len(blob))) * USER, b"\0")
        writes = _sectors(disc, where, user, len(blob)) + _directory(disc, key, where, f.size)
    writes.sort()
    return f, where, writes


def plan(disc, pack_path, slot, stream, title=None):
    """The sectors that put the stream into the slot, read off the image."""
    return Placed(*_plan(disc, pack_path, slot, stream, title), identify(disc))


class Patched(Disc):
    """The image as it reads with the sectors written, before they are."""

    def __init__(self, path, writes):
        self.writes = dict(writes)
        super().__init__(path)

    def raw(self, lba):
        return self.writes.get(lba) or super().raw(lba)


def _shown(disc, looks, ending, entry):
    """The looks the image's program shows once the levels wear theirs and the
    game ends where it is to, or None where the program is not one a patch can
    change, and its path and its bytes where that changes it, else None."""
    release = release_of(disc)
    if entry is None and release:
        entry = json.loads(RELEASE_FILES[release].read_text())["program"]
    path = RELEASES[release]["exe"] if release else None
    exe = disc.read_file(path) if path in disc.files else b""
    held = looks_of(exe, entry) if entry else None
    if held is None:
        return None, None
    worlds = bytearray(held.worlds)
    for place, world in looks.items():
        worlds[place] = world
    shown = Looks(bytes(worlds), held.ending if ending is None else place_after(ending) if ending else None)
    return shown, None if shown == held else (path, with_looks(exe, entry, shown))


def _rewritten(disc, key, blob):
    """The sectors of a file that differ once it holds the bytes given, as many
    as it held, each under its own subheader."""
    lba, _ = disc.files[key]
    out = []
    for i in range(0, len(blob), USER):
        raw = disc.raw(lba + i // USER)
        user = blob[i:i + USER].ljust(USER, b"\0")
        if user != raw[USER_OFF:USER_OFF + USER]:
            out.append((lba + i // USER, rewrite(raw, user)))
    return out


def plan_all(disc, items, looks=None, ending=None, program=None):
    """The sectors that put each stream into its slot, the items (pack path,
    slot, stream, title) each planned over the image as the earlier ones left
    it, in the order given. `looks` gives the world an item's (pack path, slot)
    is to wear, the slot's own where it gives none; `ending` is how many of the
    campaign's levels the game ends after, 0 for its own end and None for the
    end the image has; and `program` is the entry both are set by, the release
    file's where none is given."""
    named = set()
    for pack_path, slot, _, _ in items:
        if (pack_path.upper(), slot) in named:
            raise ValueError(f"two levels name {pack_path}#{slot}, which holds one")
        named.add((pack_path.upper(), slot))
    warnings = identify(disc)
    placed, merged = [], {}
    for pack_path, slot, stream, title in items:
        if not merged:
            f, where, writes = _plan(disc, pack_path, slot, stream, title)
        else:
            with Patched(disc.f.name, merged) as view:
                f, where, writes = _plan(view, pack_path, slot, stream, title)
        placed.append(Placed(f, where, writes, warnings))
        merged.update(writes)
    worn = {place_of(pack_path, slot): THEMES.index((looks or {}).get((pack_path, slot), own_look(pack_path, slot)))
            for pack_path, slot, _, _ in items if own_look(pack_path, slot)}
    shown, written_over = _shown(disc, worn, ending, program)
    if shown is None and (ending or any(OWN.worlds[place] != world for place, world in worn.items())):
        warnings = [*warnings, CHANGED]
    if written_over:
        merged.update(_rewritten(disc, *written_over))
    return Planned(placed, sorted(merged.items()), warnings, shown, written_over)


def verify(disc, pack_path, slot, stream, placed):
    """Read the pack back through the readers and hold it to the plan: the slot
    inflates to the level, every record and name is as planned, the directory
    places the pack where the plan put it, and every sector written checks."""
    key = pack_path.upper()
    if disc.files.get(key) != (placed.lba, placed.fit.size):
        raise ValueError(f"the directory puts {pack_path} at {disc.files.get(key)}, not {(placed.lba, placed.fit.size)}")
    pak = Pak(disc.read_file(key), key)
    if zlib.decompress(pak.entries[slot]["blob"]) != zlib.decompress(stream):
        raise ValueError(f"{pack_path}#{slot} does not inflate to the level")
    if pak.streams() != placed.fit.streams or pak.names() != placed.fit.names:
        raise ValueError(f"{pack_path} does not read back as planned")
    for lba, raw in placed.writes:
        if not check(raw):
            raise ValueError(f"sector {lba} does not check")


def verify_all(disc, items, planned):
    """Read every pack touched back through the readers and hold it to the
    plan: the directory places it where the last placement into it put it and
    it reads back as that placement's records and names, every item's slot
    inflates to its level, the program is the one planned where the plan writes
    it, and every merged sector checks."""
    last = {pack_path.upper(): i for i, (pack_path, *_) in enumerate(items)}
    for i, ((pack_path, slot, stream, _), placed) in enumerate(zip(items, planned.placed)):
        if last[pack_path.upper()] == i:
            verify(disc, pack_path, slot, stream, placed)
        elif zlib.decompress(Pak(disc.read_file(pack_path)).entries[slot]["blob"]) != zlib.decompress(stream):
            raise ValueError(f"{pack_path}#{slot} does not inflate to the level")
    if planned.program and disc.read_file(planned.program[0]) != planned.program[1]:
        raise ValueError(f"{planned.program[0]} does not read back as planned")
    for lba, raw in planned.writes:
        if not check(raw):
            raise ValueError(f"sector {lba} does not check")


def write_sectors(path, writes):
    with open(path, "r+b") as f:
        for lba, raw in writes:
            f.seek(lba * SECTOR_RAW)
            f.write(raw)


def write_image(src, out, writes):
    """A copy of the image with the sectors written, and a cue sheet beside it."""
    out = Path(out)
    shutil.copyfile(src, out)
    write_sectors(out, writes)
    out.with_suffix(".cue").write_text(cue(out.name))


def kept(out, writes, check):
    """Read the copy back, holding it to check(disc) and to every sector written, and remove it with its cue sheet where it fails."""
    out = Path(out)
    try:
        with Disc(out) as disc:
            check(disc)
            for lba, raw in writes:
                if raw_sector(disc.f, lba) != raw:
                    raise ValueError(f"sector {lba} of {out} is not what was written")
    except Exception as e:
        for path in (out, out.with_suffix(".cue")):
            path.unlink(missing_ok=True)
        if isinstance(e, ValueError):
            raise ValueError(f"{out} does not read back as planned, so it and its cue sheet were removed: {e}") from None
        raise


def proven(out, pack_path, slot, stream, placed):
    """Read the copy back and hold it to the plan, removing it and its cue sheet where it fails."""
    kept(out, placed.writes, lambda disc: verify(disc, pack_path, slot, stream, placed))


def written(src, out, writes, check):
    """A copy of the image with the sectors written and a cue sheet beside it, kept only where it reads back."""
    write_image(src, out, writes)
    kept(out, writes, check)


def place(image, pack_path, slot, stream, out, title=None):
    """Copy the image to out with the stream placed, prove the copy, and say what was done."""
    with Disc(image) as disc:
        placed = plan(disc, pack_path, slot, stream, title)
    written(image, out, placed.writes, lambda disc: verify(disc, pack_path, slot, stream, placed))
    return placed


def place_all(image, items, out, **shown):
    """Copy the image to out with every stream placed and the looks and the end `plan_all` takes set, prove the copy,
    and say what was done."""
    with Disc(image) as disc:
        planned = plan_all(disc, items, **shown)
    written(image, out, planned.writes, lambda disc: verify_all(disc, items, planned))
    return planned


# --- an image built as the disc is, for the tests and the fixture --------------

ROOT_AT = 22
CNF_AT = 23
WORLD_AT = 24
PACK_AT = 25
FINALS_AT = 26
ROOM_AT = 27
ROOM_SECTORS = 12
POSTGAP = 4
SYNTHETIC_SECTORS = ROOM_AT + ROOM_SECTORS + POSTGAP
SYNTHETIC_PACK = "/HIRO/HIRO.PAK"
SYNTHETIC_FINALS = "/HIRO/HIROFI.PAK"
EXE_AT = ROOM_AT + ROOM_SECTORS
EXE_SECTORS = 2
PICKUPS = (37, 36, 31, 32, 33, 34, 35, 38)
SIDES = (10, 12, 1, 2, 8)


def synthetic(n, title="Spiral"):
    """A project of n blocks scattered through the lattice, the first carrying
    the start, with pickups and paint cycling over the faces, so that its
    stream grows with n."""
    blocks = []
    for i in range(n):
        cell = [1 + (i * 7) % 32, 1 + (i * 5) % 31, 1 + (i * 3) % 29]
        faces = {"0": {"type": 30, "facing": 1}} if i == 0 else {"0": {"type": PICKUPS[i % len(PICKUPS)]}}
        if faces["0"]["type"] in (36, 37):
            faces["0"]["variant"] = i % 3
        if i % 2:
            faces["1"] = {"type": SIDES[i % len(SIDES)]}
        blocks.append({"cell": cell, "kind": 0 if i == 0 else i % 3, "faces": faces})
    return {"format": FORMAT, "version": VERSION, "title": title, "author": "", "notes": "",
            "world": THEMES[0], "time": 99, "hidden": False, "invisibleFromAfar": False,
            "circuits": {}, "blocks": blocks}


def stream_of(project, level=6):
    return zlib.compress(canonical(project), level)


def synthetic_packs():
    """The two packs of the synthetic image, as (path, sector, bytes)."""
    world = pack(["LEVEL 1", "LEVEL 2", "LEVEL 3"],
                 [stream_of(synthetic(n, f"LEVEL {n}"), 1) for n in (1, 2, 3)])
    finals = pack(["FINAL 1", "FINAL 2"], [stream_of(synthetic(n, f"FINAL {n}")) for n in (4, 5)])
    return [(SYNTHETIC_PACK, PACK_AT, world), (SYNTHETIC_FINALS, FINALS_AT, finals)]


def synthetic_program():
    """An executable of two sectors for the synthetic image, and the `program` entry that sets its looks: a table that
    lies across both sectors and two stretches of code, one in each."""
    exe = bytes((7 * i + (i >> 8)) & 0xFF for i in range(EXE_SECTORS * USER))
    table = USER - TABLE // 2
    code = [{"at": 64, "words": [0x3C048007, 0x8C84FB1C]}, {"at": USER + 1024, "words": [0x03E00008, 0, 0xFFFFFFFF]}]
    under = [exe[table:table + TABLE], *(exe[c["at"]:c["at"] + 4 * len(c["words"])] for c in code)]
    return exe, {"table": table, "was": crc(b"".join(under)), "code": code}


def synthetic_image(exe=b""):
    """A few sectors with the disc's structure, every one built whole: the volume
    descriptor, the root and one world's directory, SYSTEM.CNF, two one-sector
    packs of small levels, the world pack's streams at level 1 so that recompression
    wins room, a /3.00 of zero sectors, the executable SYSTEM.CNF boots where one is
    given and a postgap."""
    packs_ = synthetic_packs()
    boots = [record(f"{RELEASES['us']['boot']};1", EXE_AT, len(exe))] if exe else []
    sectors = SYNTHETIC_SECTORS + len(sectors_of(EXE_AT, len(exe)))
    cnf = f"BOOT = cdrom:{RELEASES['us']['boot']};1\r\nTCB = 4\r\nEVENT = 16\r\nSTACK = 0X801FFF00\r\n".encode()
    pvd = bytearray(USER)
    pvd[0] = 1
    pvd[1:6] = b"CD001"
    pvd[6] = 1
    pvd[8:40] = SYSTEM_ID.ljust(32)
    pvd[40:72] = b" " * 32
    pvd[80:88] = struct.pack("<I", sectors) + struct.pack(">I", sectors)
    pvd[120:128] = struct.pack("<H", 1) + struct.pack(">H", 1) + struct.pack("<H", 1) + struct.pack(">H", 1)
    pvd[128:132] = struct.pack("<H", USER) + struct.pack(">H", USER)
    pvd[156:190] = record(b"\0", ROOT_AT, USER, 2)
    terminator = bytearray(USER)
    terminator[0] = 255
    terminator[1:6] = b"CD001"
    terminator[6] = 1
    root = (record(b"\0", ROOT_AT, USER, 2) + record(b"\1", ROOT_AT, USER, 2)
            + record("3.00;1", ROOM_AT, ROOM_SECTORS * USER) + record("HIRO", WORLD_AT, USER, 2)
            + b"".join(boots) + record("SYSTEM.CNF;1", CNF_AT, len(cnf)))
    world = record(b"\0", WORLD_AT, USER, 2) + record(b"\1", ROOT_AT, USER, 2)
    for path, at, blob in packs_:
        world += record(path.rsplit("/", 1)[1] + ";1", at, len(blob))
    users = {PVD: (pvd, 0x09), PVD + 1: (terminator, EOF_SUBMODE), ROOT_AT: (root, EOF_SUBMODE),
             CNF_AT: (cnf, EOF_SUBMODE), WORLD_AT: (world, EOF_SUBMODE)}
    for _, at, blob in packs_:
        users[at] = (blob, EOF_SUBMODE)
    for i in range(ROOM_SECTORS):
        users[ROOM_AT + i] = (b"", DATA_SUBMODE)
    for at in range(0, len(exe), USER):
        users[EXE_AT + at // USER] = (exe[at:at + USER], DATA_SUBMODE if at + USER < len(exe) else EOF_SUBMODE)
    return b"".join(sector(lba, bytes(users.get(lba, (b"", 0))[0]).ljust(USER, b"\0"),
                           users.get(lba, (b"", 0))[1])
                    for lba in range(sectors))
