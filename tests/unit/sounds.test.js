import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { annotations, mapData, objects, releases } from "./fixtures.js";
import { decodeSample, parseBank } from "../../public/js/viewer/adpcm.js";
import { state } from "../../public/js/viewer/state.js";
import {
  LAST_KEY,
  flip,
  index,
  levelMarkers,
  markerCircuit,
  setAnnotations,
  setObjects,
  soundTable,
} from "../../public/js/viewer/data.js";
import { BASE, setCurrent, setReleases } from "../../public/js/viewer/release.js";
import {
  LATE,
  bankOf,
  deadlineOf,
  followedOf,
  gainOf,
  gainsOf,
  graceOf,
  heardAt,
  inTime,
  kindMoments,
  levelOf,
  meetingOf,
  momentsOf,
  pickedMoment,
  pressedMoment,
  rateOf,
  ringsHall,
  rootOf,
  sampleOf,
  secondsOf,
  sidesOf,
  stopOf,
  voiced,
} from "../../public/js/viewer/sounds.js";
import { KIND, TYPE, cellKey } from "../../public/js/format/lattice.js";

setObjects(objects);
setReleases(releases);
setAnnotations(annotations);
const [, eu, jp] = releases;
const base = objects.motion.sound;
const levelAt = (pack, i) => mapData.levels.find((l) => l.pack === pack && l.index === i);
const LESSON = levelAt("/HIRO/HIRO.PAK", 19);
const thing = (type) => ({ face: 0, type, f: [], variant: null });
// the SPU's rate the table ships, at which a voice plays a sample on its sample note
const SPU = base.rate;
const named = (entry) => Object.entries(entry).map(([name, moment]) => ({ name, ...moment }));

test("a number takes the sample the table names, none where it names none, and a number past the table is a sample itself", (t) => {
  t.after(() => setCurrent(BASE));
  const samples = (id, numbers) => (setCurrent(id), numbers.map((n) => sampleOf(n)));
  assert.deepEqual(samples("us", [30, 37, 0, 115, 118, 120]), [0, 8, null, 28, null, 120]);
  assert.deepEqual(samples("jp", [30, 37, 0, 115, 118, 120, 130]), [0, 8, null, null, 28, 34, 130]);
});

test("a note plays at the pitch the table gives it over the pitch it gives the sample note, its own rate on the sample note and flatter on the PAL disc below it", (t) => {
  t.after(() => setCurrent(BASE));
  const rates = {
    us: [1085 / 4096, 2170 / 4096, 3649 / 4096],
    eu: [1083 / 4096, 2167 / 4096, 3616 / 4096],
    jp: [1085 / 4096, 2170 / 4096, 3649 / 4096],
  };
  for (const id of ["us", "eu", "jp"]) {
    setCurrent(id);
    assert.equal(rateOf(soundTable().pitch.sample), 1, id);
    assert.deepEqual(
      [0x0d00, 0x1900, 0x2200].map((note) => rateOf(note)),
      rates[id],
      id,
    );
  }
});

test("a tag past the table's tag lowers the note by the table's step, and a tag at it does not", () => {
  const { over, step } = base.tag;
  for (const note of [0x1900, 0x2400]) {
    assert.equal(rateOf(note, over + 1), rateOf(note - step));
    assert.equal(rateOf(note, over), rateOf(note));
    assert.ok(rateOf(note, over + 1) < rateOf(note));
  }
});

test("a voice sounds a one-shot for as long as its decoded samples last at the rate its note plays at, longer under a tag past the table's tag, and a loop for ever", () => {
  const bytes = new Uint8Array(readFileSync(new URL(`../../public/${base.bank}`, import.meta.url)));
  for (const [i, { at, end, note }] of parseBank(bytes).entries()) {
    const { pcm, loop } = decodeSample(bytes.subarray(at, end));
    if (loop) {
      assert.equal(secondsOf(i), Infinity, `sample ${i}`);
      continue;
    }
    assert.ok(Math.abs(secondsOf(i) - pcm.length / SPU / rateOf(note)) < 1e-12, `sample ${i}`);
    assert.ok(secondsOf(i, base.tag.over + 1) > secondsOf(i), `sample ${i}`);
  }
});

