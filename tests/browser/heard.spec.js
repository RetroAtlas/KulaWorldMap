import { test, expect } from "@playwright/test";
import { frozen, settle, stepUntil } from "./helpers.js";
import { LEVEL, arcadeDraft, startPlay, table } from "./playhelpers.js";
import { banked, firstTwo, hearing, momentOf, panelOn, soundOn } from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

const BANK = "**/sfx/HIRO.sfx";
// the block ahead of the start, and the one to its right
const AHEAD = [17, 16, 17];
const BESIDE = [18, 16, 17];
// how many of the analysers' newest samples stand empty where the output is silent, a stretch no
// loop of the bank falls silent for
const QUIET = 8192;

/** Whether the page's output comes to be heard within `ms`, or with `on` off comes to silence.
    Heard is over the analysers' whole span, so that a late look still finds a short sound. */
const comes = (page, on, ms) =>
  page.evaluate(
    async ([on, ms, quiet]) => {
      const deadline = Date.now() + ms;
      while (window.__heard(on ? undefined : quiet).some(Boolean) !== on) {
        if (Date.now() > deadline) return false;
        await new Promise(requestAnimationFrame);
      }
      return true;
    },
    [on, ms, QUIET],
  );

const audible = (page, ms = 3000) => comes(page, true, ms);

const silent = (page, ms = 3000) => comes(page, false, ms);

/** The most each side reaches at the page's output over one sound, left then right, or over `ms`:
    single looks at the two sides' analysers can fall a block of samples apart. */
const loudest = (page, ms = 3000) =>
  page.evaluate(
    async ([ms, quiet]) => {
      const deadline = Date.now() + ms;
      const most = [0, 0];
      for (let begun = false; Date.now() < deadline;) {
        const now = window.__heard();
        now.forEach((peak, side) => (most[side] = Math.max(most[side], peak)));
        if (begun && !window.__heard(quiet).some(Boolean)) break;
        begun ||= now.some(Boolean);
        await new Promise(requestAnimationFrame);
      }
      return most;
    },
    [ms, QUIET],
  );

/** Play a level of your own laid with `more`, the clock held, its bank landing once play draws. */
async function playUnheard(page, more) {
  await hearing(page);
  await soundOn(page);
  let land;
  const held = new Promise((done) => (land = done));
  await page.route(BANK, async (route) => {
    await held;
    await route.continue();
  });
  await arcadeDraft(page, more);
  await startPlay(page);
  await frozen(page);
  const bank = banked(page);
  land();
  await bank;
}

/** Roll the ball onto the block ahead of the start. */
async function rolledAhead(page) {
  const { hz } = await table(page);
  await stepUntil(page, { eased: true }, hz);
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { block: AHEAD, moving: false }, 2 * hz);
}

test("a coin's Play sound is heard at the page's output", async ({ page }) => {
  await hearing(page);
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  const heard = audible(page);
  await page.locator("#detail .sound button").click();
  expect(await heard).toBe(true);
});

test("the coin the ball takes in play is heard at the page's output, silent until the take", async ({
  page,
}) => {
  await playUnheard(page, {
    blocks: [[AHEAD, { kind: KIND.PLAIN }]],
    faces: [[AHEAD, 0, { type: TYPE.COIN }]],
  });
  expect(await silent(page, 0)).toBe(true);
  await rolledAhead(page);
  expect(await audible(page)).toBe(true);
});

test("moving spikes to the right of the ball in play are heard louder on the right of the page's output", async ({
  page,
}) => {
  await playUnheard(page, {
    blocks: [[BESIDE, { kind: KIND.PLAIN }]],
    faces: [[BESIDE, 0, { type: TYPE.MOVING_SPIKES }]],
  });
  const { number } = await momentOf(page, TYPE.MOVING_SPIKES, "rise");
  // begun before the step to the sound, which can pass out of the analysers' span in a stall; the
  // frames then wait on it, since a later sound would be measured with this one
  const heard = loudest(page);
  await firstTwo(page, number, 300);
  const [left, right] = await heard;
  expect(left).toBeGreaterThan(0);
  expect(right).toBeGreaterThan(left);
});

test("leaving play brings the page's output to silence, the fire's loop heard until then", async ({
  page,
}) => {
  await playUnheard(page, { blocks: [[AHEAD, { kind: KIND.FIRE }]] });
  await rolledAhead(page);
  expect(await audible(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(await silent(page)).toBe(true);
});

test("turning Sound effects off in play brings the page's output to silence, the fire's loop heard until then", async ({
  page,
}) => {
  await playUnheard(page, { blocks: [[AHEAD, { kind: KIND.FIRE }]] });
  await rolledAhead(page);
  expect(await audible(page)).toBe(true);
  await page.evaluate(() => document.getElementById("soundEffects").click());
  await expect(page.locator("#soundEffects")).not.toBeChecked();
  expect(await silent(page)).toBe(true);
});
