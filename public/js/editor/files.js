// Files into the page: a level, or a bundle's levels, read out of whatever
// was picked or pasted, by what it holds and never by its name.
import {
  COPYCAT_PACK,
  FORMAT,
  GRID_BYTES,
  HEAD,
  RECORD,
  WORLDS,
  collapse,
  levelKey,
  readKwl,
  writeKwl,
} from "../format/kwl.js";
import { UNTITLED, readProject } from "../format/project.js";
import { BUNDLE_FORMAT, readBundle } from "../format/bundle.js";
import { overCaps, recordOverflow } from "../format/checks.js";
import { readPak } from "../format/pak.js";
import { openDisc } from "../format/iso.js";
import { PACKS, PPF_MAGIC, identify, programOn } from "../format/patch.js";
import { lookAt } from "../format/looks.js";
import {
  PPF,
  appliedImage,
  changedSlots,
  patchKind,
  ppfCheck,
  ppfPatch,
  vcdiffPatch,
  vcdiffStretches,
} from "../format/patchread.js";
import { SECTOR_RAW, USER_OFF } from "../format/sectors.js";
import { isOrbit, readOrbit, readOrbitLink } from "../format/orbit.js";
import { LETTER, decodeSegment } from "../format/share.js";
import { inflate as unpack } from "../format/inflate.js";
import { skinsTable } from "../viewer/data.js";
import { carriesLevel, parseHash } from "../viewer/permalink.js";
import { releaseOf, releases } from "../viewer/release.js";
import { pickFromDisc, pickFromPack, pickFromPatch, slotTitle, slotWorld } from "./importdialog.js";

const NOT_MAP = "That file is not one of the map's level files.";
const NOT_LEVEL = "That file is neither one of the map's level files nor a level file of the game.";
const TOO_LARGE = "That file is too large for a level file and is not a disc image.";
const CUE_SHEET = "That file is a cue sheet; open the disc image it names, the .bin beside it.";
export const RAW_ONLY =
  "is a disc image of 2048-byte sectors; the map reads the raw image of 2352-byte sectors, the .bin a .cue names";
const NO_WORLD = "That file names a world that is not on the disc.";
const NO_LEVELS = "That bundle holds no level the map can open";
const NO_PACKS = "That disc image holds no packs of levels.";
const NOT_PACKED = "That slot does not hold a level the game could unpack.";
const NOT_A_LEVEL = "That slot does not hold a level.";
const NEWER =
  "Opening a level from a pack needs a newer browser, one that can unpack the game's files.";
const PATCH_LARGE = "That file is far larger than any patch the map makes.";
const MADE_FOR = "The patch was made for this image.";
const UNCHECKED = "The patch carries no check of the image it was made for.";
const otherImage = (name) => `${name} is not the image the patch was made for.`;
const notApplied = (name, why) => `The patch does not apply to ${name}: ${why}.`;
const overCapped = (over) => `That link cannot be read as a level: ${over}.`;
const SHARED = "Shared level";
const MARK = "CD001";
const PVD_AT = 16 * SECTOR_RAW + USER_OFF;
const ISO_SECTOR = 2048;
const ISO_PVD_AT = 16 * ISO_SECTOR;
export const FILE_MOST = 16 << 20;
const CUE_MOST = 1 << 16;

const stem = (name) => name.replace(/\.[^.]*$/, "");

function parsed(bytes) {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return undefined;
  }
}

/** The pack the bytes hold, or null where the reader finds them no pack. */
function asPak(bytes) {
  try {
    return readPak(bytes);
  } catch {
    return null;
  }
}

const sizeOf = (source) => (source instanceof Blob ? source.size : source.length);
const bytesOf = async (source) =>
  source instanceof Blob ? new Uint8Array(await source.arrayBuffer()) : source;
const headOf = async (source, n) =>
  source instanceof Blob
    ? new Uint8Array(await source.slice(0, n).arrayBuffer())
    : source.subarray(0, n);

