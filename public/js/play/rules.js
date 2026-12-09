// The game's frame over the ball and the level: the clock, the guard, the wait, the pad, in the
// Simon rooms one move at a time against the stored sequence, what is under the ball and what it
// takes, in the executable's order, over pad words from any source.
import {
  HOP,
  JUMP,
  PAD,
  REST,
  ROLLING,
  alight,
  aloft,
  ballAt,
  blockUnder,
  cellOf,
  place,
  read,
  run,
  turning,
} from "./ball.js";
import {
  drawnAt,
  fell,
  frameShown,
  keysOf,
  marked,
  probeOf,
  shiftOf,
  standingOf,
  took,
  worldOf,
} from "./world.js";
import { contact } from "./contact.js";
import { clockFilled } from "../viewer/release.js";
import {
  boosting,
  broken,
  catching,
  counting,
  crumble,
  devices,
  harms,
  rearm,
  spiked,
} from "./hazards.js";
import {
  FORM,
  SIMON,
  UNASKED,
  copied,
  gameOf,
  modeOf,
  moveOf,
  other,
  pressed,
  startMatch,
  stored,
} from "./game.js";
import {
  FLASH,
  SCREEN,
  blinking,
  burst,
  drawn,
  effectsOf,
  lastsOf,
  shaken,
  startEffect,
  startFlash,
  startShake,
} from "./passes.js";
import { SIDE, cellKey, KIND, TYPE } from "../format/lattice.js";
import { OFF_LATTICE, layHeading, startsOf, TANGENT } from "../viewer/data.js";
import { advance } from "../viewer/travel.js";

const OUT = { [TYPE.EXIT]: "exit", [TYPE.HIDDEN_EXIT]: "hidden" };

const add = (p, v, k = 1) => p.map((c, i) => c + v[i] * k);

const rulesOf = ({ motion, unit, jump }) => ({
  table: motion.types[String(TYPE.START)],
  turn: motion.turn,
  unit,
  jump,
  edge: motion.kinds[String(KIND.CRUMBLING)].edge,
  ride: motion.kinds[String(KIND.PLATFORM)].ride,
});

// The clock the start fills: by the release's own rules, or by the table's second where none are
// given.
const filled = (time, play, rules) => (rules ? clockFilled(time, rules) : time * play.clock.second);

// The frame a level first reads the pad on, from 1, the frames before it that run the movers and
// those to it the ball is live on, under the fly-in where it `flies`.
function opened({ start, flight }, flies) {
  const ran = [];
  const live = [];
  let wait = start.wait;
  let awake = true;
  for (let at = 1; ; at++) {
    wait = Math.max(0, wait - 1);
    if (awake) live.push(at);
    if (wait === 0 && awake) return { read: at, ran, live };
    if (wait < flight.gate) ran.push(at);
    awake = !flies || at > flight.frames;
    if (!awake) wait = at < flight.frames ? flight.hold : flight.done;
  }
}

// The run's frames, from 0, that hold what the game runs on its frames `game` where play would on
// `own`.
function parted(game, own) {
  const from = game.findIndex((at, i) => at !== i + 1);
  return [from, from + own.length - game.length];
}

/** Play's opening held to the game's opening under the fly-in: the run's frames, from 0, `from` to
    short of `to` that hold the movers and the hazards, `asleep` to short of `wakes` that hold the
    contact walk, and the frames the game's first read comes `behind` play's first read. */
export function openingOf(play) {
  const game = opened(play, true);
  const own = opened(play, false);
  const [from, to] = parted(game.ran, own.ran);
  const [asleep, wakes] = parted(game.live, own.live);
  return { from, to, asleep, wakes, behind: game.read - own.read };
}

/** Whether the run's opening holds the platforms, the captivators' moves and the hazards on its
    frame `n`. */
export const holds = ({ opening, words }, n = words.frame) => n >= opening.from && n < opening.to;

/** Whether the game's ball is live on the run's frame `n`, which the contact walk needs. */
export const awake = ({ opening, words }, n = words.frame) =>
  n < opening.asleep || n >= opening.wakes;

