import { test, expect } from "@playwright/test";
import { drafted, drawn, frozen, onward, stepUntil, textured, trackErrors } from "./helpers.js";
import {
  IDENTITY,
  ahead,
  anchor,
  arcadeDraft,
  clockLine,
  clockOf,
  dustOver,
  flatView,
  frameAt,
  line,
  opened,
  probe,
  say,
  seconds,
  startPlay,
  table,
  toggled,
  top,
} from "./playhelpers.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

// the view's frame behind a ball on a top face facing -x
const TURNED = [0, -1, 0, 1, 0, 0, 0, 0, 1];

/** A level of your own with the ball on it and Motion on, the clock held and the view come round
    behind the ball. */
async function draftPlayed(page) {
  await drafted(page, { blocks: [[[18, 17, 17], { kind: 0 }]] });
  const { hz } = await table(page);
  await frozen(page);
  await startPlay(page);
  await stepUntil(page, { eased: true }, hz);
}

/** The view on screen as the corner's readout writes it. */
const viewSaid = (page) =>
  page.evaluate(async () => {
    const { state } = await import(new URL("js/viewer/state.js", location.href).href);
    const { zoom, yaw, pitch } = state.cam;
    return `×${zoom.toFixed(2)}  ${Math.round(yaw)}° / ${Math.round(pitch)}°`;
  });

/** The top under the ball painted as the frame lays it, on a canvas of its own over black and over
    white, beneath a hole cut for it where `under`: how many pieces it takes and how many images a
    paint lays, how many pixels stand two inside its outline and the most of what is behind that
    one of them shows, how many stand two outside it and the most one of them changed, and how many
    pixels are left less than opaque. */
const topPainted = (page, under) =>
  page.evaluate(async (under) => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state, clipPolygon, facePieces }, { atlasFor, paintPieces }, { station }] =
      await Promise.all(["viewer/state.js", "viewer/draw/atlas.js", "play/play.js"].map(at));
    const [x, y, z] = station().block;
    const top = [
      [x, y, z],
      [x + 1, y, z],
      [x + 1, y + 1, z],
      [x, y + 1, z],
    ];
    const outline = clipPolygon(top);
    const pieces = facePieces(top[0], top[1], top[3]);
    const { w, h, dpr } = state.view;
    const cv = Object.assign(document.createElement("canvas"), { width: w * dpr, height: h * dpr });
    const g = cv.getContext("2d");
    const sk = { atlas: atlasFor(state.lvl.theme), tex: 0 };
    let laid = 0;
    const drawImage = g.drawImage;
    g.drawImage = function (...a) {
      laid++;
      return drawImage.apply(this, a);
    };
    const over = (behind) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = behind;
      g.fillRect(0, 0, w, h);
      paintPieces(g, outline, pieces, sk, 0, 1, [dpr, 0, 0, dpr, 0, 0], under);
      return g.getImageData(0, 0, cv.width, cv.height).data;
    };
    const [dark, light] = [over("#000"), over("#fff")];
    // how deep inside the face's outline a point stands, the outline running either way
    const turn = Math.sign(
      outline.reduce((sum, [ax, ay], i) => {
        const [bx, by] = outline[(i + 1) % outline.length];
        return sum + ax * by - bx * ay;
      }, 0),
    );
    const depth = (px, py) =>
      Math.min(
        ...outline.map(([ax, ay], i) => {
          const [bx, by] = outline[(i + 1) % outline.length];
          const across = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
          return (turn * across) / Math.hypot(bx - ax, by - ay);
        }),
      );
    const seen = { pieces: pieces.length, laid: laid / 2, pixels: 0, most: 0, outside: 0 };
    Object.assign(seen, { spilt: 0, clear: 0 });
    for (let py = 0; py < cv.height; py++)
      for (let px = 0; px < cv.width; px++) {
        const i = 4 * (py * cv.width + px);
        if (light[i + 3] !== 255 || dark[i + 3] !== 255) seen.clear++;
        const deep = depth((px + 0.5) / dpr, (py + 0.5) / dpr);
        // two pixels off the outline a pixel stands clear of the face's own rim
        if (deep >= 2) {
          seen.pixels++;
          for (let c = 0; c < 3; c++)
            seen.most = Math.max(seen.most, (light[i + c] - dark[i + c]) / 255);
        } else if (deep <= -2) {
          seen.outside++;
          for (let c = 0; c < 3; c++)
            seen.spilt = Math.max(seen.spilt, 255 - light[i + c], dark[i + c]);
        }
      }
    return seen;
  }, under);

