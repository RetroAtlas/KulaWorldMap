import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, objects } from "./fixtures.js";
import {
  NAMES,
  OFF_LATTICE,
  index,
  markerCircuit,
  markerDestination,
  markerFacing,
  markerLabel,
  markerNumber,
  markerState,
} from "../../public/js/viewer/data.js";
import { hasFace } from "../../public/js/viewer/draw/blocks.js";
import { FACE_NORMAL, SIDE, cellKey, KIND } from "../../public/js/format/lattice.js";
import {
  CAPS,
  DISC_MAX,
  FORMAT,
  LINK_RECORDS,
  inner,
  writeKwl,
} from "../../public/js/format/kwl.js";
import { DRAFT_PACK, fromLevel, setBlock, toLevel } from "../../public/js/format/project.js";
import {
  COUNTERS,
  capsOf,
  counts,
  describe,
  overCaps,
  playsAs,
  recordOverflow,
  validate,
} from "../../public/js/format/checks.js";
import {
  COIN,
  HIDES,
  START,
  SWITCH,
  TELEPORTER,
  WANDERING,
  coin,
  errors,
  level,
  plain,
  project,
  start,
  texts,
  warnings,
} from "./project-doc.js";

// --- the shipped levels --------------------------------------------------------------

test("every shipped level validates with no error and plays as the game plays it", () => {
  const bonus = mapData.levels.filter(
    (l) => [15, 16, 17].includes(l.index) && !/FI\.PAK/.test(l.pack),
  );
  const hidden = mapData.levels.filter((l) =>
    l.records.some((r) => r.kind === KIND.SETTINGS && r.type === 1),
  );
  assert.deepEqual([bonus.length, hidden.length], [30, 10]);
  assert.ok(mapData.levels.some((l) => l.pack === objects.skins.copycat));
  for (const l of mapData.levels) {
    const p = fromLevel(l);
    assert.deepEqual(texts(validate(p, HIDES, NAMES), "error"), [], l.name);
    assert.equal(p.simon, l.pack === objects.skins.copycat, l.name);
    const plays = playsAs(p);
    if (hidden.includes(l))
      assert.equal(
        plays,
        "Plays as a hidden level, with the glass ball on half-seen blocks.",
        l.name,
      );
    else if (bonus.includes(l))
      assert.equal(plays, "Plays as a bonus level since it has no key.", l.name);
    else if (l.pack === objects.skins.copycat)
      assert.equal(plays, "Plays as a Simon room.", l.name);
    else assert.equal(plays, "Plays as an arcade level.", l.name);
  }
});

test("the face count is the renderer's rule, replayed over every shipped level", () => {
  for (const l of mapData.levels) {
    const p = fromLevel(l);
    const drawn = toLevel(p, 1);
    const idx = index(drawn);
    let faces = 0;
    for (const c of idx.cells.values()) {
      if (!inner(c.x) || !inner(c.y) || !inner(c.z)) continue;
      const r = c.v === OFF_LATTICE ? null : idx.records.get(cellKey(c.x, c.y, c.z))?.[0];
      if (r?.kind === KIND.PLATFORM) {
        faces += 4 * r.length + 2;
        continue;
      }
      faces += FACE_NORMAL.filter((_, g) => hasFace(idx, c, g)).length;
    }
    assert.equal(counts(p, HIDES).faces, faces, l.name);
  }
});

test("a crumbling block builds all six faces, those against a block it hides behind unseen", () => {
  const row = [KIND.PLAIN, KIND.CRUMBLING, KIND.CRUMBLING, KIND.PLAIN].map((kind, i) =>
    plain([10 + i, 10, 10], kind),
  );
  assert.equal(counts(project(row), HIDES).faces, 24);
  const walled = FACE_NORMAL.map((n) => plain([10 + n[0], 10 + n[1], 10 + n[2]]));
  walled.push(plain([10, 10, 10], KIND.CRUMBLING));
  const idx = index(toLevel(project(walled), 1));
  const inside = idx.cells.get(cellKey(10, 10, 10));
  assert.ok(FACE_NORMAL.every((_, g) => hasFace(idx, inside, g)));
  assert.equal(counts(project(walled), HIDES).blocks, 7);
});

test("the disc's maxima are the most any shipped level counts, counter by counter", () => {
  const most = Object.fromEntries(COUNTERS.map((what) => [what, 0]));
  for (const l of mapData.levels) {
    const n = counts(fromLevel(l), HIDES);
    for (const what of COUNTERS) most[what] = Math.max(most[what], n[what]);
  }
  assert.deepEqual(DISC_MAX, most);
});

