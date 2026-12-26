// Play mode: the ball stood on the level and rolled by the keys, or along the planned route, the
// camera behind it.
import { $, el, emit, on } from "../viewer/ui/dom.js";
import { current, measureTools } from "../viewer/chrome/course.js";
import { ageDust, drawDust, drawDustLeft, dustAlive, resetDust, travelDust } from "./dust.js";
import { drawEffects, effectsWith, wireEffects } from "./effects.js";
import { flashing, screened } from "./screen.js";
import { state, ZOOM_MAX } from "../viewer/state.js";
import { BASE, current as disc, rulesOf } from "../viewer/release.js";
import { SIDE, cellKey, TYPE } from "../format/lattice.js";
import {
  blockUnits,
  circuitsOver,
  jumpTable,
  levelsIn,
  motionTable,
  skinsTable,
  worldTint,
} from "../viewer/data.js";
import { probeOf, recordingOn, tangent } from "../viewer/walk.js";
import {
  draw,
  drawSoon,
  invalidatePick,
  movingWith,
  overlayWith,
  runWith,
} from "../viewer/draw/render.js";
import { ballsWith } from "../viewer/draw/things.js";
import { toast } from "../viewer/ui/toast.js";
import { centreOn, chip, fit, fitWith, settle, writeHash } from "../viewer/chrome/navigate.js";
import { slotOf } from "../viewer/permalink.js";
import { onShow, refreshDetail } from "../viewer/chrome/detail.js";
import { tipWith } from "../viewer/chrome/interaction.js";
import { voicing } from "../viewer/chrome/sound.js";
import { REST, aloft, blockUnder, moving } from "./ball.js";
import {
  drives,
  frame as gameFrame,
  guardWaits,
  heeds,
  readsHold,
  relevel,
  stand,
  startRun,
} from "./rules.js";
import { blanksOf, clocked, due, pace } from "./passes.js";
import { restood, sounded, soundsOf } from "./sounds.js";
import {
  DYING,
  LEFT_PLAY,
  LEFT_PLAY_RESTORED,
  NOT_REPLAYED,
  NO_START,
  NOWHERE,
  OBJECTS_ON,
  PLAYING,
  PUT_ON,
  RIDING,
  SENDING,
  STANDS,
  TAKEN,
  WEARING_OFF,
  deathOf,
  faceName,
} from "./phrases.js";
import { keyPad } from "./drive.js";
import {
  CUT,
  begins,
  flipped,
  logOf,
  logged,
  onwardFrom,
  rested,
  severed,
  tried,
  turnedOutside,
} from "./recording.js";
import {
  arrive,
  easeOn,
  easing,
  finishEase,
  follow,
  frameBall,
  gameView,
  startEase,
  turning,
  viewNow,
  viewOf,
} from "./eye.js";
import { probeOf as liveProbe } from "./world.js";
import {
  BALL,
  firstStandable,
  flashed,
  footOf,
  glowed,
  markersFor,
  shown,
  sourceOf,
  startOf,
  stateOf,
  takenOn,
  travellerOf,
} from "./traveller.js";
import {
  caption,
  chrome,
  clearSaying,
  following,
  holdSaying,
  icon,
  line,
  measure,
  releaseSaying,
  routing,
  say,
  status,
  sync,
  wireStrip,
} from "./strip.js";
import { curtailed, drive, driven, followFrom, hand, keep, retire, walked } from "./route.js";
import { gameFor, happened, spares, startOver as restarted } from "./events.js";

const LEAVE_MS = 450;
const GAP_MS = 250;
const BUS = "play";

let live = null;
const keys = keyPad();
let last = 0;
const pacer = pace();
let idle = true;
// whether the pass last run took the lethargy pill, and whether one ran since the frame hook drew
let lit = false;
let passed = false;
let wired = false;

export const playing = () => live !== null;

const motionOn = () => state.show.motion;

// --- the ball as the frame draws it -----------------------------------------------------

/** The tables the rules read: the motion table, the mesh file's arc for the jump, a block's units,
    where the data's records and styles begin, the skins, the worlds in the game's order and the
    rules of the disc shown, the base's rules where it has none. */
const tablesOf = () => ({
  motion: motionTable(),
  jump: jumpTable(),
  unit: blockUnits(),
  first: state.data.firstRecord,
  styles: state.data.styles,
  skins: skinsTable(),
  worlds: state.data.themes.map((t) => t.id),
  rules: rulesOf(disc()) ?? rulesOf(BASE),
});

