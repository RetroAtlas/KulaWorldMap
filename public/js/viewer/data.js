import { state } from "./state.js";
import { SIDE, cellKey, FACE_NORMAL, KIND, TYPE, STARTS } from "../format/lattice.js";
import { platesOf, lookOf, keyed, shadowed } from "./skins.js";
import { glowing, byLight } from "./motion.js";
import { clockFilled, compose, current, levelsOf, releaseOf, rulesOf } from "./release.js";

let ann = { worlds: {}, kinds: {}, types: {}, levels: {} };
export const setAnnotations = (a) => {
  ann = { worlds: {}, kinds: {}, types: {}, levels: {}, ...a };
};
/** An entry as the release shown reads it, its override for that release written over its own
    keys. */
const forRelease = (e) => (e?.releases?.[current()] ? compose(e, e.releases[current()]) : e);
const annotated = (table, key) => forRelease(ann[table][String(key)]);

let shapes = { block: 512, types: {}, balls: [], shadows: [], motion: null, skins: null };
export const setObjects = (o) => {
  shapes = { block: 512, types: {}, balls: [], shadows: [], motion: null, skins: null, ...o };
};
export const modelUnit = () => 1 / shapes.block;
export const blockUnits = () => shapes.block;
// A release's motion and skins tables: the base's tables with what its file carries
// written over, an entry of the motion table's types and kinds whole and every
// other key whole, composed once per release and base, so an entry the file does
// not carry stays the base's own object.
const NESTED = ["types", "kinds"];
function overlaid(base, own, nested = []) {
  if (!base || !own || !Object.keys(own).length) return base;
  const out = { ...base, ...own };
  for (const k of nested) if (own[k]) out[k] = { ...base[k], ...own[k] };
  return out;
}
let composed = new Map();
let composedOf = null;
function tablesOf(id) {
  if (composedOf !== shapes) {
    composed = new Map();
    composedOf = shapes;
  }
  const release = releaseOf(id);
  let c = composed.get(release);
  if (!c) {
    const own = release?.objects ?? {};
    c = {
      motion: overlaid(shapes.motion, own.motion, NESTED),
      skins: overlaid(shapes.skins, own.skins),
    };
    composed.set(release, c);
  }
  return c;
}
/** The motion table of the release `id`, the base's table where the map knows no such release. */
export const motionTableOf = (id) => tablesOf(id).motion;
export const motionTable = () => motionTableOf(current());
/** The sound table of the release `id`, the disc shown by default, with the bank it plays. */
export const soundTable = (id = current()) => motionTableOf(id)?.sound ?? null;
export const jumpTable = () => {
  const own = releaseOf(current())?.objects?.jump;
  return own?.rows?.length ? own : (shapes.jump ?? { count: 0, rows: [] });
};
/** The game's view in play on the disc shown: pitch in turns, depths in blocks, the screen's reach
    a block ahead. */
export const viewInPlay = () => {
  const { turn, types, play } = motionTable();
  const { pitch, below, ahead } = types[String(TYPE.START)].look;
  const { wide, high, distance, scale } = play.screen;
  const unit = blockUnits();
  return {
    pitch: pitch / turn,
    below: below / unit,
    ahead: ahead / unit,
    halfWide: wide / 2 / distance,
    halfHigh: high / 2 / ((distance * scale.down) / scale.across),
  };
};
export const skinsTable = () => tablesOf(current()).skins;
export const worldTint = (world) => {
  const c = releaseOf(current())?.art?.tint?.[world] ?? shapes.skins?.tint?.[world];
  return c ? "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("") : null;
};
export const shadowSprites = () => shapes.shadows;
export const sparksSheet = () => shapes.sparks ?? null;
export const motionOf = (m) =>
  m.face === null
    ? null
    : (motionTable()?.types[String(STARTS.has(m.type) ? TYPE.START : m.type)] ?? null);
export const kindMotion = (kind) => motionTable()?.kinds[String(kind)] ?? null;
export const typeModels = (type) =>
  releaseOf(current())?.objects?.types?.[String(type)] ?? shapes.types[String(type)] ?? [];