test("a voice plays its first pass and then its repeat again and again where its sample loops, and a one-shot nothing past its end", () => {
  const note = base.pitch.sample;
  const sound = {
    ...base,
    samples: [
      { note, heard: 280, loop: 28 },
      { note, heard: 280, loop: null },
    ],
  };
  const at = (sample, samples) => Math.round(heardAt(sample, samples / SPU, 0, sound) ?? -1);
  assert.deepEqual(
    [100, 279, 280, 280 + 252, 280 + 252 + 5, 280 + 3 * 252 + 7].map((n) => at(0, n)),
    [100, 279, 280, 280, 285, 287],
  );
  assert.deepEqual([at(1, 279), at(1, 280)], [279, -1]);
});

/** The bytes of the bank under `public/` at `path`. */
const bankAt = (path) =>
  new Uint8Array(readFileSync(new URL(`../../public/${path}`, import.meta.url)));

test("a bank is held as it lands to the table of its disc, and one of another count, or with a sample at another note word, in another shape or out of its shape, is refused", () => {
  for (const sound of [base, eu.objects.motion.sound, jp.objects.motion.sound])
    assert.equal(bankOf(bankAt(sound.bank), sound).length, sound.samples.length, sound.bank);
  const bytes = bankAt(base.bank);
  assert.throws(
    () => bankOf(bankAt(jp.objects.motion.sound.bank), base),
    /samples where the table/,
  );
  const otherwise = (i, change) => ({
    ...base,
    samples: base.samples.map((s, k) => (k === i ? { ...s, ...change } : s)),
  });
  const loop = base.samples.findIndex((s) => s.loop !== null);
  for (const [i, change] of [
    [3, { note: base.samples[3].note + 256 }],
    [3, { heard: base.samples[3].heard - 1 }],
    [loop, { loop: null }],
  ])
    assert.throws(() => bankOf(bytes, otherwise(i, change)), new RegExp(`sample ${i} is not`));
  const broken = bytes.slice();
  broken[parseBank(bytes)[5].at] = 1;
  assert.throws(() => bankOf(broken, base), /block 0 is not nothing/);
});

test("a pick's or a press's sound waiting on its bank past its allowance is dropped, Play sound waits on as long as the bank takes, and Play sound asked while a pick's sound of the same moment waits keeps that sound waiting as long", () => {
  const picked = deadlineOf(1000, LATE);
  assert.equal(inTime(picked, 1000 + LATE), true);
  assert.equal(inTime(picked, 1000 + LATE + 1), false, "the pick's dropped");
  const pressed = deadlineOf(1200, Infinity, picked);
  assert.equal(inTime(pressed, 1000 + 100 * LATE), true, "the press's waits on");
  assert.equal(deadlineOf(1300, LATE, pressed), pressed, "and a pick after it shortens nothing");
});

test("a pick's or a press's sound begun on a context that does not run gives the context the rest of its allowance to run in, a sound begun on a context that runs waits on nothing, and a sound Play sound asks for waits as long as the context takes", () => {
  const picked = deadlineOf(1000, LATE);
  assert.equal(graceOf(picked, 1200, false), LATE - 200);
  assert.equal(graceOf(picked, 1000 + LATE, false), 0, "begun at its deadline, it has no wait");
  assert.equal(graceOf(picked, 1200, true), null);
  assert.equal(graceOf(deadlineOf(1000, Infinity), 1200, false), null, "Play sound's sound");
  assert.equal(graceOf(deadlineOf(1200, Infinity, picked), 1300, false), null, "one it took over");
});

