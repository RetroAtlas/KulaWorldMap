// A run's recording: its log, its bytes, its replay, the stops and the rests a run makes, its
// re-run and trial, and the frames a replay runs unseen.
import { SIDE, cellKey, FACE_NORMAL } from "../format/lattice.js";
import { circuitsOver } from "../viewer/data.js";
import {
  CAP,
  RECORDING_CAP,
  headingOn,
  probeOf,
  recordingOn,
  sameStation,
  stepBetween,
  tangent,
} from "../viewer/walk.js";
import { PAD, blockUnder, faceUnder, moving } from "./ball.js";
import { SIMON, modeOf } from "./game.js";
import { frame, startRun } from "./rules.js";

const VERSION = 1;
// the keys the rules read, in the order of their bits in the bytes
const KEYS = [PAD.up, PAD.left, PAD.right, PAD.cross];
const READ = KEYS.reduce((word, key) => word | key, 0);
const CELLS = SIDE ** 3;
const DISC = /^[a-z0-9_-]{1,15}$/;
const STOPS = 65535;
const GUARD = 32;
const HOLD = 64;
const FRUIT = 128;
const MORE = 8;
const NEXT = 128;

/** The most frames a recording runs. */
export const CEILING = 108000;

/** Why a log is cut, a word for each thing that cuts one. */
export const CUT = {
  put: "put",
  forgiven: "forgiven",
  level: "level",
  hold: "hold",
  press: "press",
  full: "full",
  gap: "gap",
};

const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most;
const same = (a, b) => a.every((v, i) => v === b[i]);
const framesOf = (runs) => runs.reduce((n, [, held]) => n + held, 0);
const spelt = (word) => KEYS.reduce((bits, key, i) => (word & key ? bits | (1 << i) : bits), 0);
const wordOf = (bits) => KEYS.reduce((word, key, i) => (bits & (1 << i) ? word | key : word), 0);

/** The bytes a run of `held` frames takes. */
function spanOf(held) {
  let n = 1;
  for (let rest = (held - 1) >> 3; rest; rest >>= 7) n += 1;
  return n;
}

/** The bytes a recording takes ahead of its runs. */
const headOf = ({ fruit, disc }) => 8 + disc.length + (fruit === null ? 0 : 1);

/** Whether the bytes can spell `opening`. */
function opens(opening) {
  const { at, guard, fruit, hold, disc } = opening ?? {};
  return (
    Array.isArray(at?.cell) &&
    at.cell.length === 3 &&
    at.cell.every((v) => whole(v, 0, SIDE - 1)) &&
    whole(at.face, 0, FACE_NORMAL.length - 1) &&
    Array.isArray(at.h) &&
    at.h.length === 3 &&
    headingOn(at.face, at.h) !== null &&
    typeof guard === "boolean" &&
    typeof hold === "boolean" &&
    (fruit === null || whole(fruit, 0, 255)) &&
    typeof disc === "string" &&
    DISC.test(disc)
  );
}

/** Whether the bytes can spell `runs`: no two running of one word, the frames under the ceiling. */
function runsHold(runs) {
  if (!Array.isArray(runs)) return false;
  let frames = 0;
  let last = null;
  for (const run of runs) {
    if (!Array.isArray(run) || run.length !== 2) return false;
    const [word, held] = run;
    if (!whole(word, 0, READ) || word & ~READ || word === last) return false;
    if (!whole(held, 1, CEILING)) return false;
    frames += held;
    last = word;
  }
  return frames <= CEILING;
}

// --- the log -------------------------------------------------------------------------------

/** A log of `run`, which has run no frame, on `disc`, or null where no recording is kept of it. */
export function logOf(run, disc) {
  const { cell, face, h } = run.ball.rest;
  const k = headingOn(face, h);
  const opening = {
    at: { cell: [...cell], face, h: k === null ? h : [...tangent(face, k)] },
    guard: run.words.guard !== 0,
    fruit: run.fruit,
    hold: !!run.hold,
    disc,
  };
  if (run.words.mode === SIMON || !opens(opening)) return null;
  const made = new Map();
  return { opening, runs: [], frames: 0, size: headOf(opening), made, cut: null, pressed: false };
}

/** Cut `log` for `why`, keeping the closing its recording ends on: whether this cut it. */
export function cut(log, why, stops, outcome = 0) {
  if (!log || log.cut) return false;
  log.cut = { why, stops, outcome };
  return true;
}