test("a template drawn as the game would load it shows the shipped level's markers", () => {
  // The one level whose pickups the disc left unnumbered; the writer numbers them.
  const UNNUMBERED = new Set(["BONUS 30"]);
  const unnumbered = [];
  const seen = (m, l) => ({
    id: m.id,
    face: m.face,
    label: markerLabel(m),
    facing: m.face === null ? null : markerFacing(m),
    state: m.face === null ? null : markerState(m),
    circuit: m.face === null ? null : markerCircuit(m),
    to: m.face === null ? null : markerDestination(m, l),
    span:
      m.face === null && (m.kind === KIND.PLATFORM || m.kind === KIND.LASER)
        ? m.f.slice(0, 8)
        : null,
    phase: m.face === null && m.kind === 7 ? m.f[0] : null,
  });
  for (const l of mapData.levels) {
    const p = fromLevel(l);
    const drawn = toLevel(p, 3);
    assert.deepEqual(
      [drawn.pack, drawn.index, drawn.draft, drawn.theme],
      [DRAFT_PACK, 3, 3, l.theme],
    );
    const want = index(l);
    const got = index(drawn);
    const keep = (m) => m.face !== null || m.kind !== KIND.SETTINGS;
    const cells = [...want.markers.keys()].filter((k) => want.markers.get(k).some(keep)).sort();
    const drawnCells = [...got.markers.keys()].filter((k) => got.markers.get(k).some(keep)).sort();
    assert.deepEqual(drawnCells, cells, l.name);
    let numbersDiffer = false;
    for (const k of cells) {
      const a = want.markers.get(k).filter(keep);
      const b = got.markers.get(k).filter(keep);
      assert.deepEqual(
        b.map((m) => seen(m, drawn)),
        a.map((m) => seen(m, l)),
        `${l.name} at ${k}`,
      );
      a.forEach((m, i) => {
        if (m.face !== null && markerNumber(m) !== markerNumber(b[i])) numbersDiffer = true;
      });
    }
    if (numbersDiffer) unnumbered.push(l.name);
    assert.deepEqual([...got.beamCells.keys()].sort(), [...want.beamCells.keys()].sort(), l.name);
    assert.deepEqual([...got.railCells.keys()].sort(), [...want.railCells.keys()].sort(), l.name);
  }
  assert.deepEqual(new Set(unnumbered), UNNUMBERED);
});

// --- the rules, one case each ------------------------------------------------------------

test("without the skins table the checks run every rule but the face count, and say so", () => {
  const blocks = [plain([5, 5, 5], 0, { 0: coin }), plain([40, 5, 5])];
  const n = counts(project(blocks), undefined);
  assert.deepEqual([n.faces, n.blocks, n.cells, n.objects], [null, null, 2, 1]);
  const found = validate(project(blocks), undefined);
  assert.deepEqual(texts(found, "error"), ["block past the edge", "no start"]);
  assert.ok(texts(found, "warning").includes("face table missing: faces and blocks not counted"));
  const h10 = fromLevel(level("HIDDEN 10"));
  assert.deepEqual(texts(validate(h10, undefined), "error"), []);
  assert.ok(
    !texts(validate(h10, HIDES, NAMES), "warning").some((w) => w.includes("face table missing")),
  );
});

test("a level needs one start, and says which of several the game takes", () => {
  assert.ok(errors([plain([5, 5, 5], 0, { 0: coin })]).includes("no start"));
  const several = [
    plain([5, 5, 5], 0, { 0: start() }),
    plain([7, 5, 5], 0, { 2: start(1), 5: start(2) }),
  ];
  assert.deepEqual(errors(several), []);
  assert.ok(warnings(several).includes("3 starts: the game takes face 5 of 7,5,5"));
});

test("a device on a block that is not plain is an error, and a hidden exit there a warning", () => {
  const blocks = [
    plain([5, 5, 5], 0, { 0: start() }),
    plain([7, 5, 5], 2, { 0: { type: TELEPORTER, facing: 1, variant: 0 } }),
  ];
  assert.ok(errors(blocks).includes("device: plain block only"));
  blocks[1].kind = 0;
  assert.deepEqual(errors(blocks), []);
  const hidden = [plain([5, 5, 5], 0, { 0: start() }), plain([7, 5, 5], 2, { 0: { type: 26 } })];
  assert.deepEqual(errors(hidden), []);
  assert.ok(warnings(hidden).includes("hidden exit on a non-plain block: untested"));
  hidden[1].kind = 0;
  assert.ok(!warnings(hidden).some((w) => w.includes("hidden exit")));
});