test("a moment's level is its volume times the options' level over the divisor, toward nothing, and its gain that level over the full side, nothing below nothing", () => {
  const moment = base.types[TYPE.COIN].take;
  assert.equal(base.level.options, base.level.over);
  assert.equal(levelOf(moment), moment.volume);
  assert.equal(gainOf(moment), moment.volume / base.full);
  const quieter = { ...base, level: { options: 5, over: 12 } };
  assert.equal(levelOf({ volume: 7001 }, quieter), 2917);
  assert.equal(levelOf({ volume: -7001 }, quieter), -2917);
  assert.equal(gainOf({ volume: -7001 }, quieter), 0);
  assert.ok(gainOf(moment) > 0 && gainOf(moment) < 1);
});

test("the call takes its distance by libgte's root, exact on a power of four and never past the true root, which it falls short of more often than not", () => {
  for (const sum of [0, 1, 4, 16, 2 ** 24, 2 ** 30]) assert.equal(rootOf(sum), Math.sqrt(sum));
  assert.equal(rootOf(300 * 300), 298);
  let sums = 0;
  let short = 0;
  for (let sum = 1; sum < 2 ** 31; sum = Math.floor(sum * 1.001) + 1, sums++) {
    const root = rootOf(sum);
    assert.ok(root <= Math.sqrt(sum), `${root} past the root of ${sum}`);
    if (root < Math.floor(Math.sqrt(sum))) short++;
  }
  assert.ok(short > sums / 2, `${short} of ${sums}`);
});

test("a voice's sides fall off linearly with its distance, silent from three times it at the level on, and lean toward the position's x, the right side taking +x", () => {
  const moment = base.types[TYPE.COIN].take;
  const level = levelOf(moment);
  assert.deepEqual(sidesOf(moment, [0, 0, 0]), [level, level], "at the listener");
  assert.deepEqual(sidesOf(moment, [0, 300, 0]), [6106, 6106], "300 off, the root 298");
  assert.deepEqual(sidesOf(moment, [0, 0, -300]), [6106, 6106]);
  assert.deepEqual(sidesOf(moment, [300, 0, 0]), [4058, 8154], "to the right");
  assert.deepEqual(sidesOf(moment, [-300, 0, 0]), [8154, 4058], "to the left");
  assert.deepEqual(sidesOf(moment, [1000, 0, 0]), [2668, 5338]);
  const [near] = sidesOf(moment, [0, 1024, 0]);
  const [far] = sidesOf(moment, [0, 2048, 0]);
  assert.equal(level - far, 2 * (level - near), "twice as far, twice the fall-off");
  assert.deepEqual(sidesOf(moment, [0, 2400, 0]), [0, 0], "silent past a third of the level");
  assert.deepEqual(sidesOf({ volume: -10 }, [0, 0, 0]), [0, 0], "and at a level below nothing");
});

test("a followed voice's sides are the call's sides from the level it kept, each shifted down by the follow's shift, and a side is a gain of the full side, nothing below nothing", () => {
  const moment = base.types[TYPE.COIN].take;
  const { shift } = base.follow;
  for (const at of [
    [0, 0, 0],
    [300, 0, 0],
    [-1000, 300, 50],
  ])
    assert.deepEqual(
      followedOf(moment, at),
      sidesOf(moment, at).map((side) => side >> shift),
    );
  assert.deepEqual(followedOf(moment, [300, 0, 0]), [2029, 4077]);
  assert.deepEqual(gainsOf({ left: 8154, right: -3 }), [8154 / base.full, 0]);
});

// --- what a draw does with a game's voices ------------------------------------------------------

const LOOP = base.samples.findIndex((s) => s.loop !== null);
const SHOT = base.samples.findIndex((s) => s.loop === null);
const HZ = objects.motion.hz;
const ALLOWED = { on: true, landed: true, running: true, waking: false, held: false };
/** A voice of a game's table as play keeps one, of `sample`, called on frame nothing. */
const voiceOf = (sample, more = {}) => ({
  number: 1,
  sample,
  start: 0,
  tag: base.tag.none,
  left: 7000,
  right: 7000,
  cut: null,
  free: null,
  reverb: false,
  ...more,
});
/** A table of `voices` standing at frame `time`. */
const tableOf = (voices, time = 0) => ({ voices, time, hz: HZ });
const begins = (out) => out.starts.map((s) => [s.v, s.at]);

