// The game's events as play answers them: what happened on the way said and marked with dust, the
// ending with its verdict and its eye, a death forgiven and the level started over or the next
// gone on to.
import { state } from "../viewer/state.js";
import { current as disc } from "../viewer/release.js";
import { levelAt, levelsIn, worldTint } from "../viewer/data.js";
import { probeOf } from "../viewer/walk.js";
import { invalidatePick } from "../viewer/draw/render.js";
import { toast } from "../viewer/ui/toast.js";
import { fit, selectLevel } from "../viewer/chrome/navigate.js";
import { clearDetail, refreshDetail } from "../viewer/chrome/detail.js";
import { burstDust, resetDust, travelDust } from "./dust.js";
import { blockUnder, centreOf, faceUnder } from "./ball.js";
import { restart, revive, undoable } from "./rules.js";
import { restood } from "./sounds.js";
import { conclude, gameOf, nextOf, perfectOf } from "./game.js";
import { CUT, logOf, severed, stopOf } from "./recording.js";
import {
  AT,
  BROKE,
  CLOCK_ROUND,
  DYING,
  FORGIVEN,
  GONE,
  LAUNCHED,
  NO_START,
  NOWHERE,
  OPENED,
  REFUSED,
  RIDING,
  SENT,
  STARTED,
  THROWN,
  TOOK,
  UNDERFOOT,
  WOULD,
  endingName,
  howEnded,
  noted,
  secondsOf,
} from "./phrases.js";
import { arrive, eyeOf, finishEase, radiusOf, viewNow } from "./eye.js";
import { probeOf as liveProbe, viewOf as drawnIndex } from "./world.js";
import {
  blockAt,
  firstStandable,
  footOf,
  markersFor,
  shown,
  startOf,
  stateOf,
} from "./traveller.js";
import { following, forgiving, line, routing, say, status, verdict } from "./strip.js";
import { refuge, replay, retire, walked } from "./route.js";

const AT_SWITCH = 6;
const AT_GONE = 10;
const AT_BREAK = 2;
const AT_LAUNCH = 10;

const motionOn = () => state.show.motion;

/** Whether Forgive is to undo the deaths of `live`'s run: pressed, with no kept run replayed. */
const forgives = (live) => forgiving && !live.driver?.replays;

/** Whether Forgive undoes the ending `code` as it comes to `live`'s run. */
export const spares = (live, code) => forgives(live) && Boolean(WOULD[endingName(code)]);

export function happened(live, event) {
  const b = live.run.ball;
  if (event.refused) {
    if (REFUSED[event.refused]) status(live, REFUSED[event.refused]);
    return;
  }
  if (event.ended) {
    const { code } = event.ended;
    if (spares(live, code)) forgive(live, endingName(code));
    else ended(live, code);
    return;
  }
  if (event.dying) {
    say(DYING[event.dying.cause]);
    if (forgives(live) && undoable(live.run, (code) => spares(live, code)))
      forgive(live, event.dying.cause);
    return;
  }
  if (event.took) {
    taken(live, event.took);
    return;
  }
  if (event.opened) {
    say(OPENED);
    return;
  }
  if (event.threw) {
    threw(live, event.threw);
    return;
  }
  if (event.broke) {
    broke(live, event.broke);
    return;
  }
  if (event.fell) {
    fell(live, event.fell);
    return;
  }
  if (event.sent) {
    sent(live, event);
    return;
  }
  if (event.boosted) {
    boosted(live);
    return;
  }
  // the map's choice: a carried hop and its ride again are one stay, with no station and nothing
  // said
  if (event.rode) {
    if (!event.rode.again) live.notes.push(RIDING);
    return;
  }
  if (event.clock) {
    const { motion, rules } = live.run.tables;
    say(CLOCK_ROUND(secondsOf(event.clock.to, motion.play, rules)));
    return;
  }
  if (event.at) {
    const stop = stopOf(live.run, event);
    if (!stop) return;
    live.station = true;
    const block = stop.station.cell;
    say(noted(live.notes, AT(block, stop.station.face)));
    status(live, b.riding ? RIDING : null);
    walked(live, stop.station);
    if (!motionOn())
      travelDust(live.still.foot, footOf(b), b.n, (p) => blockAt(live.probe, p, b.n, block), true);
  } else if (event.face) {
    live.station = true;
    say(noted(live.notes, UNDERFOOT(faceUnder(b), blockUnder(b))));
    burstDust(footOf(b), b.n, blockUnder(b), AT_SWITCH, !motionOn());
  } else if (event.turned) {
    live.station = true;
    if (Object.values(REFUSED).includes(live.status)) status(live, b.riding ? RIDING : null);
  }
}