/** The start the game takes, as a station, or null. */
function startOf(l) {
  const s = startsOf(l).at(-1);
  return s && { cell: [s.x, s.y, s.z], face: s.face, h: layHeading(s) ?? TANGENT[s.face] };
}

// The loader's mode routine: a level with no key, the settings record's hidden flag over that,
// and the Simon rooms over both.
function formOf(l, skins, keys, mode) {
  let form = keys === 0 ? FORM.bonus : FORM.arcade;
  if (l.records.some((r) => r.kind === skins.hidden.kind && r.type === skins.hidden.type))
    form = FORM.hidden;
  if (mode === SIMON) form = FORM.arcade;
  return form;
}

/** A run of the level from its first frame: the world, its fruit placed by the pickups' fruit word
    as `game` carries it, the ball on `put` where it is put there, else at the start the game takes
    or at `at`, where the run starts again, and the words the game keeps as the level loads: the
    game's mode word for the level, the level's word by its keys, its settings record and that mode,
    that fruit word, the run's bank where the level is one the game counts, the flash a level with
    no key opens in, and the rest as the level's start sets them, the clock ticked on and the flash
    waned to where they stand in the game at its first read of the pad, the clock short of running
    out. In a Simon room the run holds a match, `match` where one is carried from a round done, its
    round counted on by one and its count of moves by the table's grow as the room's start counts
    them, and else one as the reset leaves it, which the game's loop runs after the start on a load
    that follows no level or one with no way out, the word `game` keeps for it flipped first and
    given as the turn, the first player's turn where no game stands. The run holds Hold to hop's
    choice as `hold`, which its caller sets. Its caller may say how the run begins: with `fruit`
    the fruit are placed by that word in place of the game's word, or lie as the level's records
    have them where it is null, and the run keeps the word it is laid with as its `fruit`; with
    `guard` on the guard is set, as the game sets it for a level that follows another; and `hold`
    is Hold to hop's choice as the run starts, off where none is named. */
export function startRun(
  l,
  idx,
  tables,
  circuits,
  at = null,
  game = null,
  match = null,
  put = null,
  { fruit = game?.fruit ?? null, guard = false, hold = false } = {},
) {
  const { play, types } = tables.motion;
  const where = put ?? at ?? startOf(l);
  if (!where) throw new Error("the level has no start to stand the ball on");
  const mode = modeOf(l, tables);
  const opening =
    mode === SIMON ? { from: 0, to: 0, asleep: 0, wakes: 0, behind: 0 } : openingOf(play);
  const world = worldOf(l, idx, tables, circuits, opening.behind, fruit);
  const keys = keysOf(world);
  let kept = null;
  if (mode === SIMON) {
    const { simon } = play;
    if (match) {
      kept = match;
      kept.round += 1;
      kept.count += simon.grow;
    } else {
      if (game) game.starter = other(game.starter, simon.players);
      kept = startMatch(simon, game ? game.starter : 0);
    }
  }
  const live = {
    level: l,
    idx,
    tables,
    circuits,
    at,
    game,
    match: kept,
    opening,
    hold,
    fruit,
    world,
    ball: ballAt(rulesOf(tables), where.cell, where.face, where.h),
    words: {
      frame: 0,
      clock: filled(l.time, play, tables.rules),
      score: 0,
      keys,
      mode,
      form: formOf(l, tables.skins, keys, mode),
      bonus: keys === 0 && mode !== SIMON,
      unmarked: world.counted.size,
      fruit: fruit ?? 0,
      standing: 0,
      cell: OFF_LATTICE,
      wait: play.start.wait,
      rolled: 0,
      marker: 0,
      dying: 0,
      heat: 0,
      cold: 0,
      melt: 0,
      ending: 0,
      result: 0,
      outcome: 0,
      swell: 0,
      frozen: 0,
      guard: guard ? 1 : 0,
      pad: 0,
      send: -1,
      screen: SCREEN.off,
      fade: 0,
      cleared: { screen: SCREEN.off, fade: 0 },
      flash: 0,
      flashing: null,
      effects: [],
      shake: null,
      shift: [0, 0],
      latch: { up: 0, cross: 0, count: 0 },
      pressed: 0,
      idle: 0,
      index: 0,
      verdict: 0,
      pills: Object.fromEntries(
        Object.entries(types)
          .filter(([, t]) => t.lasts)
          .map(([type]) => [type, -1]),
      ),
      blink: null,
      way: null,
    },
  };
  readCells(live);
  // the game's clock ticks through its fly-in to its first read, later than play's first read
  const { clock } = play;
  tick(live, [], Math.min(opening.behind * clock.tick, live.words.clock - clock.tick));
  if (live.words.form === FORM.bonus) startFlash(live, FLASH.bonus, opening.behind);
  return live;
}

