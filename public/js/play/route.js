// The way the ball has come and the planner handshake: the stops the ball has come to and the
// steps between them, the rests a forgiven ball goes back to, the planner's route taken up from
// the stop the ball stands on or from the first and let go, its recording replayed and watched,
// and the way handed to the planner as the route, with the run's recording.
import { adoptCourse, current } from "../viewer/chrome/course.js";
import { toast } from "../viewer/ui/toast.js";
import { sameStation, tangent } from "../viewer/walk.js";
import { REST, blockUnder, faceUnder } from "./ball.js";
import { courseDriver } from "./drive.js";
import {
  DONE_WHY,
  NOT_REPLAYED,
  NO_FIRST_STOP,
  ROUTE_STANDS,
  RUN_ENDS,
  isFollowing,
  keptAs,
} from "./phrases.js";
import { REPLAYED, UNFIT, recorded, replayDriver, stopped } from "./recording.js";
import { following, routing, say, status, verdict } from "./strip.js";

/** One more stop on the way the ball has come, joined by the roll or the jump that reaches it, or
    by a leap where it was sent or where no step does. */
export function walked(live, station, leap = false) {
  if (stopped(live.walk, station, leap) && live.keeping) hand(live);
}

// The last two stations the ball rested on, the heading the latest at each.
export function rested(live, b) {
  const rests = live.rests;
  const last = rests.at(-1);
  if (last && sameStation(last, b.rest)) rests[rests.length - 1] = b.rest;
  else live.rests = [...rests.slice(-1), b.rest];
}

/** Where a forgiven ball is put back: its last rest, or the rest before where it died at rest
    there. */
export function refuge(live) {
  const b = live.run.ball;
  const here = { cell: blockUnder(b), face: faceUnder(b) };
  const [earlier, last] = live.rests.length > 1 ? live.rests.slice(-2) : [null, b.rest];
  return earlier && b.state === REST && sameStation(last, here) ? earlier : b.rest;
}

/** Where following `route` begins: the stop the ball stands on, short of the last, with no station
    to put it on, else the first, with the station to put it on there, or the error where the first
    has nothing to stand on. */
export function followFrom(live, route) {
  const b = live.run.ball;
  const here = { cell: blockUnder(b), face: faceUnder(b) };
  const last = route.stations.length - 1;
  const i = route.stations.findIndex((s, j) => j < last && sameStation(s, here));
  if (i >= 0) return { i, at: null };
  const [first] = route.stations;
  if (!live.probe.standable(first.cell, first.face)) return { error: NO_FIRST_STOP };
  const h = tangent(first.face, route.steps[0]?.k ?? 0);
  return { i: 0, at: { cell: first.cell, face: first.face, h } };
}

/** The driver set on `route` from its stop `i`. */
export function drive(live, route, i) {
  live.driver = courseDriver(route, i);
  live.route = route;
  routing(live);
}

/** The driver set on `route` that replays `recording`, the run it carries, and watches it. */
export function replay(live, route, recording) {
  live.driver = replayDriver(recording, route.stations);
  live.route = route;
  routing(live);
}

/** The driver let go, the keys and the pad having the ball. */
export function retire(live) {
  if (!live?.driver) return;
  live.driver = null;
  live.route = null;
  if (isFollowing(live.status)) status(live, null);
  routing(live);
}

/** The driver done, and why said. */
function followed(live, why) {
  retire(live);
  status(live, DONE_WHY[why]);
  say(DONE_WHY[why]);
}

/** What the frame `driver` drove left: it drives on, is done, or its level ended on a stale run. */
export function driven(live, driver, pressed) {
  const why = driver.done(live.run, live.walk.stations, pressed);
  if (live.driver === driver) {
    if (why) followed(live, why);
    else if (!live.status) status(live, following(live));
  } else if (live.ended && driver.replays && why === REPLAYED.stale) {
    const text = NOT_REPLAYED(UNFIT.stale, false);
    say(`${verdict(live)} ${text}`);
    toast(text);
  }
}

/** Hand the way the ball has come to the planner as the route, with the run's recording as it
    stands: whether it took it, and where another route stands keeping ends. */
export function hand(live) {
  const { stations, steps } = live.walk;
  const c = {
    stations: [...stations],
    steps: [...steps],
    marks: new Set([0, stations.length - 1]),
    recording: recorded(live),
  };
  // the hand-over's own course-changed is not a change from the planner's side
  live.kept = null;
  const taken = adoptCourse(c);
  if (taken) live.kept = current();
  else live.keeping = false;
  routing(live);
  return taken;
}

/** Say once, while Keep is on, that the kept run ends where the run's log was cut, and why. */
export function curtailed(live) {
  const { log } = live;
  if (!live.keeping || !log?.cut || live.told === log) return;
  live.told = log;
  const text = RUN_ENDS(log.cut.why, true);
  say(text);
  toast(text);
}

/** Keep: pressed, the way the ball has come is the route and grows under the ball
    as it goes on; pressed again, it is handed over a last time and the route stays as it is;
    once the level has ended the whole way is handed over once. */
export function keep(live) {
  if (!live) return;
  if (live.keeping) {
    hand(live);
    live.keeping = false;
    routing(live);
    return;
  }
  if (!hand(live)) {
    status(live, ROUTE_STANDS);
    return;
  }
  live.keeping = !live.ended;
  const why = live.log?.cut?.why ?? null;
  if (why) live.told = live.log;
  const text = keptAs(live.keeping, live.log !== null, why);
  say(text);
  toast(text);
  routing(live);
}
