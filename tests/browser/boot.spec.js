import { test, expect } from "@playwright/test";
import { trackErrors, settle, landed, textured, drawn, frame } from "./helpers.js";
import { idled, panelOn, soundOff, soundOn } from "./soundhelpers.js";
import { TYPE } from "../../public/js/format/lattice.js";

const WORLDS = 10;
/** The paths the page asks for, as it asks for them. */
const record = (page) => {
  const asked = [];
  page.on("request", (r) => asked.push(new URL(r.url()).pathname));
  return asked;
};
const textures = (asked) => asked.filter((p) => p.startsWith("/tex/"));
/** Each path the page asks for and each that lands, in the order they do. */
const journal = (page) => {
  const log = [];
  page.on("request", (r) => log.push(`asked ${new URL(r.url()).pathname}`));
  page.on("requestfinished", (r) => log.push(`landed ${new URL(r.url()).pathname}`));
  return log;
};
/** Have the page never idle from before it loads: an idle callback runs only at its timeout. */
const neverIdle = (page) =>
  page.addInitScript(() => {
    window.requestIdleCallback = (run, options) =>
      options?.timeout === undefined
        ? 0
        : setTimeout(() => run({ didTimeout: true, timeRemaining: () => 0 }), options.timeout);
  });

test("the page asks for the world's textures itself, once, and the other worlds' textures once the map has drawn, each once and without a redraw", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const asked = record(page);
  // the others land spread out, so a redraw on a landing would be caught in the act
  await page.route("**/tex/*.png", async (route) => {
    if (!route.request().url().endsWith("/INCA.png")) await new Promise((r) => setTimeout(r, 150));
    await route.continue();
  });
  await page.goto("/#INCA/11/45,35/fit/33");
  await settle(page);
  // held still, so that only a landing could draw the map again
  await page.locator("#showMotion").uncheck();
  await landed(page);
  // the page's preload asked for it, and the draw took that rather than asking again
  const asker = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((e) => /\/tex\/INCA\.png$/.test(e.name))
      .map((e) => e.initiatorType),
  );
  expect(asker).toEqual(["link"]);
  expect(textures(asked)[0]).toBe("/tex/INCA.png");
  // the map stays as it is while the others land
  await expect.poll(() => textures(asked).length).toBeGreaterThan(1);
  expect(await drawn(page)).toBe(0);
  await expect.poll(() => textures(asked).length, { timeout: 15000 }).toBe(WORLDS);
  expect(new Set(textures(asked)).size).toBe(WORLDS);
  // the next world's textures came first, so stepping into it finds its textures here
  const order = textures(asked);
  expect(order[1]).toBe("/tex/ARCTIC.png");
  await page.evaluate(() => {
    location.hash = "#ARCTIC/0/45,35/fit/33";
  });
  await settle(page);
  await textured(page);
  expect(textures(asked).length).toBe(WORLDS);
  expect(errors).toEqual([]);
});

test("a browser set to save data gets the shown world's textures and no other world's textures ahead", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const asked = record(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await page.goto("/#HAZE/0/45,35/fit/33");
  await settle(page);
  // held still, so that the draw can go idle
  await page.locator("#showMotion").uncheck();
  await landed(page);
  // the others would be asked for in the idle time the draw leaves; a request let go in the last
  // frame counted reaches the list within one more
  await expect.poll(() => drawn(page, 2, 0)).toBe(0);
  await frame(page);
  expect(textures(asked)).toEqual(["/tex/HAZE.png"]);
  expect(errors).toEqual([]);
});

