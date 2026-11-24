import { test, expect } from "@playwright/test";
import { drafted, settle, trackErrors } from "./helpers.js";
import {
  banked,
  firstSounds,
  listening,
  momentOf,
  panelOn,
  pickable,
  quiet,
  soundOn,
  started,
  unheard,
} from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { LATE } from "../../public/js/viewer/sounds.js";

// LEVEL 1, whose coins and key each stand alone on a plain block, and LESSON, whose switch, exit
// and lethargy pill do
const LEVEL = "/#HIRO/0/45,35/fit/33";
const LESSON = "/#HIRO/19/45,35/fit/33";
const BANK = "**/sfx/HIRO.sfx";

/** Turn Sound effects over in Settings, as a click on its row does. */
async function turnSound(page) {
  await page.keyboard.press("Shift+s");
  await page.locator("#settings").getByText("Sound effects").click();
  await page.keyboard.press("Escape");
}

test("a coin's Play sound plays the coin's take from the disc's bank, centred on the previews' bus", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await listening(page);
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  const press = page.locator("#detail .sound button");
  await expect(press).toHaveText(["Play sound"]);
  await press.click();
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  expect(await firstSounds(page)).toEqual([
    { bus: "previews", number, sample, loop: false, reverb: false, left: gain, right: gain },
  ]);
  expect(await started(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("with no Web Audio a thing's panel has no Play sound", async ({ page }) => {
  await unheard(page);
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  await expect(page.locator("#detail")).toContainText("Coin");
  await expect(page.locator("#detail .sound button")).toHaveCount(0);
});

test("a key's second button plays the sound of the last key", async ({ page }) => {
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.KEY);
  const buttons = page.locator("#detail .sound button");
  await expect(buttons).toHaveText(["Play sound: taking", "Play sound: last key"]);
  await buttons.nth(1).click();
  const { number, sample } = await momentOf(page, TYPE.KEY, "last");
  expect(await firstSounds(page)).toEqual([expect.objectContaining({ number, sample })]);
});

test("every button of a thing with more than one sound names the moment it plays", async ({
  page,
}) => {
  const said = {
    [TYPE.MOVING_SPIKES]: ["catching", "rising", "retracting"],
    [TYPE.CAPTIVATOR_QUICK]: ["catching", "swinging"],
    [TYPE.CAPTIVATOR_BOUNCING]: ["catching", "landing"],
    [TYPE.CAPTIVATOR_WANDERING]: ["catching", "dashing off"],
    [TYPE.SWITCH]: ["turning off", "turning on"],
  };
  const types = Object.keys(said).map(Number);
  await drafted(page, {
    blocks: types.map((_, i) => [[18 + i, 17, 17], { kind: KIND.PLAIN }]),
    faces: types.map((type, i) => [[18 + i, 17, 17], 0, { type }]),
  });
  for (const type of types) {
    await panelOn(page, type);
    await expect(page.locator("#detail .sound button")).toHaveText(
      said[type].map((moment) => `Play sound: ${moment}`),
    );
  }
});

test("a sound button's name says its thing to a screen reader, so a block's own and the thing's on it differ", async ({
  page,
}) => {
  const cell = [18, 17, 17];
  await drafted(page, {
    blocks: [[cell, { kind: KIND.FIRE }]],
    faces: [[cell, 0, { type: TYPE.COIN }]],
  });
  await page.keyboard.press("w");
  await expect(page.locator("#editBtn")).toHaveAttribute("aria-pressed", "false");
  await panelOn(page, TYPE.COIN);
  const [block, coin] = await page.locator("#detail .sound button").all();
  await expect(block).toHaveAccessibleName("Play sound, Fire block");
  await expect(coin).toHaveAccessibleName("Play sound, Coin (gold)");
});

test("a switch's sound buttons keep their names and their order as its press turns it", async ({
  page,
}) => {
  await page.goto(LESSON);
  await settle(page);
  await panelOn(page, TYPE.SWITCH);
  const buttons = page.locator("#detail .sound button");
  const said = ["Play sound: turning off", "Play sound: turning on"];
  await expect(buttons).toHaveText(said);
  const press = page.locator("#detail .press button");
  const before = await press.innerText();
  await press.click();
  await expect(press).not.toHaveText(before);
  await expect(buttons).toHaveText(said);
});

test("a press holds its button busy until its sound starts, a press meanwhile starting nothing more, and then marks it playing for the sound's length", async ({
  page,
}) => {
  await listening(page);
  let land;
  const landing = new Promise((done) => (land = done));
  await page.route(BANK, async (route) => {
    await landing;
    await route.continue();
  });
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  const press = page.locator("#detail .sound button");
  await press.click();
  await expect(press).toHaveAttribute("aria-busy", "true");
  await expect(press).toHaveClass(/\bbusy\b/);
  await press.click();
  land();
  await expect(press).toHaveClass(/\bplaying\b/);
  await expect(press).not.toHaveAttribute("aria-busy");
  expect(await started(page)).toBe(1);
  await expect(press).not.toHaveClass(/\bplaying\b/);
});

test("a bank that does not land is said once, and the next press fetches it again and plays", async ({
  page,
}) => {
  const asked = [];
  page.on("request", (r) => r.url().endsWith("/sfx/HIRO.sfx") && asked.push(r.url()));
  let lost = true;
  await page.route(BANK, (route) => (lost ? route.fulfill({ status: 404 }) : route.continue()));
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  const press = page.locator("#detail .sound button");
  await press.click();
  await expect(page.locator("#toastStack .toast")).toHaveText(/sounds could not be loaded/);
  await expect(press).not.toHaveAttribute("aria-busy");
  lost = false;
  await press.click();
  expect(await firstSounds(page)).toHaveLength(1);
  expect(asked).toHaveLength(2);
  await expect(page.locator("#toastStack .toast")).toHaveCount(1);
});

test("with Sound effects on, a pick of a thing plays the thing's sound once", async ({ page }) => {
  const errors = trackErrors(page);
  await listening(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LEVEL);
  await settle(page);
  await bank;
  const at = await pickable(page, TYPE.COIN);
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#detail")).toContainText(`cell ${at.cell.join(",")}`);
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  expect(await firstSounds(page)).toEqual([
    { bus: "previews", number, sample, loop: false, reverb: false, left: gain, right: gain },
  ]);
  expect(await started(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("Play sound pressed while a pick's sound of the same thing waits on its bank plays it as the bank lands, however late", async ({
  page,
}) => {
  await soundOn(page);
  let land;
  const landing = new Promise((done) => (land = done));
  await page.route(BANK, async (route) => {
    await landing;
    await route.continue();
  });
  await page.goto(LEVEL);
  await settle(page);
  const at = await pickable(page, TYPE.COIN);
  await page.mouse.click(at.x, at.y);
  await page.locator("#detail .sound button").click();
  await page.waitForTimeout(LATE + 100);
  land();
  const { number } = await momentOf(page, TYPE.COIN, "take");
  expect(await firstSounds(page)).toEqual([expect.objectContaining({ number })]);
});

test("with Sound effects off, a pick of a thing plays nothing and fetches no bank", async ({
  page,
}) => {
  await listening(page);
  const asked = [];
  page.on("request", (r) => r.url().includes("/sfx/") && asked.push(r.url()));
  await page.goto(LEVEL);
  await settle(page);
  const at = await pickable(page, TYPE.COIN);
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#detail")).toContainText(`cell ${at.cell.join(",")}`);
  expect(await firstSounds(page, 500)).toEqual([]);
  expect(await started(page)).toBe(0);
  expect(asked).toEqual([]);
});

test("while a level is edited a pick plays nothing, though Sound effects is on", async ({
  page,
}) => {
  await listening(page);
  await soundOn(page);
  const bank = banked(page);
  const cell = [18, 17, 17];
  await drafted(page, {
    blocks: [[cell, { kind: KIND.PLAIN }]],
    faces: [[cell, 0, { type: TYPE.COIN }]],
  });
  await bank;
  const at = await pickable(page, TYPE.COIN);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await expect(page.locator("#detail")).toContainText(`cell ${cell.join(",")}`);
  expect(await firstSounds(page, 500)).toEqual([]);
  expect(await started(page)).toBe(0);
});

test("turning Sound effects off hushes the sound that is playing", async ({ page }) => {
  await soundOn(page);
  await page.goto(LESSON);
  await settle(page);
  await panelOn(page, TYPE.LETHARGY_PILL);
  await page.locator("#detail .sound button").click();
  expect(await firstSounds(page)).toHaveLength(1);
  await turnSound(page);
  await expect(page.locator("#soundEffects")).not.toBeChecked();
  expect(await firstSounds(page, 0)).toEqual([]);
});

test("turning Sound effects off takes the playing mark off the button whose sound it cuts", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.LETHARGY_PILL);
  const press = page.locator("#detail .sound button");
  await press.click();
  await expect(press).toHaveClass(/\bplaying\b/);
  await turnSound(page);
  // well inside the take's own seconds, after which the mark would go with nothing cutting it
  await expect(press).not.toHaveClass(/\bplaying\b/, { timeout: 1000 });
});

test("with Sound effects on, a switch's press sounds the throw it makes from the state it stands in", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.SWITCH);
  const press = page.locator("#detail .press button");
  await press.click();
  const on = await momentOf(page, TYPE.SWITCH, "on");
  expect(await firstSounds(page)).toEqual([expect.objectContaining({ number: on.number })]);
  await quiet(page);
  await press.click();
  const off = await momentOf(page, TYPE.SWITCH, "off");
  expect(await firstSounds(page)).toEqual([expect.objectContaining({ number: off.number })]);
});

test("with Sound effects on, an exit's press sounds the last key as it opens the exits, and nothing as it shuts them", async ({
  page,
}) => {
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.EXIT);
  const press = page.locator("#detail .press button");
  await press.click();
  const last = await momentOf(page, TYPE.KEY, "last");
  expect(await firstSounds(page)).toEqual([expect.objectContaining({ number: last.number })]);
  await quiet(page);
  await press.click();
  await expect(press).toHaveText(/Shut · press to open/);
  expect(await firstSounds(page, 500)).toEqual([]);
});

test("the focus stays on a sound button as the panel is built again", async ({ page }) => {
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.KEY);
  const last = page.locator("#detail .sound button", { hasText: "last key" });
  await last.focus();
  await page.evaluate(async () => {
    const { refreshDetail } = await import(
      new URL("js/viewer/chrome/detail.js", location.href).href
    );
    refreshDetail();
  });
  await expect(last).toBeFocused();
});
