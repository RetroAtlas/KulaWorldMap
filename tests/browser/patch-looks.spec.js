import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { settle, trackErrors } from "./helpers.js";
import {
  EDIT,
  file,
  fixture,
  openPatch,
  opened,
  programmed,
  rows,
  saved,
  sha256,
} from "./patchhelpers.js";
import { EXE, PROGRAM, streamOf, synthetic, syntheticImage } from "../unit/synthetic.js";
import { discs } from "../unit/fixtures.js";
import { CHANGED, description, planAll, ppf } from "../../public/js/format/patch.js";

const SLOT_5 = "/HIRO/HIRO.PAK#4";
const inflate = async (bytes) => new Uint8Array(inflateSync(bytes));
const ending = (dialog) => dialog.locator("#patchEnding");
const last = (dialog) => dialog.locator("label:has(#patchEnding)");
const endsAfter = (n) =>
  `End the game after LEVEL ${n}, with its ending and the scores, instead of going on to LEVEL ${n + 1}`;

/** The box over a draft of each project, in the order given. */
async function boxFor(page, projects) {
  await page.goto(EDIT);
  await settle(page);
  const ids = [];
  for (const [i, project] of projects.entries())
    ids.push(await opened(page, `${i}.kula.json`, project));
  await openPatch(page, ids[0]);
  const dialog = page.locator("#patch");
  await expect(dialog).toBeVisible();
  for (const id of ids.slice(1)) await dialog.locator("#patchAdd").selectOption(String(id));
  await expect(rows(dialog)).toHaveCount(projects.length);
  return dialog;
}

const of = (title, world, more) => ({ ...synthetic(6, title), world, ...more });

test("each level keeps its own world's artwork in the campaign's next slot, its row saying so and when a new game comes to it, and the box offers to end the game after the last", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const dialog = await boxFor(page, [of("One", "HIRO"), of("Two", "HILLS"), of("Three", "HELL")]);
  const reach = dialog.locator("#patchRows .reach");
  await expect(reach).toHaveText([
    "It takes LEVEL 1's place, where a new game starts.",
    "It takes LEVEL 2's place and keeps HILLS's artwork. A new game comes to it after LEVEL 1.",
    "It takes LEVEL 3's place and keeps HELL's artwork. A new game comes to it after LEVEL 2.",
  ]);
  await expect(last(dialog)).toHaveText(endsAfter(3));
  await expect(ending(dialog)).toBeChecked();

  // a gap leaves no last level to end after, and the row says how the game reaches it instead
  await dialog.locator("#patchSlot3").selectOption(SLOT_5);
  await expect(reach.nth(2)).toHaveText(
    "It takes LEVEL 5's place and keeps HELL's artwork. It is reached with a save that has got that far in HIRO.",
  );
  await expect(last(dialog)).toBeHidden();
  await rows(dialog).nth(2).locator(".out").click();
  await expect(last(dialog)).toHaveText(endsAfter(2));
  await expect(ending(dialog)).toBeChecked();
  expect(errors).toEqual([]);
});

test("the end is off while every level lies in its own world, and stays as a hand leaves it while the rows change", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const dialog = await boxFor(page, [of("One", "HIRO"), of("Two", "HILLS"), of("Three", "HIRO")]);
  await expect(ending(dialog)).toBeChecked();
  await rows(dialog).nth(1).locator(".out").click();
  await dialog.locator("#patchSlot2").selectOption("/HIRO/HIRO.PAK#1");
  await expect(last(dialog)).toHaveText(endsAfter(2));
  await expect(ending(dialog)).not.toBeChecked();
  await last(dialog).click();
  await expect(ending(dialog)).toBeChecked();
  await rows(dialog).nth(1).locator(".out").click();
  await expect(last(dialog)).toHaveText(endsAfter(1));
  await expect(ending(dialog)).toBeChecked();
  expect(errors).toEqual([]);
});

test("the patch of a run is the fixture's, its looks and its end with it, and with the end off the same levels with the game going on", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await programmed(page);
  const { run } = fixture;
  const dialog = await boxFor(
    page,
    run.items.map(({ blocks, pack, slot, title, world }) => ({
      ...synthetic(blocks, title),
      world,
      into: `${pack}#${slot}`,
    })),
  );
  const image = syntheticImage(EXE);
  await dialog.locator("#patchDisc").setInputFiles(file("image.bin", image));
  const button = dialog.locator("#patchPpf");
  await expect(button).toBeEnabled();
  await expect(last(dialog)).toHaveText(endsAfter(run.ending));
  await expect(dialog.locator("#patchRows .reach").nth(2)).toHaveText(
    "It takes FINAL 2's place among HIRO's finals and keeps MARS's artwork. It is reached once the arcade is finished.",
  );
  expect(sha256((await saved(page, button)).bytes)).toBe(run.ppf);

  await ending(dialog).uncheck();
  await expect(button).toBeEnabled();
  const items = run.items.map(({ blocks, pack, slot, title, world }) => ({
    pack,
    slot,
    title,
    world,
    stream: streamOf(synthetic(blocks, title)),
  }));
  const blob = new Blob([image]);
  const table = discs.map((r) => ({ ...r, program: PROGRAM }));
  const planned = await planAll(blob, items, inflate, table, 0);
  const without = await ppf(blob, planned.writes, description(items.map((i) => i.title)));
  expect(sha256((await saved(page, button)).bytes)).toBe(sha256(without));
  expect(errors).toEqual([]);
});

test("over an image whose program is not the disc's a level wears its slot's artwork, its row and a warning saying so, and no end is offered", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const dialog = await boxFor(page, [of("One", "HIRO"), of("Two", "HELL")]);
  await expect(last(dialog)).toBeVisible();
  await dialog.locator("#patchDisc").setInputFiles(file("image.bin", syntheticImage()));
  await expect(dialog.locator("#patchPpf")).toBeEnabled();
  const second = rows(dialog).nth(1);
  await expect(second.locator(".reach")).toHaveText(
    "It takes LEVEL 2's place, reached with a save that has got that far in HIRO.",
  );
  await expect(dialog.locator("#patchWear2")).toHaveText("It will wear HIRO's artwork there.");
  await expect(dialog.locator("#patchWarnings li").last()).toHaveText(CHANGED);
  await expect(last(dialog)).toBeHidden();
  expect(errors).toEqual([]);
});
