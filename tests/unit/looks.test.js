// The looks a patch gives the campaign's places and where the game ends: the places, a program's
// bytes, and the placements that write them, held to the Python placer by the fixture's run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { openAsBlob, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { discs, mapData, releases } from "./fixtures.js";
import { WORLDS } from "../../public/js/format/kwl.js";
import { openDisc } from "../../public/js/format/iso.js";
import {
  OWN,
  alike,
  lookAt,
  looksOf,
  otherLook,
  placeAfter,
  placeOf,
  runOf,
  withLooks,
} from "../../public/js/format/looks.js";
import {
  CHANGED,
  description,
  patchedImage,
  planAll,
  ppf,
  programOn,
  vcdiff,
  verifyAll,
} from "../../public/js/format/patch.js";
import { SECTOR_RAW, USER, USER_OFF, check, crc } from "../../public/js/format/sectors.js";
import {
  EXE,
  EXE_AT,
  PROGRAM,
  SYNTHETIC_FINALS,
  SYNTHETIC_PACK,
  bytesOf,
  streamOf,
  synthetic,
  syntheticImage,
} from "./synthetic.js";

const { run } = JSON.parse(
  readFileSync(fileURLToPath(new URL("../fixtures/patch-digests.json", import.meta.url)), "utf8"),
);
const IMAGE = syntheticImage(EXE);
const TABLE = discs.map((r) => (r.id === "us" ? { ...r, program: PROGRAM } : r));
const BOOT = "/SLUS_007.24";
const SECOND = `${SYNTHETIC_PACK}#1`;
const FINAL = `${SYNTHETIC_FINALS}#1`;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const inflate = async (bytes) => new Uint8Array(inflateSync(bytes));
const bytes = async (blob) => new Uint8Array(await blob.arrayBuffer());
const flipped = (exe, at) => exe.map((v, i) => (i === at ? v ^ 1 : v));
const itemOf = (key, blocks, title, world) => {
  const [pack, slot] = key.split("#");
  return { pack, slot: Number(slot), stream: streamOf(synthetic(blocks, title)), title, world };
};
/** The places whose world is not the disc's own, by the world's name. */
const others = ({ worlds }) =>
  Object.fromEntries([...worlds].flatMap((w, i) => (w === OWN.worlds[i] ? [] : [[i, WORLDS[w]]])));

/** The levels placed over the image, proven through the patched image, with the program it holds. */
async function placed(items, ending, image = IMAGE) {
  const blob = new Blob([image]);
  const planned = await planAll(blob, items, inflate, TABLE, ending);
  const patched = patchedImage(blob, planned.writes);
  const disc = await openDisc(patched);
  await verifyAll(disc, items, planned, inflate);
  const exe = disc.files.has(BOOT) ? await disc.readFile(BOOT) : null;
  return { blob, planned, after: await bytes(patched), exe };
}

test("every slot of the ten worlds and their finals has a place of its own, and a Simon room and a slot past its pack's end none", () => {
  const keys = mapData.levels.map((l) => [l.pack, l.index, l.theme]);
  const rooms = keys.filter(([pack]) => placeOf(pack, 0) === null);
  assert.deepEqual([...new Set(rooms.map(([pack]) => pack))], ["/HIRO/COPYCAT.PAK"]);
  const places = keys.map(([pack, slot]) => placeOf(pack, slot)).filter((p) => p !== null);
  assert.deepEqual(
    places.sort((a, b) => a - b),
    Array.from(OWN.worlds, (_, i) => i),
  );
  for (const [pack, slot, theme] of keys)
    assert.equal(
      lookAt(pack, slot),
      placeOf(pack, slot) === null ? null : theme,
      `${pack}#${slot}`,
    );
  for (const [pack, slot] of [
    ["/HIRO/HIRO.PAK", 20],
    ["/HELL/HELLFI.PAK", 2],
    ["/HIRO/OTHER.PAK", 0],
  ])
    assert.equal(placeOf(pack, slot), null, `${pack}#${slot}`);
  assert.equal(placeOf("/hills/hills.pak", 3), 23);
});

