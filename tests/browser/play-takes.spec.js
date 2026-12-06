import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { drafted, frame, frozen, stepUntil, textured, trackErrors } from "./helpers.js";
import {
  about,
  betweenFrames,
  DONE,
  flatView,
  jumped,
  line,
  opened,
  pixelAt,
  probe,
  say,
  startPlay,
  status,
  table,
  TAKEN,
  toggled,
  top,
} from "./playhelpers.js";
import { openingOf } from "../../public/js/play/rules.js";
import { clockFilled } from "../../public/js/viewer/release.js";

const read = (path) =>
  JSON.parse(readFileSync(new URL(`../../public/${path}`, import.meta.url), "utf8"));
const eu = read("releases/eu.json");
const mapData = read("map_data.json");

// LEVEL 6, which carries the game's first hourglass, under the PAL disc
const LEVEL_6 = "/#HIRO/5/45,35/fit/33/d-eu";
const SIX = mapData.levels.find((l) => l.pack === "/HIRO/HIRO.PAK" && l.index === 5);

/** The red, green and blue the frame paints at a point of a block's top, with everything on
    that face taken off the record first. */
const bareTop = (page, [x, y, z]) =>
  page.evaluate(
    async ([x, y, z]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ state, screen }, { draw }, { cellKey }] = await Promise.all(
        ["viewer/state.js", "viewer/draw/render.js", "format/lattice.js"].map(at),
      );
      const r = state.idx.records.get(cellKey(Math.floor(x), Math.floor(y), z))[0];
      const on = r.on;
      r.on = on.filter((o) => o.face !== 0);
      draw();
      r.on = on;
      const [px, py] = screen(x, y, z);
      const k = state.view.dpr;
      const g = document.getElementById("cv").getContext("2d");
      return [...g.getImageData(Math.round(px * k), Math.round(py * k), 1, 1).data.slice(0, 3)];
    },
    [x, y, z],
  );

/** The canvas point the pick stands a thing of `type` on cell `c` at. */
const discOf = (page, c, type) =>
  page.evaluate(
    async ([c, type]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ state }, { thingDisc }, { cellKey }] = await Promise.all(
        ["viewer/state.js", "viewer/draw/things.js", "format/lattice.js"].map(at),
      );
      const m = state.idx.markers.get(cellKey(...c)).find((m) => m.type === type);
      return thingDisc(m, { x: c[0], y: c[1], z: c[2] }, state.lvl).slice(0, 2);
    },
    [c, type],
  );

/** Whether the frame draws the thing of `type` on `c`: its pixels paint otherwise with the
    objects hidden. A burst's sheet that lands under the reads changes the frame by more than the
    switch, so they are taken again until the frame stands the same before them and after. */
async function drawsThing(page, c, type) {
  const point = await discOf(page, c, type);
  const objects = page.locator("#showObjects");
  let differs;
  await expect
    .poll(async () => {
      const shown = await about(page, point);
      await page.keyboard.press("o");
      await expect(objects).not.toBeChecked();
      const hidden = await about(page, point);
      await page.keyboard.press("o");
      await expect(objects).toBeChecked();
      differs = JSON.stringify(shown) !== JSON.stringify(hidden);
      return JSON.stringify(await about(page, point)) === JSON.stringify(shown);
    })
    .toBe(true);
  return differs;
}

/** Tap Up and step the frozen level to the ball's rest on `block`, a second of frames the bound;
    a tap stands until a frame reads the pad, so the first waits through the level's opening: the
    frames stepped. */
const rolledTo = async (page, block, hz) => {
  await page.keyboard.press("ArrowUp");
  const run = await stepUntil(page, { block, moving: false }, hz);
  expect(run.at(-1).station).toMatchObject({ block, moving: false });
  return run.length;
};

/** Tap `key` and step the frozen level to the quarter turn's rest, the line saying the ball faces
    `heading`, a second of frames the bound: the frames stepped. */