/** Take the pad word of the frame `frame` into `log`, or cut it there: whether it was taken. A
    word that is the run's `own`, which no replay gave, counts as a press of it. */
export function take(log, frame, pad, stops, own = true) {
  if (!log) return false;
  const word = pad & READ;
  if (own) log.pressed ||= word !== 0;
  if (log.cut) return false;
  const last = log.runs.at(-1);
  const on = last?.[0] === word;
  const size = log.size + (on ? spanOf(last[1] + 1) - spanOf(last[1]) : 1);
  const full = log.frames === CEILING || size > RECORDING_CAP;
  const why = frame !== log.frames ? CUT.gap : full ? CUT.full : null;
  if (why) {
    cut(log, why, stops);
    return false;
  }
  if (on) last[1] += 1;
  else log.runs.push([word, 1]);
  log.frames += 1;
  log.size = size;
  return true;
}

/** Whether standing the ball on `at`, heading and all, leaves the run of `log` as it began. */
export const begins = (log, at) =>
  !!log && log.frames === 0 && sameStation(log.opening.at, at) && same(log.opening.at.h, at.h);

/** Count a press of `circuit` the run of `log` made itself. */
export function flipped(log, circuit) {
  if (log) log.made.set(circuit, (log.made.get(circuit) ?? 0) + 1);
}

/** Whether `presses` turn a circuit otherwise than the presses the run of `log` made turn it. */
export function turnedOutside(log, presses) {
  if (!log) return false;
  for (const [circuit, at] of presses)
    if ((at.length + (log.made.get(circuit) ?? 0)) % 2) return true;
  for (const [circuit, n] of log.made) if (!presses.has(circuit) && n % 2) return true;
  return false;
}

/** Cut the log of `live`, play's level, for `why`, closed by its way's stops and its outcome. */
export const severed = (live, why) =>
  cut(live.log, why, live.walk.stations.length, live.run.words.outcome);

/** Log `pad` for the frame `live` comes to, a press from outside the run cutting the log first. */
export function logged(live, pad, presses) {
  if (turnedOutside(live.log, presses)) severed(live, CUT.press);
  take(live.log, live.run.words.frame, pad, live.walk.stations.length, !live.driver?.replays);
}

/** The recording `log` gives now, sharing nothing with it, closed as it was cut or as handed in. */
export function recordingOf(log, stops, outcome = 0) {
  if (!log) return null;
  const { at } = log.opening;
  const closing = log.cut ?? { stops, outcome };
  return {
    opening: { ...log.opening, at: { cell: [...at.cell], face: at.face, h: [...at.h] } },
    runs: log.runs.map(([word, held]) => [word, held]),
    closing: { stops: closing.stops, outcome: closing.outcome },
  };
}

// --- the bytes -----------------------------------------------------------------------------

/** A recording's bytes, or null where they cannot spell it or would pass their cap. */
export function pack(recording) {
  const { opening, runs, closing } = recording ?? {};
  if (!opens(opening) || !runsHold(runs)) return null;
  if (!whole(closing?.stops, 0, STOPS) || !whole(closing.outcome, -128, 127)) return null;
  const { at, guard, fruit, hold, disc } = opening;
  const index = cellKey(...at.cell);
  const out = [
    VERSION,
    index >> 8,
    index & 255,
    at.face |
      (headingOn(at.face, at.h) << 3) |
      (guard ? GUARD : 0) |
      (hold ? HOLD : 0) |
      (fruit === null ? 0 : FRUIT),
  ];
  if (fruit !== null) out.push(fruit);
  out.push(disc.length);
  for (const letter of disc) out.push(letter.charCodeAt(0));
  out.push(closing.stops >> 8, closing.stops & 255, closing.outcome & 255);
  for (const [word, held] of runs) {
    let rest = (held - 1) >> 3;
    out.push((spelt(word) << 4) | (rest ? MORE : 0) | ((held - 1) & 7));
    for (; rest; rest >>= 7) out.push((rest >> 7 ? NEXT : 0) | (rest & 127));
  }
  return out.length > RECORDING_CAP ? null : out;
}

/** The bytes of the recording `live` gives now, closed by its way's stops and outcome, or null. */
export const recorded = (live) =>
  pack(recordingOf(live.log, live.walk.stations.length, live.run.words.outcome));