test("a block past the edge is an error", () => {
  for (const cell of [
    [0, 5, 5],
    [5, 33, 5],
  ])
    assert.ok(
      errors([plain([5, 5, 5], 0, { 0: start() }), plain(cell)]).includes("block past the edge"),
    );
  assert.deepEqual(errors([plain([1, 32, 1], 0, { 0: start() })]), []);
});

test("a platform runs over empty cells", () => {
  const rail = { cell: [10, 10, 17], kind: KIND.PLATFORM, far: [10, 14, 17], length: 3, speed: 30 };
  const base = [plain([5, 5, 5], 0, { 0: start() }), rail];
  assert.deepEqual(errors(base), []);
  for (const cell of [
    [10, 12, 17],
    [10, 14, 17],
    [10, 16, 17],
  ])
    assert.deepEqual(errors([...base, plain(cell)]), [
      `run: crosses the block at ${cell.join(",")}`,
    ]);
  assert.deepEqual(errors([...base, plain([10, 17, 17])]), []);
  const edge = { cell: [30, 10, 17], kind: KIND.PLATFORM, far: [31, 10, 17], length: 2, speed: 30 };
  assert.deepEqual(errors([base[0], edge]), []);
  for (const over of [
    { ...edge, far: [32, 10, 17] },
    { ...edge, length: 3 },
  ])
    assert.deepEqual(errors([base[0], over]), ["run: past the edge"]);
  assert.ok(
    errors([base[0], { ...edge, length: 30000 }]).includes("length 30000: past the lattice"),
  );
});

test("every length the writer refuses is an error of its own text, whatever else the platform has", () => {
  const rail = (upper, length, far = upper) => [
    plain([5, 5, 5], 0, { 0: start() }),
    { cell: [10, upper - 1, 17], kind: KIND.PLATFORM, far: [10, far, 17], length, speed: 30 },
  ];
  const held = (upper, length) => `length ${length}: past the lattice`;
  for (const upper of [30, 31, 32, 33])
    for (const length of [1, 2, 3, 4, 5]) {
      const blocks = rail(upper, length);
      const refused = length > SIDE - upper;
      assert.equal(errors(blocks).includes(held(upper, length)), refused, `${upper} ${length}`);
      if (refused) assert.throws(() => writeKwl(project(blocks)), `${upper} ${length}`);
      else assert.doesNotThrow(() => writeKwl(project(blocks)), `${upper} ${length}`);
    }
  // a run that ends on cell 33 is past the edge and the writer still has bytes for it
  assert.deepEqual(errors(rail(31, 3)), ["run: past the edge"]);
  assert.deepEqual(errors(rail(31, 4)), [held(31, 4)]);
  // a far end on the lattice's last cell says so, and hides nothing of the length
  assert.deepEqual(errors(rail(33, 1)), ["far end 10,33,17: past the edge"]);
  assert.deepEqual(errors(rail(33, 2)), [held(33, 2)]);
  // a far end off the lattice is the far end's error, not the length's error
  assert.deepEqual(errors(rail(31, 2, 40)), ["far end 10,40,17: past the edge"]);
});

test("a beam ends on nothing, a plain block or another laser, and crosses nothing", () => {
  const beam = { cell: [10, 10, 17], kind: KIND.LASER, far: [14, 10, 17], colour: 0 };
  const base = [plain([5, 5, 5], 0, { 0: start() }), beam];
  assert.deepEqual(errors(base), []);
  assert.deepEqual(errors([...base, plain([14, 10, 17])]), []);
  assert.deepEqual(
    errors([...base, { cell: [14, 10, 17], kind: KIND.LASER, far: [14, 14, 17], colour: 1 }]),
    [],
  );
  assert.ok(
    errors([...base, plain([14, 10, 17], 2)]).includes(
      "beam end at 14,10,17: not a plain block or a laser",
    ),
  );
  assert.ok(errors([...base, plain([12, 10, 17])]).includes("beam: crosses the block at 12,10,17"));
  const carrying = [...base, plain([14, 10, 17], 0, { 0: coin })];
  assert.deepEqual(errors(carrying), []);
  assert.ok(warnings(carrying).includes("beam end at 14,10,17: the block there paints plain"));
  assert.ok(
    errors([...base, { ...beam, cell: [20, 20, 17], far: [24, 20, 17], colour: 7 }]).includes(
      "colour 7: outside 0 to 3",
    ),
  );
});