/** How many times a frame lays a canvas the map's size over the map, which the see-through
    layer alone is. */
const throughDrawn = (page) =>
  page.evaluate(async () => {
    const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
    const cv = document.getElementById("cv");
    const g = cv.getContext("2d");
    let n = 0;
    const drawImage = g.drawImage;
    g.drawImage = function (img, ...rest) {
      if (img.width === cv.width && img.height === cv.height) n++;
      return drawImage.call(this, img, ...rest);
    };
    draw();
    g.drawImage = drawImage;
    return n;
  });

/** Whether the frame leaves the block at `c` out of the view. */
const leftOut = (page, [x, y, z]) =>
  page.evaluate(
    async ([x, y, z]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ state }, { inView }] = await Promise.all(
        ["viewer/state.js", "viewer/draw/cells.js"].map(at),
      );
      const { w, h } = state.view;
      return !inView({ x, y, z }, { x0: 0, y0: 0, x1: w, y1: h });
    },
    [x, y, z],
  );

/** How many pixels of the map the dust alone paints: those the frame paints otherwise, drawn again
    with the dust put away. */
const dusted = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ draw }, { resetDust }] = await Promise.all(
      ["viewer/draw/render.js", "play/dust.js"].map(at),
    );
    const cv = document.getElementById("cv");
    const read = () => {
      draw();
      return cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    };
    const before = read();
    resetDust(null);
    const after = read();
    let n = 0;
    for (let i = 0; i < before.length; i += 4)
      if ([0, 1, 2].some((c) => before[i + c] !== after[i + c])) n++;
    return n;
  });

// HIDDEN 10, a level of glass
const GLASS = "/#HELL/18/45,35/fit/33";
const PHONE = { width: 412, height: 915 };

/** The map drawn afresh, as an image's address. */
const frameDrawn = (page) =>
  page.evaluate(async () => {
    const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
    draw();
    return document.getElementById("cv").toDataURL();
  });

/** The map drawn afresh beside the frame at `url`: how many holes the draw cuts in the canvas for
    a face that shows what is behind it, how many of that frame's pixels are opaque and how many of
    those the draw leaves less than opaque, how many pixels stand more than `far` of a channel's
    range from that frame's, and how many pixels there are. */
const frameBeside = (page, url, far) =>
  page.evaluate(
    async ([url, far]) => {
      const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
      const cv = document.getElementById("cv");
      const g = cv.getContext("2d");
      const seen = { glass: 0, solid: 0, clear: 0, far: 0, pixels: cv.width * cv.height };
      const fill = g.fill;
      g.fill = function (...a) {
        if (this.globalCompositeOperation === "destination-out" && this.globalAlpha < 1)
          seen.glass++;
        return fill.apply(this, a);
      };
      draw();
      g.fill = fill;
      const image = new Image();
      image.src = url;
      await image.decode();
      const other = Object.assign(document.createElement("canvas"), {
        width: cv.width,
        height: cv.height,
      });
      const og = other.getContext("2d");
      og.drawImage(image, 0, 0);
      const theirs = og.getImageData(0, 0, cv.width, cv.height).data;
      const ours = g.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < ours.length; i += 4) {
        if (theirs[i + 3] === 255) {
          seen.solid++;
          if (ours[i + 3] !== 255) seen.clear++;
        }
        if ([0, 1, 2].some((c) => Math.abs(ours[i + c] - theirs[i + c]) > far * 255)) seen.far++;
      }
      return seen;
    },
    [url, far],
  );

