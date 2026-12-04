import { test, expect } from "@playwright/test";
import { frozen, onward, settle, stepUntil } from "./helpers.js";
import { LEVEL, flatView, opened, startPlay, table } from "./playhelpers.js";
import {
  banked,
  firstSounds,
  keepingContext,
  listening,
  soundOn,
  started,
} from "./soundhelpers.js";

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