/** The circuits as the map holds them, so a press in the panel and a switch the ball throws are
    one truth, each press the run makes counted in its log. */
const circuitsOf = () => {
  const mapped = circuitsOver(() => state.presses);
  return {
    ...mapped,
    flip(circuit, frame) {
      flipped(live?.log, circuit);
      mapped.flip(circuit, frame);
    },
  };
};

export function station() {
  if (!live) return null;
  const s = shown(live);
  return { block: s.block, face: s.face, heading: faceName(s.h), moving: moving(live.run.ball) };
}

/** What the frame is handed for the ball, or null while no ball is on the level. */
export const handed = () => (live ? (travellerOf(live, live.level)?.get(BALL) ?? null) : null);

/** The run's log as play keeps it, or null while no ball is on the level or the run keeps none. */
export const log = () => live?.log ?? null;

// --- the camera ---------------------------------------------------------------------------

/** The fit's framer while the ball is on the map: the view behind the ball as drawn, in the
    height the strip leaves free. */
const framer = (l) => frameBall(l, live, live && shown(live), state.view.h - chrome());

// --- the frame ----------------------------------------------------------------------------

function wake() {
  // a level that runs keeps the time it is owed; one at rest counts from the press
  if (idle) last = performance.now();
  drawSoon();
}

/** Run the game frames the wall clock owes, and move the camera after the ball. */
function advance() {
  if (live?.changing || (!live && !easeOn())) return;
  const now = performance.now();
  const dt = Math.min(GAP_MS, now - last);
  last = now;
  let moved = live ? stepped(dt) : false;
  if (live) voicing(live.sound, BUS, idle);
  // after the step, so the ease ends on this frame
  if (easeOn()) {
    if (easing(now)) {
      // the view it went to was framed as it started, at the size the canvas had then
      if (state.framing === fit) fit();
      writeHash();
    }
    invalidatePick();
  }
  if (!live) return;
  curtailed(live);
  if (!easeOn() && !live.ended && follow(live, shown(live), dt)) moved = true;
  if (moved) invalidatePick();
}

// what leaving says waits a frame, so what the way out says of where it goes is heard first
const sayLeaving = (text) =>
  requestAnimationFrame(() => {
    if (!live) say(text);
  });

const running = () =>
  live.ended
    ? motionOn()
    : motionOn() ||
      moving(live.run.ball) ||
      drives(live.run) ||
      guardWaits(live.run) ||
      keys.busy() ||
      live.driver !== null;

/** Step the game frames `dt` ms owe, each taking the blanks the run's words ask, the level
    running at rest with Motion on and without it only while the ball moves, the game moves it of
    itself, a key is held, a driver has the ball or the guard waits, and the ending's view in the
    level's place once it has ended, with Motion on alone: whether anything moved. */
function stepped(dt) {
  let moved = false;
  if (running()) {
    clocked(pacer, (dt * motionTable().hz) / 1000);
    while (live && due(pacer, blanksOf(live.run))) {
      holdSaying();
      lit = false;
      passed = true;
      if (live.ended) {
        const events = [];
        const done = turning(live, events);
        sounded(live.sound, live.run, events);
        for (const event of events) happened(live, event);
        if (done) startOver();
      } else played();
      releaseSaying();
      if (live) stood();
      moved = true;
    }
  } else pacer.owed = 0;
  if (!live) return moved;
  idle = !running();
  if (motionOn() && dustAlive()) {
    ageDust(dt / 1000);
    moved = true;
  }
  stood();
  if (moved) line(live);
  return moved;
}

/** Where the ball last stood, as Motion off draws it, taken on the game frame it stood there: a
    drawn frame may run several. */
function stood() {
  const b = live.run.ball;
  if (!moving(b) || live.station) live.still = stateOf(b, live.probe);
  live.station = false;
}

