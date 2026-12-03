import { test, expect } from "@playwright/test";
import { faced, frozen, laid, onward, settle, stepUntil, still, trackErrors } from "./helpers.js";
import {
  LEVEL,
  arcadeDraft,
  at,
  flatView,
  opened,
  startPlay,
  station,
  status,
  table,
} from "./playhelpers.js";
import {
  askedAndBegun,
  banked,
  contextsMade,
  firstPreviews,
  firstSounds,
  firstTwo,
  hearing,
  hushing,
  idled,
  keepingContext,
  keepingToasts,
  listening,
  makingContexts,
  momentOf,
  pickable,
  soundOff,
  soundOn,
  started,
  toastsSaid,
  unheard,
  voicesOf,
} from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { ENDED } from "../../public/js/play/phrases.js";

const FIRE = [17, 16, 17];
const PILL = FIRE;
const SPIKED = [17, 15, 17];
// a lethargy pill a block ahead of the start, and the hall's convolver as `convolvers` reads it
const PILLED = {
  blocks: [[PILL, { kind: KIND.PLAIN }]],
  faces: [[PILL, 0, { type: TYPE.LETHARGY_PILL }]],
};
const HALL = { normalize: false, channels: 4, atRate: true };
// the block ahead of the start's and to its right, and one a block further right, a platform's
const SPIKES = [18, 16, 17];
const RAIL = [19, 16, 17];

/** Keep every convolver the page makes, from before it loads. */
const convolving = (page) =>
  page.addInitScript(() => {
    window.__convolvers = [];
    const make = BaseAudioContext.prototype.createConvolver;
    BaseAudioContext.prototype.createConvolver = function () {
      const node = make.call(this);
      window.__convolvers.push(node);
      return node;
    };
  });

/** Keep how the page asked for the callback each convolver is made in, at its idle or on a timer,
    with the bound it gave, the idle callback's timeout or the timer's delay, from before it loads;
    with `idle` off the page has no idle callback. */
const bounding = (page, { idle = true } = {}) =>
  page.addInitScript((idle) => {
    window.__asked = [];
    let asked = null;
    const noting =
      (how, ms, run) =>
      (...args) => {
        asked = [how, ms];
        try {
          return run(...args);
        } finally {
          asked = null;
        }
      };
    const timer = window.setTimeout.bind(window);
    window.setTimeout = (run, ms, ...rest) => timer(noting("timer", ms, run), ms, ...rest);
    const idling = window.requestIdleCallback.bind(window);
    window.requestIdleCallback = idle
      ? (run, options) => idling(noting("idle", options?.timeout, run), options)
      : undefined;
    const make = BaseAudioContext.prototype.createConvolver;
    BaseAudioContext.prototype.createConvolver = function () {
      window.__asked.push(asked);
      return make.call(this);
    };
  }, idle);

/** Have the page's audio context say it is suspended, leave its resume unsettled and tell of no
    change of state, as one a press has asked to run stands until it runs, from before the page
    loads. */
const yetToRun = (page) =>
  page.addInitScript(() => {
    Object.defineProperty(BaseAudioContext.prototype, "state", { get: () => "suspended" });
    AudioContext.prototype.resume = () => new Promise(() => {});
    const hear = AudioContext.prototype.addEventListener;
    AudioContext.prototype.addEventListener = function (type, ...rest) {
      if (type !== "statechange") hear.call(this, type, ...rest);
    };
  });

/** Each convolver the page has made: whether it normalises, its response's channels and whether
    that is at the context's rate. */
const convolvers = (page) =>
  page.evaluate(() =>
    window.__convolvers.map((c) => ({
      normalize: c.normalize,
      channels: c.buffer?.numberOfChannels ?? 0,
      atRate: c.buffer?.sampleRate === c.context.sampleRate,
    })),
  );

/** The fire's loop as the page's model reads it: its number, its sample and its gain. */
const burnOf = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ soundTable }, { gainOf, sampleOf }] = await Promise.all(
      ["viewer/data.js", "viewer/sounds.js"].map(at),
    );
    const { burn } = soundTable().kinds["1"];
    return { number: burn.number, sample: sampleOf(burn.number), gain: gainOf(burn) };
  });

/** The sample the level's start plays, as the page's model reads it. */
const startOf = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ soundTable }, { sampleOf }] = await Promise.all(
      ["viewer/data.js", "viewer/sounds.js"].map(at),
    );
    return sampleOf(soundTable().moments.start.number);
  });