test("with Motion on the view eases in and out, and turns round the ball over the game's frames", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page);
  const before = await probe(page);
  const { hz } = await table(page);
  // frozen before play opens, so the ease starts on the held clock and its first stepped frame
  // finds the view on its way round behind the ball
  await frozen(page);
  await startPlay(page);
  const came = await stepUntil(page, { eased: true }, hz, { view: true });
  expect(came.length).toBeGreaterThan(1);
  expect(came[0].view).not.toEqual(IDENTITY);
  expect(came.at(-1).view).toEqual(IDENTITY);
  // a turn swaps the heading at once, and the view turns round the ball over the turn's frames
  await page.keyboard.press("ArrowLeft");
  const turn = await stepUntil(page, { line: "facing \\-x", moving: false }, hz, {
    station: true,
    view: true,
  });
  const turning = turn.filter((s) => s.station.heading === "-x");
  expect(turning.length).toBeGreaterThan(1);
  expect(turning[0].view).not.toEqual(TURNED);
  expect(turning.at(-1).view).toEqual(TURNED);
  await page.keyboard.press("Escape");
  const leaving = await probe(page);
  expect(leaving.playing).toBe(false);
  expect(leaving.frame).not.toBeNull();
  const left = await stepUntil(page, { eased: true }, hz, { view: true });
  expect(left.at(-1).view).toBeNull();
  expect((await probe(page)).cam).toEqual(before.cam);
  expect(errors).toEqual([]);
});

test("f in play frames the ball again and dims the fit button, after a drag has turned the view about it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await flatView(page);
  await startPlay(page);
  const framed = await probe(page);
  expect(framed.fitted).toBe(true);
  expect(framed.target).toEqual([17.5, 18.5, 16.805]);
  await page.mouse.move(640, 300);
  await page.mouse.down();
  await page.mouse.move(700, 320, { steps: 4 });
  await page.mouse.up();
  const turned = await probe(page);
  expect(turned.fitted).toBe(false);
  expect(turned.cam.yaw).not.toBe(framed.cam.yaw);
  expect(turned.target).toEqual(framed.target);
  expect(turned.playing).toBe(true);
  await page.keyboard.press("f");
  const again = await probe(page);
  expect(again.fitted).toBe(true);
  expect(again.cam.yaw).toBe(turned.cam.yaw);
  // the ball sits a fifth below the middle of the height the strip leaves free
  const spot = await anchor(page);
  const cv = await page.locator("#cv").boundingBox();
  expect(Math.abs(spot.x - cv.x - spot.w / 2)).toBeLessThan(1);
  expect(Math.abs(spot.y - cv.y - spot.free * 0.7)).toBeLessThan(1);
  expect(spot.free).toBeLessThan(cv.height);
  expect(errors).toEqual([]);
});

test("with Motion off a step snaps and nothing draws once the ball rests, the level standing between moves at play's frame", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  const { hz } = await table(page);
  await startPlay(page);
  expect((await probe(page)).frame).toEqual(IDENTITY);
  await expect(clockLine(page)).toHaveText("Time 82");
  expect(await frameAt(page)).toBe(await ahead(page));
  expect(await drawn(page, 6, 100)).toBe(0);
  const sheet = page.waitForResponse("**/tex/sparks.png");
  await frozen(page);
  // Up held over a whole second of the game's frames rolls the ball on, every frame of it run
  await page.keyboard.down("ArrowUp");
  await onward(page, hz);
  await page.keyboard.up("ArrowUp");
  const roll = await stepUntil(page, { moving: false }, hz, { frame: true });
  expect(roll.at(-1).station).toMatchObject({ face: 0, moving: false });
  expect(roll.at(-1).station.block[1]).toBeLessThan(17);
  // the frame drawn is the last the roll ran, the clock having counted down over the frames run,
  // and a frame stepped while the ball rests runs none
  const ran = await frameAt(page);
  expect(ran).toBeGreaterThan(0);
  expect(ran).toBe(roll.at(-1).frame);
  const shown = await clockLine(page).textContent();
  expect(shown).not.toBe("Time 82");
  await onward(page, 1);
  expect(await frameAt(page)).toBe(ran);
  await expect(clockLine(page)).toHaveText(shown);
  // the roll's coin bursts, and its sheet draws the frame again as it lands, which can be late
  await (await sheet).finished();
  await expect.poll(() => drawn(page, 2, 0)).toBe(0);
  // the clock let go, a resting ball draws nothing on the running clock either
  await page.evaluate(() => window.__thaw());
  expect(await drawn(page, 6, 100)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(await frameAt(page)).toBe(0);
  expect(errors).toEqual([]);
});

