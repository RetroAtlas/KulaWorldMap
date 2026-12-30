// The editor's checks: what the game would make of a project, counted and judged as the loader
// would.
import { FACE_NORMAL, KIND, TYPE, COUNTED_KINDS, STARTS, cellsAlong } from "./lattice.js";
import {
  BLOCK_KINDS,
  BONUS_UNDRAWN_KINDS,
  BONUS_UNDRAWN_TYPES,
  CAPS,
  CAPTIVATORS,
  COLOURS,
  COPYCAT_PACK,
  COPYCAT_SLOTS,
  COUNTER_WORDS,
  DEFAULT_LENGTH,
  DEFAULT_SPEED,
  DEFAULT_TIME,
  DIM_AT_ONCE,
  FACES,
  FACING_NEEDED,
  FACING_TYPES,
  FINAL_SLOTS,
  LENGTHS,
  LENGTH_CAP,
  LIGHTS,
  LINK_RECORDS,
  NUMBERED,
  PHASES,
  PLAIN_ONLY,
  PLAYED,
  TIME_MAX,
  VARIANTS,
  VARIANT_TYPES,
  WORLDS,
  WORLD_SLOTS,
  byCell,
  carries,
  cellText,
  direction,
  faceNamedTwice,
  facesOf,
  inWord,
  inner,
  isCell,
  onLattice,
  roomFor,
  sameCell,
  spanAxis,
  strayFaceKeys,
} from "./kwl.js";
import { isSpan, keyOf } from "./project.js";

export const ERROR = "error";
export const WARNING = "warning";
const CAPTIVATOR_SET = new Set(CAPTIVATORS);
const UNDRAWN_KINDS = new Set(BONUS_UNDRAWN_KINDS);
const UNDRAWN_TYPES = new Set(BONUS_UNDRAWN_TYPES);
// The kinds whose blocks the loader enters in its table.
const ENTERED_KINDS = new Set([...COUNTED_KINDS, KIND.INVISIBLE]);

const beyond = (cell, d) => [cell[0] + d[0], cell[1] + d[1], cell[2] + d[2]];
const hasFar = (b) => isCell(b.far);

/** The lattice as the loader leaves it before building faces: a beam's far end
    stands a plain block where the file has none. */
function kindsAt(blocks) {
  const kinds = new Map(blocks.map((b) => [keyOf(b.cell), b.kind]));
  for (const b of blocks)
    if (b.kind === KIND.LASER && hasFar(b) && !kinds.has(keyOf(b.far)))
      kinds.set(keyOf(b.far), KIND.PLAIN);
  return kinds;
}

/** How many of a block's six faces the game builds, by the rule the renderer draws them: a
    crumbling block builds all six, those it hides behind a neighbour unseen until it breaks. */
function built(hides, kinds, cell, kind) {
  if (kind === KIND.CRUMBLING) return FACE_NORMAL.length;
  const own = hides.kinds[String(kind)] ?? hides.other;
  const unseen = String(kind) in hides.kinds ? [] : hides.unseen;
  let n = 0;
  for (const d of FACE_NORMAL) {
    let theirs = kinds.get(keyOf(beyond(cell, d)));
    if (theirs === KIND.LASER) theirs = KIND.PLAIN;
    if (theirs === undefined || !own.includes(theirs) || unseen.includes(theirs)) n++;
  }
  return n;
}

export const COUNTERS = [
  "records",
  "cells",
  "faces",
  "blocks",
  "objects",
  "platforms",
  "lasers",
  "beams",
  "vanishing",
  "crumbling",
  "captivators",
  "keys",
  "lights",
  "spikes",
];

/** The words the game's table of beams has for them beside the one that closes it, and those a
    laser and each cell of its beam take. */
const BEAM_WORDS = { table: 4095, laser: 7, cell: 62 };

/** The caps on a level of these counts: its lasers leave their beams the less of the table they
    share. */
export function capsOf({ lasers }) {
  const left = BEAM_WORDS.table - BEAM_WORDS.laser * lasers;
  return { ...CAPS, beams: Math.max(0, Math.floor(left / BEAM_WORDS.cell)) };
}

/** The cells of a laser's beam between its ends. */
const beamOf = (b) => {
  const axis = hasFar(b) ? spanAxis(b.cell, b.far) : null;
  return axis === null ? 0 : Math.abs(b.far[axis] - b.cell[axis]) - 1;
};

/** The counters that need the skins table, null when the table is missing. */
export const TABLE_COUNTERS = ["faces", "blocks"];