test("a draw starts a voice new to the table at its gains and its sample's rate, and once, a one-shot as far into its sample as the table's frames since its call have taken where those are as many as the passes that free a voice after its sound's end", () => {
  const v = voiceOf(SHOT, { left: 8000, right: 4000, tag: base.tag.over + 1 });
  const late = base.passes.ended;
  const table = tableOf([v, null], late);
  const seen = new Map();
  const out = voiced(seen, table, ALLOWED);
  assert.deepEqual(out, {
    starts: [
      {
        v,
        at: heardAt(SHOT, late / HZ, v.tag),
        rate: rateOf(base.samples[SHOT].note, v.tag),
        gains: gainsOf(v),
      },
    ],
    stops: [],
    fades: [],
    moves: [],
  });
  assert.notEqual(out.starts[0].at, 0);
  assert.deepEqual(voiced(seen, table, ALLOWED).starts, []);
});

test("a one-shot a frame past its call starts at its sample's beginning, as every one-shot does that stands fewer frames past its call than the passes that free a voice after its sound's end, where a loop as late starts as far into its sample as those frames have taken", () => {
  assert.ok(base.passes.ended > 1, "a frame late");
  for (let late = 1; late < base.passes.ended; late++) {
    const shot = voiceOf(SHOT);
    const loop = voiceOf(LOOP);
    const out = voiced(new Map(), tableOf([shot, loop], late), ALLOWED);
    assert.deepEqual(
      begins(out),
      [
        [shot, 0],
        [loop, heardAt(LOOP, late / HZ)],
      ],
      `${late} late`,
    );
    assert.notEqual(heardAt(LOOP, late / HZ), 0, `${late} late`);
  }
});

test("under the PAL disc's table a draw starts a voice as far into its sample as its frames have taken at that table's frames a second, further than as many frames take at the base's rate", () => {
  const { hz, sound } = eu.objects.motion;
  assert.notEqual(hz, HZ);
  const sampleAt = (loops) => sound.samples.findIndex((s) => (s.loop !== null) === loops);
  const shot = voiceOf(sampleAt(false), { tag: sound.tag.none });
  const loop = voiceOf(sampleAt(true), { tag: sound.tag.none });
  const late = sound.passes.ended;
  const out = voiced(new Map(), { voices: [shot, loop], time: late, hz }, ALLOWED, sound);
  const at = (v, rate) => heardAt(v.sample, late / rate, v.tag, sound);
  assert.deepEqual(begins(out), [
    [shot, at(shot, hz)],
    [loop, at(loop, hz)],
  ]);
  for (const v of [shot, loop]) assert.ok(at(v, hz) > at(v, HZ), `sample ${v.sample}`);
});

test("a one-shot new to the table while the switch is off, the bank is on its way or the context neither runs nor is waking is never heard late, where a loop starts once all three allow, as far into its repeat as its frames have taken", () => {
  for (const not of ["on", "landed", "running"]) {
    const shot = voiceOf(SHOT);
    const loop = voiceOf(LOOP);
    const table = tableOf([shot, loop]);
    const seen = new Map();
    assert.deepEqual(voiced(seen, table, { ...ALLOWED, [not]: false }).starts, [], not);
    table.time = 90;
    assert.deepEqual(begins(voiced(seen, table, ALLOWED)), [[loop, heardAt(LOOP, 90 / HZ)]], not);
  }
});

test("a voice new to the table while the context is waking starts as it would on a context that runs, and a one-shot new once the wait is over with the context still not running is never heard", () => {
  const table = tableOf([voiceOf(SHOT), voiceOf(LOOP)], 2);
  const waking = { ...ALLOWED, running: false, waking: true };
  const seen = new Map();
  assert.deepEqual(voiced(seen, table, waking), voiced(new Map(), table, ALLOWED));
  assert.equal(voiced(new Map(), table, ALLOWED).starts.length, 2);
  table.voices.push(voiceOf(SHOT, { start: 3 }));
  table.time = 3;
  const over = voiced(seen, table, { ...waking, waking: false });
  assert.deepEqual([over.starts, over.stops, over.fades], [[], [], []]);
  assert.deepEqual(voiced(seen, table, ALLOWED).starts, []);
});