/** One game frame of the level with the pad as held, its dust, and what happened. */
function played() {
  const run = live.run;
  const b = run.ball;
  const { driver, keeping } = live;
  // a tap stands until a frame reads the pad, as the level opens with it dead, and is dropped
  // while an ending stands, so its wait's last frame reads only the keys held on it
  const pad = keys.pad(heeds(run), driver ? driver.pad(run) : 0, !run.words.ending);
  logged(live, pad, state.presses);
  const was = !aloft(b) ? footOf(b) : null;
  const blinked = !!run.words.blink;
  const events = gameFrame(run, pad);
  const { outcome } = run.words;
  sounded(live.sound, run, events, () => gameView(run), outcome !== 0 && spares(live, outcome));
  if (events.some((e) => e.pill?.type === TYPE.LETHARGY_PILL)) lit = true;
  if (!motionOn()) ageDust(1 / motionTable().hz);
  else if (was && !aloft(b) && !events.some((e) => e.sent)) {
    const under = blockUnder(b);
    travelDust(was, footOf(b), b.n, () => under);
  }
  for (const event of events) happened(live, event);
  // the ending let Keep go among the frame's events, ahead of a stop the frame may yet have made
  if (keeping && live.ended) hand(live);
  rested(live, b);
  flashed(live, run.words);
  glowed(live, run.words);
  if (live.status === RIDING && !b.riding && !b.carry) status(live, null);
  if (run.words.send >= 0) status(live, SENDING);
  else if (run.words.blink && !blinked) status(live, WEARING_OFF);
  else if (live.status === SENDING || (live.status === WEARING_OFF && !run.words.blink))
    status(live, null);
  if (driver) driven(live, driver, turnedOutside(live.log, state.presses));
  const death = deathOf(run.words);
  if (death) status(live, DYING[death], true);
  else if (live.dire) status(live, null);
  if (b.state === REST) live.notes.length = 0;
  if (live.ended) {
    keys.clear();
    pacer.owed = 0;
  }
}

const again = () =>
  !!(
    easeOn() ||
    (live &&
      (motionOn() ||
        (!live.ended &&
          (moving(live.run.ball) ||
            drives(live.run) ||
            guardWaits(live.run) ||
            keys.busy() ||
            live.driver))))
  );

/** The frame hook: the dust no cell drew and the game's bursts over the scene, the pill's screen
    over them and the flash over everything, and another frame while the view eases, the level
    runs or something moves, and one more where the view has just cut. */
function more(ctx) {
  drawDustLeft(ctx);
  drawEffects(ctx);
  const ran = passed;
  passed = false;
  screened(ctx, live, { ran, lit });
  flashing(ctx, live);
  const asked = again() || !!live?.redraw;
  if (live) live.redraw = false;
  return asked;
}

// --- the way the ball has come ------------------------------------------------------------

function drawDustOver(ctx, c, home, key, ghost) {
  if (!live || ghost || c.k !== undefined) return;
  drawDust(ctx, key);
}

/** Roll the ball along `route` from where following begins, the stop it stands on or the first,
    where it is put, or say the `error` that keeps it from beginning. */
function followStops(route, { error, i, at }) {
  if (error) {
    status(live, error);
    return;
  }
  live.keeping = false;
  if (at) put(at);
  drive(live, route, i);
  status(live, following(live));
  say((at ? `${PUT_ON(at.face, at.cell)} ` : "") + following(live));
  wake();
}

/** Start the level again as `recording`, which `route` carries, began, and replay it on from its
    frame `from`. */
function replayRun(route, recording, from) {
  startOver({ onward: false, replayed: { route, recording, from } });
  if (!live) return;
  say(following(live));
  wake();
}

/** Follow or Replay, pressed: let the ball go, replay a run that still plays as kept, or follow. */
function followRoute() {
  if (!live || !current()) return;
  if (live.driver) {
    retire(live);
    return;
  }
  // Keep's hand-over as pressed off makes it, so the route read here is as the run now stands
  if (live.keeping) hand(live);
  const route = current();
  const start = live.ended ? null : followFrom(live, route);
  const bytes = recordingOn(route);
  if (bytes) {
    const where = { level: live.level, idx: live.idx, tables: live.run.tables, disc: disc() };
    const { why, recording, ran } = tried(bytes, route.stations, where);
    if (!why) {
      replayRun(route, recording, onwardFrom(ran, route.stations, live));
      return;
    }
    const text = NOT_REPLAYED(why, start !== null && !start.error);
    say(text);
    toast(text);
  }
  if (start) followStops(route, start);
}

// --- entering and leaving -----------------------------------------------------------------