const GOURAUD = 16;
/** The colour the map fills a model's polygon with, from its corners' own
    colours or those given: the first corner's colour, in which the game draws a flat
    polygon, or their mean where the game shades between them. */
export function polygonColour(
  model,
  k,
  corners = model.polys[k].map((_, i) => model.rgb[k].slice(3 * i, 3 * i + 3)),
) {
  if (!(model.flags[k] & GOURAUD)) return corners[0];
  return [0, 1, 2].map((ch) =>
    Math.round(corners.reduce((sum, c) => sum + c[ch], 0) / corners.length),
  );
}

export async function loadJson(url, fallback) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch {
    if (fallback !== undefined) return fallback;
    return null;
  }
}

export const worldName = (id) => annotated("worlds", id)?.name || id;

const levelEntry = (l) => annotated("levels", `${l.pack}#${l.index}`);
export const levelNote = (l) =>
  [
    levelTitle(l) !== l.name ? `The game's files name this level ${l.name}.` : "",
    levelEntry(l)?.note,
  ]
    .filter(Boolean)
    .join(" ");
/** The maximum a level can score where that is less than everything it holds, else null. */
export const levelScore = (l) => levelEntry(l)?.score ?? null;
export const levelTitle = (l) => l.shown || l.name;
/** The time the level line gives `l` under the release `id`, the disc shown by default: the
    figure that disc's HUD counts as the level opens, once the clock has ticked, one more than the
    whole seconds the clock its start fills holds in the ticks that HUD counts a second; the
    level's own time where the disc's rules or the table are not to hand. */
export function levelClock(l, id = current()) {
  const rules = rulesOf(id);
  const tick = motionTableOf(id)?.play.clock.tick;
  if (!rules || tick === undefined) return l.time;
  return rules.clock.plus + Math.floor((clockFilled(l.time, rules) - tick) / rules.clock.shown);
}
/** The level of the release shown in pack `pack` at `index`, else null. */
export const levelAt = (pack, index) =>
  levelsOf(current()).find((l) => l.pack === pack && l.index === index) ?? null;
/** The levels of the release shown in pack `pack`. */
export const levelsIn = (pack) => levelsOf(current()).filter((l) => l.pack === pack);

// The kinds whose record is a block and nothing more; the others are a thing
// in their own right as well.
const BLOCK_ONLY_KINDS = new Set([KIND.PLAIN, KIND.FIRE, KIND.ICE, KIND.INVISIBLE, KIND.ACID]);
export const OFF_LATTICE = -1;

// A raw word goes by its place in its slot, counted from the kind word.
const FIRST_FIELD = 2;
const VALUE_WORD = 14;
export const fieldKey = (i) => `f${i + FIRST_FIELD}`;
export const fieldIndex = (key) => Number(key.slice(1)) - FIRST_FIELD;
export const VALUE_KEY = `f${VALUE_WORD}`;

const variantOf = (o) => {
  const by = annotated("types", o.type)?.by;
  return by ? String(o.f[fieldIndex(by)]) : null;
};
/** The legend's key for a thing on a face: its type, and its variant where one
    field tells the type's rows apart. */
export const objectId = (o) => {
  const variant = variantOf(o);
  return variant === null ? `t${o.type}` : `t${o.type}/${variant}`;
};

export function markersOf(r) {
  const out = [];
  if (!BLOCK_ONLY_KINDS.has(r.kind))
    out.push({ id: `k${r.kind}`, kind: r.kind, type: r.type, f: r.f, face: null, variant: null });
  for (const o of r.on) {
    const variant = variantOf(o);
    out.push({ id: objectId(o), type: o.type, face: o.face, f: o.f, v: o.v, variant });
  }
  return out;
}

/** The record as the frame paints its faces: its things less those of a
    hidden kind, and less one whose shadow the game paints into the face where
    the thing itself is not drawn, the objects switched off or no marker of its
    face among `marks`, the cell's markers of the index the frame draws from;
    the record itself where nothing is dropped. A start is kept, its face
    painting the clock it may stand on and no shadow of it. */
