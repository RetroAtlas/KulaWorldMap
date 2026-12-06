import { test, expect } from "@playwright/test";
import { drafted, settle, trackErrors } from "./helpers.js";
import {
  banked,
  contextsMade,
  firstSounds,
  hearing,
  hushing,
  keepingToasts,
  keepingContext,
  listening,
  makingContexts,
  momentOf,
  panelOn,
  pickable,
  quiet,
  soundOff,
  soundOn,
  started,
  toastsSaid,
  unheard,
  voicesOf,
} from "./soundhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { LATE } from "../../public/js/viewer/sounds.js";
import { WAKE } from "../../public/js/viewer/ui/audio.js";

// LEVEL 1, whose coins and key each stand alone on a plain block, and LESSON, whose switch, exit
// and lethargy pill do
const LEVEL = "/#HIRO/0/45,35/fit/33";
const LESSON = "/#HIRO/19/45,35/fit/33";
const BANK = "**/sfx/HIRO.sfx";
const SILENT = "This browser cannot play the game's sounds.";

/** Turn Sound effects over in Settings, as a click on its row does. */
async function turnSound(page) {
  await page.keyboard.press("Shift+s");
  await page.locator("#settings").getByText("Sound effects").click();
  await page.keyboard.press("Escape");
}

/** Expect the page to stand as one that cannot sound, Sound effects greyed as a visit finds it. */
async function silenced(page) {
  await expect(page.locator("#soundBtn")).toBeHidden();
  await expect(page.locator("#detail .sound button")).toHaveCount(0);
  const box = page.locator("#soundEffects");
  await expect(box).toBeDisabled();
  await expect(box).toBeChecked();
  await expect(box).toHaveAccessibleDescription(SILENT);
}

/** Have the browser run no audio context once `window.__held` is set, from before the page loads:
    it refuses each resume, as a phone does through a call, or leaves each unsettled where `__held`
    is "unsettled", as a browser slow to answer a press does. */
const holding = (page) =>
  page.addInitScript(() => {
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function () {
      if (!window.__held) return resume.call(this);
      if (window.__held === "unsettled") return new Promise(() => {});
      return Promise.reject(new DOMException("held", "InvalidStateError"));
    };
  });

/** A coin of LEVEL 1 picked once on a context that runs, its sound over, and the context then
    suspended and held as `held` says: the coin's point. */
async function pickedThenHeld(page, held) {
  await keepingContext(page);
  await holding(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LEVEL);
  await settle(page);
  await bank;
  const at = await pickable(page, TYPE.COIN);
  const first = firstSounds(page);
  await page.mouse.click(at.x, at.y);
  expect(await first).toHaveLength(1);
  await quiet(page);
  await page.evaluate(async (held) => {
    window.__held = held;
    const context = window.__context;
    const turned = new Promise((done) => context.addEventListener("statechange", done));
    await context.suspend();
    await turned;
  }, held);
  return at;
}

/** Have the browser refuse the page an audio context as it asks for one, from before it loads. */
const refusing = (page) =>
  page.addInitScript(() => {
    window.AudioContext = function () {
      throw new DOMException("refused", "NotSupportedError");
    };
  });

/** Press Play sound on LEVEL 1's coin, Sound effects off, with its bank held back until `land`: the
    button and `land`. */
async function pressedWaiting(page) {
  await soundOff(page);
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
  return { press, land };
}

/** Press Play sound on LEVEL 1's coin, Sound effects off, with its bank lost until `found`: the
    button, the fetches and `found`. */
async function pressedLost(page) {
  await soundOff(page);
  const asked = [];
  page.on("request", (r) => r.url().endsWith("/sfx/HIRO.sfx") && asked.push(r.url()));
  let lost = true;
  await page.route(BANK, (route) => (lost ? route.fulfill({ status: 404 }) : route.continue()));
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  const press = page.locator("#detail .sound button");
  await press.click();
  await expect(press).not.toHaveAttribute("aria-busy");
  return { press, asked, found: () => (lost = false) };
}

/** Pick LEVEL 1's coin with Sound effects off: the fetches of a bank asked since the page
    loaded. */
async function pickedSilent(page) {
  await soundOff(page);
  const asked = [];
  page.on("request", (r) => r.url().includes("/sfx/") && asked.push(r.url()));
  await page.goto(LEVEL);
  await settle(page);
  const at = await pickable(page, TYPE.COIN);
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#detail")).toContainText(`cell ${at.cell.join(",")}`);
  return asked;
}

