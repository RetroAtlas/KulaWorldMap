// The game's sound calls in play, from each frame's events, its words and what moves, on its
// voices.
import { KIND, TYPE } from "../format/lattice.js";
import { followedOf, sampleOf, secondsOf, sidesOf } from "../viewer/sounds.js";
import { lands, phaseField } from "../viewer/motion.js";
import { aloft, positionOf } from "./ball.js";
import { pointOf } from "./hazards.js";
import { blanksOf } from "./passes.js";
import { FORM, MODE, perfectOf } from "./game.js";
import { awake, holds } from "./rules.js";
import { drawnAt } from "./world.js";

const of = (s, type) => s.sound.types[String(type)];
const kindOf = (s, kind) => s.sound.kinds[String(kind)];
const AT_BALL = [0, 0, 0];

/** Where each platform of the run stands now, by its walker, which the next frame hears it from. */
function walkedOf(live) {
  const places = new Map();
  // a step lays a walker's place in a list of its own, so the one kept stays where it stood
  for (const w of live.world.walkers.values()) if (w.kind === KIND.PLATFORM) places.set(w, w.pos);
  return places;
}

/** A run's sound as its level starts, `count` the levels of its pack: every voice free, the hums of
    the platforms' runs before the first frame, the clock kept as the run starts it and the start
    called in the arcade's mode. A run taken up past its first frame, its frames run unheard, calls
    neither the hums nor the start, and the blocks it finds breaking have sounded their break. */
export function soundsOf(live, count) {
  const { sound, hz, kinds, play } = live.tables.motion;
  const s = {
    sound,
    hz,
    count,
    voices: Array(sound.voices).fill(null),
    time: 0,
    next: blanksOf(live),
    broken: new Set(live.world.breaking.keys()),
    fire: kinds[String(KIND.FIRE)].standing,
    ice: kinds[String(KIND.ICE)].standing,
    burning: 0,
    sliding: false,
    under: live.words.standing,
    aloft: aloft(live.ball),
    outcome: live.words.outcome,
    ended: 0,
    centre: [...positionOf(live.ball)],
    walked: walkedOf(live),
    caught: live.words.ending === play.ending.captivator,
    revived: false,
    verdict: live.words.verdict,
    world: live.world,
    spikes: null,
    clock: live.words.clock,
    screen: live.words.screen,
    sending: Boolean(live.words.screen),
  };
  if (live.words.frame) return s;
  loaded(s, live);
  if (live.words.mode === MODE.arcade) call(s, sound.moments.start);
  return s;
}

// A voice's entry is free where it holds none, or a voice whose cut has freed its entry.
const open = (v) => v === null || (v.cut !== null && v.free <= 0);

// The game's sound call: the number's sample on the first free voice, at its sides from `at`, sent
// to the reverb by `sending`.
function call(s, moment, tag = s.sound.tag.none, at = null) {
  const sample = sampleOf(moment.number, s.sound);
  const free = s.voices.findIndex(open);
  if (sample === null || free < 0) return;
  const end = s.time + secondsOf(sample, tag, s.sound) * s.hz;
  const [left, right] = sidesOf(moment, at ?? AT_BALL, s.sound);
  s.voices[free] = {
    number: moment.number,
    volume: moment.volume,
    tag,
    left,
    right,
    sample,
    start: s.time,
    end,
    passes: 0,
    cut: null,
    free: null,
    reverb: s.sending,
  };
}

// The follow sets the first voice under `tag` to the sides `place` is heard at, halved.
function follow(s, tag, place) {
  const v = s.voices.find((v) => v?.tag === tag && v.cut === null);
  if (v) [v.left, v.right] = followedOf(v, fromBall(s.centre, place), s.sound);
}