test("a level shows another look only in a slot of the campaign whose world is not its own", () => {
  assert.equal(otherLook("/HIRO/HIRO.PAK", 1, "HELL"), true);
  assert.equal(otherLook("/HIRO/HIRO.PAK", 1, "HIRO"), false);
  assert.equal(otherLook("/MARS/MARSFI.PAK", 1, "HIRO"), true);
  assert.equal(otherLook("/HIRO/COPYCAT.PAK", 1, "HELL"), false);
  assert.equal(otherLook("/HIRO/HIRO.PAK", 1, undefined), false);
});

test("the levels are a run where they fill the campaign from its first on, in any order, with one of its own after them", () => {
  const first = (n) => Array.from({ length: n }, (_, i) => placeAfter(i));
  const [bonus, hidden, final] = [
    placeOf("/HIRO/HIRO.PAK", 15),
    placeOf("/HIRO/HIRO.PAK", 19),
    placeOf("/HIRO/HIROFI.PAK", 0),
  ];
  for (const [places, n] of [
    [first(1), 1],
    [first(10).reverse(), 10],
    [first(31), 31],
    [first(149), 149],
    [first(150), 0],
    [first(4).slice(1), 0],
    [[...first(4), placeAfter(5)], 0],
    [[...first(2), ...first(2)], 0],
    [[...first(3), bonus, hidden, final, null], 3],
    [[bonus, null], 0],
    [[], 0],
  ])
    assert.equal(runOf(places), n, places.join());
  assert.deepEqual([14, 15, 16, 149].map(placeAfter), [14, 20, 21, 194]);
});

test("the program's check is the disc's own over any bytes", () => {
  assert.equal(crc(bytesOf("123456789")), 0x6ec2edc4);
  assert.equal(crc(new Uint8Array(0)), 0);
});

test("a program shows its own looks as the disc has it, what a patch laid after one, and none where it is neither", () => {
  assert.equal(looksOf(EXE, PROGRAM), OWN);
  const looks = { worlds: OWN.worlds.slice(), ending: placeAfter(2) };
  looks.worlds[1] = WORLDS.indexOf("HELL");
  const exe = withLooks(EXE, PROGRAM, looks);
  assert.deepEqual(looksOf(exe, PROGRAM), looks);
  assert.deepEqual(others(looksOf(exe, PROGRAM)), { 1: "HELL" });
  assert.deepEqual(looksOf(withLooks(exe, PROGRAM, OWN), PROGRAM), OWN);
  for (const { at } of PROGRAM.code) assert.equal(looksOf(flipped(exe, at), PROGRAM), null);
  assert.equal(looksOf(flipped(EXE, PROGRAM.table), PROGRAM), null);
  assert.equal(looksOf(EXE.subarray(0, 3080), PROGRAM), null);
  assert.equal(alike(looks, { ...looks, worlds: looks.worlds.slice() }), true);
  assert.equal(alike(looks, { ...looks, ending: null }), false);
  assert.equal(alike(looks, { ...looks, worlds: OWN.worlds }), false);
});

test("a run of levels of three worlds, its looks and its end are the image and the patches the Python placer writes", async () => {
  assert.deepEqual(run.program, PROGRAM);
  assert.equal(run.executable, EXE_AT);
  assert.equal(sha256(IMAGE), run.image);
  const items = run.items.map((i) => itemOf(`${i.pack}#${i.slot}`, i.blocks, i.title, i.world));
  assert.equal(runOf(items.map((i) => placeOf(i.pack, i.slot))), run.ending);
  const { blob, planned, after, exe } = await placed(items, run.ending);
  assert.deepEqual(
    planned.writes.map(([lba]) => lba),
    run.sectors,
  );
  assert.equal(sha256(after), run.patched);
  const patch = await ppf(blob, planned.writes, description(items.map((i) => i.title)));
  assert.equal(sha256(patch), run.ppf);
  assert.equal(sha256(await vcdiff(blob, planned.writes)), run.xdelta);
  assert.deepEqual(looksOf(exe, PROGRAM), planned.looks);
  assert.equal(planned.looks.ending, placeAfter(run.ending));
  for (const i of items) assert.equal(lookAt(i.pack, i.slot, planned.looks), i.world);
});