test("the cells the loaders fill are checked against each other", () => {
  const base = plain([5, 5, 5], 0, { 0: start() });
  const beam = { cell: [10, 10, 17], kind: KIND.LASER, far: [10, 16, 17], colour: 0 };
  const across = { cell: [8, 13, 17], kind: KIND.LASER, far: [12, 13, 17], colour: 1 };
  assert.deepEqual(errors([base, beam, across]), []);
  assert.deepEqual(
    warnings([base, beam, across]).filter((w) => w.includes("crosses the beam")),
    [],
  );
  const into = { cell: [8, 13, 17], kind: KIND.LASER, far: [10, 13, 17], colour: 1 };
  assert.deepEqual(errors([base, beam, into]), ["beam end: in the beam from 10,10,17"]);
  const rail = { cell: [8, 13, 17], kind: KIND.PLATFORM, far: [12, 13, 17], length: 2, speed: 30 };
  assert.deepEqual(errors([base, beam, rail]), [
    "run: crosses the beam from 10,10,17",
    "beam: crosses the run from 8,13,17",
  ]);
  const overEnd = {
    cell: [8, 16, 17],
    kind: KIND.PLATFORM,
    far: [12, 16, 17],
    length: 2,
    speed: 30,
  };
  assert.deepEqual(errors([base, beam, overEnd]), [
    "run: crosses the end of the beam from 10,10,17",
  ]);
  const clear = { cell: [8, 18, 17], kind: KIND.PLATFORM, far: [12, 18, 17], length: 2, speed: 30 };
  assert.deepEqual(errors([base, beam, clear]), []);
});

test("a span lies along one axis inside the edge", () => {
  for (const [far, text] of [
    [[10, 10, 17], "far end: the block's own cell"],
    [[12, 12, 17], "far end 12,12,17: not along one axis"],
    [[10, 12.5, 17], "far end 10,12.5,17: not along one axis"],
    [["10", 12, 17], "far end 10,12,17: not along one axis"],
    [[null, 12, 17], "far end ,12,17: not along one axis"],
    [[[10], 12, 17], "far end 10,12,17: not along one axis"],
    [[{}, 12, 17], "far end [object Object],12,17: not along one axis"],
    [[10, 33, 17], "far end 10,33,17: past the edge"],
    [[10, 32767, 17], "far end 10,32767,17: past the edge"],
  ]) {
    const beam = { cell: [10, 10, 17], kind: KIND.LASER, far, colour: 0 };
    assert.ok(errors([plain([5, 5, 5], 0, { 0: start() }), beam]).includes(text), text);
  }
  // the walk over a span's cells never leaves the lattice, however far the end lies
  const far = Array.from({ length: 1000 }, (_, i) => ({
    cell: [1 + (i % 32), 1 + Math.floor(i / 32), 5],
    kind: KIND.LASER,
    far: [1 + (i % 32), 1 + Math.floor(i / 32), 32767],
    colour: 0,
  }));
  const found = errors([plain([5, 5, 5], 0, { 0: start() }), ...far]);
  assert.equal(found.filter((e) => e.endsWith(",32767: past the edge")).length, 1000);
  const long = {
    cell: [10, 10, 17],
    kind: KIND.PLATFORM,
    far: [10, 12, 17],
    length: 32000,
    speed: 30,
  };
  assert.ok(
    errors([plain([5, 5, 5], 0, { 0: start() }), long]).includes("length 32000: past the lattice"),
  );
  assert.ok(
    errors([
      plain([5, 5, 5], 0, { 0: start() }),
      { cell: [10, 10, 17], kind: KIND.LASER, colour: 0 },
    ]).includes("span: no far end"),
  );
});

test("a keyless level with a laser counts the blocks the loader makes", () => {
  const ring = [
    [12, 10, 17],
    [11, 9, 17],
    [11, 11, 17],
    [11, 10, 16],
    [11, 10, 18],
  ];
  const blocks = [
    { cell: [10, 10, 17], kind: KIND.LASER, far: [10, 14, 17], colour: 0 },
    plain([11, 10, 17]),
    ...ring.map((cell) => plain(cell)),
  ];
  assert.equal(counts(project(blocks), HIDES).blocks, 7);
});