/** The frame of a run on which its opening lets the hazards go, as the page's model reads it. */
const heldUntil = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ motionTable }, { openingOf }] = await Promise.all(
      ["viewer/data.js", "play/rules.js"].map(at),
    );
    return openingOf(motionTable().play).to;
  });

/** The seconds of its buffer sample `sample` repeats between, as the page's decoder lays it. */
const repeatOf = (page, sample) =>
  page.evaluate(async (sample) => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ landing }, { decodeSample }, { soundTable }] = await Promise.all(
      ["viewer/chrome/sound.js", "viewer/adpcm.js", "viewer/data.js"].map(at),
    );
    const { bytes, samples } = await landing();
    const { loop } = decodeSample(bytes.subarray(samples[sample].at, samples[sample].end));
    return [loop.start, loop.end].map((s) => s / soundTable().rate);
  }, sample);

/** The hall's depth as a gain, as the page's model reads it off the disc shown. */
const hallDepth = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ soundTable }, { depthOf }] = await Promise.all(
      ["viewer/data.js", "viewer/reverb.js"].map(at),
    );
    return depthOf(soundTable().reverb);
  });

/** Play a level of your own, the clock held, rolling the ball to rest on a fire block two on. */
async function restedOnFire(page) {
  await arcadeDraft(page, { blocks: [[FIRE, { kind: KIND.FIRE }]] });
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  await stepUntil(page, { eased: true }, hz);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: FIRE, moving: false }, 2 * hz);
}

/** What sounds now on play's bus, as the page's sound reads it. */
const onPlay = (page) =>
  page.evaluate(async () => {
    const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    return voices().filter((v) => v.bus === "play");
  });

/** The most voices of sound `number` on play's bus at once, from the first held frame it sounds
    within `most` through `frames` more. */
async function mostAtOnce(page, number, most, frames) {
  const top = await page.evaluate(
    async ([number, most, frames]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ voices }, { draw }, { motionTable }] = await Promise.all(
        ["viewer/chrome/sound.js", "viewer/draw/render.js", "viewer/data.js"].map(at),
      );
      const mine = () => voices().filter((v) => v.bus === "play" && v.number === number).length;
      const step = () => {
        window.__step(1000 / motionTable().hz);
        draw();
      };
      for (let i = 0; i < most && !mine(); i++) step();
      let top = mine();
      for (let i = 0; top && i < frames; i++) {
        step();
        top = Math.max(top, mine());
      }
      return top;
    },
    [number, most, frames],
  );
  expect(top, `sound ${number} within ${most} frames`).toBeGreaterThan(0);
  return top;
}

/** Play a level of your own laid with `blocks` and `faces` beside the start, the clock held. */
async function playBeside(page, more) {
  await arcadeDraft(page, more);
  await startPlay(page);
  await frozen(page);
}

/** Play beside a lethargy pill the ball does not reach, the clock held, until the hall is laid: how
    the page asked for the callback that laid it, and the bound it gave it. */
async function laidAhead(page, idle) {
  await convolving(page);
  await bounding(page, { idle });
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, PILLED);
  await bank;
  await onward(page, 1);
  await expect.poll(() => convolvers(page)).toEqual([HALL]);
  const [asked] = await page.evaluate(() => window.__asked);
  return asked ?? [];
}

/** The milliseconds of the wait a level opens with, as the page's table gives its frames. */
const startsWait = async (page) => {
  const { hz, play } = await table(page);
  return (1000 * play.start.wait) / hz;
};

/** Play LEVEL 1, the clock held, the ball rested a block on and the roll onto its coin asked. */
async function towardCoin(page) {
  const { hz } = await table(page);
  await flatView(page);
  await startPlay(page);
  await frozen(page);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 17, 17], moving: false }, hz);
  await page.keyboard.press("ArrowUp");
}

/** Play LEVEL 1, the clock held, rolling the ball onto its coin's block two blocks on: a take. */
async function rolledToCoin(page) {
  const { hz } = await table(page);
  await towardCoin(page);
  await stepUntil(page, { block: [17, 16, 17], moving: false }, hz);
  await expect(page.locator("#playPoints")).toHaveText("250 points");
}

