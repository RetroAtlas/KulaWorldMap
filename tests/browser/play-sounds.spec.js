import { test, expect } from "@playwright/test";
import { frozen, onward, stepUntil, trackErrors } from "./helpers.js";
import { arcadeDraft, flatView, opened, startPlay, table } from "./playhelpers.js";
import { banked, listening, momentOf, soundOn, started, unheard } from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

const FIRE = [17, 16, 17];
const PILL = FIRE;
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

/** Keep the page's audio context as it is made, from before the page loads. */
const keepingContext = (page) =>
  page.addInitScript(() => {
    const make = BaseAudioContext.prototype.createGain;
    BaseAudioContext.prototype.createGain = function () {
      window.__context ??= this;
      return make.call(this);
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

/** Play a level of your own, the clock held, rolling the ball to rest on a fire block two on. */
async function restedOnFire(page, motion = true) {
  await arcadeDraft(page, { blocks: [[FIRE, { kind: KIND.FIRE }]], motion });
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  if (motion) await stepUntil(page, { eased: true }, hz);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: FIRE, moving: false }, 2 * hz);
}

/** What sounds now on play's bus, as the page's sound reads it. */
const onPlay = (page) =>
  page.evaluate(async () => {
    const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    return voices().filter((v) => v.bus === "play");
  });

/** A voice of sound `number` on play's bus as it first sounds within `most` held frames, and a frame on. */
const firstTwo = (page, number, most) =>
  page.evaluate(
    async ([number, most]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ voices }, { draw }, { motionTable }] = await Promise.all(
        ["viewer/chrome/sound.js", "viewer/draw/render.js", "viewer/data.js"].map(at),
      );
      const mine = () => voices().find((v) => v.bus === "play" && v.number === number) ?? null;
      const step = () => {
        window.__step(1000 / motionTable().hz);
        draw();
      };
      for (let i = 0; i < most && !mine(); i++) step();
      const first = mine();
      step();
      return [first, mine()];
    },
    [number, most],
  );

/** Play a level of your own laid with `blocks` and `faces` beside the start, the clock held. */
async function playBeside(page, more) {
  await arcadeDraft(page, more);
  await startPlay(page);
  await frozen(page);
}

/** Play LEVEL 1, the clock held, rolling the ball onto its coin's block two blocks on: a take. */
async function rolledToCoin(page) {
  const { hz } = await table(page);
  await flatView(page);
  await startPlay(page);
  await frozen(page);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 17, 17], moving: false }, hz);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 16, 17], moving: false }, hz);
  await expect(page.locator("#playPoints")).toHaveText("250 points");
}

test("with Sound effects on, the coin the ball takes in play sounds its take on play's bus, through the audio graph", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await listening(page);
  await soundOn(page);
  const bank = banked(page);
  await opened(page, { motion: false });
  await bank;
  const before = await started(page);
  await rolledToCoin(page);
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  expect(await onPlay(page)).toContainEqual({
    bus: "play",
    number,
    sample,
    loop: false,
    reverb: false,
    left: gain,
    right: gain,
  });
  expect(await started(page)).toBeGreaterThan(before);
  expect(errors).toEqual([]);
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

test("leaving play hushes play's bus", async ({ page }) => {
  await soundOn(page);
  const bank = banked(page);
  await opened(page, { motion: false });
  await bank;
  await rolledToCoin(page);
  expect(await onPlay(page)).not.toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(await onPlay(page)).toEqual([]);
});

test("with Sound effects on, a fire block under the ball in play sounds the fire's loop on play's bus, looping", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await soundOn(page);
  const bank = banked(page);
  await restedOnFire(page);
  await bank;
  await onward(page, 1);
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
  expect(errors).toEqual([]);
});