// The outcome written, which ends the run, the first to come standing.
function ended(live, code, out) {
  const w = live.words;
  if (w.outcome) return;
  w.outcome = code;
  out.push({ ended: { code, score: w.score, clock: w.clock } });
}

// The level's end clears the lethargy pill's screen, and what it clears is kept for a death undone.
function unscreened(w) {
  w.cleared.screen = w.screen;
  w.cleared.fade = w.fade;
  w.screen = SCREEN.off;
  w.fade = 0;
}

/** The level's outcome written between frames, which ends the run and the lethargy pill's screen
    with it, as a frame that writes one ends the screen once its draw has stepped. */
export function end(live, code, out) {
  if (live.words.outcome) return;
  ended(live, code, out);
  unscreened(live.words);
}

// The clock stands on a clock face and in the Simon rooms.
function tick(live, out, ticks) {
  const w = live.words;
  const { clock } = live.tables.motion.play;
  if (w.standing === clock.face || w.mode === SIMON) return;
  w.clock -= ticks;
  if (w.clock <= 0) ended(live, clock.out, out);
}

/** Whether the Simon rooms' verdict becomes the ending as the coming frame begins: one stands
    and the ball rests with no turn running. */
const judged = (live) =>
  live.words.verdict !== 0 && live.ball.state === REST && !turning(live.ball);

/** Whether the coming frame reads the pad: no wait and no self-roll runs, or the one running
    runs out as the frame begins, the ball does not stand on a boost button, and no verdict
    becomes the ending as the frame begins. */
export const heeds = (live) => {
  const w = live.words;
  return w.wait <= 1 && w.rolled <= 1 && w.standing !== TYPE.BOOST_BUTTON && !judged(live);
};

// The guard is counted in every mode where the table names none, and else in the one it names.
const counts = ({ words, tables }) => {
  const { counted } = tables.motion.play.start;
  return counted === null || words.mode === counted;
};

/** Whether the guard stands uncounted, so that only a frame with Cross up can clear it. */
export const guardWaits = (live) => live.words.guard !== 0 && !counts(live);

// The table's own jump, a new press of its face buttons, and its hop's lay stand while the run's
// Hold to hop is off.
const facesOf = ({ ball, hold }) => (hold ? null : (ball.table.jump.pressed ?? null));
const laidOf = ({ ball, hold }) => (hold ? null : (ball.table.jump.laid ?? null));

/** Whether Hold to hop's choice changes the run: its table has a jump of its own to stand down. */
export const readsHold = ({ ball }) => (ball.table.jump.pressed ?? ball.table.jump.laid) != null;

/** Whether the coming frame asks a new press of a face button for the jump, where Cross held asks
    it otherwise. */
export const asksPress = (live) => facesOf(live) !== null;

/** Whether a turn held on presses once alone: no repeat is counted. */
export const pressesOnce = (live) => live.ball.table.rolling.repeat === null;

// The verdict becomes the ending, the exit's code for the sequence done and the rooms' own code
// for a wrong move, with the rooms' wait, and is cleared; the sequence done passes the turn to the
// other player.
function judge(live) {
  const w = live.words;
  const { ending, wait, simon } = live.tables.motion.play;
  const done = w.verdict === simon.verdict.done;
  w.ending = done ? ending.exit : ending.simon;
  w.wait = wait.simon;
  w.verdict = 0;
  if (done) live.match.turn = other(live.match.turn, simon.players);
}

/** Whether the game moves the ball of itself on the coming frame, whatever the pad: a self-roll
    runs, or the ball stands on a boost button. */