test("with Motion on the level runs at rest: the strip counts the clock down and the map draws at play's frame", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page);
  await startPlay(page);
  await expect(clockLine(page)).toHaveText(/^Time \d+$/);
  const first = await seconds(page);
  await expect.poll(() => seconds(page)).toBeLessThan(first);
  const a = await frameAt(page);
  await page.waitForTimeout(250);
  const b = await frameAt(page);
  expect(b).toBeGreaterThan(a);
  expect(b - a).toBeLessThan(60);
  expect((await probe(page)).station.moving).toBe(false);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(errors).toEqual([]);
});

test("over the far edge of a ridge the ball goes round onto the side, and the frame's up is that face's normal", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await drafted(page, {
    blocks: [[[18, 17, 17], { kind: 0 }]],
    faces: [[[17, 17, 17], 4, { type: TYPE.KEY }]],
    motion: false,
  });
  const { hz } = await table(page);
  await startPlay(page);
  await expect(page.locator("#editBtn")).toHaveAttribute("aria-pressed", "false");
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  await frozen(page);
  // a tap stands through the level's opening until a frame reads the pad
  await page.keyboard.press("ArrowRight");
  const turn = await stepUntil(page, { line: "facing \\+x", moving: false }, hz);
  expect(turn.at(-1).station).toMatchObject({ heading: "+x", moving: false });
  await expect(line(page)).toContainText("facing +x");
  await page.keyboard.press("ArrowUp");
  const roll = await stepUntil(page, { block: [18, 17, 17], moving: false }, hz);
  expect(roll.at(-1).station).toMatchObject({ block: [18, 17, 17], moving: false });
  await expect(say(page)).toHaveText("18,17,17, top");
  await page.keyboard.press("ArrowUp");
  const wrap = await stepUntil(page, { face: 1, moving: false }, hz);
  expect(wrap.at(-1).station).toEqual({
    block: [18, 17, 17],
    face: 1,
    heading: "+z",
    moving: false,
  });
  await expect(say(page)).toHaveText("18,17,17, +x side");
  const p = await probe(page);
  expect(p.frame.slice(6, 9).map((v) => -v + 0)).toEqual([1, 0, 0]);
  await expect(line(page)).toHaveText("Playing · on the +x side of 18,17,17, facing +z");
  await page.keyboard.press("Escape");
  await expect(page.locator("#editBtn")).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("out of an inner corner the ball climbs the wall ahead, and shows through the block it stood on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // a floor ahead of the start, a wall on it, and a block beside the wall that stops the roll at
  // its middle
  await drafted(page, {
    blocks: [
      [[17, 16, 17], { kind: 0 }],
      [[17, 16, 16], { kind: 0 }],
      [[18, 16, 16], { kind: 0 }],
    ],
    motion: false,
  });
  const { hz } = await table(page);
  await startPlay(page);
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  expect(await throughDrawn(page)).toBe(0);
  await frozen(page);
  await page.keyboard.down("ArrowUp");
  const climb = await stepUntil(page, { face: 2, moving: false }, hz);
  await page.keyboard.up("ArrowUp");
  expect(climb.at(-1).station).toEqual({
    block: [17, 16, 16],
    face: 2,
    heading: "-z",
    moving: false,
  });
  await expect(say(page)).toHaveText("17,16,16, +y side");
  expect(await throughDrawn(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("play opens through the game's eye, the ball's centre in the middle across and below the middle of the height the strip leaves free", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  expect((await probe(page)).lens).not.toBeNull();
  const spot = await anchor(page);
  const cv = await page.locator("#cv").boundingBox();
  expect(Math.abs(spot.x - cv.x - spot.w / 2)).toBeLessThan(1);
  expect(spot.y - cv.y).toBeGreaterThan(spot.free / 2);
  expect(spot.y - cv.y).toBeLessThan(spot.free);
  expect(errors).toEqual([]);
});

test("leaving play takes the game's eye away", async ({ page }) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect((await probe(page)).lens).toBeNull();
  expect(errors).toEqual([]);
});

test("the next level chosen while playing through the game's eye is fitted at the turn the map had before play, which the link carries", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  const before = await probe(page);
  await startPlay(page);
  const playing = await probe(page);
  expect(playing.lens).not.toBeNull();
  expect(playing.cam.yaw).not.toBe(before.cam.yaw);
  await page.keyboard.press("]");
  await expect(page.locator("#play")).toBeHidden();
  await expect(page.locator("#chip b")).toHaveText("LEVEL 2");
  const left = await probe(page);
  expect(left.playing).toBe(false);
  expect([left.cam.yaw, left.cam.pitch]).toEqual([before.cam.yaw, before.cam.pitch]);
  expect(left.hash).toBe("#HIRO/1/45,35/fit/33");
  // a view that is fitted is the one fitting it again gives
  await page.evaluate(async () => {
    const { fit } = await import(new URL("js/viewer/chrome/navigate.js", location.href).href);
    fit();
  });
  const again = await probe(page);
  expect([again.cam, again.target]).toEqual([left.cam, left.target]);
  expect(errors).toEqual([]);
});

test("Perspective turned off while the ball is on the level takes the flat view behind it, and turned on again the game's eye", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  expect((await probe(page)).lens).not.toBeNull();
  await toggled(page, "playPerspective", "on by default");
  const flat = await probe(page);
  expect(flat.playing).toBe(true);
  expect(flat.lens).toBeNull();
  await toggled(page, "playPerspective", "");
  expect((await probe(page)).lens).not.toBeNull();
  expect(errors).toEqual([]);
});