export function shownOn(r, marks = []) {
  const skins = skinsTable();
  const drawn = (o) =>
    !state.hiddenKinds.has(objectId(o)) &&
    (!skins ||
      STARTS.has(o.type) ||
      !shadowed(skins, o.type) ||
      (state.show.objects && marks.some((m) => m.face === o.face)));
  return r.on.every(drawn) ? r : { ...r, on: r.on.filter(drawn) };
}

/** Whether a type is paint on its face with nothing standing there: it has
    no mesh, and it is below the types the loader stands on the stone. */
export const paintsFace = (type) => {
  const skins = skinsTable();
  return !!skins && type < skins.shadow.from && !typeModels(type).length;
};
export const markerGroup = (m) =>
  m.face !== null
    ? paintsFace(m.type)
      ? "face"
      : "object"
    : m.kind === KIND.SETTINGS
      ? "settings"
      : "block";

export const ownMarker = (marks, kind) =>
  marks.find((m) => m.face === null && m.kind === kind) ?? null;

const entry = (m) => (m.face === null ? annotated("kinds", m.kind) : annotated("types", m.type));
const variant = (m) =>
  m.variant === null ? null : forRelease(entry(m)?.variants?.[m.variant]) || null;
export const markerName = (m) => variant(m)?.name || entry(m)?.name || null;
export const entryName = (m) => entry(m)?.name || null;
export const markerLabel = (m) =>
  markerName(m) || (m.face === null ? `kind ${m.kind}` : `type ${m.type}`);
export const markerNote = (m) => entry(m)?.note || "";
export const markerHazard = (m) => entry(m)?.hazard === true;
export const markerColour = (m) =>
  variant(m)?.colour || (m.face === null ? kindColour(m.kind) : OBJECT_COLOUR);
export const markerPoints = (m) => variant(m)?.points ?? entry(m)?.points ?? 0;
// A thing that points is turned in quarter turns about its face's inward
// normal, from this first tangent.
export const TANGENT = [
  [0, 1, 0],
  [0, 1, 0],
  [0, 0, -1],
  [0, 0, 1],
  [0, 1, 0],
  [0, 1, 0],
];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const turnedFrom = (face, facing) => {
  const turns = facing - 1;
  if (turns < 0 || turns > 3) return null;
  const axis = FACE_NORMAL[face].map((v) => -v);
  let v = TANGENT[face];
  for (let i = 0; i < turns; i++) v = cross(axis, v);
  return v;
};
export const markerHeading = (m) => {
  const by = entry(m)?.facing;
  if (!by || m.face === null) return null;
  return turnedFrom(m.face, m.f[fieldIndex(by)]);
};
/** The way the game lays a thing on its face, its `f2` turning it as a
    facing does whatever the type. */
export const layHeading = (m) =>
  m.face === null ? null : turnedFrom(m.face, m.f[fieldIndex("f2")]);
export const markerFacing = (m) => {
  const v = markerHeading(m);
  if (!v) return null;
  const d = FACE_NORMAL.findIndex((n) => n.every((c, i) => c === v[i]));
  return d < 0 ? null : d;
};
const NUMBER_FIELD = 3;
export const markerNumber = (m) =>
  m.face === null || m.f[NUMBER_FIELD] === -1 ? null : m.f[NUMBER_FIELD];
