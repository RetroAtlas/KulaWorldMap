// The game's sound calls in play, from each frame's events and the run's words, on its voices.
import { KIND, TYPE } from "../format/lattice.js";
import { sampleOf, secondsOf } from "../viewer/sounds.js";
import { aloft } from "./ball.js";
import { blanksOf } from "./passes.js";
import { MODE } from "./game.js";

const of = (s, type) => s.sound.types[String(type)];
const kindOf = (s, kind) => s.sound.kinds[String(kind)];

/** A run's sound as its level starts, every voice free and the start called in the arcade's mode. */
export function soundsOf(live) {
  const { sound, hz, kinds } = live.tables.motion;
  const s = {
    sound,
    hz,
    voices: Array(sound.voices).fill(null),
    time: 0,
    next: blanksOf(live),
    frames: 0,
    broken: new Set(),
    fire: kinds[String(KIND.FIRE)].standing,
    ice: kinds[String(KIND.ICE)].standing,
    burning: 0,
    sliding: false,
    under: live.words.standing,
    aloft: aloft(live.ball),
    outcome: live.words.outcome,
  };
  if (live.words.mode === MODE.arcade) call(s, sound.moments.start);
  return s;
}

// The game's sound call: the number's sample on the first free voice, for as long as it sounds.
function call(s, { number, volume }, tag = s.sound.tag.none) {
  const sample = sampleOf(number, s.sound);
  const free = s.voices.indexOf(null);
  if (sample === null || free < 0) return;
  const end = s.time + secondsOf(sample, tag, s.sound) * s.hz;
  s.voices[free] = {
    number,
    volume,
    tag,
    at: null,
    sample,
    start: s.time,
    end,
    passes: 0,
    cut: null,
  };
}

// A cut keys a voice off, silent from then on, and frees its entry the table's passes after.
function cut(s, i) {
  const { free } = s.sound.passes;
  if (free === 0) s.voices[i] = null;
  else s.voices[i].cut = free;
}

const cutTag = (s, tag) => {
  const i = s.voices.findIndex((v) => v?.tag === tag && v.cut === null);
  if (i >= 0) cut(s, i);
};

// The outcome's first frame cuts every voice whose tag is not nothing, and the others ring on.
function cutTagged(s) {
  for (let i = 0; i < s.voices.length; i++) {
    const v = s.voices[i];
    if (v && v.cut === null && v.tag !== s.sound.tag.none) cut(s, i);
  }
}

// A voice ended is keyed off on the reaper's first pass after, and freed the table's passes on.
function reap(s) {
  const { ended } = s.sound.passes;
  for (let i = 0; i < s.voices.length; i++) {
    const v = s.voices[i];
    if (!v) continue;
    if (v.cut !== null) {
      if (--v.cut <= 0) s.voices[i] = null;
      continue;
    }
    if (v.passes === 0 && s.time < v.end) continue;
    v.passes += 1;
    if (v.passes >= ended) s.voices[i] = null;
  }
}

// Fire and ice under the ball, as the hazards read them from the words the frame before left.
function underfoot(s) {
  const { burn } = kindOf(s, KIND.FIRE);
  const { slide } = kindOf(s, KIND.ICE);
  if (s.sliding && s.under !== s.ice) {
    s.sliding = false;
    cutTag(s, slide.tag);
  }
  if (s.under === s.fire) {
    if (!s.aloft) {
      if (!s.burning) call(s, burn, burn.tag);
      s.burning = burn.hold;
    }
  } else if (s.burning && !--s.burning) cutTag(s, burn.tag);
  if (!s.sliding && !s.aloft && s.under === s.ice) {
    s.sliding = true;
    call(s, slide, slide.tag);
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
  return kindOf(s, KIND.CRUMBLING).break;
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

/** One game frame of the run's sound after the rules ran it, from the pace to the outcome's cut. */
export function sounded(s, live, out) {
  const w = live.words;
  s.frames += 1;
  s.time += s.next;
  reap(s);
  if (!s.outcome && !w.guard) underfoot(s);
  for (const e of out) {
    const moment = momentOf(s, live, e);
    if (moment) call(s, moment);
  }
  if (w.outcome && !s.outcome) cutTagged(s);
  s.next = blanksOf(live);
  s.under = w.standing;
  s.aloft = aloft(live.ball);
  s.outcome = w.outcome;
}