test("a bank that does not land is asked for once while play's fire loop stands, and not again as play draws", async ({
  page,
}) => {
  const asked = [];
  page.on("request", (r) => r.url().endsWith("/sfx/HIRO.sfx") && asked.push(r.url()));
  await page.route("**/sfx/HIRO.sfx", (route) => route.abort());
  await soundOn(page);
  await restedOnFire(page);
  await expect(page.locator("#toastStack .toast")).toHaveText(/sounds could not be loaded/);
  for (let i = 0; i < 3; i++) await onward(page, 10);
  expect(asked).toHaveLength(1);
});

test("while play's frames stand the fire's loop fades out, and it sounds again as they run", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await restedOnFire(page, false);
  await bank;
  const { number } = await burnOf(page);
  expect((await onPlay(page)).map((v) => v.number)).not.toContain(number);
  await page.keyboard.press("ArrowUp");
  await onward(page, 2);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
});

test("a loop standing in play's table as Sound effects is turned on starts", async ({ page }) => {
  await restedOnFire(page);
  const { number } = await burnOf(page);
  expect(await onPlay(page)).toEqual([]);
  const bank = banked(page);
  await page.evaluate(() => document.getElementById("soundEffects").click());
  await bank;
  await onward(page, 1);
  expect((await onPlay(page)).map((v) => v.number)).toContain(number);
});

test("with Sound effects on, moving spikes beside the ball in play sound on play's bus louder on the side of the screen they stand on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[SPIKES, { kind: KIND.PLAIN }]],
    faces: [[SPIKES, 0, { type: TYPE.MOVING_SPIKES }]],
  });
  await bank;
  const { number } = await momentOf(page, TYPE.MOVING_SPIKES, "rise");
  const [rise] = await firstTwo(page, number, 300);
  expect(rise.right).toBeGreaterThan(rise.left);
  expect(errors).toEqual([]);
});

test("with Sound effects on, a platform's hum in play moves its sides on play's bus as the platform sets off", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[RAIL, { kind: KIND.PLATFORM, far: [20, 16, 17], length: 1, speed: 30 }]],
  });
  await bank;
  const { sound } = await table(page);
  const [hum, next] = await firstTwo(page, sound.kinds[KIND.PLATFORM].hum.number, 300);
  expect(hum.loop).toBe(true);
  expect([next.left, next.right]).not.toEqual([hum.left, hum.right]);
});

test("with Sound effects on, the lethargy pill the ball takes in play sounds its take on play's bus and into the hall, a convolver of its true-stereo response", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await convolving(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {
    blocks: [[PILL, { kind: KIND.PLAIN }]],
    faces: [[PILL, 0, { type: TYPE.LETHARGY_PILL }]],
  });
  await bank;
  const { hz } = await table(page);
  await stepUntil(page, { eased: true }, hz);
  await page.keyboard.press("ArrowUp");
  const { number } = await momentOf(page, TYPE.LETHARGY_PILL, "take");
  const [take] = await firstTwo(page, number, 2 * hz);
  expect(take).toMatchObject({ bus: "play", number, reverb: true });
  expect(await convolvers(page)).toEqual([{ normalize: false, channels: 4, atRate: true }]);
  expect(errors).toEqual([]);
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

test("with Sound effects on, play lays the hall at the page's idle once its sounds can start, before any voice rings in it", async ({
  page,
}) => {
  await convolving(page);
  await soundOn(page);
  const bank = banked(page);
  await playBeside(page, {});
  await bank;
  await onward(page, 1);
  await expect
    .poll(() => convolvers(page))
    .toEqual([{ normalize: false, channels: 4, atRate: true }]);
});

test("with Sound effects off, play sounds nothing and fetches no bank", async ({ page }) => {
  await listening(page);
  const asked = [];
  page.on("request", (r) => r.url().includes("/sfx/") && asked.push(r.url()));
  await opened(page, { motion: false });
  await rolledToCoin(page);
  expect(await onPlay(page)).toEqual([]);
  expect(await started(page)).toBe(0);
  expect(asked).toEqual([]);
});