test("with Sound effects off, a visit asks for no sound bank, a panel with a thing's Play sound in it included", async ({
  page,
}) => {
  const asked = record(page);
  await soundOff(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await landed(page);
  await panelOn(page, TYPE.COIN);
  await expect(page.locator("#detail .sound button")).toHaveCount(1);
  // the other worlds' textures come once the page is idle, after all it asks for of itself
  await expect.poll(() => textures(asked).length).toBeGreaterThan(1);
  expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual([]);
});

for (const [visit, link, bank] of [
  ["a plain visit", "/#HIRO/0/45,35/fit/33", "/sfx/HIRO.sfx"],
  [
    "a visit that opens on a link to another disc",
    "/#HIRO/0/45,35/fit/33/d-jp",
    "/sfx/jp/HIRO.sfx",
  ],
])
  test(`${visit}, Sound effects being on by default, fetches the disc's bank once the map has drawn its world's textures`, async ({
    page,
  }) => {
    const asked = record(page);
    const log = journal(page);
    // the world's textures held back, so that a bank fetched ahead of them would be caught
    await page.route("**/tex/HIRO.png", async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.continue();
    });
    await page.goto(link);
    await settle(page);
    await landed(page);
    await expect.poll(() => log.indexOf(`asked ${bank}`)).toBeGreaterThan(-1);
    expect(log.indexOf(`asked ${bank}`)).toBeGreaterThan(log.indexOf("landed /tex/HIRO.png"));
    expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual([bank]);
  });