/** Whether the volume descriptor's mark stands one byte into the sector that begins at `at`. */
async function marked(source, sector, at) {
  if (sizeOf(source) % sector || sizeOf(source) < at + MARK.length + 1) return false;
  const head =
    source instanceof Blob
      ? new Uint8Array(await source.slice(at + 1, at + 1 + MARK.length).arrayBuffer())
      : source.subarray(at + 1, at + 1 + MARK.length);
  return String.fromCharCode(...head) === MARK;
}

/** Whether the file is a disc image: whole sectors, with the volume descriptor's mark at sector
    16. */
const isDisc = (source) => marked(source, SECTOR_RAW, PVD_AT);

/** Whether the file is a disc image of 2048-byte sectors, the form the map does not read. */
export const isIso = (source) => marked(source, ISO_SECTOR, ISO_PVD_AT);

/** Whether the bytes are a cue sheet: a FILE line and a TRACK line among a little text. */
function isCue(bytes) {
  if (bytes.length > CUE_MOST) return false;
  const text = new TextDecoder().decode(bytes);
  return (
    /^\s*FILE\s.*\s(BINARY|WAVE|MP3|AIFF|MOTOROLA)\s*$/m.test(text) &&
    /^\s*TRACK\s+\d+\s/m.test(text)
  );
}

async function inflate(bytes) {
  if (typeof DecompressionStream !== "function") throw new Error(NEWER);
  try {
    return await unpack(bytes);
  } catch {
    throw new Error(NOT_PACKED);
  }
}

const isLevel = (bytes) => {
  const body = bytes.length - GRID_BYTES - HEAD;
  return body >= 0 && body % RECORD === 0;
};

const RLV_MARK = "RALV";
const RLV_LENGTH_AT = 8;
const RLV_NAME_AT = 12;
const RLV_HEADER = 60;

/** The name and the level a file of the PC recompilation's editor holds, or null where the bytes
    are not one: its mark, and a length that counts every byte past its header. */
function rlvParts(bytes) {
  if (bytes.length < RLV_HEADER) return null;
  if (String.fromCharCode(...bytes.subarray(0, RLV_MARK.length)) !== RLV_MARK) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(RLV_LENGTH_AT, true) !== bytes.length - RLV_HEADER) return null;
  const field = bytes.subarray(RLV_NAME_AT, RLV_HEADER);
  const end = field.indexOf(0);
  return {
    name: new TextDecoder().decode(end < 0 ? field : field.subarray(0, end)).trim(),
    level: bytes.subarray(RLV_HEADER),
  };
}

/** A level the game would load, read in the world given, or a thrown sentence. */
function readGame(bytes, world, refusal) {
  if (!isLevel(bytes)) throw new Error(refusal);
  return readKwl(bytes, world);
}

async function readFromPak(pak, name, world) {
  const slot = await pickFromPack(pak.names, world);
  if (slot === null) return null;
  const read = readGame(await inflate(pak.streams[slot]), world, NOT_A_LEVEL);
  read.project.title = pak.names[slot] || stem(name);
  return read;
}

/** The world a slot of the image opens in: the one whose look its program shows there, else the one
    the map lists the slot under, else the world given. */
async function worldsOn(disc, release, world) {
  const looks = (await programOn(disc, releaseOf(release)))?.looks;
  return (pack, slot) =>
    (looks && lookAt(pack, slot, looks)) ?? slotWorld(pack, slot, release) ?? world;
}

async function readFromDisc(blob, world) {
  let disc;
  try {
    disc = await openDisc(blob);
  } catch (e) {
    throw new Error(`That file does not read as a disc image: ${e.message}.`);
  }
  const { release } = await identify(disc, releases());
  const others = [...disc.files.keys()].filter((p) => p.endsWith(".PAK") && !PACKS.includes(p));
  const worldOf = await worldsOn(disc, release, world);
  const packs = [];
  for (const path of [...PACKS.filter((p) => disc.files.has(p)), ...others.sort()]) {
    try {
      const { names, streams } = readPak(await disc.readFile(path));
      packs.push({ path, names, streams, worlds: names.map((_, slot) => worldOf(path, slot)) });
    } catch {
      continue;
    }
  }
  if (!packs.length) throw new Error(NO_PACKS);
  const choice = await pickFromDisc(packs, world, release);
  if (!choice) return null;
  const pack = packs.find((p) => p.path === choice.path);
  const read = readGame(
    await inflate(pack.streams[choice.slot]),
    pack.worlds[choice.slot],
    NOT_A_LEVEL,
  );
  read.project.title = slotTitle(pack.path, choice.slot, pack.names[choice.slot], release);
  return read;
}

