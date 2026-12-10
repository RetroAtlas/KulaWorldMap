import { test, expect } from "@playwright/test";
import { cellUnder, fitted, frozen, laid, onward, stepUntil, trackErrors } from "./helpers.js";
import {
  LEVEL,
  WAY_OUT,
  arcadeDraft,
  clockLine,
  clockOf,
  exactly,
  flatView,
  flipped,
  frameFor,
  jumped,
  keeping,
  line,
  listening,
  logged,
  moved,
  opened,
  probe,
  recording,
  rolledTo,
  said,
  say,
  startPlay,
  status,
  table,
  toggled,
  top,
  turned,
  wentOut,
} from "./playhelpers.js";
import { keepingToasts, toastsSaid } from "./soundhelpers.js";
import {
  DONE_WHY,
  ENDED,
  FOLLOWING,
  NOT_REPLAYED,
  NO_FIRST_STOP,
  REPLAY,
  REPLAYING,
  REPLAYING_ON,
  REPLAYING_ON_PAD,
  REPLAYING_PAD,
} from "../../public/js/play/phrases.js";
import { CUT, REPLAYED, UNFIT, pack } from "../../public/js/play/recording.js";
import { encode } from "../../public/js/viewer/walk.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

// the lost ball's verdict with no run through the levels on
const LOST = /^FELL OFF! 0 points, \d+ seconds left\. Space or Enter starts the level again\.$/;

// frames enough for a ball that jumps off a level to be lost
const FALL = 400;

const KEPT_DONE = DONE_WHY[REPLAYED.kept];
const STALE = DONE_WHY[REPLAYED.stale];

/** Press Replay where the run under way holds a press: once to be asked, and again to act. */
async function replayed(page) {
  const replay = page.locator("#followBtn");
  await replay.click();
  await expect(replay).toHaveText("Replay?");
  await replay.click();
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toHaveText(REPLAYING);
}

/** The cell the frame's hit test finds under the middle of the top of `cell`, as the readout
    writes it. */
async function atTopOf(page, cell) {
  const { x, y } = await top(page, cell);
  return cellUnder(page, [x, y]);
}

/** Step the held level a frame at a time, Keep on, until the route's recording closes on `stops`
    stops, within `most` frames: the frames that recording runs, and the ball's station and the
    HUD's clock and points as the frame that made the stop left them. */
const cameTo = (page, stops, most) =>
  page.evaluate(
    async ([stops, most]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ draw }, { motionTable }, P, { current }, { unpack }] = await Promise.all(
        [
          "viewer/draw/render.js",
          "viewer/data.js",
          "play/play.js",
          "viewer/chrome/course.js",
          "play/recording.js",
        ].map(at),
      );
      const text = (id) => document.getElementById(id).textContent;
      for (let i = 0; i < most; i++) {
        window.__step(1000 / motionTable().hz);
        draw();
        const read = unpack(current()?.recording ?? null);
        if (read?.closing.stops !== stops) continue;
        const frames = read.runs.reduce((n, [, held]) => n + held, 0);
        return {
          frames,
          station: P.station(),
          clock: text("playClock"),
          points: text("playPoints"),
        };
      }
      return null;
    },
    [stops, most],
  );

/** Jump the held ball, which faces -x on LEVEL 1's first side, off the level: the lost verdict. */
async function jumpedOff(page) {
  await jumped(page);
  await stepUntil(page, { status: "^FELL OFF" }, FALL);
  await expect(line(page)).toHaveText(ENDED);
  return status(page).textContent();
}

/** LEVEL 1 opened by a link whose route, up its first side, carries a run kept on another disc. */
async function foreign(page) {
  const stations = [18, 17, 16, 15].map((y) => ({ cell: [17, y, 17], face: 0 }));
  const steps = stations.slice(1).map(() => ({ k: 2, o: 0 }));
  const opening = {
    at: { ...stations[0], h: [0, -1, 0] },
    guard: false,
    fruit: null,
    hold: false,
    disc: "jp",
  };
  const bytes = pack({ opening, runs: [[0, 30]], closing: { stops: 4, outcome: 0 } });
  const text = encode({ stations, steps, marks: new Set([0, 3]), recording: bytes });
  await opened(page, { motion: false, hash: `${LEVEL}/${text}` });
  await expect(page.locator("#courseLine")).toHaveText("Route planner · 2 stops · recorded");
}