/** The runs `bytes` spell from `i` on, or null where `pack` would not have written them. */
function runsIn(bytes, i) {
  const runs = [];
  let frames = 0;
  while (i < bytes.length) {
    const first = bytes[i++];
    let held = (first & 7) + 1;
    let scale = 8;
    for (let more = first & MORE; more; scale *= 128) {
      if (i === bytes.length || scale > CEILING) return null;
      const next = bytes[i++];
      more = next & NEXT;
      if (!more && !(next & 127)) return null;
      held += (next & 127) * scale;
    }
    const word = wordOf(first >> 4);
    frames += held;
    if (frames > CEILING || runs.at(-1)?.[0] === word) return null;
    runs.push([word, held]);
  }
  return runs;
}

/** The recording `bytes` spell, or null, never an error, where they are not a recording's bytes. */
export function unpack(bytes) {
  if (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) return null;
  const n = bytes.length;
  if (n > RECORDING_CAP || n < 4 || bytes[0] !== VERSION) return null;
  for (let i = 0; i < n; i++) if (!whole(bytes[i], 0, 255)) return null;
  const index = (bytes[1] << 8) | bytes[2];
  const flags = bytes[3];
  const face = flags & 7;
  if (index >= CELLS || face >= FACE_NORMAL.length) return null;
  let i = 4;
  const fruit = flags & FRUIT ? (bytes[i++] ?? null) : null;
  const length = bytes[i++] ?? 0;
  if (i + length + 3 > n) return null;
  const disc = String.fromCharCode(...bytes.slice(i, i + length));
  if (!DISC.test(disc)) return null;
  i += length;
  const runs = runsIn(bytes, i + 3);
  if (!runs) return null;
  const cell = [Math.floor(index / (SIDE * SIDE)), Math.floor(index / SIDE) % SIDE, index % SIDE];
  return {
    opening: {
      at: { cell, face, h: [...tangent(face, (flags >> 3) & 3)] },
      guard: (flags & GUARD) !== 0,
      fruit,
      hold: (flags & HOLD) !== 0,
      disc,
    },
    runs,
    closing: { stops: (bytes[i] << 8) | bytes[i + 1], outcome: (bytes[i + 2] << 24) >> 24 },
  };
}

// --- the replay ----------------------------------------------------------------------------

/** How a replay is done, a word for each way. */
export const REPLAYED = { kept: "kept", stale: "stale" };

/** Whether `stop` is the stop `stations` have at `i`, any stop passing a route cut at its cap. */
const nextOn = (stations, stop, i) =>
  i < stations.length ? sameStation(stop, stations[i]) : stations.length >= CAP;

/** A driver that gives `recording`'s word for each frame and says, watched, why it is done, and
    which says the frame `from` its replay goes on from. */
export function replayDriver({ runs, closing }, stations = null, from = 0) {
  const frames = framesOf(runs);
  let i = 0;
  let before = 0;
  let seen = 0;
  let outside = false;
  return {
    replays: true,
    from,
    pad({ words }) {
      if (words.frame < before) [i, before] = [0, 0];
      while (i < runs.length && words.frame >= before + runs[i][1]) before += runs[i++][1];
      return i < runs.length ? runs[i][0] : 0;
    },
    reached() {
      outside = true;
    },
    done({ words }, way = null, pressed = false) {
      if (pressed || outside) return REPLAYED.stale;
      for (; way && stations && seen < way.length; seen++)
        if (!nextOn(stations, way[seen], seen)) return REPLAYED.stale;
      if (words.frame < frames) return words.outcome ? REPLAYED.stale : false;
      const closed = words.outcome === closing.outcome && (!way || way.length === closing.stops);
      return closed ? REPLAYED.kept : REPLAYED.stale;
    },
  };
}

/** Whether a press to replay `route`'s recording asks first: the run `live` holds has a press. */
export const asksTwice = (route, live) =>
  recordingOn(route) !== null && !!live && !live.ended && !live.driver && !!live.log?.pressed;

/** The first of `stations`, short of the last, that `station` is, as its index, or -1. */
export const stopAt = (stations, station) =>
  stations.findIndex((stop, i) => i < stations.length - 1 && sameStation(stop, station));