/** Rest the ball on fire with Sound effects on and the bank landed, then draw a frame, so its loop
    sounds. */
async function burning(page) {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await restedOnFire(page);
  await bank;
  await onward(page, 1);
}

/** Roll the ball to rest on fire with Motion off, the bank landed first, and draw a frame there:
    the loop as it first sounded. */
async function heldOnFire(page) {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await arcadeDraft(page, { blocks: [[FIRE, { kind: KIND.FIRE }]], motion: false });
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  await bank;
  const { number } = await burnOf(page);
  await page.keyboard.press("ArrowUp");
  const [rolling] = await firstTwo(page, number, 2 * hz);
  await stepUntil(page, { block: FIRE, moving: false }, 2 * hz);
  await onward(page, 1);
  return rolling;
}

/** Play beside moving spikes to the ball's right until they rise: the rise's voice and its rate. */
async function risen(page) {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[SPIKES, { kind: KIND.PLAIN }]],
    faces: [[SPIKES, 0, { type: TYPE.MOVING_SPIKES }]],
  });
  await bank;
  const { number, rate } = await momentOf(page, TYPE.MOVING_SPIKES, "rise");
  const [rise] = await firstTwo(page, number, 300);
  return { rise, rate };
}

/** Play beside a lethargy pill and roll the ball onto it: the take's voice as the page says it. */
async function pillTaken(page) {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, PILLED);
  await bank;
  const { hz } = await table(page);
  await stepUntil(page, { eased: true }, hz);
  await page.keyboard.press("ArrowUp");
  const { number } = await momentOf(page, TYPE.LETHARGY_PILL, "take");
  const [take] = await firstTwo(page, number, 2 * hz);
  return take;
}

/** Play LEVEL 1 to its coin's take with Sound effects off: the fetches of a bank asked. */
async function rolledSilent(page) {
  await soundOff(page);
  const asked = [];
  page.on("request", (r) => r.url().includes("/sfx/") && asked.push(r.url()));
  await opened(page, { motion: false });
  await rolledToCoin(page);
  return asked;
}

test("with Sound effects on, the coin the ball takes in play sounds its take on play's bus, through the audio graph", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await listening(page);
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await opened(page, { motion: false });
  await bank;
  const before = await started(page);
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  const { hz } = await table(page);
  await towardCoin(page);
  const [take] = await firstTwo(page, number, hz);
  expect(take).toEqual({
    bus: "play",
    number,
    sample,
    loop: false,
    reverb: false,
    left: gain,
    right: gain,
  });
  expect(await started(page)).toBeGreaterThan(before);
  expect((await voicesOf(page, sample)).at(-1).sides).toEqual([gain, gain].map(Math.fround));
  expect(errors).toEqual([]);
});

test("with Sound effects on, a pick of a thing while the ball is on the level plays the thing's sound on the previews' bus", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LEVEL);
  await settle(page);
  await bank;
  await flatView(page);
  await startPlay(page);
  await frozen(page);
  const { hz } = await table(page);
  await stepUntil(page, { eased: true }, hz);
  const coin = await pickable(page, TYPE.COIN);
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  const heard = firstPreviews(page);
  await page.mouse.click(coin.x, coin.y);
  expect(await heard).toEqual([
    { bus: "previews", number, sample, loop: false, reverb: false, left: gain, right: gain },
  ]);
});

test("the coin the ball takes while the page's sound is suspended starts nothing as the sound runs again", async ({
  page,
}) => {
  await keepingContext(page);
  await listening(page);
  await soundOn(page);
  const bank = banked(page);
  await opened(page, { motion: false });
  await bank;
  const { hz } = await table(page);
  await flatView(page);
  await startPlay(page);
  await frozen(page);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 17, 17], moving: false }, hz);
  await page.keyboard.press("ArrowUp");
  await page.evaluate(() => window.__context.suspend());
  const before = await started(page);
  await stepUntil(page, { block: [17, 16, 17], moving: false }, hz);
  await expect(page.locator("#playPoints")).toHaveText("250 points");
  await page.evaluate(() => window.__context.resume());
  await onward(page, 2);
  expect(await started(page)).toBe(before);
});

