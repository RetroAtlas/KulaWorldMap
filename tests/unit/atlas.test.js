import { test } from "node:test";
import assert from "node:assert/strict";
import { releases } from "./fixtures.js";
import { BASE, setCurrent, setReleases } from "../../public/js/viewer/release.js";
import { atlasFor, landed, paintPieces } from "../../public/js/viewer/draw/atlas.js";

// An image the page would fetch, recorded as it is asked for and landing only
// when the test says so.
const images = [];
globalThis.Image = class {
  constructor() {
    this.listeners = {};
    images.push(this);
  }
  addEventListener(name, fn) {
    this.listeners[name] = fn;
  }
  land() {
    this.naturalWidth = this.naturalHeight = 64;
    this.listeners.load();
  }
};

const asked = (from) => images.slice(from).map((img) => img.src);
const settled = () => new Promise((done) => setTimeout(done, 0));

test("a world never asked for has not landed, and the asking starts no fetch", () => {
  const before = images.length;
  assert.equal(landed("INCA"), false);
  assert.deepEqual(asked(before), []);
  assert.equal(atlasFor("INCA"), null);
  assert.deepEqual(asked(before), ["tex/INCA.png"]);
});

test("a world's atlas has landed once its image has, and no other world's atlas with it", async () => {
  const before = images.length;
  assert.equal(atlasFor("MARS"), null);
  const [img] = images.slice(before);
  assert.equal(landed("MARS"), false);
  img.land();
  await settled();
  assert.equal(landed("MARS"), true);
  assert.ok(atlasFor("MARS").ready);
  assert.equal(landed("HELL"), false);
  assert.deepEqual(asked(before), ["tex/MARS.png"]);
});

test("on a disc that names sheets for the world, the atlas has landed once they are drawn over it, and on another disc once that disc's own atlas has", async (t) => {
  setReleases(releases);
  globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) };
  t.after(() => {
    setCurrent(BASE);
    delete globalThis.document;
  });
  setCurrent("eu");
  const before = images.length;
  assert.equal(landed("HIRO"), false);
  assert.deepEqual(asked(before), []);
  assert.equal(atlasFor("HIRO"), null);
  assert.deepEqual(asked(before), ["tex/HIRO.png", "tex/eu/HIRO.png"]);
  const [base, sheet] = images.slice(before);
  base.land();
  await settled();
  assert.equal(landed("HIRO"), false);
  setCurrent(BASE);
  assert.equal(landed("HIRO"), true);
  setCurrent("eu");
  sheet.land();
  await settled();
  assert.equal(landed("HIRO"), true);
  assert.ok(atlasFor("HIRO").ready);
  setCurrent("jp");
  assert.equal(landed("HIRO"), false);
  assert.deepEqual(asked(before), ["tex/HIRO.png", "tex/eu/HIRO.png"]);
});

/** A canvas that notes what is asked of it, drawing through `base`, and the canvases a paint
    makes beside it, each noting what is drawn on it. */
function recording(t, base = [2, 0, 0, 2, 3, 5]) {
  const made = [];
  globalThis.document = {
    createElement: () => {
      const calls = [];
      made.push(calls);
      return { getContext: () => ({ drawImage: (...a) => calls.push(a) }) };
    },
  };
  t.after(() => delete globalThis.document);
  const calls = [];
  const note =
    (name) =>
    (...a) =>
      calls.push([name, ...a]);
  let matrix = base;
  const kept = [];
  const g = {
    getTransform: () => Object.fromEntries(matrix.map((v, i) => ["abcdef"[i], v])),
    setTransform: (...m) => (matrix = m),
    save: () => kept.push(matrix),
    restore: () => (matrix = kept.pop()),
    createPattern: (image) => ({ image }),
    beginPath: note("beginPath"),
    moveTo: note("moveTo"),
    lineTo: note("lineTo"),
    clip: note("clip"),
    fill: () =>
      calls.push(["fill", g.fillStyle, matrix, g.globalAlpha, g.globalCompositeOperation]),
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
  return { g, calls, made, now: () => matrix, depth: () => kept.length };
}

const count = (calls, name) => calls.filter(([n]) => n === name).length;
const through = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("under a lens a face that stands in one piece is filled once from its texture, its own outline through no clip, and a face in more a piece at a time inside one clip to its outline, the middles of the texture's corner texels where the piece's map takes the unit square's corners", (t) => {
  const base = [2, 0, 0, 2, 3, 5];
  const sk = { atlas: { key: "one", img: {} }, tex: 3 };
  const outline = [
    [10, 20],
    [50, 22],
    [54, 60],
    [12, 58],
  ];
  // a map of the whole square, and the four cells of a face cut in two a side, each with a map
  const map = [40, 2, 3, 38, 10, 20];
  const one = [{ ring: outline.flat(), map, uv: [0, 0, 1, 1] }];
  const paper = recording(t, base);
  paintPieces(paper.g, outline, one, sk, 0, 1);
  assert.equal(count(paper.calls, "clip"), 0);
  assert.equal(count(paper.calls, "fill"), 1);
  assert.equal(count(paper.calls, "moveTo") + count(paper.calls, "lineTo"), outline.length);
  assert.deepEqual(paper.now(), base);
  // the texture's own canvas says where the texture stands on it and how large
  const [, , , size, , gutter] = paper.made[0][0];
  const [, pattern, laid] = paper.calls.find(([n]) => n === "fill");
  assert.ok(pattern.image);
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const texel = [gutter + 0.5 + u * (size - 1), gutter + 0.5 + v * (size - 1)];
    const want = through(base, through(map, [u, v]));
    through(laid, texel).forEach((p, i) => close(p, want[i]));
  }
  const cells = [0, 1, 2, 3].map((k) => {
    const [i, j] = [k % 2, k >> 1];
    const [x, y] = [10 + 20 * i, 20 + 19 * j];
    return {
      ring: [x, y, x + 20, y, x + 20, y + 19, x, y + 19],
      map,
      uv: [i / 2, j / 2, (i + 1) / 2, (j + 1) / 2],
    };
  });
  const other = recording(t, base);
  paintPieces(other.g, outline, cells, sk, 0, 1);
  assert.equal(count(other.calls, "clip"), 1);
  assert.equal(count(other.calls, "fill"), cells.length);
  assert.ok(
    other.calls.findIndex(([n]) => n === "clip") < other.calls.findIndex(([n]) => n === "fill"),
  );
  assert.deepEqual(other.now(), base);
  assert.equal(other.depth(), 0);
});