const STATE_ON = 1;
const STATE_OFF = 2;
/** How a device a switch toggles starts, or null for anything else. */
export const markerState = (m) => {
  const by = entry(m)?.state;
  if (!by || m.face === null) return null;
  const v = m.f[fieldIndex(by)];
  return v === STATE_ON ? "on" : v === STATE_OFF ? "off" : null;
};
/** A switched device's circuit, which is its colour. */
export const markerCircuit = (m) => (markerState(m) === null ? null : m.f[fieldIndex(entry(m).by)]);
const pressesOf = (circuit, presses = state.presses) => presses.get(circuit) ?? [];
const turned = (circuit, presses) => pressesOf(circuit, presses).length % 2 === 1;
const standsUnder = (m, presses) => {
  const start = markerState(m);
  if (start === null || !turned(markerCircuit(m), presses)) return start;
  return start === "on" ? "off" : "on";
};
export const markerNow = (m) => standsUnder(m);
/** The circuits over the map of presses `presses` gives each time one is read or turned. */
export const circuitsOver = (presses) => ({
  on: (m) => standsUnder(m, presses()) === "on",
  lit: (ray) => ray.lit !== turned(ray.colour, presses()),
  flip(circuit, frame) {
    presses().set(circuit, [...pressesOf(circuit, presses()), frame]);
  },
});
const mapped = circuitsOver(() => state.presses);
export const litNow = mapped.lit;
export const flip = mapped.flip;
/** Keep every circuit turned as it is, as if turned before the clock's first frame. */
export function settleCircuits() {
  for (const [circuit, at] of state.presses) state.presses.set(circuit, at.length % 2 ? [0] : []);
}
export function framesOn(on, presses, frame) {
  let total = 0;
  let from = 0;
  for (const at of presses) {
    if (at >= frame) break;
    if (on) total += at - from;
    on = !on;
    from = at;
  }
  return on ? total + frame - from : total;
}
export const movedFor = (m, frame) =>
  markerState(m) === null
    ? frame
    : framesOn(markerState(m) === "on", pressesOf(markerCircuit(m)), frame);
// The last key opens the exits, which the level loads shut, and their panels
// turn them over as a switch turns a circuit, by a circuit of their own.
export const LAST_KEY = -1;
export const exitsOpen = () => turned(LAST_KEY);
/** The frames up to `frame` an exit has stood open. */
export const openFor = (m, frame) => (isExit(m) ? framesOn(false, pressesOf(LAST_KEY), frame) : 0);
/** Whether a switched device or the exit casts its light at `frame`, turning
    it over every `every` frames it has been on. */
export const lightOnAt = (m, every, frame) =>
  m.face !== null && m.type === TYPE.EXIT
    ? glowing(every, false, pressesOf(LAST_KEY), frame)
    : markerState(m) !== null &&
      glowing(every, markerState(m) === "on", pressesOf(markerCircuit(m)), frame);
export const isSwitch = (m) => m.face !== null && m.type === TYPE.SWITCH;
export const isExit = (m) =>
  m.face !== null && (m.type === TYPE.EXIT || m.type === TYPE.HIDDEN_EXIT);
/** Whether the level holds a key, and so a last key to take. */
export const holdsKey = (l) => {
  const skins = skinsTable();
  return !!skins && keyed(skins, l);
};
const circuitVariant = (circuit) =>
  forRelease(annotated("types", TYPE.SWITCH)?.variants?.[String(circuit)]);
export const circuitColour = (circuit) => circuitVariant(circuit)?.colour ?? null;
/** A circuit's word, the bracketed part of its switch's name, or null where the annotations have
    none. */
export const circuitWord = (circuit) =>
  /\(([^)]*)\)/.exec(circuitVariant(circuit)?.name ?? "")?.[1].trim() || null;
/** A circuit's word, or "circuit 2" where the annotations have none. */
export const circuitName = (circuit) => circuitWord(circuit) ?? `circuit ${circuit}`;
/** A thing of a circuit as a sentence names it, "green laser", or "laser of circuit 2" where the
    annotations have no word; with no noun, the circuit itself, "green circuit" or "circuit 2". */
export const circuitPhrase = (circuit, noun = null) => {
  const word = circuitWord(circuit);
  if (word) return `${word} ${noun ?? "circuit"}`;
  return noun ? `${noun} of ${circuitName(circuit)}` : circuitName(circuit);
};
/** The circuit as a sentence's object, "the green circuit", or "circuit 2", which takes no
    article. */
export const theCircuit = (circuit) =>
  circuitWord(circuit) ? `the ${circuitPhrase(circuit)}` : circuitPhrase(circuit);