test("while the frames are held a sounding loop fades and a new one waits, a one-shot ringing on and starting as it would, and as they run the loops start as far into their repeat as their frames have taken", () => {
  const shot = voiceOf(SHOT);
  const loop = voiceOf(LOOP);
  const table = tableOf([shot, loop]);
  const seen = new Map();
  voiced(seen, table, ALLOWED);
  const later = voiceOf(LOOP, { start: 10 });
  const fresh = voiceOf(SHOT, { start: 10 });
  table.voices.push(later, fresh);
  table.time = 10;
  const held = voiced(seen, table, { ...ALLOWED, held: true });
  assert.deepEqual([held.fades, held.stops, begins(held)], [[loop], [], [[fresh, 0]]]);
  table.time = 20;
  assert.deepEqual(begins(voiced(seen, table, ALLOWED)), [
    [loop, heardAt(LOOP, 20 / HZ)],
    [later, heardAt(LOOP, 10 / HZ)],
  ]);
});

test("a sounding voice the table sets again moves to its new gains, once, and a voice gone from the table stops and is forgotten", () => {
  const v = voiceOf(LOOP, { tag: 5 });
  const table = tableOf([v]);
  const seen = new Map();
  voiced(seen, table, ALLOWED);
  v.left = 3000;
  assert.deepEqual(voiced(seen, table, ALLOWED).moves, [{ v, gains: gainsOf(v) }]);
  assert.deepEqual(voiced(seen, table, ALLOWED).moves, []);
  table.voices = [null];
  assert.deepEqual(voiced(seen, table, ALLOWED).stops, [v]);
  assert.equal(seen.has(v), false);
});

test("a voice at both sides nothing that carries no tag never starts, a one-shot or a loop, since no follow finds it to raise it, where one at either side above nothing starts, and one under a tag starts at gains of nothing and moves as a follow raises it", () => {
  const nothing = { left: 0, right: 0 };
  const under = voiceOf(SHOT, { left: -3, right: 0 });
  const unheard = [voiceOf(SHOT, nothing), voiceOf(LOOP, nothing), under];
  const sided = [voiceOf(SHOT, { left: 0 }), voiceOf(SHOT, { right: 0 })];
  const hum = voiceOf(LOOP, { ...nothing, tag: base.kinds[KIND.PLATFORM].hum.tag });
  const table = tableOf([...unheard, ...sided, hum]);
  const seen = new Map();
  const starts = voiced(seen, table, ALLOWED).starts.map((s) => [s.v, s.gains]);
  assert.deepEqual(starts, [...sided.map((v) => [v, gainsOf(v)]), [hum, [0, 0]]]);
  assert.deepEqual(
    unheard.map((v) => seen.get(v)),
    [null, null, null],
  );
  table.time = 1;
  [hum.left, hum.right] = followedOf(base.kinds[KIND.PLATFORM].hum, [300, 0, 0]);
  const next = voiced(seen, table, ALLOWED);
  assert.deepEqual([next.starts, next.moves], [[], [{ v: hum, gains: gainsOf(hum) }]]);
  assert.notDeepEqual(gainsOf(hum), [0, 0]);
  table.voices = [];
  assert.deepEqual(voiced(seen, table, ALLOWED).stops, [...sided, hum]);
});

