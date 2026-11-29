import { test, expect } from "@playwright/test";
import { settle, trackErrors } from "./helpers.js";

const hashChanged = (page) =>
  page.evaluate(() => new Promise((r) => addEventListener("hashchange", r, { once: true })));

// A level not on the disc is installed through the funnel the disc's levels
// take, and a link reaches it through a source a module provides.
test("a link names a level a source provides, and installing it again keeps the view", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const first = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { provideLevels }] = await Promise.all(
      ["viewer/state.js", "viewer/chrome/navigate.js"].map(at),
    );
    const copy = {
      ...state.data.levels[0],
      pack: "/DRAFT/DRAFT.PAK",
      index: 7,
      draft: 7,
      tag: "Draft",
    };
    copy.name = "Spiral";
    delete copy.shown;
    window.copy = copy;
    provideLevels((slot) => (slot === "DRAFT/7" ? copy : null));
    const changed = new Promise((r) => addEventListener("hashchange", r, { once: true }));
    location.hash = "#DRAFT/7/45,35/fit/33";
    await changed;
    return {
      li: state.li,
      draft: state.lvl.draft,
      chip: document.getElementById("chipLine").textContent,
      hash: location.hash,
    };
  });
  expect(first).toMatchObject({ li: -1, draft: 7 });
  expect(first.chip).toContain("Spiral");
  expect(first.hash).toMatch(/^#DRAFT\/7\//);

  const second = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel, setSlice }, { showCell }, { on }, { cellKey }] =
      await Promise.all(
        [
          "viewer/state.js",
          "viewer/chrome/navigate.js",
          "viewer/chrome/detail.js",
          "viewer/ui/dom.js",
          "format/lattice.js",
        ].map(at),
      );
    state.hiddenKinds.add("t37/2");
    setSlice(20);
    showCell(state.idx.cells.get(cellKey(17, 12, 17)));
    const counts = { changed: 0, updated: 0 };
    on("level-changed", () => counts.changed++);
    on("level-updated", () => counts.updated++);
    const again = { ...window.copy, cells: [...window.copy.cells] };
    showLevel(again, { keepView: true, push: false, keep: cellKey(17, 12, 17) });
    const s = state.selected;
    return {
      li: state.li,
      same: state.lvl === again,
      hidden: [...state.hiddenKinds],
      slice: state.slice,
      selected: s && [s.x, s.y, s.z],
      ...counts,
    };
  });
  expect(second).toEqual({
    li: -1,
    same: true,
    hidden: ["t37/2"],
    slice: 20,
    selected: [17, 12, 17],
    changed: 0,
    updated: 1,
  });

  // a link to a level no source holds gives way to the view on screen
  const fell = hashChanged(page);
  await page.evaluate(() => {
    location.hash = "#DRAFT/8/45,35/fit/33";
  });
  await fell;
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#DRAFT\/7\//);
  const third = await page.evaluate(async () => {
    const { state } = await import(new URL("js/viewer/state.js", location.href).href);
    return { li: state.li, draft: state.lvl.draft, hash: location.hash };
  });
  expect(third).toMatchObject({ li: -1, draft: 7 });
  expect(third.hash).toMatch(/^#DRAFT\/7\//);
  expect(errors).toEqual([]);
});