// A teleporter names the one it sends the ball to by that one's record, times
// sixteen, plus its face.
const DESTINATION = fieldIndex("f7");
export function markerDestination(m, l) {
  if (m.face === null || m.type !== TYPE.TELEPORTER || m.f[DESTINATION] < 0) return null;
  const r = l.records[m.f[DESTINATION] >> 4];
  const face = m.f[DESTINATION] & 15;
  if (!r?.on.some((o) => o.face === face && o.type === TYPE.TELEPORTER)) return null;
  return { x: r.x, y: r.y, z: r.z, face };
}
export const fieldName = (m, i) => {
  if (i === NUMBER_FIELD && markerNumber(m) !== null) return "pickup number";
  const f = fieldKey(i);
  if (entry(m)?.facing === f) return "facing";
  if (entry(m)?.state === f) return "state";
  return entry(m)?.fields?.[f] ?? null;
};
export const kindName = (kind) => annotated("kinds", kind)?.name || null;
/** The names validate puts in its findings. */
export const NAMES = { kind: kindName, entry: entryName, circuit: circuitWord };

// The loader shuts every exit, and only the last key opens one.
const OPEN = 0;
const SHUT = 1;
/** The form the exit is drawn in while the exits stand open, or null. */
export const exitForm = (m) =>
  m.face !== null && m.type === TYPE.EXIT && exitsOpen() ? OPEN : null;
/** Whether the record's face shows marked open, as the exit's face does while the exits stand
    open. */
export const openFace = (r, face) =>
  exitsOpen() && r.on.some((o) => o.face === face && o.type === TYPE.EXIT);
// The glass ball for a level the hidden flag marks, one of three for a level
// with no key, turned by a counter the level cannot know, and the world's ball
// otherwise. A bonus slot stands in for the counter where the level stands in
// one of the disc's slots.
const BONUS_BALL = 10;
const BONUS_BALLS = 3;
const HIDDEN_BALL = 13;
const WORLD_LEVELS = 15;
const onDisc = (l) => levelAt(l.pack, l.index) !== null;
export function ballFor(l) {
  const world = state.data.themes.findIndex((t) => t.id === l.theme);
  const skins = skinsTable();
  const look = skins && lookOf(skins, l, world);
  let design = world;
  if (look?.glass) design = HIDDEN_BALL;
  else if (look?.bonus) {
    const slot = onDisc(l) ? l.index - WORLD_LEVELS : 0;
    design = BONUS_BALL + (slot >= 0 && slot < BONUS_BALLS ? slot : 0);
  }
  return shapes.balls[design] || shapes.balls[0] || null;
}
// What stands on a face is drawn in its world's light for the face's shade,
// from the set a bonus level lights from on one, and a lit device's model in
// that times its lift; the ball and the captivators carry lights of their own.
// A level's sets are kept by the skins table they are read from.
const lightSets = new WeakMap();
export function lightOf(m, l, frame) {
  const skins = skinsTable();
  if (!skins?.light || m.face === null || STARTS.has(m.type) || motionOf(m)?.entry) return null;
  let levels = lightSets.get(skins);
  if (!levels) lightSets.set(skins, (levels = new WeakMap()));
  let lights = levels.get(l);
  if (!lights) {
    const look = lookOf(
      skins,
      l,
      state.data.themes.findIndex((t) => t.id === l.theme),
    );
    const set = skins.light[l.theme]?.[look.bonus ? "bonus" : "arcade"] ?? null;
    levels.set(l, (lights = { set, lifted: new Map() }));
  }
  const shade = skins.shade[l.theme]?.[m.face];
  const light = lights.set?.[shade];
  const glow = motionTable()?.glow;
  const lift = glow?.lift?.[String(m.type)];
  if (!light || !lift || !lightOnAt(m, glow.every, frame)) return light ?? null;
  const by = lift[markerCircuit(m) ?? 0] ?? lift[0];
  if (!lights.lifted.has(by)) lights.lifted.set(by, new Map());
  const lifted = lights.lifted.get(by);
  if (!lifted.has(shade)) lifted.set(shade, byLight(light, by));
  return lifted.get(shade);
}
export const startsOf = (l) =>
  l.records.flatMap((r) =>
    r.on
      .filter((o) => STARTS.has(o.type))
      .map((o) => ({ x: r.x, y: r.y, z: r.z, face: o.face, type: o.type, f: o.f })),
  );