/** LEVEL 1, or the level at `hash`, with a way kept two blocks up its first side, Keep still on,
    and Replay pressed: the frames a second. */
async function replaying(page, hash) {
  const hz = await keeping(page, hash);
  await rolledTo(page, [17, 17, 17], hz);
  await rolledTo(page, [17, 16, 17], hz);
  await replayed(page);
  return hz;
}

/** Press Replay at the ending a kept run came to, where it acts at once, and step the replay to
    the level's ending, on the kept run's last frame: the strip's verdict there. */
async function endedAgain(page) {
  const replay = page.locator("#followBtn");
  const { frames } = await recording(page);
  await replay.click();
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toHaveText(REPLAYING);
  await stepUntil(page, { line: exactly(ENDED) }, frames + 5);
  await expect(line(page)).toHaveText(ENDED);
  expect((await logged(page)).frames).toBe(frames);
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  return status(page).textContent();
}

/** LEVEL 1 with a run kept from the face Play from here stood the ball on to a fall off the level,
    Hold to hop switched on in Settings since, and Replay pressed at that ending: how the kept run
    began. */
async function replayedFromHere(page) {
  await opened(page, { motion: false });
  const { hz } = await table(page);
  await page.evaluate(async () => {
    const P = await import(new URL("js/play/play.js", location.href).href);
    P.bootPlay();
    P.playAt({ x: 17, y: 17, z: 17, face: 0 });
  });
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing +y");
  await frozen(page);
  await page.locator("#keepBtn").click();
  await turned(page, "ArrowRight", "-x", hz);
  await jumpedOff(page);
  const { opening } = await logged(page);
  await toggled(page, "playHold", "off by default");
  await page.locator("#followBtn").click();
  await expect(status(page)).toHaveText(REPLAYING);
  return opening;
}

test("on a route that carries its run the Follow button reads Replay: pressed where the run under way holds a press it asks to be pressed again, the level going on, pressed again it starts the level again as the kept run began and replays it, and at a level's start it acts at once", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await keeping(page);
  const replay = page.locator("#followBtn");
  await expect(replay).toHaveText(REPLAY.word);
  await expect(replay).toHaveAttribute("title", REPLAY.title);
  await rolledTo(page, [17, 17, 17], hz);
  const { opening } = await logged(page);
  await replay.click();
  await expect(replay).toHaveText("Replay?");
  await expect(replay).toHaveClass(/warn/);
  await expect(replay).toHaveAttribute(
    "title",
    "Press again to start the level again and replay the kept run, from the stop the ball stands on or from the run's start",
  );
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  expect((await probe(page)).station.block).toEqual([17, 17, 17]);
  await replay.click();
  await expect(replay).toHaveText(REPLAY.word);
  await expect(replay).not.toHaveClass(/warn/);
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toHaveText(REPLAYING);
  expect((await probe(page)).station).toMatchObject({ block: [17, 18, 17], moving: false });
  expect(await logged(page)).toEqual({ frames: 0, cut: null, opening });
  // the keys the kept run gives as it replays are no press of the run under way
  await stepUntil(page, { moving: true }, hz);
  await replay.click();
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  await expect(status(page)).toHaveText("");
  await replay.click();
  await expect(replay).toHaveText(REPLAY.word);
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("Replay lets Keep go and leaves it dim while the kept route stands, under the replay and once the button has taken the ball back, the route being no longer the way this run has come", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await replaying(page);
  const keep = page.locator("#keepBtn");
  await expect(keep).toHaveAttribute("aria-pressed", "false");
  await expect(keep).toBeDisabled();
  const replay = page.locator("#followBtn");
  await replay.click();
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#courseLine")).toHaveText("Route planner · 2 stops · recorded");
  await expect(keep).toBeDisabled();
  expect(errors).toEqual([]);
});

