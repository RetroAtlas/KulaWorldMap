import { test, expect } from "@playwright/test";
import { frozen, stepUntil, trackErrors } from "./helpers.js";
import { flatView, opened, startPlay, table } from "./playhelpers.js";
import { banked, listening, momentOf, soundOn, started } from "./soundhelpers.js";
import { TYPE } from "../../public/js/format/lattice.js";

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
