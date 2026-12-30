// What a patch writes over the game's program to show each place of the
// campaign in the look of a world of its own, and to end the game after a run
// of its levels. A place is a slot of a world's pack or of its finals' pack,
// every world's pack first; the table a patch lays holds a byte for each, the
// number of the world whose look it shows, then a word for the place the game
// ends at and one for the look on show. The release's file says where the
// table goes, which words of code go with it and what the disc has there.
import { crc } from "./sectors.js";
import { FINAL_SLOTS, WORLDS, WORLD_SLOTS } from "./kwl.js";

const NUMBERED = 15;
const FINALS = WORLDS.length * WORLD_SLOTS;
const PLACES = FINALS + WORLDS.length * FINAL_SLOTS;
const ENDING = PLACES;
const SHOWN = ENDING + 4;
const TABLE = SHOWN + 4;
const NONE = 0xff;

const PACKS = new Map(
  WORLDS.flatMap((world, i) => [
    [`/${world}/${world}.PAK`, [i * WORLD_SLOTS, WORLD_SLOTS]],
    [`/${world}/${world}FI.PAK`, [FINALS + i * FINAL_SLOTS, FINAL_SLOTS]],
  ]),
);

const worldAt = (place) =>
  Math.floor(place < FINALS ? place / WORLD_SLOTS : (place - FINALS) / FINAL_SLOTS);

/** The looks a release's own program shows: every place its own world's, and no end but the
    game's. */
export const OWN = {
  worlds: Uint8Array.from({ length: PLACES }, (_, i) => worldAt(i)),
  ending: null,
};

// --- the places ----------------------------------------------------------------------------

/** The place a slot is in the table, or null for a Simon room's, which has none. */
export function placeOf(pack, slot) {
  const [first, count] = PACKS.get(pack.toUpperCase()) ?? [0, 0];
  return slot < count ? first + slot : null;
}

/** The world whose look a slot shows, the disc's own unless other looks are given, or null for a
    Simon room, which takes that of the world it opens in. */
export function lookAt(pack, slot, looks = OWN) {
  const place = placeOf(pack, slot);
  return place === null ? null : (WORLDS[looks.worlds[place]] ?? null);
}

/** Whether a level of the world given shows in another look there than the disc gives the slot, as
    none does in a Simon room. */
export function otherLook(pack, slot, world) {
  const own = lookAt(pack, slot);
  return !!world && own !== null && own !== world;
}

/** How many of the campaign's levels the places are from its first on, or 0 where they leave one
    out, or leave none for the game to go on to. A place the campaign does not number counts for
    nothing. */
export function runOf(places) {
  const numbered = places
    .filter((p) => p !== null && p < FINALS && p % WORLD_SLOTS < NUMBERED)
    .map((p) => Math.floor(p / WORLD_SLOTS) * NUMBERED + (p % WORLD_SLOTS))
    .sort((a, b) => a - b);
  const n = numbered.length;
  return n < NUMBERED * WORLDS.length && numbered.every((v, i) => v === i) ? n : 0;
}

/** The place the campaign comes to after its first n levels. */
export const placeAfter = (n) => Math.floor(n / NUMBERED) * WORLD_SLOTS + (n % NUMBERED);

// --- a program's bytes ---------------------------------------------------------------------

function wordsOf({ words }) {
  const out = new Uint8Array(4 * words.length);
  const view = new DataView(out.buffer);
  words.forEach((word, i) => view.setUint32(4 * i, word, true));
  return out;
}

/** The program's stretches a patch writes over, the table's first, end to end. */
function under(exe, { table, code }) {
  const stretches = [[table, TABLE], ...code.map(({ at, words }) => [at, 4 * words.length])];
  if (stretches.some(([at, length]) => at + length > exe.length)) return null;
  const out = new Uint8Array(stretches.reduce((n, [, length]) => n + length, 0));
  let at = 0;
  for (const [from, length] of stretches) {
    out.set(exe.subarray(from, from + length), at);
    at += length;
  }
  return out;
}

/** What the program shows at each place, from its bytes and its release's `program` entry: the
    release's own looks, what a patch laid in its table, or null where it is neither the release's
    own nor one a patch has written. */
export function looksOf(exe, program) {
  const held = under(exe, program);
  if (!held) return null;
  if (crc(held) === program.was) return OWN;
  const laid = program.code.every((stretch) =>
    wordsOf(stretch).every((byte, i) => exe[stretch.at + i] === byte),
  );
  if (!laid) return null;
  const ending = new DataView(held.buffer).getUint32(ENDING, true);
  return { worlds: held.slice(0, PLACES), ending: ending === NONE ? null : ending };
}

/** The program's bytes with the code in them and the table holding the looks. */
export function withLooks(exe, program, { worlds, ending }) {
  const out = exe.slice();
  for (const stretch of program.code) out.set(wordsOf(stretch), stretch.at);
  out.set(worlds, program.table);
  const view = new DataView(out.buffer);
  view.setUint32(program.table + ENDING, ending ?? NONE, true);
  view.setUint32(program.table + SHOWN, NONE, true);
  return out;
}

/** Whether two looks show every place alike and end the game at one place. */
export const alike = (a, b) =>
  a.ending === b.ending && a.worlds.every((world, i) => world === b.worlds[i]);