/** A thing taken: the take said, and the panel brought up to date where it shows the block. */
function taken(live, { key, face, points }) {
  const m = (live.run.world.idx.markers.get(key) ?? []).find((m) => m.face === face);
  say(TOOK(m, points));
  refreshDetail();
  invalidatePick();
}

/** A switch thrown under the ball: dust at its foot, the circuit's turn said, the panel redrawn. */
function threw(live, { circuit }) {
  const b = live.run.ball;
  burstDust(footOf(b), b.n, blockUnder(b), AT_SWITCH, !motionOn());
  const text = THROWN(circuit);
  say(text);
  live.notes.push(text);
  refreshDetail();
}

/** The ball launched off a boost button: dust at its foot, the launch said, and the strip saying
    so until the ball lands. */
function boosted(live) {
  const b = live.run.ball;
  burstDust(footOf(b), b.n, blockUnder(b), AT_LAUNCH, !motionOn());
  status(live, LAUNCHED);
  say(LAUNCHED);
  live.notes.push(LAUNCHED);
}

/** A crumbling block broken under the ball: dust at its foot each time the game breaks it, and
    the break said the first time. */
function broke(live, { key }) {
  const b = live.run.ball;
  burstDust(footOf(b), b.n, blockUnder(b), AT_BREAK, !motionOn());
  if (live.broken.has(key)) return;
  live.broken.add(key);
  say(BROKE);
  live.notes.push(BROKE);
}

/** A crumbling block gone: dust where it stood, drawn over the nearest block the frame still
    draws, the panel cleared where it showed the block, and the fall said. */
function fell(live, { key }) {
  const { x, y, z } = live.idx.cells.get(key);
  const over = nearestDrawn(live, [x, y, z]);
  if (over)
    burstDust([x + 0.5, y + 0.5, z + 0.5], live.run.ball.n, over, AT_GONE, !motionOn(), true);
  if (state.selected?.key === key) clearDetail();
  say(GONE([x, y, z].join(",")));
  live.redraw = true;
  invalidatePick();
}

/** The cell nearest `cell` among those the frame draws, or null where it draws none. */
function nearestDrawn(live, cell) {
  let best = null;
  let least = Infinity;
  for (const c of drawnIndex(live.run).cells.values()) {
    const d = (c.x - cell[0]) ** 2 + (c.y - cell[1]) ** 2 + (c.z - cell[2]) ** 2;
    if (d < least) [best, least] = [[c.x, c.y, c.z], d];
  }
  return best;
}

/** The ball sent by a teleporter: a leap in its way, the view cut to it. */
function sent(live, event) {
  const b = live.run.ball;
  const { station, leap } = stopOf(live.run, event);
  live.station = true;
  live.still = stateOf(b, live.probe);
  walked(live, station, leap);
  state.frame = b.frame;
  state.target = [...centreOf(b)];
  if (state.framing === fit) fit();
  status(live, null);
  say(SENT(station.face, station.cell));
  live.redraw = true;
  invalidatePick();
}

/** The level has ended: the loop's step runs, a bad ending past the arcade's mode scoring nothing
    on any level, and where a run is on, and its setting still is, the run's points are settled, or
    in a Simon room the match's point given and its winner named, and the level the game loads next
    picked, as the game's loop does all three, and where the setting has gone off the run ends here;
    the ball is gone, the view lets go of the ball and turns about the level's middle as the game's
    view does, the eye standing by the level's mode word, and the strip gives the verdict, the
    disc's word for a perfect way out after the map's sentence, with the points and the time left,
    what the ending did to the run's total or to the match and what the key goes on to, until a key
    goes on or the view has run the length of one swing of an arcade level's eye, whichever eye the
    level's word stands. */
function ended(live, code) {
  const run = live.run;
  const { motion, rules } = run.tables;
  const { play, turn } = motion;
  const { view } = play;
  if (!state.show.playon) run.game = null;
  const w = run.words;
  const settled = conclude(run);
  const count = levelsIn(live.level.pack).length;
  const next = run.game ? pickedLevel(live, nextOf(run.game, run, count)) : null;
  live.ended = {
    code,
    how: howEnded(code, w, settled, play, rules, perfectOf(run, count)),
    next,
    frame: 0,
    length: Math.floor(turn / view.swing),
    theta: 0,
    view: eyeOf(view, w.form),
    radius: radiusOf(live.level),
    free: 0,
    base: 1,
  };
  retire(live);
  live.keeping = false;
  routing(live);
  finishEase();
  state.frame = null;
  fit();
  status(live, verdict(live));
  say(verdict(live));
  live.redraw = true;
  invalidatePick();
}