function enter(at = null) {
  const l = state.lvl;
  const motion = motionTable();
  if (!l || !motion?.types[String(TYPE.START)]) return;
  finishEase();
  const probe = probeOf(state.idx);
  const start = startOf(l, probe);
  const where = at ?? start ?? firstStandable(probe);
  if (!where) {
    toast(NOWHERE);
    return;
  }
  if (!state.show.objects) {
    const box = $("showObjects");
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    toast(OBJECTS_ON);
  }
  // the level's circuits as the game loads them, the panel's presses kept for the return
  state.parked = {
    slot: slotOf(l),
    cam: { ...state.cam },
    target: [...state.target],
    fitted: state.framing === fit,
    slice: state.slice,
    presses: state.presses,
  };
  state.presses = new Map();
  const from = viewNow();
  state.slice = SIDE - 1;
  const tables = tablesOf();
  const game = gameFor(l, tables);
  const run = startRun(l, state.idx, tables, circuitsOf(), start ? null : where, game, null, at);
  run.hold = state.show.hold;
  live = {
    level: l,
    idx: state.idx,
    run,
    log: logOf(run, disc()),
    sound: soundsOf(run, levelsIn(l.pack).length),
    probe: liveProbe(run),
    markers: markersFor(start),
    still: null,
    station: false,
    framed: false,
    eyed: false,
    status: at || start ? null : NO_START,
    walk: { stations: [{ cell: where.cell, face: where.face }], steps: [] },
    notes: [],
    rests: [],
    broken: new Set(),
    flash: 0,
    dire: false,
    ended: null,
    driver: null,
    route: null,
    keeping: false,
    kept: null,
    told: null,
    redraw: false,
    changing: false,
    editing: false,
  };
  const ball = run.ball;
  live.still = stateOf(ball, live.probe);
  resetDust(worldTint(l.theme));
  routing(live);
  keys.clear();
  pacer.owed = 0;
  last = performance.now();
  state.anchored = true;
  state.frame = ball.frame;
  icon(live);
  sync(live);
  measure();
  fitWith(framer);
  fit();
  arrive(live, from, () => shown(live).centre, performance.now());
  runWith((l) => sourceOf(live, l));
  emit("play-changed", true);
  emit("slice-changed");
  chip();
  writeHash();
  invalidatePick();
  draw();
  const s = stateOf(ball, live.probe);
  say(PLAYING(l, s.face, s.block, s.h));
}

function leave({ restore = true } = {}) {
  if (!live) return;
  const from = viewNow();
  finishEase();
  const parked = state.parked;
  // the view and the presses go back only where the level shown is the one they were parked on
  const home = () => parked !== null && slotOf(state.lvl) === parked.slot;
  const back = home();
  const { eyed } = live;
  live = null;
  voicing(null, BUS);
  keys.clear();
  clearSaying();
  fitWith(null);
  runWith(null);
  refreshDetail();
  if (back) state.presses = parked.presses;
  resetDust(null);
  sync(live);
  emit("play-changed", false);
  const done = () => {
    state.frame = null;
    state.lens = null;
    state.anchored = false;
    state.parked = null;
    // a lens's zoom at the target can stand past the most the orbit takes
    state.cam.zoom = Math.min(ZOOM_MAX, state.cam.zoom);
    if (restore && home()) {
      Object.assign(state.cam, parked.cam);
      state.target = [...parked.target];
      state.slice = parked.slice;
      if (parked.fitted) fit();
      else state.framing = null;
      emit("slice-changed");
      chip();
    } else if (eyed) {
      // the eye's own turn, from behind the ball, shows a level head-on
      state.cam.yaw = parked.cam.yaw;
      state.cam.pitch = parked.cam.pitch;
    }
    writeHash();
    invalidatePick();
    draw();
  };
  if (!restore || !back) {
    done();
    sayLeaving(LEFT_PLAY);
    return;
  }
  const to = {
    rot: () => viewOf(null, parked.cam.yaw, parked.cam.pitch),
    zoom: parked.cam.zoom,
    panX: parked.cam.panX,
    panY: parked.cam.panY,
    target: () => parked.target,
    lens: null,
  };
  startEase(from, to, LEAVE_MS, performance.now(), done);
  invalidatePick();
  drawSoon();
  sayLeaving(LEFT_PLAY_RESTORED);
}

export function togglePlay() {
  if (live) leave();
  else enter();
}

/** Take the game's eye or the flat view as Perspective or editing turns, easing round behind the
    ball from the view on screen, or at once with `cut`; a view taken at once is said to have
    changed, as an ease says of the view it lands on. */
function relook(cut = false) {
  const from = viewNow();
  finishEase();
  live.framed = false;
  fit();
  if (!cut && !live.ended) arrive(live, from, () => shown(live).centre, performance.now());
  if (!easeOn()) writeHash();
  invalidatePick();
  drawSoon();
}

/** Stand the live ball at rest on `at`, the keys having it, the view cut to it and the way it has
    come taking a stop there. */