test("a cut voice sounds on until the reaper's passes silence it or a call takes its entry, and then stops, and a cut voice not sounding never starts", () => {
  const v = voiceOf(LOOP);
  const table = tableOf([v]);
  const seen = new Map();
  voiced(seen, table, ALLOWED);
  Object.assign(v, { cut: base.passes.silent, free: base.passes.free });
  const cut = voiced(seen, table, ALLOWED);
  assert.deepEqual([cut.stops, cut.starts], [[], []], "sounding on");
  v.cut = 0;
  assert.deepEqual(voiced(seen, table, ALLOWED).stops, [v], "silenced");
  const taken = voiceOf(LOOP);
  voiced(seen, tableOf([taken]), ALLOWED);
  taken.cut = base.passes.silent;
  const call = voiceOf(SHOT);
  assert.deepEqual(voiced(seen, tableOf([call]), ALLOWED).stops, [taken], "its entry taken");
  const silent = voiceOf(LOOP, { cut: base.passes.silent, free: base.passes.free });
  assert.deepEqual(voiced(new Map(), tableOf([silent]), ALLOWED).starts, [], "never started");
});

test("turning the switch off stops every sounding voice, a loop starting again once it is on and a one-shot never", () => {
  const shot = voiceOf(SHOT);
  const loop = voiceOf(LOOP);
  const table = tableOf([shot, loop]);
  const seen = new Map();
  voiced(seen, table, ALLOWED);
  assert.deepEqual(voiced(seen, table, { ...ALLOWED, on: false }).stops, [shot, loop]);
  table.time = 5;
  assert.deepEqual(begins(voiced(seen, table, ALLOWED)), [[loop, heardAt(LOOP, 5 / HZ)]]);
});

test("a voice whose context has not run since it began stops with no fade, a one-shot begun on a context that did not run is left to its source once the reaper's passes have freed it, and every other voice fades as asked", () => {
  const FADE = 0.25;
  const freed = { passes: base.passes.ended };
  const standing = { passes: base.passes.ended - 1 };
  const [late, unheard] = [true, true];
  assert.equal(stopOf(voiceOf(SHOT, freed), FADE, late, !unheard), null);
  assert.equal(stopOf(voiceOf(SHOT, freed), FADE, late, unheard), 0, "never heard");
  assert.equal(stopOf(voiceOf(SHOT, freed), FADE, !late, unheard), 0, "never heard");
  assert.equal(stopOf(voiceOf(SHOT, freed), FADE, !late, !unheard), FADE, "begun as it ran");
  assert.equal(stopOf(voiceOf(SHOT, standing), FADE, late, !unheard), FADE, "in the table yet");
  assert.equal(stopOf(voiceOf(LOOP, { passes: 0 }), FADE, late, !unheard), FADE, "a loop");
  assert.equal(stopOf(voiceOf(SHOT, freed), FADE, late, !unheard, null), FADE, "no table");
});

test("a one-shot past its sound's end starts nothing, and with no table every voice a draw has seen stops", () => {
  const ended = Math.ceil(secondsOf(SHOT) * HZ) + 1;
  assert.deepEqual(voiced(new Map(), tableOf([voiceOf(SHOT)], ended), ALLOWED).starts, []);
  const voices = [voiceOf(LOOP), voiceOf(SHOT)];
  const seen = new Map();
  voiced(seen, tableOf(voices), ALLOWED);
  assert.deepEqual(voiced(seen, null, ALLOWED).stops, voices);
  assert.equal(seen.size, 0);
});

test("a level rings in the hall where a lethargy pill stands on any of its blocks, and for nothing else a face can hold", () => {
  const holding = (...types) => ({ on: types.map((type, face) => ({ face, type, f: [] })) });
  const others = Object.values(TYPE)
    .flat()
    .filter((type) => type !== TYPE.LETHARGY_PILL);
  assert.equal(ringsHall({ records: [] }), false);
  assert.equal(ringsHall({ records: [holding(...others)] }), false);
  assert.equal(ringsHall({ records: [holding(), holding(TYPE.COIN, TYPE.LETHARGY_PILL)] }), true);
  assert.equal(ringsHall(levelAt("/HIRO/HIRO.PAK", 0)), false);
  assert.equal(ringsHall(LESSON), true);
});

