import { test, expect } from "@playwright/test";
import { frozen, onward, settle, stepUntil } from "./helpers.js";
import { LEVEL, flatView, opened, startPlay, table } from "./playhelpers.js";
import {
  banked,
  firstSounds,
  hearing,
  keepingContext,
  listening,
  momentOf,
  soundOn,
  started,
  voicesOf,
} from "./soundhelpers.js";
import { TYPE } from "../../public/js/format/lattice.js";

/** Have the page's audio context say it is suspended, leave its resume unsettled and tell of no
    change of state, as one a press has asked to run stands until it runs, from before the page
    loads: Chromium tells of a context's running a moment after it makes one, which would end the
    wait the page keeps for a waking context. */
const yetToRun = (page) =>
  page.addInitScript(() => {
    Object.defineProperty(BaseAudioContext.prototype, "state", { get: () => "suspended" });
    AudioContext.prototype.resume = () => new Promise(() => {});
    const hear = AudioContext.prototype.addEventListener;
    AudioContext.prototype.addEventListener = function (type, ...rest) {
      if (type !== "statechange") hear.call(this, type, ...rest);
    };
  });

/** The game frames by which play's table has freed a voice of one-shot `sample` called now, as
    the page's model reads them. */
const freedIn = (page, sample) =>
  page.evaluate(async (sample) => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ motionTable, soundTable }, { secondsOf }] = await Promise.all(
      ["viewer/data.js", "viewer/sounds.js"].map(at),
    );
    return Math.ceil(secondsOf(sample) * motionTable().hz) + soundTable().passes.ended + 1;
  }, sample);

/** Press p as a visit's first press on a context yet to run, the clock held and the bank landed:
    what first sounds, and the sound table. */
async function begunWaking(page) {
  await yetToRun(page);
  await keepingContext(page);
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LEVEL);
  await settle(page);
  await bank;
  const { sound } = await table(page);
  // held before the press, which loads play's modules while the page's clock times the waking
  await frozen(page);
  const look = firstSounds(page);
  await page.keyboard.press("p");
  return { first: await look, sound };
}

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
  const { first, sound } = await begunWaking(page);
  const onBus = first.filter((v) => v.bus === "play").map((v) => v.number);
  expect(onBus).toContain(sound.moments.start.number);
});

test("the level's start begun on a context yet to run is left to end by its own source as the game frees its voice, the context's clock having run", async ({
  page,
}) => {
  const { first, sound } = await begunWaking(page);
  const { sample } = first.find((v) => v.number === sound.moments.start.number);
  await page.waitForFunction(() => window.__context.currentTime > 0);
  await onward(page, await freedIn(page, sample));
  expect((await voicesOf(page, sample)).map((v) => v.stopped)).toEqual([false]);
});

test("a coin's take begun in play on a context a press has yet to wake is stopped where the clock stands, with no fade, as the game frees its voice with the context still not running", async ({
  page,
}) => {
  await keepingContext(page);
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await opened(page);
  await bank;
  const { hz } = await table(page);
  await flatView(page);
  await startPlay(page);
  await frozen(page);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 17, 17], moving: false }, hz);
  await page.evaluate(async () => {
    AudioContext.prototype.resume = () => new Promise(() => {});
    const context = window.__context;
    const turned = new Promise((done) => context.addEventListener("statechange", done));
    await context.suspend();
    await turned;
  });
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: [17, 16, 17], moving: false }, hz);
  const { sample } = await momentOf(page, TYPE.COIN, "take");
  await onward(page, await freedIn(page, sample));
  const take = (await voicesOf(page, sample)).at(-1);
  expect(take).toMatchObject({ stopped: true, sides: [0, 0], eases: [0, 0] });
});