test("on a page that never idles the other worlds' textures are still fetched ahead once the map has drawn", async ({
  page,
}) => {
  const asked = record(page);
  await neverIdle(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await landed(page);
  await expect.poll(() => textures(asked).length).toBeGreaterThan(1);
});

test("on a page that never idles, Sound effects being on by default, the disc's bank is still fetched ahead once the map has drawn", async ({
  page,
}) => {
  const asked = record(page);
  await neverIdle(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await landed(page);
  await expect.poll(() => asked.includes("/sfx/HIRO.sfx")).toBe(true);
});

test("a browser set to save data fetches no bank ahead, though Sound effects is on", async ({
  page,
}) => {
  const asked = record(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await landed(page);
  await idled(page);
  expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual([]);
});

test("a browser set to save data fetches no bank as another disc is chosen, though Sound effects is on", async ({
  page,
}) => {
  const asked = record(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await page.locator('#release button[data-release="jp"]').click();
  // the press asks for the disc's sheet too, and all it asks for reaches the list within a frame
  await expect.poll(() => asked).toContain("/tex/jp/all.png");
  await frame(page);
  expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual([]);
});

test("a browser set to save data fetches no bank as a link brings another disc to a page already open, though Sound effects is on", async ({
  page,
}) => {
  const asked = record(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await page.goto("/");
  await settle(page);
  await page.evaluate(() => {
    location.hash = "#HIRO/1/45,35/fit/33/d-jp";
  });
  await expect.poll(() => asked).toContain("/tex/jp/all.png");
  await textured(page);
  await idled(page);
  expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual([]);
});

test("with Sound effects on, choosing another disc fetches that disc's bank", async ({ page }) => {
  const asked = record(page);
  await soundOn(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await page.locator('#release button[data-release="jp"]').click();
  await expect.poll(() => asked).toContain("/sfx/jp/HIRO.sfx");
});

test("with Sound effects on, a link that brings another disc to a page already open fetches that disc's bank once the map has drawn the textures of the link's level", async ({
  page,
}) => {
  const asked = record(page);
  const log = journal(page);
  // the link's world lands as the link is followed and the disc's sheets of it later, so that a
  // bank fetched as the world lands, ahead of the sheets, would be caught
  let follow;
  const followed = new Promise((r) => (follow = r));
  await page.route("**/tex/HAZE.png", async (route) => {
    await followed;
    await route.continue();
  });
  await page.route("**/tex/jp/*.png", async (route) => {
    await new Promise((r) => setTimeout(r, 300));
    await route.continue();
  });
  await soundOn(page);
  // opened on no link and led to another level, so that a page that takes the first link for its
  // visit's own, or keeps the bank anew on every `level-changed`, fetches nothing
  await page.goto("/");
  await settle(page);
  await expect.poll(() => asked.filter((p) => p.startsWith("/sfx/"))).toEqual(["/sfx/HIRO.sfx"]);
  await page.evaluate(() => {
    location.hash = "#HAZE/0/45,35/fit/33/d-jp";
  });
  follow();
  const bank = "asked /sfx/jp/HIRO.sfx";
  await expect.poll(() => log.indexOf(bank)).toBeGreaterThan(-1);
  expect(log.slice(0, log.indexOf(bank))).toEqual(
    expect.arrayContaining(
      ["/tex/HAZE.png", "/tex/jp/all.png", "/tex/jp/HAZE.png"].map((sheet) => `landed ${sheet}`),
    ),
  );
  expect(asked.filter((p) => p.startsWith("/sfx/"))).toEqual(["/sfx/HIRO.sfx", "/sfx/jp/HIRO.sfx"]);
});

test("with Sound effects on, a link that brings back a disc whose textures have landed fetches that disc's bank", async ({
  page,
}) => {
  const asked = record(page);
  await soundOn(page);
  await page.goto("/#HIRO/0/45,35/fit/33/d-jp");
  await settle(page);
  await expect.poll(() => asked.filter((p) => p.startsWith("/sfx/"))).toEqual(["/sfx/jp/HIRO.sfx"]);
  // within one world, so that a page that waits for its textures to land again fetches nothing
  await page.evaluate(() => {
    location.hash = "#HIRO/1/45,35/fit/33";
  });
  await expect
    .poll(() => asked.filter((p) => p.startsWith("/sfx/")))
    .toEqual(["/sfx/jp/HIRO.sfx", "/sfx/HIRO.sfx"]);
});

test("a link to a draft preloads no texture, and the level shown asks for its own texture once", async ({
  page,
}) => {
  const asked = record(page);
  await page.goto("/#DRAFT/5/45,35/fit/33");
  await settle(page);
  expect(await page.locator("link[rel=preload][as=image]").count()).toBe(0);
  await textured(page);
  expect(textures(asked)[0]).toBe("/tex/HIRO.png");
  expect(textures(asked).filter((p) => p === "/tex/HIRO.png")).toHaveLength(1);
});

test("a disc's sheet that fails to land is asked for once by the level shown, however many frames it draws", async ({
  page,
}) => {
  const asked = record(page);
  // set to save data, so that no world is fetched ahead and only the level shown asks
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  await page.route("**/tex/jp/all.png", (route) => route.fulfill({ status: 404 }));
  await page.goto("/#HIRO/0/45,35/fit/33/d-jp");
  await settle(page);
  const sheet = () => asked.filter((p) => p === "/tex/jp/all.png");
  await expect.poll(() => sheet().length).toBe(1);
  // the level draws on, each frame asking for the world's atlas again
  await page.evaluate(async () => {
    const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame);
      draw();
    }
  });
  expect(sheet()).toHaveLength(1);
});

test("a world's atlas the level shown asks for and loses is asked for once more as the worlds are fetched ahead", async ({
  page,
}) => {
  const asked = record(page);
  const haze = () => asked.filter((p) => p === "/tex/HAZE.png");
  // the other worlds wait until the level shown has lost its own, so that the fetch ahead finds it
  // failed
  let lost;
  const losing = new Promise((r) => (lost = r));
  await page.route("**/tex/*.png", async (route) => {
    const url = route.request().url();
    if (url.endsWith("/HAZE.png")) {
      await route.fulfill({ status: 404 });
      lost();
    } else {
      if (!url.endsWith("/INCA.png")) await losing;
      await route.continue();
    }
  });
  await page.goto("/#INCA/11/45,35/fit/33");
  await settle(page);
  await textured(page);
  await page.evaluate(() => {
    location.hash = "#HAZE/0/45,35/fit/33";
  });
  // the level shown asks for its atlas and loses it; the fetch ahead passes the failed atlas and
  // forgets it, so the level draws on and asks once more
  await expect.poll(() => haze().length).toBe(2);
  await page.evaluate(async () => {
    const { draw } = await import(new URL("js/viewer/draw/render.js", location.href).href);
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame);
      draw();
    }
  });
  expect(haze()).toHaveLength(2);
});