test("a thing's moments are its type's moments in the table's order, a key's take before its last, and a thing the game is silent for has none", () => {
  assert.deepEqual(momentsOf(thing(TYPE.KEY)), named(base.types[TYPE.KEY]));
  assert.deepEqual(
    momentsOf(thing(TYPE.KEY)).map((s) => s.name),
    ["take", "last"],
  );
  assert.deepEqual(momentsOf(thing(TYPE.COIN)), named(base.types[TYPE.COIN]));
  for (const type of [TYPE.HEDGEHOG, TYPE.EXIT, TYPE.START])
    assert.deepEqual(momentsOf(thing(type)), [], `type ${type}`);
});

test("a switch's moments stand in the table's order whatever its state, and the one a pick or a press plays is the throw its next press makes, on while it is off and off while it is on", (t) => {
  t.after(() => state.presses.clear());
  const marker = levelMarkers(LESSON).find((m) => m.face !== null && m.type === TYPE.SWITCH);
  const order = Object.keys(base.types[TYPE.SWITCH]);
  assert.deepEqual(
    momentsOf(marker).map((s) => s.name),
    order,
  );
  assert.equal(meetingOf(marker).name, "on");
  flip(markerCircuit(marker), 0);
  assert.deepEqual(
    momentsOf(marker).map((s) => s.name),
    order,
  );
  assert.deepEqual(meetingOf(marker), { name: "off", ...base.types[TYPE.SWITCH].off });
  assert.deepEqual(meetingOf(thing(TYPE.KEY)), momentsOf(thing(TYPE.KEY))[0]);
});

test("a block's kind sounds its kind's moments, the crumbling block its break, as a kind's marker does, and a kind the game is silent for has none", () => {
  assert.deepEqual(kindMoments(KIND.CRUMBLING), named(base.kinds[KIND.CRUMBLING]));
  assert.deepEqual(momentsOf({ face: null, kind: KIND.CRUMBLING }), kindMoments(KIND.CRUMBLING));
  for (const kind of [KIND.PLAIN, KIND.ACID, KIND.SETTINGS])
    assert.deepEqual(kindMoments(kind), [], `kind ${kind}`);
});

test("a moment that takes no sample or plays at no level is left out, as the game plays nothing for it", () => {
  const { take } = base.types[TYPE.COIN];
  const none = base.table.indexOf(-1);
  const silent = {
    ...base,
    types: { [TYPE.COIN]: { take: { ...take, number: none }, last: { ...take, volume: 0 } } },
  };
  assert.deepEqual(momentsOf(thing(TYPE.COIN), silent), []);
});

/** Stand level `l` in the index the panel reads, and the cell holding a record where `holds` says,
    picked on `face`. */
function picking(l, holds, face) {
  state.data = mapData;
  state.idx = index(l);
  const i = l.records.findIndex(holds);
  const r = l.records[i];
  return { ...state.idx.cells.get(cellKey(r.x, r.y, r.z)), face: face ?? r.on[0]?.face ?? 0 };
}
const alone = (type) => (r) => r.on.length === 1 && r.on[0].type === type;

test("a pick plays the first moment of the thing on the face picked, a key's take and not its last", () => {
  const coin = picking(mapData.levels[0], alone(TYPE.COIN));
  assert.deepEqual(pickedMoment(coin), { name: "take", ...base.types[TYPE.COIN].take });
  const key = picking(mapData.levels[0], alone(TYPE.KEY));
  assert.deepEqual(pickedMoment(key), { name: "take", ...base.types[TYPE.KEY].take });
});

test("a pick of a switch plays the throw its next press makes", (t) => {
  t.after(() => state.presses.clear());
  const c = picking(LESSON, alone(TYPE.SWITCH));
  assert.equal(pickedMoment(c).name, "on");
  const marker = levelMarkers(LESSON).find((m) => m.face !== null && m.type === TYPE.SWITCH);
  flip(markerCircuit(marker), 0);
  assert.equal(pickedMoment(c).name, "off");
});