test("the record cap", () => {
  const blocks = Array.from({ length: 123 }, (_, i) =>
    plain([1 + (i % 32), 1 + Math.floor(i / 32), 5], 0, { 0: coin }),
  );
  blocks[0].faces = { 0: start() };
  assert.deepEqual(errors(blocks), []);
  blocks.push(plain([1, 10, 5], 0, { 0: coin }));
  assert.ok(errors(blocks).includes("124 records: over the cap of 123"));
});

test("the block cap", () => {
  const blocks = [];
  for (let x = 1; x <= 16; x++) for (let y = 1; y <= 16; y++) blocks.push(plain([x, y, 17]));
  blocks[0].faces = { 0: start() };
  const n = counts(project(blocks), HIDES);
  assert.deepEqual([n.blocks, n.faces], [256, 576]);
  assert.deepEqual(errors(blocks), []);
  assert.deepEqual(warnings(blocks), []);
  for (const kind of [KIND.PLAIN, KIND.INVISIBLE]) {
    const over = errors([...blocks, plain([17, 1, 17], kind)]);
    assert.ok(over.includes("257 blocks: over the cap of 256"), `kind ${kind}`);
  }
});

test("a bad colour or variant is a finding and leaves the circuits pass alone", () => {
  const blocks = [
    plain([5, 5, 5], 0, {
      0: start(),
      1: { type: TELEPORTER, facing: 1, variant: 7 },
      2: { type: SWITCH, variant: -1 },
      3: { type: COIN, variant: "gold" },
    }),
    { cell: [9, 9, 9], kind: KIND.LASER, far: [9, 12, 9], colour: 7 },
    { cell: [9, 9, 12], kind: KIND.LASER, far: [9, 12, 12] },
  ];
  const findings = validate(project(blocks, { circuits: { 7: "off" } }), HIDES, NAMES);
  const found = texts(findings, "error");
  for (const text of [
    "variant 7: outside its range",
    "variant -1: outside its range",
    "variant gold: outside its range",
    "colour 7: outside 0 to 3",
    "colour none: outside 0 to 3",
  ])
    assert.ok(found.includes(text), text);
  assert.ok(!texts(findings, "warning").some((w) => w.includes(" 7 ") || w.includes(" -1 ")));
  assert.equal(counts(project(blocks), HIDES).lasers, 2);
});