test("with Motion off the corner's readout says the view on screen once Perspective is turned off with the ball on the level, and once it is turned on again", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  const readout = page.locator("#readout");
  const eyed = await viewSaid(page);
  await expect(readout).toContainText(eyed);
  await toggled(page, "playPerspective", "on by default");
  const flat = await viewSaid(page);
  expect(flat).not.toBe(eyed);
  await expect(readout).toContainText(flat);
  await toggled(page, "playPerspective", "");
  expect(await viewSaid(page)).toBe(eyed);
  await expect(readout).toContainText(eyed);
  expect(errors).toEqual([]);
});

test("editing a level of your own with the ball on it takes the flat view behind the ball, and the game's eye again as editing ends", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await drafted(page, { blocks: [[[18, 17, 17], { kind: 0 }]], motion: false });
  await startPlay(page);
  const edit = page.locator("#editBtn");
  await expect(edit).toHaveAttribute("aria-pressed", "false");
  expect((await probe(page)).lens).not.toBeNull();
  await page.keyboard.press("w");
  await expect(edit).toHaveAttribute("aria-pressed", "true");
  const editing = await probe(page);
  expect(editing.playing).toBe(true);
  expect(editing.lens).toBeNull();
  await page.keyboard.press("w");
  await expect(edit).toHaveAttribute("aria-pressed", "false");
  expect((await probe(page)).lens).not.toBeNull();
  expect(errors).toEqual([]);
});

test("with Motion on, editing started with the ball on the level cuts to the flat view on that frame, and dims the fit button after a drag has turned the view about the ball", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await draftPlayed(page);
  await page.mouse.move(640, 300);
  await page.mouse.down();
  await page.mouse.move(700, 320, { steps: 4 });
  await page.mouse.up();
  const turned = await probe(page);
  expect(turned.lens).not.toBeNull();
  expect(turned.fitted).toBe(false);
  await page.keyboard.press("w");
  await expect(page.locator("#editBtn")).toHaveAttribute("aria-pressed", "true");
  const editing = await probe(page);
  expect(editing.playing).toBe(true);
  expect(editing.lens).toBeNull();
  expect(editing.fitted).toBe(true);
  expect(errors).toEqual([]);
});

test("editing started while the game's eye is still easing away, Perspective just turned off, cuts to the flat view on that frame", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await draftPlayed(page);
  await flatView(page);
  const easing = await probe(page);
  expect(easing.lens).not.toBeNull();
  await page.keyboard.press("w");
  await expect(page.locator("#editBtn")).toHaveAttribute("aria-pressed", "true");
  const editing = await probe(page);
  expect(editing.playing).toBe(true);
  expect(editing.lens).toBeNull();
  expect(errors).toEqual([]);
});