test("with Sound effects on, the level's start sounds on play's bus where the press that begins play is the first press of the visit and the page's audio context has yet to run", async ({
  page,
}) => {
  await yetToRun(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LEVEL);
  await settle(page);
  await bank;
  const { sound } = await table(page);
  await frozen(page);
  const look = firstSounds(page);
  await page.keyboard.press("p");
  const onBus = (await look).filter((v) => v.bus === "play").map((v) => v.number);
  expect(onBus).toContain(sound.moments.start.number);
});

test("with Sound effects on, p as a visit's first press asks for play and then makes the page's audio context within its keydown, before play has loaded", async ({
  page,
}) => {
  await makingContexts(page);
  await soundOn(page);
  await page.goto(LEVEL);
  await settle(page);
  await startPlay(page);
  expect(await contextsMade(page)).toEqual(["keydown"]);
  const [asked, begun] = await askedAndBegun(page);
  expect(asked).toBeLessThanOrEqual(begun);
});

test("with Sound effects on, the corner's play button as a visit's first press makes the page's audio context within its click, before play has loaded", async ({
  page,
}) => {
  await makingContexts(page);
  await soundOn(page);
  await page.goto(LEVEL);
  await settle(page);
  await page.locator("#playBtn").click();
  await expect(page.locator("#play")).toBeVisible();
  expect(await contextsMade(page)).toEqual(["click"]);
});

test("with Sound effects on, a panel's Play from here makes the page's audio context within its click, before play has loaded, the pick that opened the panel having made none", async ({
  page,
}) => {
  await makingContexts(page);
  await page.addInitScript(() =>
    localStorage.setItem("kula.display", JSON.stringify({ sound: true, playfrom: true })),
  );
  await page.goto(LEVEL);
  await settle(page);
  await still(page);
  const side = await at(page, 18, 13.5, 17.5);
  await page.mouse.click(side.x, side.y);
  const put = page.locator("#detail .put button");
  await expect(put).toHaveText("Play from here");
  await put.click();
  await expect(page.locator("#play")).toBeVisible();
  expect(await contextsMade(page)).toEqual(["click"]);
});

test("leaving play hushes play's bus, the fire's loop that would never end by itself among it", async ({
  page,
}) => {
  await burning(page);
  const { number, sample } = await burnOf(page);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(await onPlay(page)).toEqual([]);
  const [loop] = await voicesOf(page, sample);
  expect([loop.stopped, loop.sides]).toEqual([true, [0, 0]]);
  for (const constant of loop.eases) expect(constant).toBeGreaterThan(0);
});

test("turning Sound effects off hushes play's bus within the press, the fire's loop among it", async ({
  page,
}) => {
  await burning(page);
  const { number, sample } = await burnOf(page);
  const [sounding, hushed] = await hushing(page);
  expect(sounding.map((v) => v.number)).toContain(number);
  expect(hushed).toEqual([]);
  expect((await voicesOf(page, sample)).map((v) => v.stopped)).toEqual([true]);
});

test("the fire's loop, cut as the ball burns, sounds on as the level ends and leaves play's bus on the ending's passes", async ({
  page,
}) => {
  await burning(page);
  const { number, sample } = await burnOf(page);
  const { hz, sound } = await table(page);
  await stepUntil(page, { line: ENDED }, 4 * hz);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
  await onward(page, sound.passes.silent);
  expect((await onPlay(page)).map((v) => v.number)).not.toContain(number);
  expect((await voicesOf(page, sample)).map((v) => v.stopped)).toEqual([true]);
});

test("Space as the level has ended starts it again with its sound made afresh, the fire's loop gone and the level's start sounding anew", async ({
  page,
}) => {
  await burning(page);
  const { number, sample } = await burnOf(page);
  const start = await startOf(page);
  const { hz } = await table(page);
  await stepUntil(page, { line: ENDED }, 4 * hz);
  const before = (await voicesOf(page, start)).length;
  await page.keyboard.press(" ");
  expect((await onPlay(page)).map((v) => v.number)).not.toContain(number);
  expect((await voicesOf(page, sample)).map((v) => v.stopped)).toEqual([true]);
  expect(await voicesOf(page, start)).toHaveLength(before + 1);
});

test("with Sound effects on, a fire block under the ball in play sounds the fire's loop on play's bus, looping", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await burning(page);
  const { number, sample, gain } = await burnOf(page);
  expect(await onPlay(page)).toContainEqual({
    bus: "play",
    number,
    sample,
    loop: true,
    reverb: false,
    left: gain,
    right: gain,
  });
  expect((await voicesOf(page, sample)).at(-1).loop).toEqual(await repeatOf(page, sample));
  expect(errors).toEqual([]);
});