test("a document that bypassed the reader is checked alike on both sides", () => {
  const findings = validate(
    {
      format: FORMAT,
      world: null,
      into: { pack: 1 },
      time: true,
      circuits: {},
      blocks: [
        {
          cell: [5, 5, 5],
          kind: 0,
          faces: { 0: { type: START, facing: true }, 1: { type: COIN, variant: true } },
        },
        { cell: [6, 5, 5], kind: true },
        { cell: [7, 5, 5], kind: 7, phase: true },
        { cell: [8, 5, 5], kind: KIND.LASER, far: [8, 5, 50], colour: false },
        { cell: [10, 5, 5], kind: KIND.PLATFORM, far: [10, 9, 5], length: false, speed: true },
      ],
    },
    HIDES,
    NAMES,
  ).map(describe);
  assert.deepEqual(findings, [
    "error: world '': not one of the disc's ten",
    "error: target '{\"pack\":1}': no such slot",
    "error: time true: outside the file's range",
    "error at 5,5,5 face 0: facing: 1 to 4 needed",
    "error at 5,5,5 face 1: variant true: outside its range",
    "error at 6,5,5: kind true: no such kind",
    "error at 7,5,5: phase true: outside 0 to 5",
    "error at 8,5,5: colour false: outside 0 to 3",
    "error at 8,5,5: far end 8,5,50: past the edge",
    "error at 10,5,5: length false: outside the file's range",
    "warning at 5,5,5 face 1: looks into the block at 6,5,5",
    "warning: no key: the bonus artwork has no texture for the moving platform",
  ]);

  // JSON spelled otherwise than the readers spell it: whole numbers with a point, null where a
  // key is missing, a list for a table, a boolean or text for a number
  const spelled = JSON.parse(`{
  "format": "kula-world-level", "world": "HIRO", "time": false, "hidden": [], "circuits": ["off"],
  "blocks": [
    {"cell": [5.0, 5, 5], "kind": 0.0, "faces": {"0": {"type": 30.0, "facing": 3.0}, "1": {"type": 37.0, "variant": 1.0}}},
    {"cell": [6, 5, 5], "kind": null},
    {"cell": [7, 5, 5], "kind": 7, "phase": 0.0},
    {"cell": [8, 5, 5], "kind": 8, "far": null, "colour": 0},
    {"cell": [9, 5, 5], "kind": 8, "far": {}, "colour": 0},
    {"cell": [10, 5, 5], "kind": 8, "far": [10, 9, 5], "colour": null},
    {"cell": [12, 5, 5], "kind": 0, "faces": [{"type": 30, "facing": 3}]},
    {"cell": [10, 10, 17], "kind": 5, "far": [10, 12, 17], "length": "2", "speed": 30.0},
    {"cell": [8, 13, 17], "kind": 8, "far": [12, 13, 17], "colour": 1},
    {"cell": [14, 5, 5], "kind": 5, "far": [14, 9, 5], "length": 2.0, "speed": 30, "faces": 5}
  ]
}`);
  assert.deepEqual(validate(spelled, HIDES, NAMES).map(describe), [
    "error: time false: outside the file's range",
    "error at 6,5,5: kind null: no such kind",
    "error at 8,5,5: span: no far end",
    "error at 8,13,17: beam: crosses the run from 10,10,17",
    "error at 9,5,5: far end [object Object]: not along one axis",
    "error at 10,5,5: colour none: outside 0 to 3",
    "error at 10,10,17: length 2: outside the file's range",
    "warning at 5,5,5 face 1: looks into the block at 6,5,5",
    "warning: 2 starts: the game takes face 0 of 12,5,5",
    "warning: yellow circuit: starts off, no switch",
  ]);
  assert.deepEqual(counts(spelled, HIDES), {
    records: 10,
    cells: 10,
    faces: 75,
    blocks: 9,
    objects: 1,
    platforms: 2,
    lasers: 4,
    beams: 6,
    vanishing: 1,
    crumbling: 0,
    captivators: 0,
    keys: 0,
    lights: 0,
    spikes: 0,
  });
  assert.equal(
    playsAs(spelled),
    "Plays as a hidden bonus level since it has no key, with the glass ball on half-seen blocks.",
  );
});

test("the target's slot is a run of ASCII digits, and the world and the target are quoted as written", () => {
  const into = (text) => errors([plain([5, 5, 5], 0, { 0: start() })], { into: text });
  assert.deepEqual(into("/HIRO/HIRO.PAK#3"), []);
  for (const text of ["/HIRO/HIRO.PAK#٣", "/HIRO/HIRO.PAK#²", "/HIRO/HIRO.PAK#3 "])
    assert.deepEqual(into(text), [`target '${text}': no such slot`]);
  assert.deepEqual(errors([plain([5, 5, 5], 0, { 0: start() })], { world: "it's" }), [
    "world 'it's': not one of the disc's ten",
  ]);
});

test("the face cap, with the level that sits under it", () => {
  const h10 = level("HIDDEN 10");
  const p = fromLevel(h10);
  assert.equal(counts(p, HIDES).faces, 766);
  assert.deepEqual(texts(validate(p, HIDES, NAMES), "error"), []);
  const free = [h10.min[0] - 2, h10.min[1], h10.min[2]];
  assert.ok(free.every(inner));
  const over = setBlock(p, free, { kind: 0 });
  assert.equal(counts(over, HIDES).faces, 772);
  assert.ok(
    texts(validate(over, HIDES, NAMES), "error").includes("772 faces: over the cap of 768"),
  );
});

test("the first cap a project is over is said in the words validate gives it, and null within the caps", () => {
  for (const l of mapData.levels) assert.equal(overCaps(fromLevel(l), HIDES), null, l.name);
  const slab = [];
  for (let x = 1; x <= 16; x++) for (let y = 1; y <= 16; y++) slab.push(plain([x, y, 17]));
  slab[0].faces = { 0: start() };
  assert.equal(overCaps(project(slab), HIDES), null);
  slab.push(plain([17, 1, 17]));
  assert.equal(overCaps(project(slab), HIDES), "257 blocks: over the cap of 256");
  assert.deepEqual(errors(slab), [overCaps(project(slab), HIDES)]);
  assert.equal(overCaps(project(slab), null), null);
  const h10 = level("HIDDEN 10");
  const over = setBlock(fromLevel(h10), [h10.min[0] - 2, h10.min[1], h10.min[2]], { kind: 0 });
  assert.equal(overCaps(over, HIDES), "772 faces: over the cap of 768");
  assert.deepEqual(texts(validate(over, HIDES, NAMES), "error"), [overCaps(over, HIDES)]);
  const crowd = Array.from({ length: LINK_RECORDS + 1 }, (_, i) =>
    plain([1 + (i % 32), 1 + (Math.floor(i / 32) % 32), 1 + 2 * Math.floor(i / 1024)], 0, {
      0: coin,
    }),
  );
  crowd[0].faces = { 0: start() };
  const crowded = `${LINK_RECORDS + 1} records: over the cap of ${CAPS.records}`;
  assert.equal(overCaps(project(crowd), HIDES), crowded);
  assert.equal(overCaps(project(crowd), null), crowded);
  assert.equal(recordOverflow(project(crowd)), crowded);
  assert.equal(errors(crowd)[0], crowded);
});