/** Open LESSON's exit's panel with Sound effects on and its bank landed: the exits' button. */
async function exitPanel(page) {
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.EXIT);
  return page.locator("#detail .press button");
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
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  const heard = firstSounds(page);
  await press.click();
  expect(await heard).toEqual([
    { bus: "previews", number, sample, loop: false, reverb: false, left: gain, right: gain },
  ]);
  expect(await started(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("with no Web Audio a thing's panel has no Play sound, the map has no speaker, and Sound effects stands greyed in Settings, its line saying why", async ({
  page,
}) => {
  await unheard(page);
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  await expect(page.locator("#detail")).toContainText("Coin");
  await silenced(page);
});

test("a context the browser refuses at the press that first asks for one, on Play sound, takes the speaker and the panel's Play sound away and greys Sound effects in Settings as it stood", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await refusing(page);
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.COIN);
  await expect(page.locator("#soundBtn")).toBeVisible();
  const press = page.locator("#detail .sound button");
  await expect(press).toHaveCount(1);
  await press.click();
  await silenced(page);
  expect(errors).toEqual([]);
});

test("a key's second button plays the sound of the last key", async ({ page }) => {
  await page.goto(LEVEL);
  await settle(page);
  await panelOn(page, TYPE.KEY);
  const buttons = page.locator("#detail .sound button");
  await expect(buttons).toHaveText(["Play sound: taking", "Play sound: last key"]);
  const { number, sample } = await momentOf(page, TYPE.KEY, "last");
  const heard = firstSounds(page);
  await buttons.nth(1).click();
  expect(await heard).toEqual([expect.objectContaining({ number, sample })]);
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

test("a sound button's name says its thing to a screen reader, so a block's own name and the name of the thing on it differ", async ({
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

test("a press holds its button busy until its sound starts, and then marks it playing until the sound ends", async ({
  page,
}) => {
  const { press, land } = await pressedWaiting(page);
  await expect(press).toHaveClass(/\bbusy\b/);
  land();
  await expect(press).toHaveClass(/\bplaying\b/);
  await expect(press).not.toHaveAttribute("aria-busy");
  await expect(press).not.toHaveClass(/\bplaying\b/);
});

test("a press while its button is busy starts nothing more", async ({ page }) => {
  await listening(page);
  const { press, land } = await pressedWaiting(page);
  await press.click();
  land();
  await expect(press).toHaveClass(/\bplaying\b/);
  expect(await started(page)).toBe(1);
});

test("a bank that does not land is said once, in a toast", async ({ page }) => {
  await keepingToasts(page);
  await pressedLost(page);
  expect(await toastsSaid(page)).toEqual([expect.stringMatching(/sounds could not be loaded/)]);
});

test("the press after a bank that did not land fetches it again and plays", async ({ page }) => {
  const { press, asked, found } = await pressedLost(page);
  found();
  const heard = firstSounds(page);
  await press.click();
  expect(await heard).toHaveLength(1);
  expect(asked).toHaveLength(2);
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
  const { number, sample, gain } = await momentOf(page, TYPE.COIN, "take");
  const heard = firstSounds(page);
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#detail")).toContainText(`cell ${at.cell.join(",")}`);
  expect(await heard).toEqual([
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
  const { number } = await momentOf(page, TYPE.COIN, "take");
  const heard = firstSounds(page);
  land();
  expect(await heard).toEqual([expect.objectContaining({ number })]);
});

test("a pick's sound started on a context that does not run is dropped as its allowance passes with the context still not running", async ({
  page,
}) => {
  const at = await pickedThenHeld(page, "refused");
  const heard = firstSounds(page);
  await page.mouse.click(at.x, at.y);
  expect(await heard).toHaveLength(1);
  await quiet(page);
  expect(await page.evaluate(() => window.__context.state)).toBe("suspended");
});

test("a pick's sound started on a context a press is waking waits on past its allowance, and is dropped as the press's wait ends with the context still not running", async ({
  page,
}) => {
  await page.clock.install();
  const at = await pickedThenHeld(page, "unsettled");
  const heard = firstSounds(page);
  await page.mouse.click(at.x, at.y);
  expect(await heard).toHaveLength(1);
  await page.clock.fastForward(LATE + 50);
  expect(await firstSounds(page, 0)).toHaveLength(1);
  await page.clock.fastForward(WAKE);
  await quiet(page);
  expect(await page.evaluate(() => window.__context.state)).toBe("suspended");
});

test("with Sound effects on, a drag that pans the map as a visit's first press makes no audio context", async ({
  page,
}) => {
  await makingContexts(page);
  await soundOn(page);
  await page.goto(LEVEL);
  await settle(page);
  const fit = page.locator("#fitBtn");
  await expect(fit).toHaveClass(/\bfitted\b/);
  const box = await page.locator("#cv").boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(x + 40, y + 30, { steps: 4 });
  await page.mouse.up({ button: "right" });
  await expect(fit).not.toHaveClass(/\bfitted\b/);
  expect(await contextsMade(page)).toEqual([]);
});

test("with Sound effects off, a pick of a thing plays nothing", async ({ page }) => {
  await listening(page);
  await pickedSilent(page);
  expect(await firstSounds(page, 500)).toEqual([]);
  expect(await started(page)).toBe(0);
});

test("with Sound effects off, a pick of a thing fetches no bank", async ({ page }) => {
  const asked = await pickedSilent(page);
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
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.LETHARGY_PILL);
  await page.locator("#detail .sound button").click();
  const [playing, hushed] = await hushing(page);
  expect(playing).toHaveLength(1);
  await expect(page.locator("#soundEffects")).not.toBeChecked();
  expect(hushed).toEqual([]);
  expect((await voicesOf(page, playing[0].sample)).map((v) => v.stopped)).toEqual([true]);
});

test("a second press of Play sound cuts the sound the first press is still playing", async ({
  page,
}) => {
  await hearing(page);
  await soundOn(page);
  const bank = banked(page);
  await page.goto(LESSON);
  await settle(page);
  await bank;
  await panelOn(page, TYPE.LETHARGY_PILL);
  const press = page.locator("#detail .sound button");
  const { sample } = await momentOf(page, TYPE.LETHARGY_PILL, "take");
  await press.click();
  await expect(press).toHaveClass(/\bplaying\b/);
  await press.click();
  await expect
    .poll(async () => (await voicesOf(page, sample)).map((v) => v.stopped))
    .toEqual([true, false]);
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

test("the speaker under the menu button turns Sound effects on and off, kept as its switch keeps it", async ({
  page,
}) => {
  await page.goto(LEVEL);
  await settle(page);
  const speaker = page.getByRole("button", { name: "Sound effects", exact: true });
  const box = page.locator("#soundEffects");
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem("kula.display")));
  await expect(box).toBeChecked();
  await expect(speaker).toHaveAttribute("aria-pressed", "true");
  await speaker.click();
  await expect(box).not.toBeChecked();
  await expect(speaker).toHaveAttribute("aria-pressed", "false");
  expect(await kept()).toEqual({ sound: false });
  await expect(page.locator("#settings label:has(#soundEffects) .def")).toHaveText("on by default");
  await speaker.click();
  await expect(box).toBeChecked();
  await expect(speaker).toHaveAttribute("aria-pressed", "true");
  expect(await kept()).toEqual({});
});

test("the speaker is struck through while Sound effects is off, kept from a visit before or turned in Settings", async ({
  page,
}) => {
  await soundOff(page);
  await page.goto(LEVEL);
  await settle(page);
  const speaker = page.locator("#soundBtn");
  const shows = async (on) => {
    await expect(speaker).toHaveAttribute("aria-pressed", String(on));
    await expect(speaker.locator(".struck")).toBeVisible({ visible: !on });
    await expect(speaker.locator(".waves")).toBeVisible({ visible: on });
  };
  await shows(false);
  await turnSound(page);
  await shows(true);
  await turnSound(page);
  await shows(false);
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
  const on = await momentOf(page, TYPE.SWITCH, "on");
  const heardOn = firstSounds(page);
  await press.click();
  expect(await heardOn).toEqual([expect.objectContaining({ number: on.number })]);
  await quiet(page);
  const off = await momentOf(page, TYPE.SWITCH, "off");
  const heardOff = firstSounds(page);
  await press.click();
  expect(await heardOff).toEqual([expect.objectContaining({ number: off.number })]);
});

test("with Sound effects on, an exit's press sounds the last key as it opens the exits", async ({
  page,
}) => {
  const press = await exitPanel(page);
  const last = await momentOf(page, TYPE.KEY, "last");
  const heard = firstSounds(page);
  await press.click();
  expect(await heard).toEqual([expect.objectContaining({ number: last.number })]);
});

test("with Sound effects on, an exit's press sounds nothing as it shuts the exits", async ({
  page,
}) => {
  const press = await exitPanel(page);
  await press.click();
  await expect(press).toHaveText(/Open · press to shut/);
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