// A cut keys a voice off, which sounds on until the table's passes silence it, its entry free after
// its own.
function cut(s, i) {
  const { silent, free } = s.sound.passes;
  Object.assign(s.voices[i], { cut: silent, free });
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

// A voice ended is keyed off on the reaper's first pass after and freed the table's passes on, and
// a cut one gone once silent and free.
function reap(s) {
  const { ended } = s.sound.passes;
  for (let i = 0; i < s.voices.length; i++) {
    const v = s.voices[i];
    if (!v) continue;
    if (v.cut !== null) {
      v.cut -= 1;
      v.free -= 1;
      if (v.cut <= 0 && v.free <= 0) s.voices[i] = null;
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

// Whether a landing on a block sounds on the run's frame `n`, by the game's gate on its call.
const landSounds = (live, n) =>
  live.words.marker !== TYPE.TELEPORTER && awake(live, n) && !live.words.guard;

/** The moment the game sounds for event `e` of the run's frame `n`, or null. */
function momentOf(s, live, e, n) {
  const { moments } = s.sound;
  if (e.took) return e.took.type === TYPE.KEY ? null : (of(s, e.took.type)?.take ?? null);
  if (e.keys) return of(s, TYPE.KEY)[e.keys.left === 0 ? "last" : "take"];
  if (e.threw) return thrown(s, live, e.threw);
  if (e.sent) return of(s, TYPE.TELEPORTER).send;
  if (e.boosted) return of(s, TYPE.BOOST_BUTTON).launch;
  if (e.broke) return broke(s, e.broke.key);
  if (e.dying)
    return s.revived || e.dying.type === undefined ? null : (of(s, e.dying.type)?.catch ?? null);
  if (e.marked) return moments.mark;
  if (e.at === "landed") return e.down === undefined || landSounds(live, n) ? moments.land : null;
  if (e.hopped || e.met) return moments.land;
  return null;
}

/** Where `p` lies from the ball's centre `centre`, in whole units along the level's axes. */
export const fromBall = (centre, p) => [
  Math.round(p[0] - centre[0]),
  Math.round(p[1] - centre[1]),
  Math.round(p[2] - centre[2]),
];

/** Where the game's eye `view` hears the block at `cell`, its centre turned and moved by the view,
    in whole units. */
export const fromEye = (view, cell, sound) =>
  view(cell.map((v) => v << sound.from.eye.shift)).map(Math.round);

/** The tag of a moment that steps its tag `per` a record or an entry, with `n` of them laid before
    its own. */
export const tagOf = ({ tag, per }, n) => tag + (per.record ?? per.entry) * n;

/** Where platform `w` stood as the frame began, before the rules stepped it, as the game reads its
    record before its move. */
const stood = (s, w) => s.walked.get(w) ?? w.pos;

const humTag = (s, live, w) => tagOf(kindOf(s, KIND.PLATFORM).hum, w.c.v - live.world.first);

// A platform hums on the last frame of its dwell; a frame it moves on follows, and an arrival
// follows, then cuts.
function hummed(s, live, w) {
  const { hum } = kindOf(s, KIND.PLATFORM);
  const sets = w.dwell === hum.dwell;
  if (!sets && w.dwell !== 0 && w.dwell !== w.wait) return;
  const tag = humTag(s, live, w);
  const place = stood(s, w);
  if (sets) return call(s, hum, tag, fromBall(s.centre, place));
  follow(s, tag, place);
  if (w.dwell === w.wait) cutTag(s, tag);
}

// The platforms' runs before the first frame, run by run and platform by platform, each hum heard
// from the vector the load hands the routine.
function loaded(s, live) {
  const { hum } = kindOf(s, KIND.PLATFORM);
  const platforms = [...live.world.walkers.values()].filter((w) => w.kind === KIND.PLATFORM);
  const runs = Math.max(0, ...platforms.map((w) => w.early.length));
  for (let run = 0; run < runs; run++)
    for (const w of platforms)
      if (w.early[run].dwell === hum.dwell)
        call(s, hum, humTag(s, live, w), fromBall(hum.loader, w.early[run].from));
}

// The captivators in the loader's order, the corkscrew heard where the move before left it.
function captivated(s, live, n) {
  const { walkers, captivators, moved } = live.world;
  const { none } = s.sound.tag;
  captivators.forEach((c, entry) => {
    const w = walkers.get(c.slot);
    if (c.m.type === TYPE.CAPTIVATOR_QUICK) {
      const { sway } = of(s, c.m.type);
      const tag = tagOf(sway, entry);
      if (sway.angles.includes(w.theta)) call(s, sway, tag, fromBall(s.centre, w.pos));
      else follow(s, tag, w.pos);
    } else if (c.m.type === TYPE.CAPTIVATOR_BOUNCING && lands(c.entry, c.m, moved))
      call(s, of(s, c.m.type).bounce, none, fromBall(s.centre, pointOf(live, c, moved - 1)));
    else if (c.m.type === TYPE.CAPTIVATOR_WANDERING && w.dashed === drawnAt(live, n))
      call(s, of(s, c.m.type).dash, none, fromBall(s.centre, w.pos));
  });
}

/** The moving spikes of a world, each its block's cell and its phase. */
function spikesOf({ idx }) {
  const spikes = [];
  for (const [key, marks] of idx.markers) {
    const c = idx.cells.get(key);
    for (const m of marks)
      if (m.face !== null && m.type === TYPE.MOVING_SPIKES)
        spikes.push({ cell: [c.x, c.y, c.z], phase: phaseField(m) });
  }
  return spikes;
}

// A level laid again under the run lays every platform afresh, so every hum is cut, and its
// spikes are laid as a frame next asks for them.
function relaid(s, live) {
  const { number } = kindOf(s, KIND.PLATFORM).hum;
  s.world = live.world;
  s.spikes = null;
  for (let i = 0; i < s.voices.length; i++) {
    const v = s.voices[i];
    if (v && v.cut === null && v.number === number) cut(s, i);
  }
}

/** The moment a moving spike of `phase` sounds on frame `n`, its rise or its retraction, or
    null. */
export function spikeMomentOf(motion, phase, n) {
  const { rise, retract } = motion.sound.types[String(TYPE.MOVING_SPIKES)];
  const k = n % motion.types[String(TYPE.MOVING_SPIKES)].cycle[phase].length;
  return [rise, retract].find((m) => m.frames[phase] === k) ?? null;
}

// The moving spikes sound as their cycle steps onto each moment's frame, heard from the game's eye,
// which `eye` builds only then.
function spikesMoved(s, live, eye, n) {
  let view = null;
  s.spikes ??= spikesOf(live.world);
  for (const { cell, phase } of s.spikes) {
    const moment = spikeMomentOf(live.tables.motion, phase, drawnAt(live, n));
    if (!moment) continue;
    view ??= eye();
    call(s, moment, s.sound.tag.none, fromEye(view, cell, s.sound));
  }
}

/** The tick the clock's last seconds call at `now`, the pass before at `before`: its number, volume
    and tag, or null. */
export function tickOf(now, before, sound) {
  const c = sound.moments.clock;
  if (now <= 0 || now >= c.below) return null;
  if (now % c.every < c.past || before % c.every >= c.before) return null;
  const tag = now % c.tagged.of >= c.tagged.from ? c.tag : sound.tag.none;
  return { number: c.number, volume: c.volume + c.louder.per * (c.louder.under - now), tag };
}

// The clock's last seconds, as the level's loop reads the clock against the one it kept the pass
// before.
function ticked(s, clock) {
  const tick = tickOf(clock, s.clock, s.sound);
  if (tick) call(s, tick, tick.tag);
}

// A Simon room's wrong move, as its verdict becomes the room's ending.
function failed(s, live) {
  const { wrong } = s.sound.moments;
  const { verdict } = live.tables.motion.play.simon;
  if (wrong && s.verdict === verdict.wrong && !live.words.verdict) call(s, wrong);
}

// The ending by its outcome: a way out the end screen calls perfect, any other way out, or the
// clock run out.
function ending(s, live) {
  const { done, perfect, time } = s.sound.moments;
  const code = live.words.outcome;
  const moment =
    code > 0
      ? perfectOf(live, s.count)
        ? perfect
        : done
      : code === live.tables.motion.play.ending.time
        ? time
        : null;
  if (moment) call(s, moment);
}

/** The pass of an ending, its outcome's first pass the first, on which the end screen's fade comes
    full after the death `code`. */
export const fullOf = (over, code) =>
  Math.max(1, Math.ceil((over.full + over.lag[code] - over.laid) / over.rise));

/** The pass of an ending on which the end screen turns to the game's end after the death `code`. */
export const overOf = (over, code) => fullOf(over, code) + Math.floor(over.full / over.fall) + 1;

// The game's end, where a death on an ordinary level of the arcade has put the run's total below
// nothing.
function gameEnded(s, live) {
  const w = live.words;
  const { over } = s.sound.moments;
  if (w.outcome >= 0 || w.mode !== MODE.arcade || w.form !== FORM.arcade) return;
  if (live.game?.total < 0 && s.ended === overOf(over, w.outcome)) call(s, over);
}

// A take's call, made in the contact walk after the ball's routine's others, the lethargy pill's
// once its case has written the mode word.
const walked = (e) => e.took !== undefined || e.keys !== undefined;

// What a frame reads of the ball and the pill's screen as the frame before left them, and the
// blanks it waits.
function kept(s, live, outcome) {
  const w = live.words;
  s.under = w.standing;
  s.aloft = aloft(live.ball);
  s.outcome = outcome;
  s.centre = [...positionOf(live.ball)];
  s.caught = w.ending === live.tables.motion.play.ending.captivator;
  s.screen = w.screen;
  s.next = blanksOf(live);
}

/** The ball stood again between frames: read afresh, and where it was `revived` from a death, a
    death on the frame to come calls no catch. */
export function restood(s, live, revived = false) {
  kept(s, live, live.words.outcome);
  s.revived = revived;
}

/** One game frame of the run's sound after the rules ran it, the spikes heard from the game's view
    `eye` builds, and the frame's ending read as none where the ball is `spared` it. */
export function sounded(s, live, out, eye = null, spared = false) {
  const w = live.words;
  const n = w.frame - 1;
  const outcome = spared ? 0 : w.outcome;
  const found = Boolean(s.screen);
  s.time += s.next;
  reap(s);
  s.sending = found;
  failed(s, live);
  if (s.world !== live.world) relaid(s, live);
  if (!s.outcome && !holds(live, n)) {
    for (const mover of live.world.walkers.values())
      if (mover.kind === KIND.PLATFORM) hummed(s, live, mover);
    if (!s.caught) captivated(s, live, n);
    if (!w.guard) underfoot(s);
  }
  let taken = false;
  for (const e of out) {
    taken ||= e.took?.type === TYPE.LETHARGY_PILL;
    s.sending = found || (taken && walked(e));
    const moment = momentOf(s, live, e, n);
    if (moment) call(s, moment);
  }
  s.sending = found || taken;
  if (!s.outcome && eye) spikesMoved(s, live, eye, n);
  // the level's end has cleared the screen's word, which an ending undone puts back
  s.sending = Boolean((spared ? w.cleared : w).screen);
  if (!outcome) ticked(s, w.clock);
  if (outcome && !s.outcome) {
    cutTagged(s);
    ending(s, live);
  }
  s.ended = outcome ? s.ended + 1 : 0;
  gameEnded(s, live);
  kept(s, live, outcome);
  s.walked = walkedOf(live);
  s.revived = false;
  s.verdict = w.verdict;
  s.clock = w.clock;
}