/** The counters the caps and the disc's maxima are read against; without the
    skins table the faces and the blocks are null. */
export function counts(project, hides) {
  const { blocks } = project;
  const at = new Map(blocks.map((b) => [keyOf(b.cell), b]));
  const kinds = kindsAt(blocks);
  const n = Object.fromEntries(COUNTERS.map((what) => [what, 0]));
  n.cells = blocks.length;
  if (!hides) for (const what of TABLE_COUNTERS) n[what] = null;
  for (const [key, kind] of hides ? kinds : []) {
    const cell = key.split(",").map(Number);
    if (!cell.every(inner)) continue;
    if (kind === KIND.PLATFORM) {
      const length = lengthOf(at.get(key));
      n.faces += length < 2 ? FACES : 4 * length + 2;
      continue;
    }
    const faces = built(hides, kinds, cell, kind);
    n.faces += faces;
    if (ENTERED_KINDS.has(kind) && faces) n.blocks++;
  }
  for (const b of blocks) {
    if (b.kind === KIND.PLATFORM) n.platforms++;
    else if (b.kind === KIND.LASER) {
      n.lasers++;
      n.beams += beamOf(b);
    } else if (b.kind === KIND.VANISHING) n.vanishing++;
    else if (b.kind === KIND.CRUMBLING) n.crumbling++;
    if (carries(b)) n.records++;
    for (const [, o] of facesOf(b)) {
      if (NUMBERED.has(o.type)) n.objects++;
      if (CAPTIVATOR_SET.has(o.type)) n.captivators++;
      if (o.type === TYPE.KEY) n.keys++;
      if (LIGHTS.has(o.type)) n.lights++;
      if (o.type === TYPE.MOVING_SPIKES) n.spikes++;
    }
  }
  if (project.hidden || project.invisibleFromAfar) n.records++;
  return n;
}

const hasKey = (project) =>
  project.blocks.some((b) => facesOf(b).some(([, o]) => o.type === TYPE.KEY));

/** Whether the level plays as a Simon room: marked one, with no key, since a key makes an arcade
    level of it. */
export const playsRoom = (project) => !!project.simon && !hasKey(project);

export function playsAs(project) {
  const keyed = hasKey(project);
  const room = !keyed && !!project.simon;
  if (project.hidden) {
    if (keyed) return "Plays as a hidden level, with the glass ball on half-seen blocks.";
    if (room) return "Plays as a hidden Simon room, with the glass ball on half-seen blocks.";
    return "Plays as a hidden bonus level since it has no key, with the glass ball on half-seen blocks.";
  }
  if (keyed) return "Plays as an arcade level.";
  if (room) return "Plays as a Simon room.";
  return "Plays as a bonus level since it has no key.";
}

/** Whether a target names a slot of a world pack, a finals pack or the Simon rooms' pack. */
function slotOf(pack, index) {
  if (pack === COPYCAT_PACK) return index >= 0 && index < COPYCAT_SLOTS;
  return WORLDS.some(
    (w) =>
      (pack === `/${w}/${w}.PAK` && index >= 0 && index < WORLD_SLOTS) ||
      (pack === `/${w}/${w}FI.PAK` && index >= 0 && index < FINAL_SLOTS),
  );
}

const at = (cell, face) => {
  if (cell === null) return null;
  const where = { cell: [...cell] };
  if (face !== null) where.face = face;
  return where;
};

const facingOk = (v) => Number.isInteger(v) && v >= 1 && v <= 4;

/** A platform's length as the loader walks it: the file's word, or the default where the value is
    none. */
const lengthOf = (b) => (inWord(b.length) ? b.length : DEFAULT_LENGTH);

/** The cells a span covers: a platform's cells from its lower end to its upper end
    plus its length, a laser's cells from end to end. */
export function runOf(b) {
  const axis = spanAxis(b.cell, b.far);
  const [lower, upper] = b.cell[axis] < b.far[axis] ? [b.cell, b.far] : [b.far, b.cell];
  return cellsAlong(lower, upper, axis, b.kind === KIND.PLATFORM ? lengthOf(b) - 1 : 0);
}

const spans = (blocks, kind) =>
  blocks.filter((b) => b.kind === kind && hasFar(b) && direction(b.cell, b.far) !== null);

/** The cells the loaders fill for the spans: a beam's cells between its ends,
    its far end, and a platform's whole run, each naming the span that fills it. */