test("the object cap counts what the loader numbers", () => {
  const blocks = [plain([5, 5, 5], 0, { 0: start() })];
  const six = Object.fromEntries([0, 1, 2, 3, 4, 5].map((j) => [j, coin]));
  for (let i = 0; i < 42; i++)
    blocks.push(plain([1 + (i % 32), 20 + Math.floor(i / 32), 5], 0, six));
  blocks.push(plain([20, 25, 5], 0, { 0: coin, 1: coin, 2: coin }));
  assert.equal(counts(project(blocks), HIDES).objects, 255);
  assert.deepEqual(errors(blocks), []);
  blocks.push(plain([22, 25, 5], 0, { 0: coin }));
  assert.ok(errors(blocks).includes("256 objects the loader numbers: over the cap of 255"));
});

test("the platform, vanishing, crumbling and captivator caps", () => {
  const withStart = (more) => [plain([5, 5, 5], 0, { 0: start() }), ...more];
  const rail = (i) => ({
    cell: [1 + 2 * i, 10, 5],
    kind: KIND.PLATFORM,
    far: [1 + 2 * i, 12, 5],
    length: 2,
    speed: 30,
  });
  const rails = Array.from({ length: 8 }, (_, i) => rail(i));
  assert.deepEqual(errors(withStart(rails)), []);
  assert.ok(errors(withStart([...rails, rail(8)])).includes("9 platforms: over the cap of 8"));

  const vanishing = Array.from({ length: 64 }, (_, i) => ({
    cell: [1 + (i % 32), 20 + 2 * Math.floor(i / 32), 5],
    kind: 7,
    phase: 0,
  }));
  const n = counts(project(withStart(vanishing)), HIDES);
  assert.deepEqual([n.vanishing, n.records, n.blocks], [64, 65, 65]);
  assert.deepEqual(errors(withStart(vanishing)), []);
  assert.deepEqual(warnings(withStart(vanishing.slice(0, 15))), []);
  assert.ok(
    errors(withStart([...vanishing, { cell: [1, 24, 5], kind: 7, phase: 0 }])).includes(
      "65 vanishing blocks: over the cap of 64",
    ),
  );

  const crumbling = Array.from({ length: 64 }, (_, i) => ({
    cell: [1 + (i % 32), 20 + 2 * Math.floor(i / 32), 5],
    kind: 6,
  }));
  assert.deepEqual(errors(withStart(crumbling)), []);
  assert.deepEqual(warnings(withStart(crumbling.slice(0, 34))), []);
  assert.ok(
    errors(withStart([...crumbling, { cell: [1, 24, 5], kind: 6 }])).includes(
      "65 crumbling blocks: over the cap of 64",
    ),
  );

  const wandering = { type: WANDERING };
  const six = Object.fromEntries([0, 1, 2, 3, 4, 5].map((j) => [j, wandering]));
  const captive = Array.from({ length: 5 }, (_, i) => plain([1 + 2 * i, 20, 5], 0, six));
  captive.push(plain([12, 20, 5], 0, { 0: wandering, 1: wandering }));
  assert.equal(counts(project(withStart(captive)), HIDES).captivators, 32);
  assert.deepEqual(errors(withStart(captive)), []);
  assert.deepEqual(warnings(withStart(captive)), []);
  captive[5].faces[2] = wandering;
  assert.ok(errors(withStart(captive)).includes("33 captivators: over the cap of 32"));
});