test("a click through the game's eye selects the block drawn under the pointer, on the face drawn there", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  const at = await top(page, [17, 16, 17]);
  await page.mouse.click(at.x, at.y);
  const picked = await page.evaluate(async () => {
    const { state } = await import(new URL("js/viewer/state.js", location.href).href);
    const s = state.selected;
    return s && [s.x, s.y, s.z, s.face];
  });
  expect(picked).toEqual([17, 16, 17, 0]);
  expect(errors).toEqual([]);
});

test("through the game's eye nothing drawn behind a face shows between the pieces its texture is laid in", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  await textured(page);
  const seen = await topPainted(page, false);
  expect(seen.pieces).toBeGreaterThan(2);
  expect(seen.laid).toBe(0);
  expect(seen.pixels).toBeGreaterThan(10000);
  expect(seen.most).toBeLessThan(0.02);
  expect(errors).toEqual([]);
});

test("through the game's eye a face laid beneath a hole cut for it fills the hole, leaving nothing of what is behind inside it, what stands outside it as it was and the canvas opaque", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await opened(page, { motion: false });
  await startPlay(page);
  await textured(page);
  const seen = await topPainted(page, true);
  expect(seen.pieces).toBeGreaterThan(2);
  expect(seen.laid).toBe(seen.pieces);
  expect(seen.pixels).toBeGreaterThan(10000);
  expect(seen.most).toBeLessThan(0.02);
  expect(seen.outside).toBeGreaterThan(10000);
  expect(seen.spilt).toBe(0);
  expect(seen.clear).toBe(0);
  expect(errors).toEqual([]);
});

test("through the game's eye a frame of a hidden level's glass at a phone's size, laid beneath holes as it is where the engine is Apple's WebKit, leaves the canvas opaque wherever the frame filled from patterns does and draws that frame's picture", async ({
  page,
}) => {
  const holed = await page.context().newPage();
  const errors = [trackErrors(page), trackErrors(holed)];
  // the map reads the engine as its modules load
  await holed.addInitScript(() => {
    window.GestureEvent = function GestureEvent() {};
  });
  await Promise.all(
    [page, holed].map(async (p) => {
      await p.setViewportSize(PHONE);
      await opened(p, { motion: false, hash: GLASS });
      // the textures, which opening turned off
      await p.keyboard.press("t");
      await startPlay(p);
      await textured(p);
    }),
  );
  const seen = await frameBeside(holed, await frameDrawn(page), 0.1);
  expect(seen.glass).toBeGreaterThan(0);
  expect(seen.solid).toBeGreaterThan(0);
  expect(seen.clear).toBe(0);
  // the two smooth a face's edge and blend its glass a shade apart
  expect(seen.far).toBeLessThan(seen.pixels / 1000);
  expect(await frameBeside(page, await frameDrawn(page), 0.1)).toMatchObject({ glass: 0, far: 0 });
  expect(errors).toEqual([[], []]);
});

test("through the game's eye the dust where a lone crumbling block has gone shows while the frame leaves out the block the dust is drawn over", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  // a crumbling block a jump on from the start's block, with nothing beside it
  await arcadeDraft(page, { blocks: [[[17, 15, 17], { kind: KIND.CRUMBLING }]] });
  const { play, hz } = await table(page);
  await frozen(page);
  await startPlay(page);
  const clock = await clockOf(page, play);
  await stepUntil(page, { eased: true }, hz);
  // Up held through the landing, so that the ball rolls on and the eye comes past the start's block
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press(" ");
  await stepUntil(page, { moving: true }, clock);
  await stepUntil(page, { block: [17, 15, 17] }, clock);
  let out = false;
  for (let i = 0; i < hz && !out; i++) {
    await onward(page, 1);
    out = (await dustOver(page, [17, 17, 17])) > 0 && (await leftOut(page, [17, 17, 17]));
  }
  await page.keyboard.up("ArrowUp");
  expect(out).toBe(true);
  expect(await dusted(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