export const drives = (live) => live.words.rolled > 0 || live.words.standing === TYPE.BOOST_BUTTON;

// A wait holds the pad off and clears the ball's requests, and as it runs out the ending it was
// set with becomes the result, the spikes' ending the outcome a frame before that.
function waiting(live, out) {
  const w = live.words;
  const b = live.ball;
  const { ending } = live.tables.motion.play;
  w.wait -= 1;
  b.forward = false;
  b.wantJump = false;
  b.turn = 0;
  counting(live);
  if (w.wait === 0) w.result = w.ending;
  else if (w.wait === 1 && w.ending === ending.spikes) ended(live, w.ending, out);
}

// A self-roll asks the roll of the ball for the frames its count holds, the turn and the jump
// dropped, and the pad is unread until the count has run out.
function rolled(live) {
  const w = live.words;
  const b = live.ball;
  w.rolled -= 1;
  b.forward = true;
  b.wantJump = false;
  b.turn = 0;
}

// The walkers take a frame of the game's draw, the captivators standing while the ball is caught
// and all of them while the opening holds them, and the captivators' moves are counted as they run.
function movers(live) {
  const { world } = live;
  const { ending } = live.tables.motion.play;
  const to = drawnAt(live) + 1;
  const all = [...world.walkers.values()];
  const caught = live.words.ending === ending.captivator;
  if (!holds(live)) {
    advance(caught ? all.filter((w) => w.type === null) : all, world.probe, to, world.roll);
    if (!caught) world.moved += 1;
  }
  for (const w of all) w.at = to;
}

// A riding ball's travel is its platform's shift, taken afresh as the hazards end, so the beam is
// read at the cell the last frame's travel gave.
function carried(live) {
  const b = live.ball;
  if (b.riding) b.travel = shiftOf(live.world, b.riding.key);
}

// A level with no key marks the block at `cell` once: its points, one off the blocks left, and
// the mark stamped with the frame the draw shows next, the count stepping as the frame ends.
function mark(live, cell, out) {
  const w = live.words;
  const world = live.world;
  const { bonus } = live.tables.motion.play;
  if (!cell.every((v) => v > 0 && v < SIDE)) return;
  const key = cellKey(...cell);
  if (!world.cells.has(key) || world.marked.has(key) || world.kinds.get(key) === bonus.skips)
    return;
  marked(world, key, drawnAt(live));
  w.unmarked -= 1;
  w.score += bonus.block;
  out.push({ marked: { key, left: w.unmarked } });
}

// A level with no key ends with its last block marked, any other by the exit the ball stands on
// with no key left: at once on a landing, else as an ending with its wait.
function ground(live, out) {
  const w = live.words;
  const b = live.ball;
  const { ending, wait } = live.tables.motion.play;
  if (w.bonus) {
    // the cells about a riding ball are its platform's cells, which hold none of the level's blocks
    if (!b.riding) mark(live, cellOf(b, add(b.pos, b.n, -(b.half + b.radius))), out);
    if (w.unmarked !== 0) return;
    if (b.landed) ended(live, ending.bonus, out);
    else if (w.wait === 0) Object.assign(w, { ending: ending.bonus, wait: wait.bonus });
    return;
  }
  const way = OUT[w.standing];
  if (!way || w.keys !== 0) return;
  if (b.landed) w.result = ending[way];
  else if (w.wait === 0) Object.assign(w, { ending: ending[way], wait: wait[way] });
}