test("Replay pressed with Keep on has Keep hand the way and the run over once more, as Keep pressed off does, so a turn made since the last stop, which no hand-over held, is replayed with the kept run", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await keeping(page);
  await rolledTo(page, [17, 17, 17], hz);
  // a turn makes no stop, so the route's run stops short of it until a hand-over
  const there = await turned(page, "ArrowLeft", "-x", hz);
  const { frames } = await logged(page);
  expect((await recording(page)).frames).toBeLessThan(frames);
  await replayed(page);
  expect(await recording(page)).toEqual({ frames, stops: 2, outcome: 0 });
  await stepUntil(page, { status: exactly(KEPT_DONE) }, frames + 5);
  await expect(status(page)).toHaveText(KEPT_DONE);
  expect((await probe(page)).station).toEqual(there);
  expect(errors).toEqual([]);
});

test("an arrow takes the ball back from the kept run as it replays, stopping it at the next middle, where it turns, the run's log going on whole", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await replaying(page);
  await moved(page, hz);
  const taken = await turned(page, "ArrowLeft", "-x", hz);
  await expect(page.locator("#followBtn")).toHaveAttribute("aria-pressed", "false");
  await expect(status(page)).toHaveText("");
  expect(taken.block).toEqual([17, 17, 17]);
  const log = await logged(page);
  expect(log.cut).toBeNull();
  expect(log.frames).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("the Replay line names the pad only while it shows, following the Pad button as it is pressed", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await replaying(page);
  const pad = page.locator("#padBtn");
  await pad.click();
  await expect(page.locator("#pad")).toBeVisible();
  await expect(status(page)).toHaveText(REPLAYING_PAD);
  await pad.click();
  await expect(page.locator("#pad")).toBeHidden();
  await expect(status(page)).toHaveText(REPLAYING);
  expect(errors).toEqual([]);
});

test("Keep, then Replay, on a level with a crumbling fall starts the level again and takes the ball through the fall, which no step of the route spells, and the kept run is done where it ended, on its last frame, the keys having the ball", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // a crumbling block on, a block under it and one on from that
  await arcadeDraft(page, {
    blocks: [
      [[17, 16, 17], { kind: KIND.CRUMBLING }],
      [[17, 16, 18], { kind: KIND.PLAIN }],
      [[17, 15, 18], { kind: KIND.PLAIN }],
    ],
  });
  const { play } = await table(page);
  await startPlay(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  const keep = page.locator("#keepBtn");
  await keep.click();
  await expect(keep).toHaveAttribute("aria-pressed", "true");
  // with Motion on the level runs at rest: the block goes under the ball, which falls a block
  await rolledTo(page, [17, 16, 17], clock);
  const fell = await stepUntil(page, { block: [17, 16, 18], moving: false }, clock);
  expect(fell.at(-1).station).toMatchObject({ block: [17, 16, 18], face: 0, moving: false });
  const ended = await rolledTo(page, [17, 15, 18], clock);
  await keep.click();
  await expect(keep).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#courseLine")).toHaveText(
    "Route planner · 2 stops · 1 leap · recorded",
  );
  const kept = await recording(page);
  expect(kept).toMatchObject({ stops: 4, outcome: 0 });
  await replayed(page);
  expect((await probe(page)).station.block).toEqual([17, 17, 17]);
  await stepUntil(page, { status: exactly(KEPT_DONE) }, kept.frames + 5);
  await expect(status(page)).toHaveText(KEPT_DONE);
  await expect(say(page)).toHaveText(KEPT_DONE);
  await expect(page.locator("#followBtn")).toHaveAttribute("aria-pressed", "false");
  expect((await probe(page)).station).toEqual(ended);
  expect((await logged(page)).frames).toBe(kept.frames);
  expect(errors).toEqual([]);
});