/** The image's disc, told by its boot line as the disc box tells it, or a thrown sentence where the
    file is no image. */
async function releaseOfImage(image) {
  if (await isIso(image)) throw new Error(`${image.name} ${RAW_ONLY}.`);
  let disc;
  try {
    disc = await openDisc(image);
  } catch (e) {
    throw new Error(`${image.name} does not read as a disc image: ${e.message}.`);
  }
  return (await identify(disc, releases())).release;
}

// A patch carries only the stretches that differ, so its levels come back
// whole only over the image it was made for: the box asks for one unless the
// disc box holds one read, and over it the patch is applied and every slot
// whose level changed is listed, then read in the world the patched game shows
// it in, titled as the patched pack names the slot and targeted back at it.
async function readFromPatch(bytes, kind, name, world, held) {
  let patch;
  try {
    patch = kind === PPF ? ppfPatch(bytes) : vcdiffPatch(bytes);
  } catch (e) {
    throw new Error(`That patch cannot be read: ${e.message}.`);
  }
  const read = async (image) => {
    const release = held && image === held.file ? held.release : await releaseOfImage(image);
    let check = null;
    if (kind === PPF) {
      const made = await ppfCheck(image, patch);
      if (made === false) throw new Error(otherImage(image.name));
      check = made === null ? UNCHECKED : MADE_FOR;
    }
    let slots;
    let worldOf;
    try {
      const stretches = kind === PPF ? patch.stretches : await vcdiffStretches(image, patch);
      const patched = appliedImage(image, stretches);
      slots = await changedSlots(image, patched, inflate);
      worldOf = await worldsOn(await openDisc(patched), release, world);
    } catch (e) {
      throw new Error(notApplied(image.name, e.message));
    }
    const levels = slots.map((slot) => ({
      ...slot,
      title: slotTitle(slot.pack, slot.index, slot.name, release),
      world: worldOf(slot.pack, slot.index),
    }));
    return { check, levels };
  };
  const description = kind === PPF ? patch.description : "";
  const levels = await pickFromPatch({ name, description, held }, read);
  if (!levels) return null;
  const reads = [];
  for (const level of levels) {
    const one = readGame(await inflate(level.stream), level.world, NOT_A_LEVEL);
    one.project.title = level.name || level.title;
    one.project.into = levelKey(level.pack, level.index);
    if (level.pack === COPYCAT_PACK) one.project.simon = true;
    reads.push(writable(one));
  }
  return reads;
}

/** Why the writer would refuse the read, more records than a link word can name in the checks'
    words, before the writer names a block, or the writer's own reason; null where it is a level. */
function unwritable(read) {
  const crowded = recordOverflow(read.project);
  if (crowded) return crowded;
  try {
    writeKwl(read.project);
  } catch (e) {
    return e.message;
  }
  return null;
}

/** The read, once the writer has agreed it is a level, or a thrown sentence. */
function writable(read) {
  const why = unwritable(read);
  if (why) throw new Error(`That file cannot be read as a level: ${why}.`);
  return read;
}

/** Why a bundle's level is left out, named by its place and its title, or null where it passes the
    gates a file's level passes. */
function leftOut(read) {
  const where = `level ${read.at} (${read.project.title || UNTITLED})`;
  if (!WORLDS.includes(read.project.world)) return `${where} names a world that is not on the disc`;
  const why = unwritable(read);
  return why ? `${where} cannot be read as a level: ${why}` : null;
}

/** The refusal of a bundle none of whose levels passes: the first reason, with a count of the
    rest. */
function noneOpen(left) {
  if (!left.length) return `${NO_LEVELS}.`;
  const more = left.length - 1;
  const rest = more ? `, and ${more} more ${more === 1 ? "is" : "are"} left out` : "";
  return `${NO_LEVELS}: ${left[0]}${rest}.`;
}

