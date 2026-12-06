import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mapData, objects, releases } from "./fixtures.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { DOWN, FULL, SAMPLE, responseOf } from "../../public/js/viewer/reverb.js";
import { clockFilled } from "../../public/js/viewer/release.js";
import { secondsOf } from "../../public/js/play/phrases.js";
import { fullOf, overOf, tickOf } from "../../public/js/play/sounds.js";
import { sidesOf } from "../../public/js/viewer/sounds.js";

const sound = readFileSync(fileURLToPath(new URL("../../docs/sound.md", import.meta.url)), "utf8");
const number = (s) => Number(s.replace(/,/g, "").replace("\u2212", "-"));
const list = (s) => s.split(/, | and /);
const WORDS = { one: 1, two: 2, three: 3 };
const NTH = "zeroth first second third fourth fifth sixth seventh eighth ninth".split(" ");
const base = objects.motion.sound;
const [, pal, japanese] = releases.map((r) => ({ ...base, ...r.objects.motion.sound }));
const line = (pattern, what) => {
  const m = pattern.exec(sound);
  assert.ok(m, `sound.md has no line on ${what} matching ${pattern}`);
  return m.slice(1);
};
const [rate, unit] = line(
  /^A sample plays at ([\d,]+) Hz times its pitch over (\d+),/m,
  "a pitch's rate",
).map(number);
const hertz = (pitch) => (rate * pitch) / unit;
const pitchOf = (table, word) => table.pitch.notes[word >> 8];

test("sound.md's pitch of a note on the sample note is what every disc's table ships at the sample note's high byte", () => {
  for (const table of [base, pal, japanese])
    assert.equal(table.pitch.notes[table.pitch.sample >> 8], unit);
});

test("sound.md's rate a sample plays at on its sample note is the SPU's output rate every disc's table ships", () => {
  const [shipped] = line(
    /^Beside them it ships the SPU's own output rate, ([\d,]+) Hz,.*`sound\.rate`/m,
    "the shipped rate",
  ).map(number);
  assert.equal(shipped, rate);
  for (const table of [base, pal, japanese]) assert.equal(table.rate, rate);
});

test("sound.md's line on the US bank's words gives the pitches the US and the PAL tables ship for them and the rates they play at", () => {
  const [words, us, usHz, eu, euHz] = line(
    /^The US bank's words are (.+?), whole semitones, at pitches of ((?:\d+, )*\d+ and \d+), ((?:[\d,.]+, )*[\d,.]+ and [\d,.]+) Hz; the PAL disc plays the same words at ((?:\d+, )*\d+ and \d+), ((?:[\d,.]+, )*[\d,.]+ and [\d,.]+) Hz\.$/m,
    "the US bank's words",
  ).map(list);
  const notes = words.map((w) => Number.parseInt(w, 16));
  assert.ok(notes.every((n) => n % 256 === 0));
  for (const [table, pitches, rates] of [
    [base, us, usHz],
    [pal, eu, euHz],
  ]) {
    assert.deepEqual(
      pitches.map(number),
      notes.map((n) => pitchOf(table, n)),
    );
    assert.deepEqual(
      rates.map(number),
      notes.map((n) => Number(hertz(pitchOf(table, n)).toFixed(1))),
    );
  }
});

test("sound.md's line on the Japanese bank gives the pitches and the rates the Japanese table ships for its two new note words", () => {
  const [first, firstPitch, firstHz, second, secondPitch, secondHz] = line(
    /a one-shot of \d+ blocks at (0x[0-9a-f]{4}), a pitch of (\d+), ([\d,]+) Hz, where the US disc's sample 28 is a loop .*? one-shots at (0x[0-9a-f]{4}), a pitch of (\d+), ([\d,]+) Hz\.$/m,
    "the Japanese bank",
  );
  for (const [word, pitch, hz] of [
    [first, firstPitch, firstHz],
    [second, secondPitch, secondHz],
  ]) {
    assert.equal(number(pitch), pitchOf(japanese, Number.parseInt(word, 16)));
    assert.equal(number(hz), Math.round(hertz(number(pitch))));
  }
});

test("sound.md's voices give the switch's bit, the sample note, the full side and the options' level the table ships", () => {
  const [bit, sample] = line(
    /a word with bit (\d+) clear is the note, played against a sample note of (0x[0-9a-f]+), and one with bit \d+ set gives the sample note/m,
    "a record's note",
  );
  assert.deepEqual(
    [2 ** number(bit), Number.parseInt(sample, 16)],
    [base.pitch.switch, base.pitch.sample],
  );
  const [full] = line(
    /^The loader starts both sides of every record at (0x[0-9a-f]+), the SPU's full/m,
    "the sides",
  );
  assert.equal(Number.parseInt(full, 16), base.full);
  const [level] = line(
    /^It starts the options' level, the word the call reads at `0x[0-9a-f]+`, at (\d+) \(/m,
    "the options' level",
  );
  assert.equal(number(level), base.level.options);
});