function put(at) {
  retire(live);
  if (!begins(live.log, at)) severed(live, CUT.put);
  stand(live.run, at);
  restood(live.sound, live.run);
  live.still = stateOf(live.run.ball, live.probe);
  walked(live, { cell: at.cell, face: at.face });
  keys.clear();
  status(live, null);
  state.frame = live.run.ball.frame;
  if (state.framing === fit) fit();
  line(live);
  invalidatePick();
  drawSoon();
}

/** The level over from its start, or on to the next, the keys let go and the clock counting from
    now, or play left where no face can stand the ball. */
function startOver(opts) {
  if (!live) return;
  if (!restarted(live, opts)) {
    leave();
    return;
  }
  live.sound = soundsOf(live.run, levelsIn(live.level.pack).length);
  voicing(live.sound, BUS, idle);
  keys.clear();
  pacer.owed = 0;
  last = performance.now();
}

/** Stand the ball on `face` of the block at `c`, starting play if it has not. */
export function playAt(c) {
  const probe = live?.probe ?? probeOf(state.idx);
  const cell = [c.x, c.y, c.z];
  if (!probe.standable(cell, c.face)) return;
  const at = { cell, face: c.face, h: tangent(c.face, 0) };
  if (!live) {
    enter(at);
    return;
  }
  if (live.ended) startOver({ onward: false, put: at });
  put(at);
  const s = live.still;
  say(STANDS(s.face, s.block, s.h));
}

export function bootPlay() {
  if (wired) return;
  wired = true;
  wireEffects();
  wireStrip({
    startOver,
    retire: () => retire(live),
    wake,
    followRoute,
    keep: () => keep(live),
    leave,
    togglePlay,
    keys,
    live: () => live,
  });
  // a press while the view eases back out of play ends the ease, so what it does starts from the
  // view play leaves for
  for (const type of ["pointerdown", "keydown"])
    addEventListener(
      type,
      () => {
        if (!live) finishEase();
      },
      { capture: true },
    );
  overlayWith({ under: () => void advance(), cell: drawDustOver, frame: more });
  effectsWith(() => live?.run ?? null);
  movingWith((l) => travellerOf(live, l));
  ballsWith(() => (live && !live.ended ? [shown(live).point] : null));
  tipWith((c) => takenOn(live, cellKey(c.x, c.y, c.z)).map(TAKEN));
  onShow((box, c) => {
    const body = box.querySelector("#detailBody");
    for (const m of takenOn(live, cellKey(c.x, c.y, c.z)))
      body.append(el("p", { className: "sub", textContent: `${TAKEN(m)}.` }));
  });
  on("level-changed", () => {
    if (live && !live.changing) {
      leave({ restore: false });
      // the level was fitted before play heard of it, with the ball still framing the view
      if (state.framing === fit) fit();
    } else if (!live) finishEase();
    icon(live);
  });
  on("level-updated", () => {
    if (!live) return;
    live.level = state.lvl;
    live.idx = state.idx;
    caption();
    if (!live.ended) severed(live, CUT.level);
    relevel(live.run, state.lvl, state.idx);
    const b = live.run.ball;
    const under = blockUnder(b);
    const aboard = b.riding || b.carry || live.probe.platform(under);
    if (!aboard && !state.idx.cells.has(cellKey(...under)) && !live.probe.filled(under)) leave();
  });
  on("link-opening", () => {
    if (live) leave({ restore: false });
    else finishEase();
  });
  on("go-to", ({ x, y, z }) => {
    if (!live) return;
    // the find has been drawn on the ball's view and written with the view from before play
    centreOn(x, y, z);
    leave({ restore: false });
    settle();
  });
  on("density-changed", () => icon(live));
  on("course-changed", () => {
    if (live?.driver && current() !== live.route) retire(live);
    if (live?.kept && current() !== live.kept) {
      live.kept = null;
      live.keeping = false;
    }
    routing(live);
  });
  on("show-changed", (key) => {
    if (key === "dust" && live && !state.show.dust) resetDust(worldTint(live.level.theme));
    if (key === "perspective" && live) relook();
    if (key === "hold" && live) {
      const { run } = live;
      if (!live.ended && run.hold !== state.show.hold && readsHold(run)) {
        severed(live, CUT.hold);
        live.driver?.reached?.();
      }
      run.hold = state.show.hold;
    }
  });
  on("editing-changed", (editing) => {
    if (!live || live.editing === editing) return;
    live.editing = editing;
    // the editor's tools read the view as flat from their first frame, so a lens on screen is cut
    if (state.show.perspective || (editing && state.lens)) {
      // the editor's strip has just changed height, and the view is framed above the strips
      measureTools();
      relook(editing);
    }
  });
  sync(live);
}
