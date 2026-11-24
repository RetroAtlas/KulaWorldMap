import { test, expect } from "@playwright/test";
import { frozen, onward, stepUntil, trackErrors } from "./helpers.js";
import { arcadeDraft, flatView, opened, startPlay, table } from "./playhelpers.js";
import { banked, listening, momentOf, soundOn, started } from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

const FIRE = [17, 16, 17];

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
    left: gain,
    right: gain,
  });
  expect(await started(page)).toBeGreaterThan(before);
  expect(errors).toEqual([]);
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
    left: gain,
    right: gain,
  });
  expect(errors).toEqual([]);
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