// The pills' words run down in the hazards routine's order, the sunglasses' word starting their
// blink as it runs out, the invincibility pill cutting the bouncy and lethargy pills' short while
// it stands and the lethargy pill hurrying the clock and, found at nothing, asking its screen's
// end.
function pills(live, out) {
  const w = live.words;
  const p = w.pills;
  const lasts = (type) => lastsOf(live, type);
  if (p[TYPE.SUNGLASSES] >= 0) {
    p[TYPE.SUNGLASSES] -= lasts(TYPE.SUNGLASSES).step;
    const { frames, first = frames } = lasts(TYPE.SUNGLASSES).blink;
    w.blink = p[TYPE.SUNGLASSES] < 0 ? { spell: 0, left: first } : null;
  } else if (w.blink) blinking(w, lasts(TYPE.SUNGLASSES).blink);
  if (p[TYPE.INVINCIBILITY_PILL] >= 0)
    p[TYPE.INVINCIBILITY_PILL] -= lasts(TYPE.INVINCIBILITY_PILL).step;
  if (p[TYPE.INVINCIBILITY_PILL] >= 0) {
    if (p[TYPE.BOUNCY_PILL] >= 0) p[TYPE.BOUNCY_PILL] = -1;
    if (p[TYPE.LETHARGY_PILL] < 0) return;
    p[TYPE.LETHARGY_PILL] = 0;
  }
  if (p[TYPE.LETHARGY_PILL] >= 0) {
    if (p[TYPE.LETHARGY_PILL] === 0 && w.screen) w.screen = SCREEN.end;
    p[TYPE.LETHARGY_PILL] -= lasts(TYPE.LETHARGY_PILL).step;
    tick(live, out, lasts(TYPE.LETHARGY_PILL).ticks);
  }
}

// What is under and about the ball, off while the guard stands, in the routine's order.
function hazards(live, out) {
  harms(live, out);
  if (!aloft(live.ball)) {
    ground(live, out);
    broken(live);
    spiked(live, out);
    boosting(live, out);
  }
  pills(live, out);
  devices(live, out);
  carried(live);
}

/** What the game's read of the cells about the ball leaves for the next frame's hazards: the
    word for what the ball stands on and the word its own cell holds. */
function readCells(live) {
  const w = live.words;
  w.standing = standingOf(live);
  w.cell = live.world.probe.value(cellOf(live.ball), frameShown(live));
}

/** The bouncy pill's reading of Up and Cross, one frame, over `latch`, the three words it writes,
    by `lasts`, the pill's entry: Up held sets the Up latch and Cross held the Cross latch, the
    count steps while either stands and is put at nothing otherwise, and until it reaches the
    pill's `latch` nothing more is read; from there the roll's request is the Up latch, the long
    jump is armed where both latches stand with the ball's `long` at nothing and its `state` not
    the forward jump's state, and both latches are cleared with the count kept. The jump is asked
    whatever the keys. */
export function latched(latch, pad, lasts, { long, state }) {
  if (pad & PAD.up) latch.up = 1;
  if (pad & PAD.cross) latch.cross = 1;
  latch.count = latch.up || latch.cross ? latch.count + 1 : 0;
  if (latch.count < lasts.latch) return { forward: false, jump: true, arm: false };
  const both = latch.up === 1 && latch.cross === 1;
  const asked = { forward: latch.up === 1, jump: true, arm: both && !long && state !== JUMP };
  latch.up = 0;
  latch.cross = 0;
  return asked;
}

// The Simon rooms' pad: the requests as the rooms' reading gives them, the side rule over the
// roll as the pad's reading applies it, and a move left packed and held to the sequence.
function copy(live, pad, probe, out) {
  const w = live.words;
  const b = live.ball;
  const { simon } = live.tables.motion.play;
  const asked = copied(w, pad, simon, b, facesOf(live));
  read(b, probe, out, asked ?? UNASKED);
  if (!asked) return;
  const move = moveOf(b, simon.bits);
  if (move) stored(w, live.match, move, simon);
}

// The jump the pad asks under the bouncy pill never reaches a rolling ball: while the word is at
// the hold or more and the ball rolls, both requests are dropped and the word grows by one.
function held(live) {
  const w = live.words;
  const b = live.ball;
  if (w.pills[TYPE.BOUNCY_PILL] < lastsOf(live, TYPE.BOUNCY_PILL).hold || b.state !== ROLLING)
    return;
  b.forward = false;
  b.wantJump = false;
  w.pills[TYPE.BOUNCY_PILL] += 1;
}