test("a bank that does not land is asked for once by play, and not again while play's fire loop stands", async ({
  page,
}) => {
  const asked = [];
  page.on("request", (r) => r.url().endsWith("/sfx/HIRO.sfx") && asked.push(r.url()));
  await page.route("**/sfx/HIRO.sfx", (route) => route.abort());
  // set to save data, so that no bank is fetched ahead and only play asks
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await keepingToasts(page);
  await soundOn(page);
  await restedOnFire(page);
  await expect
    .poll(() => toastsSaid(page))
    .toEqual([expect.stringMatching(/sounds could not be loaded/)]);
  for (let i = 0; i < 3; i++) await onward(page, 10);
  expect(asked).toHaveLength(1);
});

test("while play's frames stand the fire's loop that sounded as the ball rolled fades out", async ({
  page,
}) => {
  const { number, sample } = await heldOnFire(page);
  expect((await onPlay(page)).map((v) => v.number)).not.toContain(number);
  expect((await voicesOf(page, sample)).map((v) => v.stopped)).toEqual([true]);
});

test("as play's frames run again the fire's loop that faded while they stood sounds again", async ({
  page,
}) => {
  const { number } = await heldOnFire(page);
  await page.keyboard.press("ArrowUp");
  await onward(page, 2);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
});

test("a loop standing in play's table as Sound effects is turned on starts past its sample's beginning and rises to its gain on each side", async ({
  page,
}) => {
  await hearing(page);
  await soundOff(page);
  await restedOnFire(page);
  const { number, sample, gain } = await burnOf(page);
  expect(await onPlay(page)).toEqual([]);
  const bank = banked(page);
  await page.evaluate(() => document.getElementById("soundEffects").click());
  await bank;
  await onward(page, 1);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
  const late = (await voicesOf(page, sample)).at(-1);
  expect(late.from).toBeGreaterThan(0);
  expect(late.sides).toEqual([gain, gain].map(Math.fround));
  for (const constant of late.eases) expect(constant).toBeGreaterThan(0);
});

test("with Sound effects on, moving spikes beside the ball in play sound on play's bus louder on the side of the screen they stand on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const { rise } = await risen(page);
  expect(rise.right).toBeGreaterThan(rise.left);
  expect(errors).toEqual([]);
});

test("with Sound effects on, the moving spikes' rise in play is a source at its note's rate into a gain a side, the left into the merger's first input and the right into its second", async ({
  page,
}) => {
  const { rise, rate } = await risen(page);
  expect((await voicesOf(page, rise.sample)).at(-1)).toEqual({
    rate: Math.fround(rate),
    from: 0,
    loop: null,
    stopped: false,
    sides: [rise.left, rise.right].map(Math.fround),
    eases: [null, null],
    hall: null,
  });
});

test("with Sound effects on, a platform's hum in play moves its sides on play's bus as the platform sets off", async ({
  page,
}) => {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[RAIL, { kind: KIND.PLATFORM, far: [20, 16, 17], length: 1, speed: 30 }]],
  });
  await bank;
  const { sound } = await table(page);
  const [hum, next] = await firstTwo(page, sound.kinds[KIND.PLATFORM].hum.number, 300);
  expect(hum.loop).toBe(true);
  expect(next, "the hum a frame on").not.toBeNull();
  expect([next.left, next.right]).not.toEqual([hum.left, hum.right]);
  expect((await voicesOf(page, hum.sample)).at(-1).sides).toEqual(
    [next.left, next.right].map(Math.fround),
  );
});

test("with Forgive pressed, a fall off the level leaves the hum of a platform under way sounding on play's bus", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[RAIL, { kind: KIND.PLATFORM, far: [32, 16, 17], length: 1, speed: 30 }]],
  });
  await bank;
  const { hz, sound } = await table(page);
  const { number } = sound.kinds[KIND.PLATFORM].hum;
  await page.locator("#forgiveBtn").click();
  await firstTwo(page, number, 8 * hz);
  // Up held until the fall, so that whichever frame reads Space reads Up with it
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press(" ");
  await stepUntil(page, { status: "^Forgiven: the ball would have fallen" }, 4 * hz);
  await page.keyboard.up("ArrowUp");
  await onward(page, 3);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
});