test("Replay pressed with the ball at rest on a stop of the kept run short of its last goes on from that stop: the level starts again and stands at once as the kept run had it as it first came there, the ball and its heading, the clock, the points and the crumbling block gone, the view cut to the ball and framed above the strip as it then stands, nothing said of the way there, and the kept run is done where it ended, the run's log the whole of it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // a crumbling block on, a block under it and two on from that
  const crumbling = [17, 16, 17];
  const stop = [17, 15, 18];
  await arcadeDraft(page, {
    blocks: [
      [crumbling, { kind: KIND.CRUMBLING }],
      [[17, 16, 18], { kind: KIND.PLAIN }],
      [stop, { kind: KIND.PLAIN }],
      [[17, 14, 18], { kind: KIND.PLAIN }],
    ],
  });
  // the flat view, which keeps the crumbling block's place in sight from every stop
  await flatView(page);
  const { hz, play } = await table(page);
  await startPlay(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  const keep = page.locator("#keepBtn");
  await keep.click();
  // with Motion on the level runs at rest: the block goes under the ball, which falls a block
  await rolledTo(page, crumbling, clock);
  const fell = await stepUntil(page, { block: [17, 16, 18], moving: false }, clock);
  expect(fell.at(-1).station).toMatchObject({ block: [17, 16, 18], moving: false });
  await page.keyboard.press("ArrowUp");
  const there = await cameTo(page, 4, clock);
  expect(there.station).toMatchObject({ block: stop, heading: "-y" });
  expect(there.points).toBe("50 points");
  await stepUntil(page, { block: stop, moving: false }, clock);
  const ended = await rolledTo(page, [17, 14, 18], clock);
  await keep.click();
  const kept = await recording(page);
  expect(kept).toMatchObject({ stops: 5, outcome: 0 });
  expect(kept.frames).toBeGreaterThan(there.frames);
  // out of play and in again on that stop, as Play from here stands the ball: the level is whole
  // again, the crumbling block's panel up
  await page.keyboard.press("p");
  await expect(page.locator("#play")).toBeHidden();
  await stepUntil(page, { eased: true }, hz);
  const over = await top(page, crumbling);
  await page.mouse.click(over.x, over.y, { button: "right" });
  await expect(page.locator("#detail")).toBeVisible();
  await page.evaluate(async ([x, y, z]) => {
    const P = await import(new URL("js/play/play.js", location.href).href);
    P.playAt({ x, y, z, face: 0 });
  }, stop);
  await expect(line(page)).toHaveText("Playing · on the top of 17,15,18, facing +y");
  await expect(page.locator("#playPoints")).toHaveText("0 points");
  await expect(clockLine(page)).not.toHaveText(there.clock);
  expect(await atTopOf(page, crumbling)).toBe("17, 16, 17");
  // what entering says has landed, so the replay says the two sentences heard from here on
  await expect(say(page)).toContainText("The ball stands on the top of 17,15,18, facing +y.");
  await listening(page);
  const replay = page.locator("#followBtn");
  await replay.click();
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toHaveText(REPLAYING_ON);
  expect(await atTopOf(page, crumbling)).not.toBe("17, 16, 17");
  await expect(page.locator("#detail")).toBeHidden();
  // read after the frame the hit test drew, on which an ease left running would hold the view
  const came = await probe(page);
  expect(came.station).toEqual(there.station);
  expect(came.frame).toEqual(await frameFor(page, [0, -1, 0], [0, 0, -1]));
  // the replay's line has made the strip taller, and a fit taken above it now moves nothing
  const framed = await fitted(page);
  expect(framed.zoom).toBe(framed.fit);
  await expect(clockLine(page)).toHaveText(there.clock);
  await expect(page.locator("#playPoints")).toHaveText(there.points);
  expect(await logged(page)).toMatchObject({ frames: there.frames, cut: null });
  await expect.poll(() => said(page)).toContain(REPLAYING_ON);
  const heard = await said(page);
  expect(heard[0]).toMatch(/ again\. The ball stands on the top of 17,15,18, facing -y\.$/);
  expect(heard).toHaveLength(2);
  const pad = page.locator("#padBtn");
  await pad.click();
  await expect(status(page)).toHaveText(REPLAYING_ON_PAD);
  await pad.click();
  await expect(status(page)).toHaveText(REPLAYING_ON);
  await stepUntil(page, { status: exactly(KEPT_DONE) }, kept.frames - there.frames + 5);
  await expect(status(page)).toHaveText(KEPT_DONE);
  expect((await probe(page)).station).toEqual(ended);
  expect((await logged(page)).frames).toBe(kept.frames);
  expect(errors).toEqual([]);
});