/** Null for a thing the game draws on the face; `form` names the form to draw
    of a thing that changes in play, and a marker whose type is `placed` draws
    it as it stands. */
export function markerModel(m, l, form = null) {
  if (m.face === null) return null;
  if (STARTS.has(m.type)) return ballFor(l);
  let type = m.type;
  // Where the game numbers a level, a fruit shows as the one the player needs
  // next, the level's number counted round the fruit, unless its marker says
  // its type is the one placed.
  const n = /^LEVEL (\d+)$/.exec(l.shown || "");
  if (n && !m.placed && TYPE.FRUIT.includes(type))
    type = TYPE.FRUIT[(Number(n[1]) - 1) % TYPE.FRUIT.length];
  const models = typeModels(type);
  if (!models.length) return null;
  const opens = type === TYPE.EXIT ? SHUT : 0;
  const variant = form ?? (m.variant !== null ? Number(m.variant) : opens);
  return models[variant] || models[0];
}
export const kindNote = (kind) => annotated("kinds", kind)?.note || "";
export const kindHazard = (kind) => annotated("kinds", kind)?.hazard === true;
// A beam's ends belong to the laser, so a block standing at either one carries
// its mark whatever the lattice holds there.
export const blockHazard = (kind, end) =>
  (kind !== null && kindHazard(kind)) || (end && kindHazard(KIND.LASER));
/** A beam's end that holds a block of its own rather than the laser's record. */
export const farEnd = (kind, end) => end && kind !== null && kind !== KIND.LASER;

// A beam record spans two cells on one axis, and the blocks at its ends are
// not always in the lattice.
export const beams = (l) =>
  l.records
    .filter((r) => r.kind === KIND.LASER)
    .map((r) => {
      const a = r.f.slice(2, 5),
        b = r.f.slice(5, 8);
      return {
        a,
        b,
        axis: [0, 1, 2].find((i) => a[i] !== b[i]),
        lit: r.f[1] === 1,
        colour: r.colour,
      };
    });

// A moving platform's record has the same shape: the block and the far end of
// its run, on one axis.
export const rails = (l) =>
  l.records
    .filter((r) => r.kind === KIND.PLATFORM)
    .map((r) => {
      const a = r.f.slice(2, 5),
        b = r.f.slice(5, 8);
      return {
        a,
        b,
        axis: [0, 1, 2].find((i) => a[i] !== b[i]),
        cell: [r.x, r.y, r.z],
        length: r.length || 1,
      };
    });

// A moving platform is as many blocks as its record says, laid from its cell
// along the axis its first field names and stopping at the lattice's edge.
const PLATFORM_AXIS = { 1: 0, 2: 1 };
export const platformAxis = (r) => PLATFORM_AXIS[r.f[0]] ?? 2;
export function platformCells(r) {
  const axis = platformAxis(r);
  const home = [r.x, r.y, r.z];
  const n = Math.min(Math.max(r.length || 1, 1), SIDE - home[axis]);
  return Array.from({ length: n }, (_, k) => {
    const at = [...home];
    at[axis] += k;
    return at;
  });
}