/** The frame a replay of `ran` goes on from, the ball of `live` at rest on a stop, or its first. */
export function onwardFrom(ran, stations, live) {
  const b = live.run.ball;
  if (live.ended || moving(b)) return 0;
  const i = stopAt(stations, { cell: blockUnder(b), face: faceUnder(b) });
  const from = (ran.stops[i]?.frame ?? -1) + 1;
  return from < ran.frames ? from : 0;
}

// --- the stops and the rests ---------------------------------------------------------------

/** The stop `event` makes on the frame `run` has just run, and whether a leap joins it, or null. */
export function stopOf(run, event) {
  if (event.sent) {
    const { cell, face } = event.sent.to;
    return { station: { cell, face }, leap: true };
  }
  if (!event.at || event.again) return null;
  return { station: { cell: blockUnder(run.ball), face: faceUnder(run.ball) }, leap: false };
}

/** `station` taken as the next stop of `way`, unless `way` ends on it: whether it was taken. */
export function stopped(way, station, leap = false) {
  const last = way.stations.at(-1);
  if (last && sameStation(last, station)) return false;
  if (last) way.steps.push(leap ? null : stepBetween(last, station));
  way.stations.push(station);
  return true;
}

/** The last two stations the ball `b` rested on kept on `live`, the heading the latest at each. */
export function rested(live, b) {
  const rests = live.rests;
  const last = rests.at(-1);
  if (last && sameStation(last, b.rest)) rests[rests.length - 1] = b.rest;
  else live.rests = [...rests.slice(-1), b.rest];
}

// --- the re-run ----------------------------------------------------------------------------

/** `recording` run again with no page, each frame handed to `each`: what it ran to, or null. */
export function rerun(recording, level, idx, tables, each = null) {
  const { opening, runs } = recording ?? {};
  if (!opens(opening) || !runsHold(runs)) return null;
  const { at } = opening;
  if (!probeOf(idx).standable(at.cell, at.face)) return null;
  const presses = new Map();
  const circuits = circuitsOver(() => presses);
  const run = startRun(level, idx, tables, circuits, null, null, null, at, opening);
  const way = { stations: [{ cell: [...at.cell], face: at.face }], steps: [] };
  const stops = [{ ...way.stations[0], frame: -1 }];
  const frames = framesOf(runs);
  const replay = replayDriver(recording);
  while (run.words.frame < frames && !run.words.outcome) {
    const made = run.words.frame;
    const events = frame(run, replay.pad(run));
    for (const event of events) {
      const stop = stopOf(run, event);
      if (stop && stopped(way, stop.station, stop.leap))
        stops.push({ ...stop.station, frame: made });
    }
    each?.(run, events);
  }
  return { stops, frames: run.words.frame, outcome: run.words.outcome };
}

/** Why a recording is not replayed as kept, a word for each reason. */
export const UNFIT = { simon: "simon", unread: "unread", disc: "disc", stale: "stale" };

/** Whether what `ran` is the run kept, as a replay watched over `stations` would find it done. */
function asKept(recording, stations, ran) {
  if (!ran) return false;
  const words = { frame: ran.frames, outcome: ran.outcome };
  return replayDriver(recording, stations).done({ words }, ran.stops) === REPLAYED.kept;
}

/** A route's recording tried where it is to be replayed: why it is not, what was read and ran. */
export function tried(bytes, stations, { level, idx, tables, disc }) {
  if (modeOf(level, tables) === SIMON) return { why: UNFIT.simon, recording: null, ran: null };
  const recording = unpack(bytes);
  if (!recording) return { why: UNFIT.unread, recording, ran: null };
  if (recording.opening.disc !== disc) return { why: UNFIT.disc, recording, ran: null };
  const ran = rerun(recording, level, idx, tables);
  return { why: asKept(recording, stations, ran) ? null : UNFIT.stale, recording, ran };
}

// --- the frames run unseen -----------------------------------------------------------------

/** The run of `live` run on, unseen, to the frame its driver replays on from: each word logged,
    and the stops, the rests and the blocks broken laid as a frame played lays them. */
export function runOn(live) {
  const { run, walk, driver } = live;
  while (run.words.frame < driver.from && !run.words.outcome) {
    const pad = driver.pad(run);
    take(live.log, run.words.frame, pad, walk.stations.length, false);
    for (const event of frame(run, pad)) {
      const stop = stopOf(run, event);
      if (stop) stopped(walk, stop.station, stop.leap);
      if (event.broke) live.broken.add(event.broke.key);
    }
    rested(live, run.ball);
  }
}