/** The level of the disc at `pick`, a pack and an index, where it is another than the one played,
    else null. */
function pickedLevel(live, pick) {
  if (!pick) return null;
  const l = levelAt(pick.pack, pick.index);
  return l && l !== live.level ? l : null;
}

/** The death forgiven: the ball put back at rest and the status saying what would have been. */
function forgive(live, name) {
  const b = live.run.ball;
  severed(live, CUT.forgiven);
  revive(live.run, refuge(live));
  restood(live.sound, live.run, true);
  live.flash = 0;
  live.still = stateOf(b, live.probe);
  live.station = true;
  walked(live, { cell: blockUnder(b), face: faceUnder(b) }, true);
  status(live, FORGIVEN(name));
  say(FORGIVEN(name));
  state.frame = b.frame;
  if (state.framing === fit) fit();
  refreshDetail();
  live.redraw = true;
  invalidatePick();
}

/** The level the game loads after an ending, from its start: the level it picked, another of the
    disc, reached through the viewer's funnel with play kept on, or, where the pick is this level
    or `onward` is off, this one again; the run goes on with the ball, or begins where its setting
    has come on since the ball was put down, the view comes back behind the ball, and a level with
    no start stands the ball on the first face it could, as entering does, or says that it has
    none: whether the ball stands. The ball starts on `put` where it is put there. Handed what is
    `replayed`, a route, the recording it carries and the frame to replay on `from`, the level
    starts as the recorded run began, with no run through the levels, under the replay, the run
    run on unseen to that frame, the strip's status saying that it replays before the view is
    framed, since a status can make the strip taller, and the view cuts to a ball run on past
    its first frame. */
export function startOver(live, { onward = true, put = null, replayed = null } = {}) {
  const opening = replayed?.recording.opening ?? null;
  const from = viewNow();
  const went = onward && goOn(live, live.ended?.next);
  const l = went ? state.lvl : live.level;
  const idx = went ? state.idx : live.idx;
  const probe = went || opening ? probeOf(idx) : live.probe;
  const start = startOf(l, probe);
  const where = start || opening ? null : firstStandable(probe);
  if (!start && !where && !opening) {
    toast(NOWHERE);
    return false;
  }
  state.presses = new Map();
  live.run.game = opening ? null : gameFor(l, live.run.tables, live.run.game);
  const began = opening
    ? { put: opening.at, guard: opening.guard, fruit: opening.fruit, hold: opening.hold }
    : { put, hold: state.show.hold };
  live.run = restart(live.run, where, { level: l, idx, ...began });
  live.log = logOf(live.run, disc());
  live.level = l;
  live.idx = idx;
  live.probe = liveProbe(live.run);
  live.markers = markersFor(start);
  live.ended = null;
  live.driver = null;
  live.route = null;
  live.keeping = false;
  live.kept = null;
  live.framed = false;
  const b = live.run.ball;
  live.walk = { stations: [{ cell: blockUnder(b), face: faceUnder(b) }], steps: [] };
  live.notes = [];
  live.rests = [];
  live.broken = new Set();
  live.flash = 0;
  if (replayed) replay(live, replayed.route, replayed.recording, replayed.from);
  const unseen = live.run.words.frame > 0;
  live.still = stateOf(b, live.probe);
  resetDust(worldTint(l.theme));
  routing(live);
  status(live, replayed ? following(live) : start ? null : NO_START);
  if (unseen) finishEase();
  state.frame = b.frame;
  fit();
  if (!unseen) arrive(live, from, () => shown(live).centre, performance.now());
  line(live);
  if (live.run.world.gone.has(state.selected?.key)) clearDetail();
  else refreshDetail();
  live.redraw = true;
  invalidatePick();
  say(STARTED(l, went, faceUnder(b), blockUnder(b), b.h));
  return true;
}

/** Go on to `next`, a level of the disc, by its slot through the viewer's level funnel with play
    kept on: whether the level changed. */
function goOn(live, next) {
  const i = next
    ? state.data.levels.findIndex((l) => l.pack === next.pack && l.index === next.index)
    : -1;
  if (i < 0 || i === state.li) return false;
  live.changing = true;
  try {
    selectLevel(i);
  } finally {
    live.changing = false;
  }
  return true;
}

/** The game the run plays, where its setting is on and the level is one the game plays a game
    on: `game` carried on, or a fresh one of the level's mode; else none. */
export const gameFor = (l, tables, game = null) =>
  state.show.playon ? gameOf(l, tables, game) : null;