// Two levels a source provides under slots of their own, neither a draft, switch by
// the slot a link names, the first installed over a disc level.
test("a link to another slot a source answers switches to its level, and Your levels stays closed", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const first = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { provideLevels }, { on }] = await Promise.all(
      ["viewer/state.js", "viewer/chrome/navigate.js", "viewer/ui/dom.js"].map(at),
    );
    document.getElementById("yoursFold").open = false;
    const shared = (index, name) => {
      const copy = { ...state.data.levels[0], pack: "/SHARED/SHARED.PAK", index, tag: "Shared" };
      copy.name = name;
      delete copy.shown;
      return copy;
    };
    const levels = new Map([
      ["SHARED/LAAA", shared("LAAA", "Spiral")],
      ["SHARED/LBBB", shared("LBBB", "Helix")],
    ]);
    provideLevels((slot) => levels.get(slot) ?? null);
    window.changes = 0;
    on("level-changed", () => window.changes++);
    const changed = new Promise((r) => addEventListener("hashchange", r, { once: true }));
    location.hash = "#SHARED/LAAA/45,35/fit/33";
    await changed;
    return {
      li: state.li,
      draft: state.lvl.draft,
      tag: document.querySelector("#chipLine .tag")?.textContent ?? null,
      chip: document.getElementById("chipLine").textContent,
      say: document.getElementById("say").textContent,
      changes: window.changes,
      hash: location.hash,
      fold: document.getElementById("yoursFold").open,
    };
  });
  expect(first).toMatchObject({ li: -1, tag: "Shared", changes: 1, fold: false });
  expect(first.draft).toBeUndefined();
  expect(first.chip).toContain("Spiral");
  expect(first.say).toMatch(/^Shared, Spiral, /);
  expect(first.hash).toMatch(/^#SHARED\/LAAA\//);

  const second = await page.evaluate(async () => {
    const { state } = await import(new URL("js/viewer/state.js", location.href).href);
    const changed = new Promise((r) => addEventListener("hashchange", r, { once: true }));
    location.hash = "#SHARED/LBBB/45,35/fit/33";
    await changed;
    return {
      li: state.li,
      draft: state.lvl.draft,
      chip: document.getElementById("chipLine").textContent,
      changes: window.changes,
      hash: location.hash,
      fold: document.getElementById("yoursFold").open,
    };
  });
  expect(second).toMatchObject({ li: -1, changes: 2, fold: false });
  expect(second.draft).toBeUndefined();
  expect(second.chip).toContain("Helix");
  expect(second.hash).toMatch(/^#SHARED\/LBBB\//);
  expect(errors).toEqual([]);
});

test("an update that keeps the selected cell keeps its face too", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel }, { showCell }, { cellKey }] = await Promise.all(
      [
        "viewer/state.js",
        "viewer/chrome/navigate.js",
        "viewer/chrome/detail.js",
        "format/lattice.js",
      ].map(at),
    );
    const copy = {
      ...state.data.levels[0],
      pack: "/DRAFT/DRAFT.PAK",
      index: 7,
      draft: 7,
      tag: "Draft",
    };
    showLevel(copy);
    const key = cellKey(17, 12, 17);
    showCell({ ...state.idx.cells.get(key), face: 2 });
    showLevel({ ...copy, cells: [...copy.cells] }, { keepView: true, push: false, keep: key });
    const kept = state.selected;
    // a cell kept that is not the selected one takes no face from it
    showLevel(
      { ...copy, cells: [...copy.cells] },
      {
        keepView: true,
        push: false,
        keep: cellKey(17, 13, 17),
      },
    );
    const other = state.selected;
    return {
      kept: kept && [kept.x, kept.y, kept.z, kept.face],
      other: other && [other.x, other.y, other.z, other.face ?? null],
    };
  });
  expect(out).toEqual({ kept: [17, 12, 17, 2], other: [17, 13, 17, null] });
  expect(errors).toEqual([]);
});

test("the keys that step through the levels leave a level from elsewhere alone", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel, stepLevel }] = await Promise.all(
      ["viewer/state.js", "viewer/chrome/navigate.js"].map(at),
    );
    const copy = { ...state.data.levels[0], pack: "/ELSEWHERE/LEVELS.PAK", index: 7 };
    showLevel(copy);
    stepLevel(1);
    stepLevel(-1);
    return { li: state.li, pack: state.lvl.pack, index: state.lvl.index };
  });
  expect(out).toEqual({ li: -1, pack: "/ELSEWHERE/LEVELS.PAK", index: 7 });
  expect(errors).toEqual([]);
});