test("Replay stands at an ending where the route carries its run, asks nothing there and acts at once: the level starts again and ends as the kept run ended, on its last frame", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await keeping(page);
  await listening(page);
  const { play } = await table(page);
  const replay = page.locator("#followBtn");
  await turned(page, "ArrowLeft", "-x", hz);
  // asked before the ball is lost, the button asks no more once the level has ended
  await replay.click();
  await expect(replay).toHaveText("Replay?");
  const verdict = await jumpedOff(page);
  expect(verdict).toMatch(LOST);
  // read at once: left asking, the button would stop by itself a moment later
  expect(await replay.evaluate((el) => [el.textContent, el.className])).toEqual([REPLAY.word, ""]);
  await expect(replay).toBeEnabled();
  expect(await recording(page)).toMatchObject({ stops: 1, outcome: play.ending.lost });
  expect(await endedAgain(page)).toBe(verdict);
  await expect.poll(() => said(page)).toContain(REPLAYING);
  expect(errors).toEqual([]);
});

test("nothing is forgiven while a kept run replays, whatever Forgive shows: a death on the spikes, which Forgive would undo as its countdown starts, ends the level again as it ended the kept run, on its last frame", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // a block on and spikes on the block after it
  await arcadeDraft(page, {
    blocks: [
      [[17, 16, 17], { kind: KIND.PLAIN }],
      [[17, 15, 17], { kind: KIND.PLAIN }],
    ],
    faces: [[[17, 15, 17], 0, { type: TYPE.SPIKES }]],
    motion: false,
  });
  const { play } = await table(page);
  await startPlay(page);
  await listening(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  await page.locator("#keepBtn").click();
  // held on, the ball rolls onto the spikes and the countdown runs with the key
  await page.keyboard.down("ArrowUp");
  await stepUntil(page, { status: "^SPIKED" }, clock);
  await page.keyboard.up("ArrowUp");
  const verdict = await status(page).textContent();
  expect(await recording(page)).toMatchObject({ outcome: play.ending.spikes });
  const forgive = page.locator("#forgiveBtn");
  await forgive.click();
  await expect(forgive).toHaveAttribute("aria-pressed", "true");
  expect(await endedAgain(page)).toBe(verdict);
  expect((await said(page)).filter((text) => text.startsWith("Forgiven"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("a replay begins the level as the kept run began, on the face Play from here stood the ball on, entered, with the Hold to hop it was kept under whatever Settings says since", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const opening = await replayedFromHere(page);
  expect(opening).toMatchObject({ at: { cell: [17, 17, 17] }, guard: false, hold: false });
  expect((await logged(page)).opening).toEqual(opening);
  expect(errors).toEqual([]);
});

test("the start after a replay is on the level's start, as a level starts again after an ending, with Hold to hop from Settings", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const opening = await replayedFromHere(page);
  const { frames } = await recording(page);
  await stepUntil(page, { line: exactly(ENDED) }, frames + 5);
  await expect(line(page)).toHaveText(ENDED);
  await page.keyboard.press(" ");
  await expect(status(page)).toHaveText("");
  const start = { cell: [17, 18, 17], face: 0, h: [0, -1, 0] };
  expect((await logged(page)).opening).toEqual({ ...opening, at: start, guard: true, hold: true });
  expect(errors).toEqual([]);
});

test("with Level progression on a replay plays the level on its own: pressed at a way out that goes on to the next level it starts this level again, the run through the levels ending there with its total gone from the HUD, the level laid with the fruit the kept run had, the run it starts ends with nothing taken off a total, and the start after it begins a run afresh", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page);
  await toggled(page, "playOn", "off by default");
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  const total = page.locator("#playTotal");
  await expect(total).toHaveText("Total 0");
  await page.locator("#keepBtn").click();
  expect(await wentOut(page, WAY_OUT)).toMatch(/1500 points in all\. .* goes on to LEVEL 2\.$/);
  const { opening } = await logged(page);
  expect(opening.fruit).toBe(0);
  await page.locator("#followBtn").click();
  await expect(status(page)).toHaveText(REPLAYING);
  await expect(page.locator("#hudTitle")).toContainText("LEVEL 1 ");
  await expect(total).toBeHidden();
  expect((await logged(page)).opening).toEqual(opening);
  // taken back at its start and lost off the level's edge, the run a replay started costs nothing
  await turned(page, "ArrowLeft", "-x", hz);
  expect(await jumpedOff(page)).toMatch(LOST);
  await expect(total).toBeHidden();
  await page.keyboard.press(" ");
  await expect(total).toHaveText("Total 0");
  expect(errors).toEqual([]);
});

test("a run kept on another disc is not replayed: Replay says so, starts nothing again, and the ball follows the route by its stops from the stop it stands on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await keepingToasts(page);
  await foreign(page);
  const { hz, play } = await table(page);
  await startPlay(page);
  await listening(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  await rolledTo(page, [17, 17, 17], hz);
  const { frames } = await logged(page);
  const replay = page.locator("#followBtn");
  await expect(replay).toHaveText(REPLAY.word);
  await replay.click();
  await expect(replay).toHaveText("Replay?");
  await replay.click();
  const why = NOT_REPLAYED(UNFIT.disc, true);
  await expect.poll(() => said(page)).toContain(why);
  expect(await toastsSaid(page)).toEqual([why]);
  await expect(status(page)).toHaveText(FOLLOWING);
  await expect(replay).toHaveAttribute("aria-pressed", "true");
  expect((await logged(page)).frames).toBe(frames);
  expect((await probe(page)).station.block).toEqual([17, 17, 17]);
  await stepUntil(page, { status: exactly(DONE_WHY.end) }, clock);
  await expect(status(page)).toHaveText(DONE_WHY.end);
  expect((await probe(page)).station).toMatchObject({ block: [17, 15, 17], moving: false });
  expect(errors).toEqual([]);
});

test("at an ending Replay says why a run kept on another disc is not replayed and no more: nothing starts again and the verdict stands", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await keepingToasts(page);
  await foreign(page);
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  await turned(page, "ArrowLeft", "-x", hz);
  const verdict = await jumpedOff(page);
  const replay = page.locator("#followBtn");
  await expect(replay).toBeEnabled();
  await replay.click();
  expect(await toastsSaid(page)).toEqual([NOT_REPLAYED(UNFIT.disc, false)]);
  await expect(status(page)).toHaveText(verdict);
  await expect(line(page)).toHaveText(ENDED);
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("where a kept run is not replayed and the route's first stop has nothing to stand on, Replay says why and nothing of following, and the strip says that the first stop has nothing to stand on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await keepingToasts(page);
  await arcadeDraft(page, { blocks: [[[17, 16, 17], { kind: KIND.PLAIN }]], motion: false });
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  const keep = page.locator("#keepBtn");
  await keep.click();
  await rolledTo(page, [17, 16, 17], hz);
  await keep.click();
  // the block the kept run began on taken out, the ball standing on the route's last stop
  await laid(page, [17, 17, 17], null);
  await expect(page.locator("#chipLine")).toContainText("1 block");
  const replay = page.locator("#followBtn");
  await replay.click();
  await expect(replay).toHaveText("Replay?");
  await replay.click();
  expect((await toastsSaid(page)).at(-1)).toBe(NOT_REPLAYED(UNFIT.stale, false));
  await expect(status(page)).toHaveText(NO_FIRST_STOP);
  await expect(replay).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("a switch pressed in a block's panel while a kept run replays ends the replay on the frame that finds it: the strip says the run no longer plays as it was kept, and the keys have the ball", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await replaying(page);
  await listening(page);
  await moved(page, hz);
  // a press from outside the run, as the panel's button makes it
  await flipped(page, 1, 0);
  const found = await stepUntil(page, { status: exactly(STALE) }, hz);
  expect(found).toHaveLength(1);
  await expect(status(page)).toHaveText(STALE);
  await expect.poll(() => said(page)).toContain(STALE);
  await expect(page.locator("#followBtn")).toHaveAttribute("aria-pressed", "false");
  expect((await logged(page)).cut).toMatchObject({ why: CUT.press });
  const rested = await stepUntil(page, { moving: false }, hz);
  expect(rested.at(-1).station).toMatchObject({ block: [17, 17, 17], moving: false });
  expect(errors).toEqual([]);
});

test("Hold to hop switched in Settings while a kept run replays on the Japanese disc, whose game reads the choice, ends the replay on the frame that finds it: the strip says the run no longer plays as it was kept, and the keys have the ball", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const hz = await replaying(page, `${LEVEL}/d-jp`);
  await moved(page, hz);
  await toggled(page, "playHold", "off by default");
  const found = await stepUntil(page, { status: exactly(STALE) }, hz);
  expect(found).toHaveLength(1);
  await expect(status(page)).toHaveText(STALE);
  await expect(page.locator("#followBtn")).toHaveAttribute("aria-pressed", "false");
  expect((await logged(page)).cut).toMatchObject({ why: CUT.hold });
  expect(errors).toEqual([]);
});

test("a stop the route does not have next ends a replay there, before the kept run's last frame: with the block the kept run rolled onto taken out the ball comes round the edge, and the strip says the run no longer plays as it was kept", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await arcadeDraft(page, { blocks: [[[17, 16, 17], { kind: KIND.PLAIN }]] });
  const { hz, play } = await table(page);
  await startPlay(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  const keep = page.locator("#keepBtn");
  await keep.click();
  await rolledTo(page, [17, 16, 17], clock);
  // with Motion on the level runs on at rest, for longer than the ball takes round an edge
  await onward(page, hz);
  await keep.click();
  const kept = await recording(page);
  expect(kept).toMatchObject({ stops: 2, outcome: 0 });
  await replayed(page);
  await laid(page, [17, 16, 17], null);
  const run = await stepUntil(page, { status: exactly(STALE) }, kept.frames);
  expect(run.length).toBeLessThan(kept.frames);
  await expect(status(page)).toHaveText(STALE);
  await expect(page.locator("#followBtn")).toHaveAttribute("aria-pressed", "false");
  expect((await probe(page)).station).toMatchObject({ block: [17, 17, 17], face: 3 });
  expect(errors).toEqual([]);
});

test("a replay whose level ends before the kept run's last frame leaves the verdict on the strip and says after it, and in a toast, that the kept run no longer plays as it was kept", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await keepingToasts(page);
  // a block a jump on from the start's block, across a gap
  await arcadeDraft(page, { blocks: [[[17, 15, 17], { kind: KIND.PLAIN }]] });
  const { hz, play } = await table(page);
  await startPlay(page);
  await frozen(page);
  const keep = page.locator("#keepBtn");
  await keep.click();
  await onward(page, play.start.wait + 1);
  await jumped(page);
  const landed = await stepUntil(page, { block: [17, 15, 17], moving: false }, hz);
  expect(landed.at(-1).station).toMatchObject({ block: [17, 15, 17], moving: false });
  // with Motion on the level runs on at rest, for longer than a ball takes to fall off it
  await onward(page, FALL);
  await keep.click();
  const kept = await recording(page);
  expect(kept).toMatchObject({ stops: 2, outcome: 0 });
  await replayed(page);
  await laid(page, [17, 15, 17], null);
  const run = await stepUntil(page, { line: exactly(ENDED) }, kept.frames);
  expect(run.length).toBeLessThan(kept.frames);
  const verdict = await status(page).textContent();
  expect(verdict).toMatch(LOST);
  const stale = NOT_REPLAYED(UNFIT.stale, false);
  await expect(say(page)).toHaveText(`${verdict} ${stale}`);
  expect((await toastsSaid(page)).at(-1)).toBe(stale);
  expect(errors).toEqual([]);
});