test("a pick of a face with nothing on it, or a thing the game is silent for, plays the first moment of the block's kind where the ball sounds on it, and nothing on a block the game is silent for", () => {
  const level94 = levelAt("/ATLANT/ATLANT.PAK", 3);
  const crumbling = (r) => r.kind === KIND.CRUMBLING && r.on.length === 0;
  assert.deepEqual(pickedMoment(picking(level94, crumbling, 0)), {
    name: "break",
    ...base.kinds[KIND.CRUMBLING].break,
  });
  const arrow = LESSON.records.flatMap((r) => r.on).find((o) => o.type === TYPE.ARROW);
  const under = level94.records.find(crumbling);
  const arrowed = {
    ...level94,
    records: level94.records.map((r) => (r === under ? { ...r, on: [arrow] } : r)),
  };
  assert.deepEqual(pickedMoment(picking(arrowed, (r) => r.on[0] === arrow)), {
    name: "break",
    ...base.kinds[KIND.CRUMBLING].break,
  });
  const coin = picking(mapData.levels[0], alone(TYPE.COIN));
  assert.equal(pickedMoment({ ...coin, face: (coin.face + 1) % 6 }), null);
  assert.equal(pickedMoment({ ...coin, face: null }), null);
  const exit = picking(mapData.levels[0], (r) => r.kind === KIND.PLAIN && alone(TYPE.EXIT)(r));
  assert.equal(pickedMoment(exit), null);
});

test("a pick of the ball's start plays none of the ball's or the level's own moments", () => {
  const start = picking(mapData.levels[0], (r) => r.on.some((o) => o.type === TYPE.START));
  const face = mapData.levels[0].records
    .find((r) => r.on.some((o) => o.type === TYPE.START))
    .on.find((o) => o.type === TYPE.START).face;
  assert.equal(pickedMoment({ ...start, face }), null);
  assert.ok(Object.keys(base.moments).length > 0);
});

test("a travelling thing, which a pick finds as the cell it started from and the face it stands on, plays its own thing's first moment", () => {
  for (const type of [TYPE.ROLLING_STONE, TYPE.CAPTIVATOR_WANDERING]) {
    const c = picking(LESSON, (r) => r.on.some((o) => o.type === type));
    const face = LESSON.records
      .find((r) => r.on.some((o) => o.type === type))
      .on.find((o) => o.type === type).face;
    assert.deepEqual(pickedMoment({ ...c, face }), { name: "catch", ...base.types[type].catch });
  }
});

test("a switch's press plays its throw from the state it stands in, and the exits' press the last key's opening as it opens them and nothing as it shuts them", (t) => {
  t.after(() => state.presses.clear());
  const marks = levelMarkers(LESSON);
  const marker = marks.find((m) => m.face !== null && m.type === TYPE.SWITCH);
  assert.deepEqual(pressedMoment(marker), { name: "on", ...base.types[TYPE.SWITCH].on });
  flip(markerCircuit(marker), 0);
  assert.deepEqual(pressedMoment(marker), { name: "off", ...base.types[TYPE.SWITCH].off });
  const exit = marks.find((m) => m.face !== null && m.type === TYPE.EXIT);
  assert.deepEqual(pressedMoment(exit), { name: "last", ...base.types[TYPE.KEY].last });
  flip(LAST_KEY, 0);
  assert.equal(pressedMoment(exit), null);
  assert.equal(pressedMoment(null), null);
});

test("the sound table is that of the disc shown, the Japanese with its own table and the bank it plays, the PAL with the base's bank", (t) => {
  t.after(() => setCurrent(BASE));
  assert.equal(soundTable(), base);
  assert.equal(soundTable("jp"), jp.objects.motion.sound);
  setCurrent("eu");
  assert.equal(soundTable(), eu.objects.motion.sound);
  assert.equal(soundTable().bank, base.bank);
  assert.notEqual(soundTable("jp").bank, base.bank);
  setObjects({});
  assert.equal(soundTable(), null);
  assert.deepEqual(momentsOf(thing(TYPE.KEY)), []);
  setObjects(objects);
});