function filled(blocks) {
  const beams = new Map();
  const ends = new Map();
  const runs = new Map();
  for (const b of spans(blocks, KIND.LASER)) {
    for (const c of runOf(b).slice(1, -1)) beams.set(keyOf(c), [...(beams.get(keyOf(c)) ?? []), b]);
    ends.set(keyOf(b.far), b);
  }
  for (const b of spans(blocks, KIND.PLATFORM)) for (const c of runOf(b)) runs.set(keyOf(c), b);
  return { beams, ends, runs };
}

function validateSpan(b, blocksAt, loader, err, warn) {
  const { cell, far } = b;
  if (!far) return err("span: no far end", cell);
  if (!hasFar(b)) return err(`far end ${far}: not along one axis`, cell);
  if (sameCell(far, cell)) return err("far end: the block's own cell", cell);
  if (direction(cell, far) === null)
    return err(`far end ${cellText(far)}: not along one axis`, cell);
  if (!far.every(onLattice)) return err(`far end ${cellText(far)}: past the edge`, cell);
  const length = b.kind === KIND.PLATFORM ? (b.length ?? DEFAULT_LENGTH) : 1;
  if (b.kind === KIND.PLATFORM) {
    if (!inWord(length)) return err(`length ${length}: outside the file's range`, cell);
    if (length < 1) return err(`length ${length}: below 1`, cell);
    if (length > roomFor(cell, far)) return err(`length ${length}: past the lattice`, cell);
  }
  if (!far.every(inner)) return err(`far end ${cellText(far)}: past the edge`, cell);
  const { beams, ends, runs } = loader;
  if (b.kind === KIND.PLATFORM) {
    const speed = b.speed ?? DEFAULT_SPEED;
    const axis = spanAxis(cell, far);
    if (!inner(Math.max(cell[axis], far[axis]) + length - 1))
      return err("run: past the edge", cell);
    if (length > LENGTH_CAP) err(`length ${length}: over the cap of ${LENGTH_CAP}`, cell);
    else if (!LENGTHS.includes(length))
      warn(`length ${length}: the disc's are ${LENGTHS.join(" and ")}`, cell);
    if (!inWord(speed)) err(`speed ${speed}: outside the file's range`, cell);
    else if (speed !== DEFAULT_SPEED) warn(`speed ${speed}: the disc's is ${DEFAULT_SPEED}`, cell);
    for (const c of runOf(b)) {
      const key = keyOf(c);
      if (!sameCell(c, cell) && blocksAt.has(key))
        err(`run: crosses the block at ${cellText(c)}`, cell);
      for (const laser of beams.get(key) ?? [])
        err(`run: crosses the beam from ${cellText(laser.cell)}`, cell);
      if (ends.has(key))
        err(`run: crosses the end of the beam from ${cellText(ends.get(key).cell)}`, cell);
    }
    return;
  }
  for (const c of runOf(b)) {
    const key = keyOf(c);
    const other = blocksAt.get(key);
    if (sameCell(c, cell)) continue;
    if (sameCell(c, far)) {
      if (other && other.kind === KIND.PLAIN && facesOf(other).length)
        warn(`beam end at ${cellText(c)}: the block there paints plain`, cell);
      else if (other && other.kind !== KIND.PLAIN && other.kind !== KIND.LASER)
        err(`beam end at ${cellText(c)}: not a plain block or a laser`, cell);
      for (const laser of beams.get(key) ?? [])
        err(`beam end: in the beam from ${cellText(laser.cell)}`, cell);
      continue;
    }
    if (other) err(`beam: crosses the block at ${cellText(c)}`, cell);
    if (runs.has(key)) err(`beam: crosses the run from ${cellText(runs.get(key).cell)}`, cell);
  }
}

function validateOutlook(cell, j, kinds, beams, warn) {
  const next = beyond(cell, FACE_NORMAL[j]);
  const theirs = kinds.get(keyOf(next));
  if (theirs === undefined) {
    if (beams.has(keyOf(next))) warn("looks into a beam", cell, j);
  } else if (theirs === KIND.CRUMBLING) warn("looks into a crumbling block", cell, j);
  else if (theirs === KIND.VANISHING) warn("looks into a vanishing block", cell, j);
  else warn(`looks into the block at ${cellText(next)}`, cell, j);
}