test("with Forgive pressed, a ball put back on the spikes it dies on again on every frame sounds their catch once on play's bus", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [
      [FIRE, { kind: KIND.PLAIN }],
      [SPIKED, { kind: KIND.PLAIN }],
    ],
    faces: [[SPIKED, 0, { type: TYPE.SPIKES }]],
  });
  await bank;
  const { hz } = await table(page);
  const { number } = await momentOf(page, TYPE.SPIKES, "catch");
  await page.locator("#forgiveBtn").click();
  // the jump comes down on the spikes, and Up, held on, rolls the ball into them from each rest
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press(" ");
  expect(await mostAtOnce(page, number, 2 * hz, 10)).toBe(1);
  await page.keyboard.up("ArrowUp");
  // a ball forgiven and still on the spikes died on every frame counted
  expect((await station(page)).block).toEqual(SPIKED);
  await expect(status(page)).toHaveText(/^Forgiven/);
});

test("Play from here on a fire block, the opening's hold of the hazards over, sounds the fire's loop on play's bus on the ball's first frame there", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, { blocks: [[FIRE, { kind: KIND.FIRE }]] });
  await bank;
  const { number } = await burnOf(page);
  await onward(page, await heldUntil(page));
  expect((await onPlay(page)).map((v) => v.number)).not.toContain(number);
  await page.evaluate(async ([x, y, z]) => {
    const P = await import(new URL("js/play/play.js", location.href).href);
    P.playAt({ x, y, z, face: 0 });
  }, FIRE);
  await onward(page, 1);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
});

test("with Sound effects on, the lethargy pill the ball takes in play sounds its take on play's bus and into the hall, a convolver of its true-stereo response", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await convolving(page);
  const take = await pillTaken(page);
  expect(take).toMatchObject({ bus: "play", reverb: true });
  expect(await convolvers(page)).toEqual([HALL]);
  expect((await voicesOf(page, take.sample)).at(-1).hall).toBe(Math.fround(await hallDepth(page)));
  expect(errors).toEqual([]);
});

test("turning Sound effects off fades the hall out with the voice ringing in it", async ({
  page,
}) => {
  const take = await pillTaken(page);
  await page.evaluate(() => document.getElementById("soundEffects").click());
  expect((await voicesOf(page, take.sample)).at(-1)).toMatchObject({ stopped: true, hall: 0 });
});

test("with no Web Audio and Sound effects on, play fetches no bank", async ({ page }) => {
  await unheard(page);
  await soundOn(page);
  const asked = [];
  page.on("request", (r) => r.url().includes("/sfx/") && asked.push(r.url()));
  await restedOnFire(page);
  await onward(page, 10);
  expect(asked).toEqual([]);
});

test("with Sound effects on, play lays the hall ahead on a level that holds a lethargy pill, before any voice rings in it, at the page's idle and within the wait the level opens with", async ({
  page,
}) => {
  const [how, bound] = await laidAhead(page, true);
  expect(how).toBe("idle");
  expect(bound).toBeLessThan(await startsWait(page));
});

test("in a browser with no idle callback, play lays the hall ahead on a timer shorter than the wait the level opens with", async ({
  page,
}) => {
  const [how, bound] = await laidAhead(page, false);
  expect(how).toBe("timer");
  expect(bound).toBeLessThan(await startsWait(page));
});

test("with Sound effects on, play lays no hall on a level that holds no lethargy pill, until one is laid on it", async ({
  page,
}) => {
  await convolving(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {});
  await bank;
  await onward(page, 1);
  await idled(page);
  expect(await convolvers(page)).toEqual([]);
  await laid(page, PILL, { kind: KIND.PLAIN });
  await faced(page, PILL, 0, { type: TYPE.LETHARGY_PILL });
  await onward(page, 1);
  await expect.poll(() => convolvers(page)).toEqual([HALL]);
});

test("with Sound effects off, play sounds nothing and makes no audio context", async ({ page }) => {
  await listening(page);
  await makingContexts(page);
  await rolledSilent(page);
  expect(await onPlay(page)).toEqual([]);
  expect(await started(page)).toBe(0);
  expect(await contextsMade(page)).toEqual([]);
});

test("with Sound effects off, play fetches no bank", async ({ page }) => {
  const asked = await rolledSilent(page);
  expect(asked).toEqual([]);
});