test("the program is written only where a look or the end differs from what it has, each sector under its own subheader", async () => {
  const own = [itemOf(SECOND, 4, "Second", "HIRO"), itemOf(FINAL, 5, "Final")];
  for (const ending of [null, 0]) {
    const { planned, exe } = await placed(own, ending);
    assert.equal(planned.program, null);
    assert.ok(alike(planned.looks, OWN));
    assert.deepEqual(exe, EXE);
  }
  const { planned, after } = await placed([itemOf(SECOND, 4, "Second", "HELL")], null);
  const written = planned.writes.filter(([lba]) => lba >= EXE_AT);
  assert.deepEqual(
    written.map(([lba]) => lba),
    [EXE_AT, EXE_AT + 1],
  );
  const head = (image, lba) => image.slice(lba * SECTOR_RAW, lba * SECTOR_RAW + USER_OFF);
  for (const [lba, raw] of written) {
    assert.ok(check(raw));
    assert.deepEqual(head(after, lba), head(IMAGE, lba));
    const at = (lba - EXE_AT) * USER;
    assert.deepEqual(
      raw.slice(USER_OFF, USER_OFF + USER),
      planned.program.bytes.slice(at, at + USER),
    );
  }
});

test("an image patched before keeps the looks and the end a patch does not name", async () => {
  const second = itemOf(SECOND, 4, "Second", "HELL");
  const before = await placed([second], 2);
  for (const [items, ending, looks, end] of [
    [[itemOf(FINAL, 5, "Final", "MARS")], null, { 1: "HELL", 201: "MARS" }, 2],
    [[itemOf(FINAL, 5, "Final", "MARS")], 0, { 1: "HELL", 201: "MARS" }, null],
    [[itemOf(`${SYNTHETIC_PACK}#0`, 3, "First", "HIRO")], 1, { 1: "HELL" }, 1],
    [[itemOf(SECOND, 6, "Second")], null, {}, 2],
  ]) {
    const { planned } = await placed(items, ending, before.after);
    assert.deepEqual(others(planned.looks), looks);
    assert.equal(planned.looks.ending, end && placeAfter(end));
  }
  const again = await placed([second], 2, before.after);
  assert.equal(again.planned.program, null);
});

test("a program that is not the disc's is left alone, and said where a look or the end was asked for", async () => {
  const changed = syntheticImage(flipped(EXE, PROGRAM.code[0].at));
  for (const image of [changed, syntheticImage()]) {
    for (const [world, ending, warned] of [
      ["HIRO", null, false],
      [undefined, 0, false],
      ["HELL", null, true],
      ["HIRO", 2, true],
    ]) {
      const { planned } = await placed([itemOf(SECOND, 4, "Second", world)], ending, image);
      assert.equal(planned.looks, null);
      assert.equal(planned.program, null);
      assert.equal(planned.warnings.includes(CHANGED), warned);
      assert.ok(planned.writes.every(([lba]) => lba < EXE_AT));
    }
  }
});

test("the verifier refuses a program that is not the plan's", async () => {
  const items = [itemOf(SECOND, 4, "Second", "HELL")];
  const blob = new Blob([IMAGE]);
  const planned = await planAll(blob, items, inflate, TABLE);
  const short = planned.writes.filter(([lba]) => lba !== EXE_AT);
  await assert.rejects(
    verifyAll(await openDisc(patchedImage(blob, short)), items, planned, inflate),
    { message: `${BOOT} does not read back as planned` },
  );
});

for (const [id, name] of [
  ["us", "KULA_DISC"],
  ["eu", "KULA_DISC_EU"],
  ["jp", "KULA_DISC_JP"],
]) {
  test(
    `the ${id} disc's own program takes the looks and the end its release's file sets, and reads back`,
    { skip: !process.env[name] && `needs the disc under $${name}` },
    async () => {
      const entry = releases.find((r) => r.id === id);
      const blob = await openAsBlob(process.env[name]);
      const items = [
        itemOf("/HIRO/HIRO.PAK#0", 3, "First", "HELL"),
        itemOf("/HIRO/HIRO.PAK#1", 4, "Second", "HIRO"),
      ];
      const planned = await planAll(blob, items, inflate, releases, 2);
      assert.deepEqual(planned.warnings, []);
      assert.ok(alike((await programOn(await openDisc(blob), entry)).looks, OWN));
      const after = await openDisc(patchedImage(blob, planned.writes));
      await verifyAll(after, items, planned, inflate);
      const { looks } = await programOn(after, entry);
      assert.ok(alike(looks, planned.looks));
      assert.deepEqual([others(looks), looks.ending], [{ 0: "HELL" }, placeAfter(2)]);
    },
  );
}