/** One game frame with `pad` as held: what happened, as events. The screen's shake steps first,
    as the game's loop draws it before the level's routine, and is all the frame runs once the
    outcome stands, the draw's part going on in the ending's view; the frame the clock runs out
    on runs to its end, as the game's frame does, the crumbling blocks breaking up and the screen's
    words stepping as the draw runs them, and a frame that writes the outcome ends the lethargy
    pill's screen last, as the game's loop ends it on the outcome's first pass; the ending's view
    is the one the mode gives. A block landing at the fall's top speed starts the shake with the
    ball's `fall.shake`. */
export function frame(live, pad) {
  const w = live.words;
  const b = live.ball;
  const out = [];
  shaken(live);
  if (w.outcome) return out;
  const { start, clock, ending } = live.tables.motion.play;
  const probe = probeOf(live);
  probe.stood = () => {
    readCells(live);
    rearm(live);
  };
  const heard = heeds(live);
  tick(live, out, clock.tick);
  // the game's input routine tests the guard on the frame after its flight's hold, the pad unread
  if (w.guard) {
    if (counts(live)) w.guard = (w.guard + 1) % start.guard;
    else if (w.frame === live.opening.to && w.standing !== TYPE.BOOST_BUTTON && !(pad & PAD.cross))
      w.guard = 0;
  }
  if (judged(live)) judge(live);
  if (w.wait > 0) waiting(live, out);
  if (w.rolled > 0) rolled(live);
  if (heard) {
    const bounding = w.pills[TYPE.BOUNCY_PILL] >= 0;
    // the pill asks the jump before the guard's test, which with Cross held reads nothing more,
    // and a read clears the guard
    if (!(w.guard && pad & PAD.cross)) {
      w.guard = 0;
      b.previous = w.pad;
      b.pad = pad;
      if (w.mode === SIMON) copy(live, pad, probe, out);
      else {
        const faces = facesOf(live);
        const asked = bounding
          ? latched(w.latch, pad, lastsOf(live, TYPE.BOUNCY_PILL), b)
          : faces !== null
            ? { forward: (pad & PAD.up) !== 0, jump: pressed(w, pad, faces, b) }
            : undefined;
        read(b, probe, out, asked);
        if (asked?.arm) b.long = b.table.jump.arm;
      }
    } else if (bounding) b.wantJump = true;
  }
  // the frame's word is kept, read or not, as what the next read judges a press against
  w.pad = pad;
  held(live);
  if (w.result) ended(live, w.result, out);
  movers(live);
  if (!w.guard && !holds(live)) hazards(live, out);
  if (w.pills[TYPE.INVINCIBILITY_PILL] < 0) catching(live, out);
  b.frozen = w.frozen !== 0;
  b.way = w.way;
  b.lays = laidOf(live);
  // the block ahead of the one under the ball, which a climb marks as the block under its wall
  const ahead = add(blockUnder(b), b.h);
  run(b, probe, out);
  w.way = b.way;
  const { fall } = b.table;
  if (out.some((e) => e.at === "landed" && e.down === fall.top)) startShake(live, fall.shake);
  if (w.bonus && out.some((e) => e.face === "climb")) mark(live, ahead, out);
  if (!w.guard && awake(live)) contact(live, out);
  // the bursts, the teleporter's burst as its count starts and a pickup's burst as it is taken, and
  // the flash as a send lands the ball
  for (const e of out) {
    if (e.took) burst(live, e.took);
    else if (e.sending) {
      const { teleport, hud } = effectsOf(live);
      startEffect(live, teleport.hud, hud.teleport, { icon: "teleport" });
    } else if (e.sent) startFlash(live, FLASH.teleport);
  }
  if (out.some((e) => e.pill?.type === TYPE.LETHARGY_PILL)) w.screen = SCREEN.flash;
  if (out.some((e) => e.lost)) ended(live, ending.lost, out);
  crumble(live, out);
  drawn(live);
  if (w.outcome) unscreened(w);
  w.frame += 1;
  return out;
}