test("an update refreshes the map's name and the search's scope without announcing it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel }] = await Promise.all(
      ["viewer/state.js", "viewer/chrome/navigate.js"].map(at),
    );
    const copy = {
      ...state.data.levels[0],
      pack: "/DRAFT/DRAFT.PAK",
      index: 7,
      draft: 7,
      tag: "Draft",
    };
    copy.name = "Spiral";
    delete copy.shown;
    window.copy = copy;
    showLevel(copy);
  });
  await expect(page.locator("#say")).toHaveText(/^Draft, Spiral, /);
  await expect(page.locator("#cv")).toHaveAttribute("aria-label", /^Draft, Spiral, /);
  await page.keyboard.press("/");
  await page.locator("#search").fill("block");
  const level = page.locator("#scope button").nth(2);
  await expect(level).toHaveText("Spiral");
  await level.click();
  await page.evaluate(async () => {
    const { showLevel } = await import(new URL("js/viewer/chrome/navigate.js", location.href).href);
    showLevel({ ...window.copy, name: "Helix" }, { keepView: true, push: false });
  });
  await expect(page.locator("#cv")).toHaveAttribute("aria-label", /^Draft, Helix, /);
  await expect(level).toHaveText("Helix");
  await expect(level).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#say")).toHaveText(/^Draft, Spiral, /);
  expect(errors).toEqual([]);
});

test("the hit test answers for a travelling thing where it is drawn", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { selectLevel }, R, { motionTable, index }, { walkers }, { thingDisc }] =
      await Promise.all(
        [
          "viewer/state.js",
          "viewer/chrome/navigate.js",
          "viewer/draw/render.js",
          "viewer/data.js",
          "viewer/travel.js",
          "viewer/draw/things.js",
        ].map(at),
      );
    while (!motionTable()) await new Promise(requestAnimationFrame);
    state.show.motion = true;
    const moves = (l) =>
      [...walkers(l, index(l), motionTable()).values()].some((w) => w.face !== undefined);
    const li = state.data.levels.findIndex(moves);
    selectLevel(li);
    R.invalidatePick();
    R.draw();
    const w = [...walkers(state.lvl, state.idx, motionTable()).values()].find(
      (w) => w.face !== undefined,
    );
    const [x, y] = thingDisc(w.m, { x: w.c.x, y: w.c.y, z: w.c.z }, state.lvl);
    const hit = R.cellAt(x, y);
    return { li, hit: hit && [hit.x, hit.y, hit.z], home: [w.c.x, w.c.y, w.c.z] };
  });
  expect(out.li).toBeGreaterThanOrEqual(0);
  expect(out.hit).toEqual(out.home);
  expect(errors).toEqual([]);
});

test("a dialog opened for a control gives the focus back to that control", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const { openDialog, closeDialog } = await import(
      new URL("js/viewer/ui/dialog.js", location.href).href
    );
    const settings = document.getElementById("settings");
    // the focus is elsewhere, as it is in an engine that does not focus a clicked button
    document.getElementById("cv").focus();
    openDialog(settings, document.getElementById("aboutBtn"));
    const inside = settings.contains(document.activeElement);
    closeDialog();
    const named = document.activeElement.id;
    document.getElementById("menuBtn").focus();
    openDialog(settings);
    closeDialog();
    return { inside, named, held: document.activeElement.id };
  });
  expect(out).toEqual({ inside: true, named: "aboutBtn", held: "menuBtn" });
  expect(errors).toEqual([]);
});

test("Settings and the About name their buttons, and the keys name none", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const focused = () => page.evaluate(() => document.activeElement.id);
  // the click reaches the button without focusing it, as in an engine that does not focus a clicked
  // button
  const opened = async (button, dialog) => {
    await page.evaluate(() => document.getElementById("cv").focus());
    await page.locator(button).dispatchEvent("click");
    await expect(page.locator(dialog)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(dialog)).toBeHidden();
    return focused();
  };
  expect(await opened("#settingsBtn", "#settings")).toBe("settingsBtn");
  expect(await opened("#aboutBtn", "#help")).toBe("aboutBtn");
  const keyed = async (key, dialog) => {
    await page.evaluate(() => document.getElementById("menuBtn").focus());
    await page.keyboard.press(key);
    await expect(page.locator(dialog)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(dialog)).toBeHidden();
    return focused();
  };
  expect(await keyed("Shift+s", "#settings")).toBe("menuBtn");
  expect(await keyed("?", "#help")).toBe("menuBtn");
  expect(errors).toEqual([]);
});