const turnedTo = async (page, key, heading, hz) => {
  await page.keyboard.press(key);
  const turn = await stepUntil(page, { line: `facing \\${heading}`, moving: false }, hz);
  expect(turn.at(-1).station).toMatchObject({ heading, moving: false });
  await expect(line(page)).toContainText(`facing ${heading}`);
  return turn.length;
};

test("the ball takes the coin it rolls onto, which is gone from the frame, rolling onto the exit with the last key taken ends the level, and with Play on through the levels on Space goes on to LEVEL 2 with the total carried", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await flatView(page);
  await toggled(page, "playOn", "off by default");
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  const coin = [17, 16, 17];
  const keys = page.locator("#playKeys");
  const points = page.locator("#playPoints");
  const total = page.locator("#playTotal");
  await expect(keys).toHaveText("Keys 1");
  await expect(points).toHaveText("0 points");
  await expect(total).toHaveText("Total 0");
  expect(await drawsThing(page, coin, 37)).toBe(true);
  await rolledTo(page, [17, 17, 17], hz);
  await rolledTo(page, coin, hz);
  await expect(points).toHaveText("250 points");
  await expect(keys).toHaveText("Keys 1");
  await rolledTo(page, [17, 15, 17], hz);
  expect(await drawsThing(page, coin, 37)).toBe(false);
  // the tip lists the coin as the level as installed holds it, and says it is taken
  const over = await top(page, coin);
  await page.mouse.move(over.x, over.y);
  await expect(page.locator("#tip")).toContainText(TAKEN);
  await page.mouse.move(2, 2);
  await turnedTo(page, "ArrowRight", "+x", hz);
  for (const x of [18, 19, 20]) await rolledTo(page, [x, 15, 17], hz);
  await expect(keys).toHaveText("Keys 0");
  await expect(points).toHaveText("1250 points");
  await turnedTo(page, "ArrowLeft", "-y", hz);
  for (const y of [14, 13, 12]) await rolledTo(page, [20, y, 17], hz);
  await expect(points).toHaveText("1500 points");
  await turnedTo(page, "ArrowLeft", "-x", hz);
  for (const x of [19, 18]) await rolledTo(page, [x, 12, 17], hz);
  // the roll onto the open exit runs on through the exit's wait to the ending
  await page.keyboard.press("ArrowUp");
  await stepUntil(page, { status: "^Out by the exit" }, hz);
  await expect(status(page)).toHaveText(DONE);
  await expect(say(page)).toHaveText(DONE);
  await expect(total).toHaveText("Total 1500");
  const done = await probe(page);
  expect(done.playing).toBe(true);
  expect(done.frame).toBeNull();
  expect(done.fitted).toBe(true);
  // Space goes on to the level the game loads next, with play on and the run's total carried
  await page.evaluate(() => window.__thaw());
  await page.keyboard.press(" ");
  await expect(page.locator("#chip b")).toHaveText("LEVEL 2");
  await expect(status(page)).toHaveText("");
  await expect(keys).toHaveText("Keys 1");
  await expect(points).toHaveText("0 points");
  await expect(total).toHaveText("Total 1500");
  const on = await probe(page);
  expect(on.playing).toBe(true);
  expect(on.station).toEqual({ block: [17, 18, 17], face: 0, heading: "-y", moving: false });
  expect(errors).toEqual([]);
});

test("the shadow the game paints into a coin's face goes with the coin as the ball takes it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  // the shadow is the face's texture, so the textures are put back on
  await page.keyboard.press("t");
  await expect(page.locator("#showSkins")).toBeChecked();
  await textured(page);
  const { hz } = await table(page);
  await startPlay(page);
  await frozen(page);
  const coin = [17, 16, 17];
  // clear of the face's middle, where the dust lies
  const face = [coin[0] + 0.3, coin[1] + 0.5, coin[2]];
  expect(await pixelAt(page, face)).not.toEqual(await bareTop(page, face));
  for (const block of [[17, 17, 17], coin, [17, 15, 17]]) await rolledTo(page, block, hz);
  await expect(page.locator("#playPoints")).toHaveText("250 points");
  // the take's burst joins the frame as its sheet lands, which can be between the two reads
  await expect
    .poll(
      async () =>
        JSON.stringify(await pixelAt(page, face)) === JSON.stringify(await bareTop(page, face)),
    )
    .toBe(true);
  expect(errors).toEqual([]);
});