test("the light and the moving spikes caps", () => {
  const blocks = [plain([5, 5, 5], 0, { 0: start() })];
  const six = Object.fromEntries(
    [0, 1, 2, 3, 4, 5].map((j) => [j, { type: SWITCH, variant: j % 4 }]),
  );
  for (let i = 0; i < 5; i++) blocks.push(plain([1 + 2 * i, 20, 5], 0, six));
  blocks.push(
    plain([12, 20, 5], 0, { 0: { type: SWITCH, variant: 0 }, 1: { type: SWITCH, variant: 1 } }),
  );
  assert.equal(counts(project(blocks), HIDES).lights, 32);
  assert.deepEqual(errors(blocks), []);
  blocks[6].faces[2] = { type: SWITCH, variant: 2 };
  assert.ok(errors(blocks).includes("33 devices that cast a light: over the cap of 32"));

  const spiked = Object.fromEntries([0, 1, 2, 3, 4, 5].map((j) => [j, { type: 11, variant: 0 }]));
  const spikes = [plain([5, 5, 5], 0, { 0: start() })];
  for (let i = 0; i < 10; i++) spikes.push(plain([1 + 2 * i, 20, 5], 0, spiked));
  spikes.push(
    plain([22, 20, 5], 0, {
      0: { type: 11, variant: 0 },
      1: { type: 11, variant: 0 },
      2: { type: 11, variant: 0 },
      3: { type: 11, variant: 0 },
    }),
  );
  assert.equal(counts(project(spikes), HIDES).spikes, 64);
  assert.deepEqual(errors(spikes), []);
  assert.deepEqual(warnings(spikes.slice(0, 5)), []);
  spikes[11].faces[4] = { type: 11, variant: 0 };
  assert.ok(errors(spikes).includes("65 moving spikes: over the cap of 64"));
});

test("the cap on cells of beam is what the lasers leave of the table they share", () => {
  const lasers = (sizes) =>
    sizes.map((n, i) => ({
      cell: [1 + 2 * (i % 16), 1 + 2 * Math.floor(i / 16), 1],
      kind: KIND.LASER,
      far: [1 + 2 * (i % 16), 1 + 2 * Math.floor(i / 16), 2 + n],
      colour: 0,
    }));
  const withStart = (more) => [plain([5, 30, 5], 0, { 0: start() }), ...more];
  const spread = (cells, many) =>
    lasers(Array.from({ length: many }, (_, i) => Math.floor((cells + i) / many)));
  for (const [many, cap] of [
    [3, 65],
    [9, 65],
    [10, 64],
    [27, 63],
    [28, 62],
  ]) {
    const full = withStart(spread(cap, many));
    const n = counts(project(full), HIDES);
    assert.deepEqual([n.lasers, n.beams], [many, cap]);
    assert.deepEqual(errors(full), [], `${many} lasers`);
    const over = withStart(spread(cap + 1, many));
    const sentence = `${cap + 1} cells of beam: over the cap of ${cap}`;
    assert.deepEqual(errors(over), [sentence]);
    assert.equal(overCaps(project(over), HIDES), sentence);
  }
  assert.equal(counts(project(lasers([0])), HIDES).beams, 0);
  for (const far of [undefined, [1, 1, 1], [1, 2, 3]])
    assert.equal(counts(project([{ ...lasers([4])[0], far }]), HIDES).beams, 0);
  assert.equal(capsOf({ lasers: 0 }).beams, 66);
  assert.equal(capsOf({ lasers: 2048 }).beams, 0);
});

test("a platform longer than its record has room for", () => {
  const rail = (length) => [
    plain([5, 5, 5], 0, { 0: start() }),
    { cell: [10, 10, 17], kind: KIND.PLATFORM, far: [10, 14, 17], length, speed: 30 },
  ];
  assert.deepEqual(errors(rail(4)), []);
  assert.ok(warnings(rail(4)).includes("length 4: the disc's are 2 and 3"));
  assert.deepEqual(errors(rail(5)), ["length 5: over the cap of 4"]);
  assert.ok(!warnings(rail(5)).some((w) => w.startsWith("length 5:")));
});

test("a platform shorter than one block", () => {
  const rail = (length) => [
    plain([5, 5, 5], 0, { 0: start() }),
    { cell: [10, 10, 17], kind: KIND.PLATFORM, far: [10, 14, 17], length, speed: 30 },
  ];
  assert.deepEqual(errors(rail(0)), ["length 0: below 1"]);
  assert.deepEqual(errors(rail(-3)), ["length -3: below 1"]);
  assert.ok(!warnings(rail(0)).some((w) => w.startsWith("length 0:")));
});