/** The level the game loads after an ending, this one again or `level` at `idx`: a fresh run of
    it with the guard set, so the pad is dead and the hazards off as the game opens a level that
    follows another, the ball on `put` where it is put there, else on the start or at `at`, the
    game carried on, or started afresh where its total is below nothing, which is the game's end,
    and the match carried on where the level had a way out, or reset where it had not, as the
    game's loop resets it after the start, Hold to hop's choice carried on. Its caller may say
    otherwise how the run begins: with `guard` off the guard is clear, so the run opens as a run
    entered opens; with `fruit` the fruit are placed by that word, or lie as the level's records
    have them where it is null; and with `hold` Hold to hop's choice is the one named. */
export function restart(
  live,
  at = live.at,
  { level = live.level, idx = live.idx, put = null, guard = true, fruit, hold = live.hold } = {},
) {
  const game = live.game && live.game.total < 0 ? gameOf(level, live.tables) : live.game;
  const match = live.words.outcome > 0 ? live.match : null;
  const began = { fruit, guard, hold };
  return startRun(level, idx, live.tables, live.circuits, at, game, match, put, began);
}

/** Whether a death the frame just run began can be undone, `spares` saying which endings can be:
    not where the frame left standing an ending that cannot, which ends it whole. */
export const undoable = (live, spares) => !live.words.outcome || spares(live.words.outcome);

/** The ending undone and the ball placed back at rest, on `at` or its last rest, the lethargy
    pill's screen put back as the level's end found it and the other words kept. */
export function revive(live, at = live.ball.rest) {
  const w = live.words;
  if (w.outcome) Object.assign(w, w.cleared);
  Object.assign(w, {
    outcome: 0,
    result: 0,
    ending: 0,
    wait: 0,
    frozen: 0,
    dying: 0,
    swell: 0,
    heat: 0,
    melt: 0,
    cold: 0,
    way: null,
  });
  stand(live, at);
}

/** Stand the ball at rest on `at`, a station of the level, laid afresh as the level's start lays
    it, the words running on. */
export function stand(live, { cell, face, h }) {
  place(live.ball, cell, face, h);
  readCells(live);
}

/** The level edited under the run: the world laid anew from it, the walkers at the run's frame as
    the level's start lays them and the captivators' moves counted afresh, what was taken, marked,
    broken and gone carried where it still names the same thing, the ball set down where it stood,
    with no carry, off a platform the edit took away or from whose body it took the block under
    the ball, a hop's carry by a platform the edit took away dropped, a hop the platform still
    carries moved, its saved centre with it, by the platform's change of place, as a riding
    ball's travel follows its platform, and the keys and the blocks left counted again. */
export function relevel(live, l, idx) {
  const was = live.world;
  const b = live.ball;
  // a riding ball with no block of its platform's body under it has none for the edit to take
  const stood = b.riding !== null && probeOf(live).solid(b.held);
  live.level = l;
  live.idx = idx;
  const world = worldOf(l, idx, live.tables, live.circuits, drawnAt(live), live.fruit);
  for (const slot of was.taken)
    if (world.pickups.get(slot)?.m.type === was.pickups.get(slot).m.type) took(world, slot);
  for (const [key, at] of was.marked) if (world.cells.has(key)) marked(world, key, at);
  for (const [key, block] of was.crumbling)
    if (world.crumbling.has(key)) world.crumbling.set(key, { ...block });
  for (const [key, size] of was.breaking)
    if (world.crumbling.has(key)) world.breaking.set(key, size);
  for (const key of was.gone) if (world.crumbling.has(key)) fell(world, key);
  live.world = world;
  if (b.riding) {
    if (world.platforms.has(b.riding.key) && (!stood || probeOf(live).solid(b.held)))
      b.travel = shiftOf(world, b.riding.key);
    else {
      alight(b);
      b.carry = null;
    }
  }
  if (b.carry && !world.platforms.has(b.carry.key)) b.carry = null;
  else if (b.carry && b.state === HOP) {
    const by = add(shiftOf(world, b.carry.key), shiftOf(was, b.carry.key), -1);
    b.pos = add(b.pos, by);
    b.saved = add(b.saved, by);
  }
  const w = live.words;
  const takenKeys = [...world.taken].filter((s) => world.pickups.get(s).m.type === TYPE.KEY).length;
  w.keys = keysOf(world) - takenKeys;
  w.unmarked = world.counted.size - world.marked.size;
  readCells(live);
}