/** The fills one frame makes for a hidden exit's polygons, which the game draws added at a
    quarter. */
const hiddenExitFills = (page) =>
  page.evaluate(async () => {
    const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
    const g = document.getElementById("cv").getContext("2d");
    const fill = g.fill;
    let n = 0;
    g.fill = function (...a) {
      if (this.globalCompositeOperation === "lighter" && String(this.fillStyle).endsWith(", 0.25)"))
        n += 1;
      return fill.apply(this, a);
    };
    draw();
    g.fill = fill;
    return n;
  });

test("the hidden exit is unseen while a key remains and appears as the last key opens the exits, while the map shows it from the first", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // the one key on the block ahead of the start, the hidden exit on the block beyond it
  await drafted(page, {
    blocks: [
      [[17, 16, 17], { kind: 0 }],
      [[17, 15, 17], { kind: 0 }],
    ],
    faces: [
      [[17, 16, 17], 0, { type: 31 }],
      [[17, 15, 17], 0, { type: 26 }],
    ],
    motion: false,
    textures: true,
  });
  expect(await hiddenExitFills(page)).toBeGreaterThan(0);
  await startPlay(page);
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  expect(await hiddenExitFills(page)).toBe(0);
  await betweenFrames(page, () => page.keyboard.press("ArrowUp"));
  await expect.poll(async () => (await probe(page)).station.block).toEqual([17, 16, 17]);
  await expect.poll(async () => (await probe(page)).station.moving).toBe(false);
  await expect(page.locator("#playKeys")).toHaveText(/\b0\b/);
  expect(await hiddenExitFills(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("under the PAL disc the hourglass on LEVEL 6 turns the clock round from that disc's count, and the HUD's points after it is taken read what that disc's rules give", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false, hash: LEVEL_6 });
  await expect(page.locator('#release button[aria-pressed="true"]')).toHaveText("EU");
  const { hz, play } = await table(page);
  await frozen(page);
  await startPlay(page);
  const points = page.locator("#playPoints");
  // the way from the start on the upper ring down to the lower floor and along it to the
  // hourglass, each tap stepped to its rest and the game frames counted, since the clock ticks
  // once a frame and the take reads it as its frame's tick left it
  let frames = 0;
  frames += await turnedTo(page, "ArrowLeft", "-x", hz);
  frames += await rolledTo(page, [17, 20, 15], hz);
  frames += await turnedTo(page, "ArrowRight", "-y", hz);
  for (const y of [19, 18, 17]) frames += await rolledTo(page, [17, y, 15], hz);
  await jumped(page);
  frames += 1;
  const landing = await stepUntil(page, { block: [17, 15, 17], moving: false }, 3 * hz);
  expect(landing.at(-1).station).toMatchObject({ block: [17, 15, 17], face: 0, moving: false });
  frames += landing.length;
  frames += await turnedTo(page, "ArrowLeft", "-x", hz);
  for (const x of [16, 15]) frames += await rolledTo(page, [x, 15, 17], hz);
  const before = Number((await points.textContent()).replace(/\D/g, ""));
  // the live region tells one sentence an animation frame, so the stop's sentence goes first
  await frame(page);
  await page.keyboard.press("ArrowUp");
  const roll = await stepUntil(page, { say: "^The hourglass turns the clock round" }, hz);
  expect(roll.at(-1).say).toMatch(/^The hourglass turns the clock round/);
  frames += roll.length;
  const clock = clockFilled(SIX.time, eu.rules) - openingOf(play).behind * play.clock.tick - frames;
  const left = eu.rules.hourglass.from - clock;
  const scored = eu.rules.hourglass.points * Math.trunc(left / eu.rules.hourglass.second);
  await expect(points).toHaveText(`${before + scored} points`);
  expect(errors).toEqual([]);
});