test("sound.md's pitch lines give the PAL disc's flattest notes and the pitches two and four octaves over the sample note as the tables ship them", () => {
  const [low, word, flat, sharp] = line(
    /the flattest a semitone under an octave, about (\d+)% low, and the flattest word of its bank (0x[0-9a-f]+), at (\d+) against (\d+)\.$/m,
    "the PAL disc's flat notes",
  ).map((s) => (s.startsWith("0x") ? Number.parseInt(s, 16) : number(s)));
  const top = base.pitch.sample >> 8;
  const [usNotes, euNotes] = [base.pitch.notes, pal.pitch.notes];
  const [most] = line(
    /^Both versions give (\d+) from two octaves over the sample note/m,
    "the most",
  ).map(number);
  const open = usNotes.findIndex((p) => p === most);
  assert.deepEqual([open, euNotes.indexOf(most)], [top + 24, top + 24]);
  assert.deepEqual([usNotes[top + 48], euNotes[top + 47], euNotes[top + 48]], [most, most, 0]);
  const ratios = euNotes.slice(0, open).map((p, h) => [p / usNotes[h], h]);
  const [ratio, flattest] = ratios.reduce((a, b) => (b[0] < a[0] ? b : a));
  assert.equal((((flattest - top) % 12) + 12) % 12, 11);
  assert.equal(Math.round((1 - ratio) * 100), low);
  assert.deepEqual([pitchOf(pal, word), pitchOf(base, word)], [flat, sharp]);
  const [bank] = line(/^The US bank's words are (.+?), whole semitones/m, "the bank's words");
  const flats = list(bank)
    .map((w) => Number.parseInt(w, 16))
    .map((n) => [pitchOf(pal, n) / pitchOf(base, n), n]);
  assert.equal(flats.reduce((a, b) => (b[0] < a[0] ? b : a))[1], word);
  const [under] = line(
    /ships the pitch of every whole note word under (0x[0-9a-f]+) against the sample note/m,
    "the notes shipped",
  );
  for (const table of [base, pal, japanese])
    assert.equal(table.pitch.notes.length, Number.parseInt(under, 16) >> 8);
});

test("sound.md's sound call gives the table's bound and its none, the voices, the level's divisor, the root, the fall-off and the tag as the table ships them", () => {
  const [bound, entries, none] = line(
    /^A number under (\d+) is taken through a table of (\d+) halfwords at `0x[0-9a-f]+` to a sample, (\u2212\d+) for none/m,
    "the table",
  ).map(number);
  assert.deepEqual(
    [base.table.length, base.table.length, Math.min(...base.table)],
    [bound, entries, none],
  );
  const [voices, under, after] = line(
    /^The call takes the first of (\d+) voices whose entry's sample word is \u22121, free, its search testing the voices under (\d+) in its loop and the (\d+)th after it/m,
    "the voices",
  ).map(number);
  assert.deepEqual([base.voices, base.voices - 1, base.voices], [voices, under, after]);
  const [kept] = line(/^Play keeps the game's (\d+) voices/m, "play's voices").map(number);
  assert.equal(kept, base.voices);
  const [over, options] = line(
    /over (\d+), toward nothing, so the options' level of (\d+) leaves the volume as it is/m,
    "the level",
  ).map(number);
  assert.deepEqual([base.level.over, base.level.options], [over, options]);
  const [bits, from, count, first, last, shift] = line(
    /its top (\d+) bits less (\d+) index a table of (\d+) halfwords, ([\d,]+) to ([\d,]+), and that entry shifted up by half of 31 less the zeros and down by (\d+) is the root/m,
    "the root",
  ).map(number);
  const { root } = base;
  assert.deepEqual(
    [root.bits, root.from, root.table.length, root.table[0], root.table.at(-1), root.shift],
    [bits, from, count, first, last, shift],
  );
  assert.equal(count, 2 ** bits - from);
  const [times] = line(/^The fall-off is (\w+) times the distance/m, "the fall-off");
  assert.equal(WORDS[times], base.falloff);
  const [lean] = line(
    /by a third of x over the distance at most, a ratio of (\d+) to 1/m,
    "the lean",
  ).map(number);
  assert.equal((base.falloff + 1) / (base.falloff - 1), lean);
  const [tag, step] = line(
    /^A tag over (\d+) lowers the record's note by (\d+), a semitone/m,
    "the tag",
  ).map(number);
  assert.deepEqual([base.tag.over, base.tag.step, 256], [tag, step, step]);
});

test("sound.md's Japanese call gives the bound and the entries its table changes from the US one", () => {
  const [bound, gone, was, at28, newFirst, newLast, from, to] = line(
    /^The Japanese call takes numbers under (\d+) .*?: the table names no sample at (\d+), where the US table names (\d+), and names 28 at (\d+) and (\d+) to (\d+) at (\d+) to (\d+), where the US table names none or has ended\.$/m,
    "the Japanese table",
  ).map(number);
  const [us, jp] = [base.table, japanese.table];
  assert.equal(jp.length, bound);
  assert.deepEqual([jp[gone], us[gone], jp[at28]], [-1, was, 28]);
  assert.deepEqual(
    jp.slice(from, to + 1),
    Array.from({ length: newLast - newFirst + 1 }, (_, i) => newFirst + i),
  );
  const changed = jp.map((s, i) => i).filter((i) => jp[i] !== (i < us.length ? us[i] : -1));
  assert.deepEqual(changed, [
    gone,
    at28,
    ...Array.from({ length: to - from + 1 }, (_, i) => from + i),
  ]);
  assert.ok(changed.slice(1).every((i) => i >= us.length || us[i] === -1));
});

test("sound.md's helpers give the follow's shift and the reaper's passes on the base's table, and the Japanese cut freeing its voice with its silence", () => {
  const [shift] = line(
    /by the call's fall-off, both shifted down by (\d+), never reading the swap word/m,
    "the follow",
  ).map(number);
  assert.equal(base.follow.shift, shift);
  const [ended] = line(
    /^So a one-shot's voice is free (\w+) passes after its sound ends, keyed off on the first and freed on the second, and a voice cut falls silent on the reaper's next pass, .*?, and is free at once/m,
    "the passes",
  );
  assert.deepEqual(base.passes, { ended: WORDS[ended], silent: 1, free: 0 });
  line(
    /^On the Japanese disc the cuts key a voice off and free nothing, .*?, so a voice cut is free with its silence/m,
    "the Japanese cuts",
  );
  assert.deepEqual(japanese.passes, { ...base.passes, free: base.passes.silent });
  assert.deepEqual(pal.passes, base.passes);
});

test("sound.md's hall gives the mode, the depth, the preset's registers, its start and its work area every disc's table ships", () => {
  const { reverb } = base;
  const [mode, depth] = line(
    /^The loader lays the reverb's attributes at `0x[0-9a-f]+`: their mask at nothing, which sets every one, the mode at (\d+) and the depth at (0x[0-9a-f]+) on both sides/m,
    "the attributes",
  );
  assert.deepEqual([reverb.mode, reverb.depth], [number(mode), Number.parseInt(depth, 16)]);
  const [halfwords] = line(
    /a mask word and (\d+) halfwords, and writes the \1 in order/m,
    "the preset's size",
  ).map(number);
  const [preset, registers, start] = line(
    /^Mode (\d+)'s preset, its mask nothing, holds (.+?), psx-spx's Hall, and its start is (0x[0-9A-F]+) /m,
    "the preset",
  );
  assert.equal(number(preset), reverb.mode);
  const named = list(registers).map((pair) => {
    const [name, value] = pair.split(" ");
    const v = Number.parseInt(value, 16);
    return [name, name.startsWith("v") && v >= 0x8000 ? v - 0x10000 : v];
  });
  assert.equal(named.length, halfwords);
  assert.deepEqual(Object.entries(reverb.registers), named);
  const [unit, bytes, end] = line(
    /^Its work area runs from that start, in the SPU's units of (\d+) bytes, to the end of the SPU's memory, ([\d,]+) bytes, as SpuClearReverbWorkArea sizes it, (0x[0-9a-f]+) units less the start/m,
    "the work area",
  );
  assert.deepEqual(
    [reverb.unit, reverb.area],
    [number(unit), (Number.parseInt(end, 16) - Number.parseInt(start, 16)) * number(unit)],
  );
  assert.equal(reverb.area, number(bytes));
  line(
    /^The PAL and Japanese discs lay the same hall, its mode, depth, preset and start/m,
    "the other discs' hall",
  );
  for (const table of [pal, japanese]) assert.deepEqual(table.reverb, reverb);
});

test("sound.md's hall in play gives the response's rate, its first sounds, its decay, its end and the depth as the module gives them from the shipped hall", () => {
  const { reverb } = base;
  const response = responseOf(reverb, base.rate);
  const [ll, lr, rl, rr] = response.channels;
  const first = (c) => c.findIndex((v) => v !== 0);
  const [rate, left, ms, right, across, back] = line(
    /^The hall's response is the formula's output to an impulse on each side, .*?, at ([\d,]+) Hz and before the depth: the left's first sound ([\d,]+) samples after its input, (\d+) ms, the right's first sound ([\d,]+), and each side's first sound on the other side at ([\d,]+) and ([\d,]+), by the reflection across\.$/m,
    "the response's first sounds",
  ).map(number);
  assert.equal(response.rate, rate);
  assert.equal(rate * DOWN, base.rate);
  assert.deepEqual([first(ll), first(rr), first(lr), first(rl)], [left, right, across, back]);
  assert.equal(Math.round((1000 * left) / rate), ms);
  const [round, share] = line(
    /^A round of the same-side reflection on, ([\d,]+) samples, the first sound comes back at (\w+) eighths of itself turned over/m,
    "the decay",
  );
  const { mLSAME, dLSAME } = reverb.registers;
  assert.equal(number(round), ((mLSAME - dLSAME) * reverb.unit) / SAMPLE);
  assert.ok(Math.abs(ll[left + number(round)] / ll[left] + WORDS[share] / 8) < 1e-6);
  const [step, samples, seconds, turn] = line(
    /^It ends after its last sample at the least step of a 16-bit sample, 1\/(0x[0-9a-f]+) of full scale, .*?: ([\d,]+) samples, ([\d.]+) s, the formula run a turn of its ring at a time, ([\d,]+) samples, until a turn gives nothing at the floor\.$/m,
    "the response's end",
  );
  assert.equal(Number.parseInt(step, 16), FULL);
  assert.deepEqual([ll.length, (ll.length / rate).toFixed(3)], [number(samples), seconds]);
  assert.equal(reverb.area / SAMPLE, number(turn));
  const [depth, full] = line(
    /joins the master at the depth as a gain of full scale, (0x[0-9a-f]+) of (0x[0-9a-f]+)\.$/m,
    "the depth",
  ).map((s) => Number.parseInt(s, 16));
  assert.deepEqual([reverb.depth, FULL], [depth, full]);
});

const { types, kinds, moments } = base;
const ENDINGS = ["done", "perfect", "time", "wrong"];
const momentsIn = (by) => Object.values(by).flatMap((m) => Object.values(m));
const still = (by) => momentsIn(by).filter((s) => s.from === undefined);
const [, palMotion, jpMotion] = releases.map((r) => ({ ...objects.motion, ...r.objects.motion }));
const palType = (t) => ({ ...objects.motion.types[t], ...palMotion.types?.[t] });

test("sound.md's takes give each pickup its own type for its number and the fruit's one sample, as the table ships them", () => {
  const [key, glass, gem, coin, glasses, first, last] = line(
    /^A pickup's take plays its own type as its number: a key (\d+) while keys are left .*?, the hourglass (\d+) .*?, a gem (\d+) .*?, a coin (\d+) .*?, the sunglasses (\d+) .*? and each fruit, types (\d+) to (\d+), its own .*?, five numbers the table takes to one sample\.$/m,
    "the takes",
  ).map(number);
  const pickups = [
    [TYPE.KEY, key],
    [TYPE.HOURGLASS, glass],
    [TYPE.GEM, gem],
    [TYPE.COIN, coin],
    [TYPE.SUNGLASSES, glasses],
  ];
  for (const [type, said] of pickups) {
    assert.equal(said, type);
    assert.equal(types[type].take.number, said, `type ${type}`);
  }
  assert.deepEqual([first, last], [TYPE.FRUIT[0], TYPE.FRUIT.at(-1)]);
  for (const t of TYPE.FRUIT) assert.equal(types[t].take.number, t, `type ${t}`);
  assert.equal(new Set(TYPE.FRUIT.map((t) => base.table[t])).size, 1);
});

test("sound.md's last key plays its own number after a key's take, which the table ships second", () => {
  const [opens] = line(/^The last key plays (\d+) as it opens the exits/m, "the last key").map(
    number,
  );
  const key = types[TYPE.KEY];
  assert.deepEqual(Object.keys(key), ["take", "last"]);
  assert.equal(key.last.number, opens);
});

test("sound.md's pills play numbers that do not follow their types, and nothing plays the number between, which the table takes to the lethargy pill's sample", () => {
  const [lethargy, slow, invincible, glowing, bouncy, bounding, none] = line(
    /the lethargy pill, type (\d+), plays (\d+), .*? the invincibility pill, type (\d+), plays (\d+) as well .*? and the bouncy pill, type (\d+), plays (\d+) .*? no call plays (\d+), which the table takes to their sample\.$/m,
    "the pills",
  ).map(number);
  assert.deepEqual(
    [lethargy, invincible, bouncy],
    [TYPE.LETHARGY_PILL, TYPE.INVINCIBILITY_PILL, TYPE.BOUNCY_PILL],
  );
  assert.deepEqual(
    [lethargy, invincible, bouncy].map((t) => types[t].take.number),
    [slow, glowing, bounding],
  );
  assert.equal(slow, glowing);
  assert.ok(!momentsIn(types).some((s) => s.number === none));
  assert.equal(base.table[none], base.table[slow]);
});

test("sound.md's switch is thrown off from the f4 an exit opens with and on from any other, the throw off shipped first", () => {
  const [off, lit, on] = line(
    /^A switch thrown plays by its own `f4` before the throw turns its colour over: (\d+) where it is (\d+), on, so that the throw turns it off, and (\d+) where it is off/m,
    "the switch",
  ).map(number);
  const thrown = types[TYPE.SWITCH];
  assert.deepEqual(Object.keys(thrown), ["off", "on"]);
  assert.deepEqual([thrown.off.number, thrown.on.number], [off, on]);
  assert.equal(objects.motion.types[TYPE.EXIT].opened.f4, lit);
});

test("sound.md's teleporter, boost button and crumbling block play the numbers the sound ships under their type and kind", () => {
  const [send] = line(/^A teleporter plays (\d+) as it sends the ball/m, "the teleporter").map(
    number,
  );
  const [launch] = line(
    /^A boost button plays (\d+) as it launches the ball/m,
    "the boost button",
  ).map(number);
  const [broken] = line(
    /^A crumbling block plays (\d+) as the ball first stands on it/m,
    "the crumbling block",
  ).map(number);
  assert.equal(types[TYPE.TELEPORTER].send.number, send);
  assert.equal(types[TYPE.BOOST_BUTTON].launch.number, launch);
  assert.equal(kinds[KIND.CRUMBLING].break.number, broken);
});

test("sound.md's spikes and moving spikes play one number as they kill, and the catch one for all five captivators but none for the hedgehog", () => {
  const [spikes, pop, moving, popToo] = line(
    /^Spikes, type (\d+), play (\d+) as they kill .*?, and the moving spikes, type (\d+), play (\d+) as well/m,
    "the spikes",
  ).map(number);
  assert.deepEqual([spikes, moving], [TYPE.SPIKES, TYPE.MOVING_SPIKES]);
  assert.deepEqual([types[spikes].catch.number, types[moving].catch.number], [pop, popToo]);
  const [caught, from, to, after] = line(
    /^A captivator's catch plays (\d+), one call for all five types, (\d+) to (\d+) and (\d+)/m,
    "the catch",
  ).map(number);
  const five = [
    TYPE.CAPTIVATOR_SLOW,
    TYPE.ROLLING_STONE,
    TYPE.CAPTIVATOR_QUICK,
    TYPE.CAPTIVATOR_WANDERING,
    TYPE.CAPTIVATOR_BOUNCING,
  ];
  assert.deepEqual([from, to, after], [five[0], five[3], five[4]]);
  for (const t of five) assert.equal(types[t].catch.number, caught, `type ${t}`);
  const [hedgehog] = line(
    /^The hedgehog, type (\d+), is silent in both forms/m,
    "the hedgehog",
  ).map(number);
  assert.equal(hedgehog, TYPE.HEDGEHOG);
  assert.equal(types[hedgehog], undefined);
});

test("sound.md's landings, block marked and level's start are the ball's and the level's own moments the table ships, every one at the one volume but the marking", () => {
  const [landing] = line(/^The ball's landings all play (\d+):/m, "the landings").map(number);
  const [marked, softer] = line(
    /^A block marked on a level with no key plays (\d+) at (\d+),/m,
    "the marking",
  ).map(number);
  const [start] = line(
    /^A level's start plays (\d+) just before the level's loop/m,
    "the start",
  ).map(number);
  assert.deepEqual(Object.keys(moments), ["land", "start", "mark", "clock", "over", ...ENDINGS]);
  assert.deepEqual(
    [moments.land.number, moments.mark.number, moments.mark.volume, moments.start.number],
    [landing, marked, softer, start],
  );
  const [volume, quieter] = line(
    /^Every one of them plays at a volume of (\d+) but a block marked, which plays at (\d+)/m,
    "the volumes",
  ).map(number);
  const own = Object.entries(moments).filter(
    ([name, s]) => s !== null && !["mark", "clock", "over"].includes(name),
  );
  for (const s of [...still(types), ...still(kinds), ...own.map(([, s]) => s)])
    assert.equal(s.volume, volume);
  assert.equal(quieter, softer);
});

test("sound.md's fire and ice play loops under their tags at the moments' volume, the same on their kinds and their types", () => {
  const [burn, burnTag, slide, slideTag, volume] = line(
    /^Fire and ice each play a loop of their own .*?: fire plays (\d+) under tag (\d+) and ice (\d+) under tag (\d+), both at (\d+)/m,
    "fire and ice",
  ).map(number);
  const fire = kinds[KIND.FIRE].burn;
  const ice = kinds[KIND.ICE].slide;
  assert.deepEqual(
    [fire.number, fire.tag, ice.number, ice.tag, fire.volume, ice.volume],
    [burn, burnTag, slide, slideTag, volume, volume],
  );
  assert.deepEqual([types[TYPE.FIRE], types[TYPE.ICE]], [kinds[KIND.FIRE], kinds[KIND.ICE]]);
  const [first, second, firstSample, secondSample] = line(
    /^The table takes (\d+) and (\d+) to samples (\d+) and (\d+), both loops/m,
    "the loops' samples",
  ).map(number);
  assert.deepEqual([first, second], [burn, slide]);
  assert.deepEqual([base.table[first], base.table[second]], [firstSample, secondSample]);
  for (const s of [firstSample, secondSample]) assert.notEqual(base.samples[s].loop, null);
});

test("sound.md's fire holds its loop by the count the table ships, and a tagged moment's tag is never the one an untagged call takes", () => {
  const [hold] = line(
    /the count is set to (\d+), the loop called first where it stood at nothing/m,
    "the fire's count",
  ).map(number);
  assert.equal(kinds[KIND.FIRE].burn.hold, hold);
  const [nth] = line(/the loop is cut on the (\w+) frame after the ball leaves fire/m, "the cut");
  assert.equal(NTH.indexOf(nth), hold);
  line(/^A voice is untagged whose tag is nothing, .*?`sound\.tag\.none`/m, "the untagged voices");
  assert.equal(base.tag.none, 0);
  const tagged = [...momentsIn(types), ...momentsIn(kinds)].filter((s) => "tag" in s);
  assert.deepEqual(
    tagged.map((s) => s.number),
    [
      kinds[KIND.FIRE].burn.number,
      kinds[KIND.ICE].slide.number,
      types[TYPE.CAPTIVATOR_QUICK].sway.number,
      kinds[KIND.FIRE].burn.number,
      kinds[KIND.ICE].slide.number,
      kinds[KIND.PLATFORM].hum.number,
    ],
  );
  for (const s of tagged) assert.notEqual(s.tag, base.tag.none);
});

test("sound.md's PAL and Japanese discs ship the base's moments under the sound, the PAL spikes on its own cycle and its clock on its own count and the Japanese endings besides", () => {
  line(/^The PAL disc makes the same calls with the same numbers and volumes/m, "the PAL calls");
  line(/^The Japanese disc makes them too/m, "the Japanese calls");
  for (const table of [pal, japanese]) {
    const [t, k, m] = structuredClone([table.types, table.kinds, table.moments]);
    for (const name of ["rise", "retract"])
      t[TYPE.MOVING_SPIKES][name].frames = types[TYPE.MOVING_SPIKES][name].frames;
    m.clock = moments.clock;
    m.over = moments.over;
    for (const name of ENDINGS) m[name] = moments[name];
    assert.deepEqual([t, k, m], [types, kinds, moments]);
  }
});

test("sound.md's two listeners are the ones the sound ships, the eye's shift taking a cell to its block's centre", () => {
  const [shift, units] = line(
    /each shifted up by (\d+), a block's (\d+) units, to the block's centre/m,
    "the eye's shift",
  ).map(number);
  assert.deepEqual(base.from, { ball: { axes: "world" }, eye: { axes: "view", shift } });
  assert.deepEqual([2 ** shift, objects.block], [units, units]);
  line(
    /^That vector lies along the level's own axes, so its sides lean by the level's x/m,
    "the axes",
  );
  const movers = [...momentsIn(types), ...momentsIn(kinds)].filter((s) => s.from !== undefined);
  assert.deepEqual([...new Set(movers.map((s) => s.from))].sort(), Object.keys(base.from).sort());
});

test("sound.md's moving spikes rise and retract with the numbers and on the frames the sound ships, heard through the view", () => {
  const [rise, retract, volume] = line(
    /^The moving spikes play (\d+) as they start to rise and (\d+) as they start to retract, both at (\d+) with no tag/m,
    "the spikes' calls",
  ).map(number);
  const spikes = types[TYPE.MOVING_SPIKES];
  assert.deepEqual(Object.keys(spikes), ["catch", "rise", "retract"]);
  assert.deepEqual(
    [spikes.rise, spikes.retract].map((s) => [s.number, s.volume, s.from, s.tag]),
    [
      [rise, volume, "eye", undefined],
      [retract, volume, "eye", undefined],
    ],
  );
  const [first, second, firstSample, secondSample] = line(
    /^The table takes (\d+) and (\d+) to samples (\d+) and (\d+), one-shots\.$/m,
    "the spikes' samples",
  ).map(number);
  assert.deepEqual([first, second], [rise, retract]);
  assert.deepEqual([base.table[rise], base.table[retract]], [firstSample, secondSample]);
  for (const s of [firstSample, secondSample]) assert.equal(base.samples[s].loop, null);
  const [rising, retracting] = line(
    /by phase as the cycle's own lists are: ((?:\d+, )*\d+ and \d+) for the rise and ((?:\d+, )*\d+ and \d+) for the retraction\.$/m,
    "the spikes' frames",
  ).map((s) => list(s).map(number));
  assert.deepEqual([spikes.rise.frames, spikes.retract.frames], [rising, retracting]);
  const [on] = line(/the held count runs out, (\d+) frames on/m, "the retraction's lag").map(
    number,
  );
  const cycle = objects.motion.types[TYPE.MOVING_SPIKES].cycle[0].length;
  for (const [i, f] of rising.entries()) assert.equal((retracting[i] - f + cycle) % cycle, on);
  const [palCycle, palRising, palOn, palRetracting] = line(
    /^On the PAL disc they call on the frames of its (\d+)-frame cycle, the rise on ((?:\d+, )*\d+ and \d+) and the retraction (\d+) frames on, on ((?:\d+, )*\d+ and \d+) /m,
    "the PAL spikes",
  ).map((s) => (s.includes(" ") ? list(s).map(number) : number(s)));
  const palSpikes = pal.types[TYPE.MOVING_SPIKES];
  assert.deepEqual([palSpikes.rise.frames, palSpikes.retract.frames], [palRising, palRetracting]);
  assert.equal(palType(TYPE.MOVING_SPIKES).cycle[0].length, palCycle);
  for (const [i, f] of palRising.entries())
    assert.equal((palRetracting[i] - f + palCycle) % palCycle, palOn);
});

test("sound.md's platform hums on the last frame of its dwell under a tag a record apart, its load laying the dwell each disc's kind 5 ships", () => {
  const [hum, volume, at] = line(
    /^A platform hums (\d+) at (\d+) on the last frame of its dwell, as the count the routine takes down each frame stands at (\d+)/m,
    "the hum",
  ).map(number);
  const platform = kinds[KIND.PLATFORM].hum;
  assert.deepEqual(Object.keys(kinds[KIND.PLATFORM]), ["hum"]);
  assert.deepEqual(
    [platform.number, platform.volume, platform.dwell, platform.from, platform.follows],
    [hum, volume, at, "ball", true],
  );
  const [per, plus] = line(
    /(\d+) times the level's records before it plus (\d+), so each platform's voice is its own/m,
    "the hum's tag",
  ).map(number);
  assert.deepEqual([platform.per, platform.tag], [{ record: per }, plus]);
  const [dwell] = line(
    /the voice is cut by its tag and the dwell laid again, (\d+) frames/m,
    "the dwell",
  ).map(number);
  assert.equal(objects.motion.kinds[KIND.PLATFORM].dwell, dwell);
  const [loop, sample] = line(
    /^The table takes (\d+) to sample (\d+), a loop\.$/m,
    "the hum's sample",
  ).map(number);
  assert.deepEqual([loop, base.table[loop]], [hum, sample]);
  assert.notEqual(base.samples[sample].loop, null);
  line(/^The level's load lays every dwell at nothing \(/m, "the load's dwell");
  const [palDwell] = line(/^On the PAL disc the dwell is (\d+) frames/m, "the PAL dwell").map(
    number,
  );
  assert.equal(palMotion.kinds[KIND.PLATFORM].dwell, palDwell);
  const [laid, count] = line(
    /^The Japanese load lays every dwell at (\d+), .*?, so there the load's run takes the count to (\d+) and every platform hums from it/m,
    "the Japanese dwell",
  ).map(number);
  assert.deepEqual(
    [objects.motion, palMotion, jpMotion].map((m) => m.kinds[KIND.PLATFORM].laid),
    [0, 0, laid],
  );
  assert.equal(count, platform.dwell);
  line(
    /^On the Japanese disc play calls a platform's first hum as its run starts, from where the platform stands less the load's vector/m,
    "play's first hum",
  );
});

test("sound.md's load's run is heard from the vector of nothing the hum ships, every platform of the three discs far enough off the lattice's corner for both sides to come out at nothing", () => {
  const [far, nearest] = line(
    /at least ([\d,]+) units off its corner on every level of the three discs, (.+?)'s platform the nearest, where both sides come out at nothing/m,
    "the load's vector",
  );
  line(
    /the vector the load's run hands the routine as its `loader`, the count the load lays being kind 5's own `laid`/m,
    "the hum's vector",
  );
  for (const table of [base, pal, japanese])
    assert.deepEqual(table.kinds[KIND.PLATFORM].hum.loader, [0, 0, 0]);
  const hum = kinds[KIND.PLATFORM].hum;
  const levels = [...mapData.levels, ...releases.flatMap((r) => Object.values(r.levels ?? {}))];
  const heard = levels.flatMap((l) =>
    l.records
      .filter((r) => r.kind === KIND.PLATFORM)
      .map((r) => ({
        name: l.name,
        at: [r.x, r.y, r.z].map((v, i) => v * objects.block - hum.loader[i]),
      })),
  );
  const nearer = (a, b) => (Math.hypot(...b.at) < Math.hypot(...a.at) ? b : a);
  const closest = heard.reduce(nearer);
  assert.deepEqual([Math.round(Math.hypot(...closest.at)), closest.name], [number(far), nearest]);
  for (const { at } of heard) assert.deepEqual(sidesOf(hum, at, base), [0, 0]);
});

test("sound.md's levels hold no platform whose tag passes the one past which the call plays a semitone low", () => {
  const [most, furthest, over] = line(
    /^The most records a level of the three discs holds is (\d+) and no platform stands past the (\d+)st, so no tag passes the (\d+) past which/m,
    "the records",
  ).map(number);
  const levels = [...mapData.levels, ...releases.flatMap((r) => Object.values(r.levels ?? {}))];
  assert.equal(Math.max(...levels.map((l) => l.records.length)), most);
  const places = levels.flatMap((l) =>
    l.records.flatMap((r, i) => (r.kind === KIND.PLATFORM ? [i + 1] : [])),
  );
  assert.equal(Math.max(...places), furthest);
  assert.equal(base.tag.over, over);
  const { tag, per } = kinds[KIND.PLATFORM].hum;
  assert.ok(tag + per.record * (furthest - 1) <= over);
});

test("sound.md's fast star whirrs at the ends of its sway under a tag of its entry, twice in a turn of steps here and at every end on the PAL disc", () => {
  const [whirr, volume, plus, step, first, second] = line(
    /^The fast star, type 52, plays (\d+) at (\d+) under (\d+) plus the captivators laid before it, on a frame its sway's angle, stepped by (\d+) modulo a turn, stands at (\d+) or (\d+), the two ends of its swing/m,
    "the fast star",
  ).map(number);
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  assert.deepEqual(sway, {
    number: whirr,
    volume,
    from: "ball",
    tag: plus,
    per: { entry: 1 },
    follows: true,
    angles: [first, second],
  });
  const { turn, hz } = objects.motion;
  assert.equal(objects.motion.types[TYPE.CAPTIVATOR_QUICK].sway.rate, step);
  assert.deepEqual([first, second], [turn / 4, (3 * turn) / 4]);
  const [atFirst, onFirst, atSecond, onSecond, again, seconds] = line(
    /so the angle stands at (\d+) only on the (\d+)th step and at (\d+) only on the (\d+)nd, and again (\d+) steps on, (\d+) s,/m,
    "the fast star's rare whirr",
  ).map(number);
  const steps = (angle) =>
    Array.from({ length: turn }, (_, k) => k + 1).filter((k) => (step * k) % turn === angle);
  assert.deepEqual(
    [atFirst, steps(first), atSecond, steps(second)],
    [first, [onFirst], second, [onSecond]],
  );
  assert.deepEqual([again, seconds], [turn, Math.round(turn / hz)]);
  const [palStep, part, every, palSeconds] = line(
    /^On the PAL disc the angle steps (\d+), a sixty-(\w+) of a turn, so it stands at both ends of every swing and the fast star whirrs every (\d+) frames, ([\d.]+) s/m,
    "the PAL fast star",
  ).map((s) => (/^\d/.test(s) ? number(s) : s));
  assert.deepEqual(
    [palType(TYPE.CAPTIVATOR_QUICK).sway.rate, part, (second - first) / palStep],
    [palStep, "fourth", every],
  );
  assert.deepEqual([turn / palStep, every / palMotion.hz], [64, palSeconds]);
});

test("sound.md's corkscrew lands and wandering ball dashes on the wrap and the shake the motion table ships, and the slow star and the wheel are silent", () => {
  const [bounce, bounceVolume, wrap, dash, dashVolume, shake] = line(
    /^The corkscrew, type 56, plays (\d+) at (\d+) with no tag on each frame its bounce's angle reaches (\d+), as it lands, and the wandering ball, type 53, plays (\d+) at (\d+) with no tag on the frame its shake's count reaches (\d+),/m,
    "the corkscrew and the wandering ball",
  ).map(number);
  assert.deepEqual(
    [types[TYPE.CAPTIVATOR_BOUNCING].bounce, types[TYPE.CAPTIVATOR_WANDERING].dash],
    [
      { number: bounce, volume: bounceVolume, from: "ball" },
      { number: dash, volume: dashVolume, from: "ball" },
    ],
  );
  assert.equal(objects.motion.types[TYPE.CAPTIVATOR_BOUNCING].bounce.wrap, wrap);
  assert.equal(objects.motion.types[TYPE.CAPTIVATOR_WANDERING].shake.frames, shake);
  const [numbers, samples] = line(
    /^The table takes (\d+, \d+ and \d+) to samples (\d+, \d+ and \d+), one-shots\.$/m,
    "the captivators' samples",
  ).map((s) => list(s).map(number));
  assert.deepEqual(numbers, [types[TYPE.CAPTIVATOR_QUICK].sway.number, bounce, dash]);
  assert.deepEqual(
    numbers.map((n) => base.table[n]),
    samples,
  );
  for (const s of samples) assert.equal(base.samples[s].loop, null);
  const [slow, wheel] = line(
    /^The slow star, type (\d+), and the wheel, type (\d+), are silent as they move/m,
    "the silent captivators",
  ).map(number);
  assert.deepEqual([slow, wheel], [TYPE.CAPTIVATOR_SLOW, TYPE.ROLLING_STONE]);
  for (const t of [slow, wheel]) assert.deepEqual(Object.keys(types[t]), ["catch"]);
  const [palBounce, palShake] = line(
    /^On the PAL disc the corkscrew's angle steps (\d+) and the wandering ball shakes to (\d+)/m,
    "the PAL captivators",
  ).map(number);
  assert.deepEqual(
    [
      palType(TYPE.CAPTIVATOR_BOUNCING).bounce.rate,
      palType(TYPE.CAPTIVATOR_WANDERING).shake.frames,
    ],
    [palBounce, palShake],
  );
});

const { tick } = objects.motion.play.clock;

/** The ticks `tickOf` calls under `sound` as the clock runs down from its bound a tick a pass, each
    with the clock it crosses to. */
function crossings(sound) {
  const out = [];
  for (let now = sound.moments.clock.below; now > 0; now -= tick) {
    const call = tickOf(now, now + tick, sound);
    if (call) out.push({ clock: now, ...call });
  }
  return out;
}

test("sound.md's clock sounds its last seconds as it crosses each count under the bound, tagged, louder and silent where the sound ships it so", () => {
  const { clock } = moments;
  const [bound, played, every, top, bottom] = line(
    /^As the level's clock comes within (\d+) ticks of running out, the level's loop plays (\d+) each time the clock crosses a multiple of (\d+), on the pass the HUD's count drops, from (\d+) down to (\d+)/m,
    "the clock's calls",
  ).map(number);
  assert.deepEqual([clock.number, clock.below, clock.every], [played, bound, every]);
  const all = crossings(base);
  assert.deepEqual(
    all.map((t) => secondsOf(t.clock + tick, objects.motion.play, releases[0].rules)),
    Array.from({ length: top - bottom + 1 }, (_, i) => top - i),
  );
  const [past, before] = line(
    /its remainder by \d+ at (\d+) or more where the clock the pass before had one under (\d+),/m,
    "the crossing",
  ).map(number);
  assert.deepEqual([clock.past, clock.before], [past, before]);
  const [tag, of, from] = line(
    /^Its tag is (\d+), past the \d+ that lowers a voice a semitone .*?, where the clock's remainder by (\d+) is (\d+) or more, and nothing otherwise/m,
    "the clock's tag",
  ).map(number);
  assert.deepEqual([clock.tag, clock.tagged], [tag, { of, from }]);
  assert.ok(tag > base.tag.over);
  const [low, plain, [period]] = line(
    /^So the calls at (\d+ and \d+) play a semitone low and those at ((?:\d+, )*\d+ and \d+) at the sample's own note, and the pattern repeats every (\d+) ticks\.$/m,
    "the clock's tones",
  ).map((s) => list(s).map(number));
  const lowered = (t) => t.tag === clock.tag;
  const said = all.slice(0, low.length + plain.length);
  assert.deepEqual(
    [said.filter(lowered), said.filter((t) => !lowered(t))].map((ts) => ts.map((t) => t.clock)),
    [low, plain],
  );
  const back = (t) => all.find((u) => u.clock === t.clock + period);
  assert.ok(all.every((t) => !back(t) || lowered(back(t)) === lowered(t)));
  const [volume, per, mark, loudest, last] = line(
    /^Its volume is (\d+) less (\d+) for each tick the clock stands over (\d+), so it grows louder as the clock runs down, to ([\d,]+) at (\d+)/m,
    "the clock's volume",
  ).map(number);
  assert.deepEqual([clock.volume, clock.louder], [volume, { under: mark, per }]);
  assert.deepEqual([all.at(-1).clock, all.at(-1).volume], [last, loudest]);
  const [first, second] = line(
    /^At (\d+) and (\d+) that volume is below nothing/m,
    "the silent calls",
  ).map(number);
  assert.deepEqual(
    all.filter((t) => t.volume < 0).map((t) => t.clock),
    [first, second],
  );
  const [sampled, sample] = line(
    /^The table takes (\d+) to sample (\d+), a one-shot\.$/m,
    "the clock's sample",
  ).map(number);
  assert.deepEqual([sampled, base.table[sampled]], [clock.number, sample]);
  assert.equal(base.samples[sample].loop, null);
});

test("sound.md's PAL clock retunes its last seconds to its own count, bound, tag and mark, and the Japanese clock keeps the US ones", () => {
  const [bound, every, from, mark, first, heardAt] = line(
    /^The PAL disc sounds the last (\d+) ticks, at every (\d+), which its HUD's count drops by, tags the calls where the remainder by 100 is (\d+) or more, so that they alternate low and as they are from the first, and puts the mark at (\d+), so that even the first, at (\d+), is heard, at (\d+)/m,
    "the PAL clock",
  ).map(number);
  const clock = pal.moments.clock;
  assert.deepEqual(
    [clock.below, clock.every, clock.tagged.from, clock.louder.under],
    [bound, every, from, mark],
  );
  const all = crossings(pal);
  assert.deepEqual([all[0].clock, all[0].volume], [first, heardAt]);
  assert.ok(all.every((t, i) => (t.tag === clock.tag) === (i % 2 === 0)));
  line(
    /^The Japanese disc's calls are the US ones, at the US disc's bound, count, tag and mark/m,
    "the Japanese clock",
  );
  assert.deepEqual(japanese.moments.clock, moments.clock);
});

test("sound.md's one level that starts under the clock's bound sounds on its first pass as each disc's sound gives it", () => {
  const [index, seconds, ticked, remainder, heardAt, palAt, japaneseStart, japaneseFirst] = line(
    /^So the one level whose clock starts under \d+ ticks, `\/ARCTIC\/ARCTIC\.PAK` at index (\d+), (\d+) seconds, sounds on its first pass, as its clock first ticks to (\d+), where the clock kept from whatever was played last has a remainder under (\d+), at a volume of (\d+) and a semitone low; on the PAL disc the call at \d+ sounds the same way at a volume of (\d+), and on the Japanese disc, whose clock starts at (\d+), the call at (\d+) takes a voice silently\.$/m,
    "the short level",
  ).map(number);
  const { clock } = moments;
  const [us, , jp] = releases.map((r) => r.rules);
  const under = (l) => clockFilled(l.time, us) < clock.below;
  assert.deepEqual(
    mapData.levels.filter(under).map((l) => [l.pack, l.index, l.time]),
    [["/ARCTIC/ARCTIC.PAK", index, seconds]],
  );
  for (const r of releases) assert.ok(!Object.values(r.levels ?? {}).some(under));
  assert.equal(clockFilled(seconds, us) - tick, ticked);
  assert.equal(remainder, clock.before);
  const kept = remainder - 1;
  const first = tickOf(ticked, kept, base);
  assert.deepEqual([first.volume, first.tag], [heardAt, clock.tag]);
  assert.equal(tickOf(ticked, kept, pal).volume, palAt);
  const filled = clockFilled(seconds, jp);
  assert.deepEqual([filled, filled - tick], [japaneseStart, japaneseFirst]);
  assert.ok(tickOf(japaneseFirst, kept, japanese).volume < 0);
});

test("sound.md's Japanese endings play the numbers at the volumes the Japanese table ships, with no tag, to the one-shots its bank alone holds, and the US and PAL tables ship them null", () => {
  const [perfect, done] = line(
    /^A way out, an outcome above nothing, plays (\d+) where .*?, and (\d+) on any other way out/m,
    "the way out",
  ).map(number);
  const [code, time] = line(
    /^The clock run out, the outcome (\u2212\d+), plays (\d+)/m,
    "the clock run out",
  ).map(number);
  const [volume] = line(
    /^The two calls play at (\d+) with no tag on the level start's vector of nothing/m,
    "the endings' calls",
  ).map(number);
  const [wrong, failed] = line(
    /^A Simon room failed plays (\d+) at (\d+) with no tag/m,
    "the failed room",
  ).map(number);
  const ships = japanese.moments;
  assert.deepEqual(
    ENDINGS.map((name) => ships[name]),
    [
      { number: done, volume },
      { number: perfect, volume },
      { number: time, volume },
      { number: wrong, volume: failed },
    ],
  );
  assert.equal(code, objects.motion.play.ending.time);
  for (const table of [base, pal])
    assert.deepEqual(
      ENDINGS.map((name) => table.moments[name]),
      ENDINGS.map(() => null),
    );
  const [numbers, samples, unplayed, sample] = line(
    /^The table takes ((?:\d+, )*\d+ and \d+) to samples ((?:\d+, )*\d+ and \d+), one-shots the US bank lacks .*?, and (\d+) to sample (\d+), which no call plays\.$/m,
    "the endings' samples",
  );
  assert.deepEqual(
    list(numbers).map(number),
    ENDINGS.map((name) => ships[name].number),
  );
  assert.deepEqual(
    list(samples).map(number),
    list(numbers).map((n) => japanese.table[number(n)]),
  );
  for (const s of list(samples).map(number)) {
    assert.equal(japanese.samples[s].loop, null, `sample ${s}`);
    assert.notDeepEqual(base.samples[s], japanese.samples[s], `sample ${s}`);
  }
  assert.equal(japanese.table[number(unplayed)], number(sample));
  const played = [
    ...momentsIn(japanese.types),
    ...momentsIn(japanese.kinds),
    ...Object.values(japanese.moments),
  ].map((s) => s.number);
  assert.ok(!played.includes(number(unplayed)));
});

/** The groups of the line of sound.md's "The game's end" that `pattern` matches. */
const overLine = (pattern, what) => {
  const at = sound.indexOf("\n## The game's end\n");
  assert.ok(at >= 0, "sound.md has no section on the game's end");
  const m = pattern.exec(sound.slice(at));
  assert.ok(m, `sound.md's game's end has no line on ${what} matching ${pattern}`);
  return m.slice(1);
};

test("sound.md's game's end plays the number at the volume every disc's table ships, untagged, to a one-shot, its count, its fade and its lags by each death as each table ships them", () => {
  const { over } = moments;
  const [played, volume] = overLine(
    /^As the end screen turns from a death's lettering to Game Over!, it plays (\d+) at (\d+) with no tag/m,
    "the call",
  ).map(number);
  assert.deepEqual(Object.keys(over), ["number", "volume", "laid", "rise", "full", "fall", "lag"]);
  assert.deepEqual([over.number, over.volume, over.tag], [played, volume, undefined]);
  const [sampled, sample] = overLine(
    /^The table takes (\d+) to sample (\d+), a one-shot\.$/m,
    "the sample",
  ).map(number);
  assert.deepEqual([sampled, base.table[sampled]], [played, sample]);
  assert.equal(base.samples[sample].loop, null);
  const [rise] = overLine(
    /^Each pass the routine counts a word at `0x[0-9a-f]+` up by (\d+) while it stands under/m,
    "the count",
  ).map(number);
  const [full, fall] = overLine(
    /^It holds the fade at nothing and at (\d+) .*?; in state 2 it lowers the fade by (\d+) a pass/m,
    "the fade",
  ).map(number);
  assert.deepEqual([over.rise, over.full, over.fall], [rise, full, fall]);
  overLine(
    /^Just ahead of a level's start the game loop calls a routine whose last call lays the end screen's state and its count at nothing .*?, so every level opens with the count at nothing/m,
    "the count laid",
  );
  assert.equal(over.laid, 0);
  const { ending } = objects.motion.play;
  const byCode = (a, b) => a - b;
  const deaths = Object.values(ending)
    .filter((code) => code < 0 && code !== ending.simon)
    .sort(byCode);
  const lagsOf = (table) => Object.keys(table.moments.over.lag).map(Number).sort(byCode);
  const [lag, acid] = overLine(
    /, so the fade lags the count by (\d+)\.\n\nIt draws the lettering at index \d+, .*?, so after a death by acid the fade lags the count by (\d+)\.$/m,
    "the lags",
  ).map(number);
  const [palLag] = overLine(
    /^The PAL disc's end screen is the US one .*?, so its fade lags the count by (\d+)/m,
    "the PAL lag",
  ).map(number);
  for (const [table, death] of [
    [base, lag],
    [pal, palLag],
  ]) {
    assert.deepEqual(lagsOf(table), deaths);
    for (const code of deaths)
      assert.equal(table.moments.over.lag[code], code === ending.acid ? acid : death, `${code}`);
  }
  assert.deepEqual({ ...pal.moments.over, lag: null }, { ...over, lag: null });
  overLine(/^The Japanese disc's end screen is the US one/m, "the Japanese end screen");
  assert.deepEqual(japanese.moments.over, over);
  overLine(
    /^The motion table ships it as the level's own `over` under `sound\.moments`/m,
    "the table",
  );
});

test("sound.md's game's end sounds on the passes of an ending the module gives from each disc's table, from the count a level's start lays and from the count the pause screen lays", () => {
  const { over } = moments;
  const { ending } = objects.motion.play;
  const deaths = Object.keys(over.lag).map(Number);
  const others = deaths.filter((code) => code !== ending.acid);
  const [unpaused, full, fallen, acid] = overLine(
    /^So a game's end on a level never paused since its start sounds on the ending's (\d+)th pass, the outcome's first pass the first, the fade full on the (\d+)rd and below nothing (\d+) passes on, and on the (\d+)th for the acid\.$/m,
    "the passes",
  ).map(number);
  for (const code of others) {
    assert.deepEqual([fullOf(over, code), overOf(over, code)], [full, unpaused], `${code}`);
    assert.equal(overOf(over, code) - fullOf(over, code), fallen);
  }
  assert.equal(overOf(over, ending.acid), acid);
  const [paused, first] = overLine(
    /^The pause screen lays the count at (\d+) .*?, so a game's end on a level paused since its start sounds on the ending's (\d+)th pass, the fade full on the first\.$/m,
    "the pause screen's count",
  ).map(number);
  for (const table of [base, pal, japanese]) {
    const after = { ...table.moments.over, laid: paused };
    for (const code of deaths)
      assert.deepEqual([fullOf(after, code), overOf(after, code)], [1, first], `${code}`);
  }
  const [palUnpaused, palAcid] = overLine(
    /^The PAL disc's end screen .*? its game's end sounds on the ending's (\d+)th pass, and on the (\d+)th for the acid/m,
    "the PAL passes",
  ).map(number);
  for (const code of others) assert.equal(overOf(pal.moments.over, code), palUnpaused, `${code}`);
  assert.equal(overOf(pal.moments.over, ending.acid), palAcid);
  for (const code of deaths)
    assert.equal(overOf(japanese.moments.over, code), overOf(over, code), `${code}`);
});