test("the same level installed again keeps its clock and its presses, and another starts afresh", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel, selectLevel }, { draw, clock }, { motionTable, flip }] =
      await Promise.all(
        [
          "viewer/state.js",
          "viewer/chrome/navigate.js",
          "viewer/draw/render.js",
          "viewer/data.js",
        ].map(at),
      );
    while (!motionTable()) await new Promise(requestAnimationFrame);
    state.show.motion = true;
    const copy = {
      ...state.data.levels[0],
      pack: "/DRAFT/DRAFT.PAK",
      index: 7,
      draft: 7,
      tag: "Draft",
    };
    showLevel(copy);
    await new Promise((r) => setTimeout(r, 400));
    draw();
    const before = clock();
    flip(0, before);
    const pressed = [...state.presses];
    showLevel({ ...copy, cells: [...copy.cells] }, { keepView: true, push: false });
    const after = clock();
    const kept = [...state.presses];
    selectLevel(1);
    return { before, after, pressed, kept, fresh: clock() };
  });
  expect(out.before).toBeGreaterThan(0);
  expect(out.after).toBeGreaterThanOrEqual(out.before);
  expect(out.kept).toEqual(out.pressed);
  expect(out.fresh).toBeLessThan(out.before);
  expect(errors).toEqual([]);
});

test("the same level installed again keeps what travels while its records are unchanged", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("/#HIRO/0/45,35/fit/33");
  await settle(page);
  const out = await page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showLevel, selectLevel }, { draw }, { motionTable }] = await Promise.all(
      [
        "viewer/state.js",
        "viewer/chrome/navigate.js",
        "viewer/draw/render.js",
        "viewer/data.js",
      ].map(at),
    );
    while (!motionTable()) await new Promise(requestAnimationFrame);
    state.show.motion = true;
    // what travels is laid out anew only where the dice are read again
    const table = motionTable();
    const dice = table.dice;
    let rolled = 0;
    Object.defineProperty(table, "dice", {
      get() {
        rolled++;
        return dice;
      },
    });
    const copy = {
      ...state.data.levels[0],
      pack: "/DRAFT/DRAFT.PAK",
      index: 7,
      draft: 7,
      tag: "Draft",
    };
    showLevel(copy);
    draw();
    const laid = rolled;
    showLevel({ ...copy, cells: [...copy.cells] }, { keepView: true, push: false });
    draw();
    const sameCells = rolled;
    showLevel(
      { ...copy, records: copy.records.map((r) => ({ ...r, on: r.on.map((o) => ({ ...o })) })) },
      { keepView: true, push: false },
    );
    draw();
    const sameRecords = rolled;
    showLevel({ ...copy, cells: [...copy.cells, 2, 2, 2, 0] }, { keepView: true, push: false });
    draw();
    const otherCells = rolled;
    // a word of a record, with everything the level draws as it was
    const bump = (o, k) => (k ? o : { ...o, f: o.f.map((v, j) => (j === 7 ? v + 1 : v)) });
    const records = copy.records.map((r, i) => (i ? r : { ...r, on: r.on.map(bump) }));
    showLevel({ ...copy, records }, { keepView: true, push: false });
    draw();
    const otherRecords = rolled;
    selectLevel(1);
    draw();
    return { laid, sameCells, sameRecords, otherCells, otherRecords, another: rolled };
  });
  expect(out).toEqual({
    laid: 1,
    sameCells: 1,
    sameRecords: 1,
    otherCells: 1,
    otherRecords: 2,
    another: 3,
  });
  expect(errors).toEqual([]);
});