const lower = (name) => name[0].toLowerCase() + name.slice(1);
const listed = (items) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}` : items[0];
/** A type as a finding names it, with the article: by its name, else by its number. */
const typeWord = (type, names) => {
  const name = names.entry?.({ face: 0, type });
  return name ? `the ${lower(name)}` : `type ${type}`;
};

/** The things a keyless level places that the bonus artwork has no texture for, by name. */
function undrawnInBonus(blocks, names) {
  const found = [];
  const add = (name) => {
    if (!found.includes(name)) found.push(name);
  };
  for (const b of blocks) {
    if (UNDRAWN_KINDS.has(b.kind)) {
      const kind = names.kind?.(b.kind);
      add(kind ? `the ${lower(kind)}` : `kind ${b.kind}`);
    }
    for (const [, o] of facesOf(b)) if (UNDRAWN_TYPES.has(o.type)) add(typeWord(o.type, names));
  }
  return found;
}

/** Each colour's switches, teleporters and lasers, counted on the faces the game walks. */
export function circuitMembers(project) {
  const members = Array.from({ length: COLOURS }, () => ({
    switches: 0,
    teleporters: 0,
    lasers: 0,
  }));
  const memberOf = (colour) => (Number.isInteger(colour) ? members[colour] : undefined);
  for (const b of project.blocks) {
    if (b.kind === KIND.LASER) {
      const m = memberOf(b.colour ?? 0);
      if (m) m.lasers++;
      continue;
    }
    for (const [, o] of facesOf(b)) {
      const m = memberOf(o.variant ?? 0);
      if (!m) continue;
      if (o.type === TYPE.TELEPORTER) m.teleporters++;
      else if (o.type === TYPE.SWITCH) m.switches++;
    }
  }
  return members;
}

function validateCircuits(project, warn, names) {
  const circuits = project.circuits ?? {};
  circuitMembers(project).forEach((m, c) => {
    const word = names.circuit?.(c);
    if (circuits[String(c)] === "off" && !m.switches && (m.lasers || m.teleporters))
      warn(`${word ? `${word} circuit` : `circuit ${c}`}: starts off, no switch`);
    if (m.teleporters === 1)
      warn(`${word ? `${word} teleporter` : `teleporter of circuit ${c}`}: alone, leads to itself`);
    if (m.switches && !m.teleporters && !m.lasers)
      warn(`${word ? `${word} switches` : `switches of circuit ${c}`}: nothing to switch`);
  });
}

const overCap = (what, n, cap) => `${n} ${COUNTER_WORDS[what]}: over the cap of ${cap}`;

/** The checks' sentence for a project whose blocks carry more records than a link word can
    name, which the writer has no bytes for; null where it has room. */
export function recordOverflow(project) {
  const carried = project.blocks.filter(carries).length;
  return carried > LINK_RECORDS ? overCap("records", counts(project).records, CAPS.records) : null;
}

/** The checks' sentence for the first of the game's caps a project is over, in the order the caps
    stand and counted as `counts` counts them; null where every counted cap holds. */
export function overCaps(project, hides) {
  const n = counts(project, hides);
  for (const [what, cap] of Object.entries(capsOf(n)))
    if (n[what] !== null && n[what] > cap) return overCap(what, n[what], cap);
  return null;
}

export const TIME_LIMIT = 2 ** 15 - 1;

/** The nearest whole number a time yields, or null where it is not from 1 to the limit. */
export const timeOf = (value) => {
  const n = Number(value);
  return n >= 1 && n <= TIME_LIMIT ? Math.round(n) : null;
};

/** What the game would make of the project, as findings with a level, a text and a place,
    naming kinds, things and circuits through `names` and by number where it gives none. */
export function validate(project, hides, names = {}) {
  const out = [];
  const err = (text, cell = null, face = null) =>
    out.push({ level: ERROR, text, at: at(cell, face) });
  const warn = (text, cell = null, face = null) =>
    out.push({ level: WARNING, text, at: at(cell, face) });

  const world = typeof project.world === "string" ? project.world : "";
  if (!WORLDS.includes(world)) err(`world '${world}': not one of the disc's ten`);
  if (project.into != null) {
    const text = typeof project.into === "string" ? project.into : JSON.stringify(project.into);
    const hash = text.lastIndexOf("#");
    const pack = hash < 0 ? "" : text.slice(0, hash);
    const index = text.slice(hash + 1);
    if (!/^\d+$/.test(index) || !slotOf(pack, Number(index))) err(`target '${text}': no such slot`);
  }
  const time = project.time ?? DEFAULT_TIME;
  if (!inWord(time)) err(`time ${time}: outside the file's range`);
  else if (timeOf(time) === null) err(`time ${time}: below 1`);
  else if (time > TIME_MAX) warn(`time ${time}: above the disc's ${TIME_MAX}`);

  const blocks = [...project.blocks].sort(byCell);
  const blocksAt = new Map();
  for (const b of blocks) {
    const key = keyOf(b.cell);
    if (blocksAt.has(key)) err("two blocks on one cell", b.cell);
    blocksAt.set(key, b);
    if (!b.cell.every(inner)) err("block past the edge", b.cell);
  }
  const kinds = kindsAt(blocks);
  const loader = filled(blocks);
  const beams = new Set(loader.beams.keys());
  const starts = [];
  for (const b of blocks) {
    const { cell, kind } = b;
    if (!Number.isInteger(kind) || kind < 0 || kind >= KIND.SETTINGS) {
      err(`kind ${kind}: no such kind`, cell);
      continue;
    }
    if (kind >= BLOCK_KINDS && b.faces && Object.keys(b.faces).length) {
      const name = names.kind?.(kind);
      err(`faces: none allowed on ${name ? `a ${lower(name)}` : `kind ${kind}`}`, cell);
    }
    const twice = faceNamedTwice(b);
    if (twice !== null) err(`face ${twice}: named twice`, cell);
    if (kind === KIND.VANISHING) {
      const phase = b.phase ?? 0;
      if (DIM_AT_ONCE.includes(phase)) warn(`phase ${phase}: dims at once`, cell);
      else if (!Number.isInteger(phase) || phase < 0 || phase >= PHASES)
        err(`phase ${phase}: outside 0 to 5`, cell);
    }
    if (kind === KIND.LASER && !(Number.isInteger(b.colour) && b.colour >= 0 && b.colour < COLOURS))
      err(`colour ${b.colour ?? "none"}: outside 0 to 3`, cell);
    if (isSpan(b)) validateSpan(b, blocksAt, loader, err, warn);
    for (const [j, o] of facesOf(b)) {
      const t = o.type;
      if (j < 0 || j >= FACES) {
        err(`face ${j}: not one of the six`, cell);
        continue;
      }
      if (!PLAYED.has(t)) err(`type ${t}: unknown to the game`, cell, j);
      if (PLAIN_ONLY.has(t) && kind !== KIND.PLAIN) err("device: plain block only", cell, j);
      if (t === TYPE.HIDDEN_EXIT && kind !== KIND.PLAIN)
        warn("hidden exit on a non-plain block: untested", cell, j);
      if (FACING_NEEDED.has(t) && !facingOk(o.facing)) err("facing: 1 to 4 needed", cell, j);
      else if (FACING_TYPES.has(t) && o.facing !== undefined && !facingOk(o.facing))
        err(`facing ${o.facing}: 1 to 4 or none`, cell, j);
      if (VARIANT_TYPES.has(t)) {
        const v = o.variant ?? 0;
        if (!Number.isInteger(v) || v < 0 || v >= VARIANTS[t])
          err(`variant ${o.variant}: outside its range`, cell, j);
      }
      if (STARTS.has(t)) starts.push([cell, j]);
      if (t === TYPE.HEDGEHOG) warn(`${typeWord(t, names)}: untested in play`, cell, j);
      validateOutlook(cell, j, kinds, beams, warn);
    }
    for (const key of strayFaceKeys(b))
      err(`face ${JSON.stringify(key)}: not one of the six`, cell);
  }
  if (!starts.length) err("no start");
  else if (starts.length > 1) {
    const [cell, j] = starts[starts.length - 1];
    warn(`${starts.length} starts: the game takes face ${j} of ${cellText(cell)}`);
  }

  validateCircuits(project, warn, names);
  const n = counts(project, hides);
  const undrawn = n.keys || project.hidden || project.simon ? [] : undrawnInBonus(blocks, names);
  if (undrawn.length) warn(`no key: the bonus artwork has no texture for ${listed(undrawn)}`);
  if (!hides) warn("face table missing: faces and blocks not counted");
  if (
    n.keys &&
    !blocks.some((b) =>
      facesOf(b).some(([, o]) => o.type === TYPE.EXIT || o.type === TYPE.HIDDEN_EXIT),
    )
  )
    warn("a key and no exit");
  for (const [what, cap] of Object.entries(capsOf(n)))
    if (n[what] !== null && n[what] > cap) err(overCap(what, n[what], cap));
  return [...out.filter((f) => f.level === ERROR), ...out.filter((f) => f.level !== ERROR)];
}

/** One finding as a line: its level, where it is, and what it says. */
export function describe({ level, text, at }) {
  let where = "";
  if (at) {
    where = ` at ${cellText(at.cell)}`;
    if ("face" in at) where += ` face ${at.face}`;
  }
  return `${level}${where}: ${text}`;
}
