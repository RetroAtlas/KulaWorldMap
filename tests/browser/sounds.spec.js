import { test, expect } from "@playwright/test";
import { settle, trackErrors } from "./helpers.js";
import { heard, listening, momentOf, panelOn, started } from "./soundhelpers.js";
import { TYPE } from "../../public/js/format/lattice.js";

// LEVEL 1, whose coins and key each stand alone on a plain block
const LEVEL = "/#HIRO/0/45,35/fit/33";
const BANK = "**/sfx/HIRO.sfx";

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
  expect(await heard(page)).toEqual([
    { bus: "previews", number, sample, loop: false, left: gain, right: gain },
  ]);
  expect(await started(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("a key's second button plays the sound of the last key", async ({ page }) => {
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.KEY);
  const buttons = page.locator("#detail .sound button");
  await expect(buttons).toHaveText(["Play sound", "Play sound: last key"]);
  await buttons.nth(1).click();
  const { number, sample } = await momentOf(page, TYPE.KEY, "last");
  expect(await heard(page)).toEqual([expect.objectContaining({ number, sample })]);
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
  expect(await heard(page)).toHaveLength(1);
  expect(asked).toHaveLength(2);
  await expect(page.locator("#toastStack .toast")).toHaveCount(1);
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
