import { test } from "node:test";
import assert from "node:assert/strict";
import { releases } from "./fixtures.js";
import { BASE, setCurrent, setReleases } from "../../public/js/viewer/release.js";
import { NEUTRAL, atlasFor, landed, paintPieces } from "../../public/js/viewer/draw/atlas.js";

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

/** A canvas that notes what is asked of it, its transform `base` to begin with, and the canvases
    a paint makes beside it, each noting what is drawn on it. */
function recording(t, base = [2, 0, 0, 2, 3, 5]) {
  const made = [];
  globalThis.document = {
    createElement: () => {
      const calls = [];
      made.push(calls);
      const data = new Uint8ClampedArray([40, 80, 120, 255, 60, 100, 140, 255]);
      return {
        getContext: () => ({
          drawImage: (...a) => calls.push(a),
          getImageData: () => ({ data }),
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
          putImageData() {},
        }),
      };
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
    setTransform: (...m) => (matrix = m),
    transform: (...m) => (matrix = times(matrix, m)),
    save: () => kept.push(matrix),
    restore: () => (matrix = kept.pop()),
    createPattern: (image) => ({ image }),
    beginPath: note("beginPath"),
    moveTo: note("moveTo"),
    lineTo: note("lineTo"),
    clip: note("clip"),
    closePath: note("closePath"),
    fill: () =>
      calls.push(["fill", g.fillStyle, matrix, g.globalAlpha, g.globalCompositeOperation]),
    stroke: () =>
      calls.push(["stroke", g.strokeStyle, g.lineWidth, g.globalAlpha, g.globalCompositeOperation]),
    drawImage: (image, ...rect) =>
      calls.push(["drawImage", rect, matrix, g.globalAlpha, g.globalCompositeOperation]),
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    strokeStyle: "#123456",
    lineWidth: 7,
  };
  return { g, calls, made, now: () => matrix, depth: () => kept.length };
}

const count = (calls, name) => calls.filter(([n]) => n === name).length;
const through = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const times = ([a, b, c, d, e, f], [p, q, r, s, u, v]) => [
  a * p + c * q,
  b * p + d * q,
  a * r + c * s,
  b * r + d * s,
  a * u + c * v + e,
  b * u + d * v + f,
];

/** The points of each path a canvas filled, in the order it filled them. */
function filledPaths(calls) {
  const paths = [];
  let path = [];
  for (const [name, x, y] of calls) {
    if (name === "beginPath") path = [];
    else if (name === "moveTo" || name === "lineTo") path.push(x, y);
    else if (name === "fill") paths.push(path);
  }
  return paths;
}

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
  paintPieces(paper.g, outline, one, sk, 0, 1, base);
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
  paintPieces(other.g, outline, cells, sk, 0, 1, base);
  assert.equal(count(other.calls, "clip"), 1);
  assert.equal(count(other.calls, "fill"), cells.length);
  assert.ok(
    other.calls.findIndex(([n]) => n === "clip") < other.calls.findIndex(([n]) => n === "fill"),
  );
  assert.deepEqual(other.now(), base);
  assert.equal(other.depth(), 0);
});