/** The reads of a bundle's levels that pass, in the file's order, with the bundle's title, author
    and notes on the list as `bundle` and its report, the levels left out in it; a thrown sentence
    where none passes. */
function readFromBundle(json) {
  const { bundle, report, repairs, levels } = readBundle(json);
  const reads = [];
  const left = [];
  for (const read of levels) {
    const why = leftOut(read);
    if (why) left.push(why);
    else reads.push(read);
  }
  if (!reads.length) throw new Error(noneOpen(left));
  reads.bundle = {
    title: bundle.title,
    author: bundle.author,
    notes: bundle.notes,
    report: [...report, ...collapse(left.map((why) => `${why}; it is left out`))],
    repairs: repairs + left.length,
  };
  return reads;
}

/**
 * { project, report, repairs } for a file, read by what it holds: the map's own file,
 * the game's level, a level of the community's viewer, a pack or a disc image,
 * the last two asking which level to take; an array of them for a patch, one
 * for each level it puts on the disc, which asks for the image it was made for
 * unless `held` is the disc box's { file, release }, and for a bundle, one for
 * each level of it the map can open, the bundle's title, author and notes on
 * the array as `bundle` with its report; null where the visitor declines; and a
 * thrown sentence to show where the file holds no level. A disc image handed
 * over as a File is read a slice at a time.
 */
export async function readLevelFile(source, name, world, held = null) {
  const kind = patchKind(await headOf(source, PPF_MAGIC.length));
  if (kind) {
    if (sizeOf(source) > FILE_MOST) throw new Error(PATCH_LARGE);
    return readFromPatch(await bytesOf(source), kind, name, world, held);
  }
  if (await isDisc(source)) {
    const read = await readFromDisc(source instanceof Blob ? source : new Blob([source]), world);
    return read && writable(read);
  }
  if (await isIso(source)) throw new Error(`That file ${RAW_ONLY}.`);
  if (sizeOf(source) > FILE_MOST) throw new Error(TOO_LARGE);
  const bytes = await bytesOf(source);
  const json = parsed(bytes);
  const pak = json === undefined ? asPak(bytes) : null;
  const rlv = rlvParts(bytes);
  let read;
  if (json !== undefined) {
    if (!json || typeof json !== "object") throw new Error(NOT_MAP);
    if (json.format === FORMAT) {
      read = readProject(json);
      if (!WORLDS.includes(read.project.world)) throw new Error(NO_WORLD);
    } else if (json.format === BUNDLE_FORMAT) return readFromBundle(json);
    else if (isOrbit(json)) {
      read = readOrbit(json, world);
      read.project.title = stem(name);
    } else throw new Error(NOT_MAP);
  } else if (pak) {
    read = await readFromPak(pak, name, world);
    if (!read) return null;
  } else if (rlv) {
    read = readGame(rlv.level, world, NOT_LEVEL);
    read.project.title = rlv.name || stem(name);
  } else if (isCue(bytes)) throw new Error(CUE_SHEET);
  else {
    read = readGame(bytes, world, NOT_LEVEL);
    read.project.title = stem(name);
  }
  return writable(read);
}

/** The hash a pasted text holds, from its first `#`, or the whole text where it has none. */
const hashOf = (text) => text.slice(Math.max(0, text.indexOf("#")));

/**
 * { project, report, repairs } for pasted text: the map's own link, which carries the
 * level whole, read as the link's segment and titled as its document is, with a level
 * over one of the game's caps refused in the checks' words, or a link to a shared level
 * of the community's viewer, titled Shared level.
 */
export async function readLevelText(text, world) {
  const hash = hashOf(text.trim());
  if (carriesLevel(hash)) {
    const read = await decodeSegment(parseHash(hash).tails.find((s) => s[0] === LETTER));
    const over = overCaps(read.project, skinsTable()?.hides);
    if (over) throw new Error(overCapped(over));
    return writable(read);
  }
  const read = await readOrbitLink(text, world);
  read.project.title = SHARED;
  return writable(read);
}
