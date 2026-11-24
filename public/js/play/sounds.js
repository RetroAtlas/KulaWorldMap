// The game's sound calls in play, from each frame's events and the run's words, on its voices.
import { KIND, TYPE } from "../format/lattice.js";
import { sampleOf, secondsOf } from "../viewer/sounds.js";
import { blanksOf } from "./passes.js";
import { MODE } from "./game.js";

const of = (s, type) => s.sound.types[String(type)];

/** A run's sound as its level starts, every voice free and the start called in the arcade's mode. */
export function soundsOf(live) {
  const { sound, hz } = live.tables.motion;
  const s = {
    sound,
    hz,
    voices: Array(sound.voices).fill(null),
    time: 0,
    next: blanksOf(live),
    frames: 0,
    broken: new Set(),
  };
  if (live.words.mode === MODE.arcade) call(s, sound.moments.start);
  return s;
}

// The game's sound call: the number's sample on the first free voice, for as long as it sounds.
function call(s, { number, volume }, tag = 0) {
  const sample = sampleOf(number, s.sound);
  const free = s.voices.indexOf(null);
  if (sample === null || free < 0) return;
  const end = s.time + secondsOf(sample, tag, s.sound) * s.hz;
  s.voices[free] = { number, volume, tag, at: null, sample, start: s.time, end, passes: 0 };
}

// A voice ended is keyed off on the reaper's first pass after, and freed the table's passes on.
function reap(s) {
  const { ended } = s.sound.passes;
  for (let i = 0; i < s.voices.length; i++) {
    const v = s.voices[i];
    if (!v || (v.passes === 0 && s.time < v.end)) continue;
    v.passes += 1;
    if (v.passes >= ended) s.voices[i] = null;
  }
}

// A switch sounds by the state it stood in, the one its circuit has just turned it from.
function thrown(s, live, { key, face }) {
  const m = live.world.devices.get(`${key}/${face}`);
  return of(s, m.type)[live.circuits.on(m) ? "on" : "off"];
}

// A crumbling block's break sounds once, as the ball first stands on it whole.
function broke(s, key) {
  if (s.broken.has(key)) return null;
  s.broken.add(key);
  return s.sound.kinds[String(KIND.CRUMBLING)].break;
}

// The view marks the ball live on the run's first frame, after that frame's landings.
const heard = (s, { words }) => s.frames > 1 && words.marker !== TYPE.TELEPORTER && !words.guard;

/** The moment the game sounds for event `e` of the frame just run, or null. */
function momentOf(s, live, e) {
  const { moments } = s.sound;
  if (e.took) return e.took.type === TYPE.KEY ? null : (of(s, e.took.type)?.take ?? null);
  if (e.keys) return of(s, TYPE.KEY)[e.keys.left === 0 ? "last" : "take"];
  if (e.threw) return thrown(s, live, e.threw);
  if (e.sent) return of(s, TYPE.TELEPORTER).send;
  if (e.boosted) return of(s, TYPE.BOOST_BUTTON).launch;
  if (e.broke) return broke(s, e.broke.key);
  if (e.dying) return e.dying.type === undefined ? null : (of(s, e.dying.type)?.catch ?? null);
  if (e.marked) return moments.mark;
  if (e.at === "landed") return e.down === undefined || heard(s, live) ? moments.land : null;
  if (e.hopped || e.met) return moments.land;
  return null;
}

/** One game frame of the run's sound after the rules ran it: the pace, the reaper, then its calls. */
export function sounded(s, live, out) {
  s.frames += 1;
  s.time += s.next;
  reap(s);
  for (const e of out) {
    const moment = momentOf(s, live, e);
    if (moment) call(s, moment);
  }
  s.next = blanksOf(live);
}
