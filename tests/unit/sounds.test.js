import { test } from "node:test";
import assert from "node:assert/strict";
import { annotations, mapData, objects, releases } from "./fixtures.js";
import { state } from "../../public/js/viewer/state.js";
import {
  flip,
  levelMarkers,
  markerCircuit,
  setAnnotations,
  setObjects,
  soundTable,
} from "../../public/js/viewer/data.js";
import { BASE, setCurrent, setReleases } from "../../public/js/viewer/release.js";
import {
  gainOf,
  kindMoments,
  levelOf,
  momentsOf,
  rateOf,
  sampleOf,
} from "../../public/js/viewer/sounds.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

setObjects(objects);
setReleases(releases);
setAnnotations(annotations);
const [, eu, jp] = releases;
const base = objects.motion.sound;
const LESSON = mapData.levels.find((l) => l.pack === "/HIRO/HIRO.PAK" && l.index === 19);
const thing = (type) => ({ face: 0, type, f: [], variant: null });
const named = (entry) => Object.entries(entry).map(([name, moment]) => ({ name, ...moment }));

test("a number takes the sample the table names, none where it names none, and a number past the table is a sample itself", (t) => {
  t.after(() => setCurrent(BASE));
  for (const id of ["us", "jp"]) {
    setCurrent(id);
    const { table } = soundTable();
    table.forEach((sample, n) =>
      assert.equal(sampleOf(n), sample < 0 ? null : sample, `${id} ${n}`),
    );
    assert.equal(sampleOf(table.length), table.length, id);
  }
  setCurrent("jp");
  assert.ok(jp.objects.motion.sound.table.some((s, n) => s !== (base.table[n] ?? -1)));
});

test("a note plays at the pitch the table gives it over the pitch it gives the sample note, its own rate on the sample note and flatter on the PAL disc below it", (t) => {
  t.after(() => setCurrent(BASE));
  for (const id of ["us", "eu", "jp"]) {
    setCurrent(id);
    const { pitch } = soundTable();
    assert.equal(rateOf(pitch.sample), 1, id);
    for (const note of [0x0d00, 0x1900, 0x2200])
      assert.equal(rateOf(note), pitch.notes[note >> 8] / pitch.notes[pitch.sample >> 8], id);
  }
  const at = (id, note) => (setCurrent(id), rateOf(note));
  assert.ok(at("eu", 0x2200) < at("us", 0x2200));
  assert.ok(at("us", 0x0d00) < at("us", 0x1900));
  assert.notEqual(eu.objects.motion.sound.pitch.notes, base.pitch.notes);
});

test("a tag past the table's lowers the note by the table's step, and a tag at it does not", () => {
  const { over, step } = base.tag;
  for (const note of [0x1900, 0x2400]) {
    assert.equal(rateOf(note, over + 1), rateOf(note - step));
    assert.equal(rateOf(note, over), rateOf(note));
    assert.ok(rateOf(note, over + 1) < rateOf(note));
  }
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

test("a thing's moments are its type's in the table's order, a key's take before its last, and a thing the game is silent for has none", () => {
  assert.deepEqual(momentsOf(thing(TYPE.KEY)), named(base.types[TYPE.KEY]));
  assert.deepEqual(
    momentsOf(thing(TYPE.KEY)).map((s) => s.name),
    ["take", "last"],
  );
  assert.deepEqual(momentsOf(thing(TYPE.COIN)), named(base.types[TYPE.COIN]));
  for (const type of [TYPE.HEDGEHOG, TYPE.EXIT, TYPE.START])
    assert.deepEqual(momentsOf(thing(type)), [], `type ${type}`);
});

test("a switch's first moment is the throw its next press makes, on while it is off and off while it is on", (t) => {
  t.after(() => state.presses.clear());
  const marker = levelMarkers(LESSON).find((m) => m.face !== null && m.type === TYPE.SWITCH);
  assert.deepEqual(
    momentsOf(marker).map((s) => s.name),
    ["on", "off"],
  );
  flip(markerCircuit(marker), 0);
  assert.deepEqual(
    momentsOf(marker).map((s) => s.name),
    ["off", "on"],
  );
  assert.deepEqual(momentsOf(marker)[0], { name: "off", ...base.types[TYPE.SWITCH].off });
});

test("a block's kind sounds its kind's moments, the crumbling block its break, as a kind's marker does, and a kind the game is silent for has none", () => {
  assert.deepEqual(kindMoments(KIND.CRUMBLING), named(base.kinds[KIND.CRUMBLING]));
  assert.deepEqual(momentsOf({ face: null, kind: KIND.CRUMBLING }), kindMoments(KIND.CRUMBLING));
  for (const kind of [KIND.PLAIN, KIND.FIRE, KIND.SETTINGS])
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

test("the sound table is the disc shown's, the Japanese with its own table and the bank it plays, the PAL with the base's bank", (t) => {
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