test("under a lens, where the paint is told to, a plain texture is laid beneath a hole cut for its face: the outline filled out of what the canvas holds by as much as the face shows, each piece's whole texels laid under what is left through the piece's map, and what the canvas draws with put back; a face too thin for its texture's edge to reach round it has its rim stroked under the hole in the texture's mean colour, and a texture that is added keeps its pattern", (t) => {
  const base = [2, 0, 0, 2, 3, 5];
  const sk = { atlas: { key: "under", img: {} }, tex: 5 };
  const outline = [
    [10, 20],
    [50, 22],
    [54, 60],
    [12, 58],
  ];
  const map = [40, 2, 3, 38, 10, 20];
  const cells = [0, 1, 2, 3].map((k) => {
    const [i, j] = [k % 2, k >> 1];
    const [x, y] = [10 + 20 * i, 20 + 19 * j];
    return {
      ring: [x, y, x + 20, y, x + 20, y + 19, x, y + 19],
      map,
      uv: [i / 2, j / 2, (i + 1) / 2, (j + 1) / 2],
      off: 0.25,
    };
  });
  const paper = recording(t, base);
  paintPieces(paper.g, outline, cells, sk, 0, 0.5, base, true);
  const [cut, ...rest] = paper.calls.filter(([n]) => n === "fill" || n === "drawImage");
  assert.deepEqual(cut.slice(2), [base, 0.5, "destination-out"]);
  assert.equal(count(paper.calls, "clip"), 0);
  assert.equal(count(paper.calls, "stroke"), 0);
  assert.equal(rest.length, cells.length);
  const [, , , size, , gutter] = paper.made[0][0];
  rest.forEach(([name, rect, laid, alpha, how], k) => {
    assert.equal(name, "drawImage");
    assert.deepEqual([alpha, how], [1, "destination-over"]);
    // whole texels of the texture's canvas, drawn where they stand in the texture
    const [sx, sy, sw, sh, dx, dy, dw, dh] = rect;
    assert.ok(rect.every(Number.isInteger), `${rect}`);
    assert.deepEqual([sx - gutter, sy - gutter, sw, sh], [dx, dy, dw, dh]);
    assert.ok(sx >= 0 && sy >= 0 && sx + sw <= size + 2 * gutter && sy + sh <= size + 2 * gutter);
    // through the piece's map: the middle of the cell's share lands where the map takes it
    const [u0, v0, u1, v1] = cells[k].uv;
    const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2];
    const want = through(base, through(map, [u, v]));
    through(laid, [0.5 + u * (size - 1), 0.5 + v * (size - 1)]).forEach((p, i) =>
      close(p, want[i]),
    );
  });
  assert.deepEqual(paper.now(), base);
  assert.deepEqual([paper.g.globalAlpha, paper.g.globalCompositeOperation], [1, "source-over"]);

  // a face a fifth of a pixel thick
  const thin = [
    { ring: [0, 0, 80, 0, 80, 0.1, 0, 0.1], map: [80, 0, 0, 0.1, 0, 0], uv: [0, 0, 1, 1], off: 0 },
  ];
  const sliver = recording(t, base);
  paintPieces(
    sliver.g,
    [
      [0, 0],
      [80, 0],
      [80, 0.1],
      [0, 0.1],
    ],
    thin,
    sk,
    0,
    1,
    base,
    true,
  );
  const stroke = sliver.calls.find(([n]) => n === "stroke");
  assert.deepEqual(stroke.slice(1, 2), ["rgb(50 90 130)"]);
  assert.deepEqual(stroke.slice(3), [1, "destination-over"]);
  assert.ok(stroke[2] * 2 >= 3, `${stroke[2]}`);
  assert.ok(sliver.calls.findIndex(([n]) => n === "closePath") < sliver.calls.indexOf(stroke));
  assert.deepEqual([sliver.g.strokeStyle, sliver.g.lineWidth], ["#123456", 7]);
  assert.deepEqual(sliver.now(), base);

  // a texture added to what is behind it, and a face the near plane cuts, keep the pattern
  for (const [skin, pieces] of [
    [{ ...sk, add: true }, cells],
    [sk, [{ ring: [10, 20, 50, 22, 54, 60], map }]],
  ]) {
    const other = recording(t, base);
    paintPieces(other.g, outline, pieces, skin, 0, 1, base, true);
    assert.equal(count(other.calls, "drawImage"), 0);
    assert.ok(other.calls.filter(([n]) => n === "fill").every(([, style]) => style.image));
  }
});

// a face and its four cells, cut in two a side, each with the face's map
const QUAD = [
  [10, 20],
  [50, 22],
  [54, 60],
  [12, 58],
];
const QUARTERS = [0, 1, 2, 3].map((k) => {
  const [i, j] = [k % 2, k >> 1];
  const [x, y] = [10 + 20 * i, 20 + 19 * j];
  return {
    ring: [x, y, x + 20, y, x + 20, y + 19, x, y + 19],
    map: [40, 2, 3, 38, 10, 20],
    uv: [i / 2, j / 2, (i + 1) / 2, (j + 1) / 2],
  };
});

test("under a lens a face of several pieces that shows what is behind it fills each piece's path as the ring's own points, none past its edges, and leaves the canvas's alpha at 1", (t) => {
  const base = [2, 0, 0, 2, 3, 5];
  const sk = { atlas: { key: "glass", img: {} }, tex: 2 };
  const paper = recording(t, base);
  paintPieces(paper.g, QUAD, QUARTERS, sk, 0, 0.5, base, false);
  assert.deepEqual(
    filledPaths(paper.calls),
    QUARTERS.map(({ ring }) => ring),
  );
  for (const [, pattern, , alpha] of paper.calls.filter(([n]) => n === "fill")) {
    assert.ok(pattern.image);
    assert.equal(alpha, 0.5);
  }
  assert.deepEqual([paper.g.globalAlpha, paper.g.globalCompositeOperation], [1, "source-over"]);
});

test("under a lens a texture that is added, one its colour dims among them, and a face that glows are laid lighter and leave the canvas drawing source-over at an alpha of 1", (t) => {
  const base = [2, 0, 0, 2, 3, 5];
  const sk = { atlas: { key: "blend", img: {} }, tex: 4 };
  const dim = [NEUTRAL / 2, NEUTRAL / 2, NEUTRAL / 2];
  for (const skin of [
    { ...sk, add: true },
    { ...sk, add: true, colour: dim },
    { ...sk, glow: [dim, dim, dim, dim] },
  ]) {
    const paper = recording(t, base);
    paintPieces(paper.g, QUAD, QUARTERS, skin, 0, 1, base, false);
    const drawn = paper.calls.filter(([n]) => n === "fill" || n === "drawImage");
    assert.equal(drawn.at(-1).at(-1), "lighter");
    if (skin.colour) for (const call of drawn) assert.ok(call.at(-2) < 1, `${call.at(-2)}`);
    assert.deepEqual([paper.g.globalAlpha, paper.g.globalCompositeOperation], [1, "source-over"]);
    assert.deepEqual(paper.now(), base);
    assert.equal(paper.depth(), 0);
  }
});