export function index(l) {
  const cells = new Map();
  for (let i = 0; i < l.cells.length; i += 4) {
    const [x, y, z, v] = l.cells.slice(i, i + 4);
    cells.set(cellKey(x, y, z), { x, y, z, v });
  }
  const rays = beams(l);
  // A beam is split a cell at a time, so each stretch sorts among the blocks
  // as a block in its empty cell would.
  const beamCells = new Map();
  const beamEnds = new Set();
  for (const r of rays) {
    for (const [x, y, z] of [r.a, r.b]) {
      const k = cellKey(x, y, z);
      beamEnds.add(k);
      if (!cells.has(k)) cells.set(k, { x, y, z, v: OFF_LATTICE });
    }
    const lo = Math.min(r.a[r.axis], r.b[r.axis]);
    const hi = Math.max(r.a[r.axis], r.b[r.axis]);
    for (let t = lo + 1; t < hi; t++) {
      const cell = [...r.a];
      cell[r.axis] = t;
      const k = cellKey(...cell);
      if (!beamCells.has(k)) beamCells.set(k, { x: cell[0], y: cell[1], z: cell[2], beams: [] });
      beamCells.get(k).beams.push({ ray: r, k: t - lo - 1 });
    }
  }
  // A platform's route is split the same way, over its run's end cells too.
  const railCells = new Map();
  for (const r of rails(l)) {
    const lo = Math.min(r.a[r.axis], r.b[r.axis]);
    const hi = Math.max(r.a[r.axis], r.b[r.axis]);
    for (let t = lo; t <= hi; t++) {
      const cell = [...r.a];
      cell[r.axis] = t;
      const k = cellKey(...cell);
      if (!railCells.has(k)) railCells.set(k, { x: cell[0], y: cell[1], z: cell[2], rails: [] });
      railCells.get(k).rails.push(r);
    }
  }
  const records = new Map();
  const markers = new Map();
  for (const r of l.records) {
    const k = cellKey(r.x, r.y, r.z);
    if (!records.has(k)) {
      records.set(k, []);
      markers.set(k, []);
    }
    records.get(k).push(r);
    for (const m of markersOf(r)) markers.get(k).push(m);
  }
  return { cells, records, markers, beamCells, railCells, beamEnds, plates: platesOf(rays) };
}

export const levelMarkers = (l) => l.records.flatMap(markersOf);

/** Every block of a kind that is only a block, but not a plain one. The lattice
    keeps the kind as the cell's value, or the record the cell names keeps it
    where something stands on the block. */
export function kindBlocks(l, first) {
  const out = [];
  for (let i = 0; i < l.cells.length; i += 4) {
    const [x, y, z, v] = l.cells.slice(i, i + 4);
    const kind = v < first ? v : l.records[v - first].kind;
    if (kind !== KIND.PLAIN && BLOCK_ONLY_KINDS.has(kind))
      out.push({
        x,
        y,
        z,
        marker: { id: `k${kind}`, kind, type: null, f: [], face: null, variant: null },
      });
  }
  return out;
}

export const blockMarkers = (l) => kindBlocks(l, state.data.firstRecord).map((b) => b.marker);

export function blockCount(l) {
  const cells = new Set();
  for (let i = 0; i < l.cells.length; i += 4) cells.add(cellKey(...l.cells.slice(i, i + 3)));
  for (const r of beams(l)) for (const c of [r.a, r.b]) cells.add(cellKey(...c));
  for (const r of l.records)
    if (r.kind === KIND.PLATFORM) for (const c of platformCells(r)) cells.add(cellKey(...c));
  return cells.size;
}
export const objectCount = (l) => l.records.reduce((n, r) => n + r.on.length, 0);
export const counted = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function markerStats(release = current()) {
  const stats = new Map();
  for (const l of levelsOf(release)) {
    const seen = new Map();
    for (const m of levelMarkers(l)) seen.set(m.id, (seen.get(m.id) || 0) + 1);
    for (const [k, n] of seen) {
      const s = stats.get(k) || { total: 0, levels: 0, only: 0 };
      s.total += n;
      s.levels += 1;
      if (n === 1) s.only += 1;
      stats.set(k, s);
    }
  }
  return stats;
}

const OBJECT_COLOUR = "#9fb3d1";
const KIND_COLOUR = {
  [KIND.PLATFORM]: "#22d3ee",
  [KIND.CRUMBLING]: "#fbbf24",
  [KIND.VANISHING]: "#60a5fa",
  [KIND.LASER]: "#34d399",
  [KIND.SETTINGS]: "#fb7185",
};

export const kindColour = (kind) => KIND_COLOUR[kind] || "#94a3b8";

export const inLattice = (v) => Number.isInteger(v) && v >= 0 && v < SIDE;
