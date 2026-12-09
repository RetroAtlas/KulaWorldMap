import { test, expect } from "@playwright/test";
import { frozen, laid, onward, stepUntil, trackErrors } from "./helpers.js";
import {
  UNTURNED,
  arcadeDraft,
  clockOf,
  dustOver,
  frameFor,
  jumped,
  line,
  listening,
  logged,
  presses,
  probe,
  route,
  said,
  say,
  startPlay,
  status,
  switched,
  table,
  teleportDraft,
} from "./playhelpers.js";
import { LAUNCHED, RIDING, SENDING } from "../../public/js/play/phrases.js";

/** The ball's body as handed to the frame and in the world, rounded. */
const bodyHanded = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [P, { faceAxes, times }, { FACE_NORMAL }] = await Promise.all(
      ["play/play.js", "viewer/motion.js", "format/lattice.js"].map(at),
    );
    const round = (v) => Math.round(v * 1000) / 1000 + 0;
    const g = P.handed();
    const laid = faceAxes(FACE_NORMAL[g.w.face], g.fwd);
    return {
      body: g.body.map((row) => row.map(round)),
      world: times(laid, g.body).map((row) => row.map(round)),
    };
  });

/** The ball jumped from the start onto a moving platform and riding it, on the held clock. */
async function boarded(page) {
  // three blocks long, it runs a block along x two blocks on, so a jump always comes down on it
  await arcadeDraft(page, {
    blocks: [[[16, 15, 17], { kind: 5, far: [17, 15, 17], length: 3, speed: 30 }]],
  });
  const { hz, play } = await table(page);
  await startPlay(page);
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  await frozen(page);
  const clock = await clockOf(page, play);
  // Up held through the opening, and the tap of Space kept for the first frame that reads the pad
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press(" ");
  const leapt = await stepUntil(page, { moving: true }, hz);
  expect(leapt.at(-1).station.moving).toBe(true);
  await page.keyboard.up("ArrowUp");
  await stepUntil(page, { status: "^The ball rides" }, clock);
  return { hz, clock };
}

/** Turn the riding ball to face +y, where the body cell under it is drawn off its lattice cell. */
async function facingOn(page, hz) {
  for (const heading of ["+x", "+y"]) {
    await page.keyboard.press("ArrowRight");
    const turned = await stepUntil(page, { line: `facing \\${heading}`, moving: false }, hz);
    expect(turned.at(-1).station).toMatchObject({ heading, moving: false });
  }
}

/** The riding ball turned to face +y and in mid hop, the live region kept from before the hop. */
async function hopping(page) {
  const { hz, clock } = await boarded(page);
  await facingOn(page, hz);
  await listening(page);
  await page.keyboard.press(" ");
  await onward(page, 10);
  return clock;
}

/** That hop landed on the platform, the strip saying the ball rides. */
async function rodeAgain(page) {
  const clock = await hopping(page);
  await stepUntil(page, { moving: false }, clock);
  await expect(status(page)).toHaveText(RIDING);
}

/** The depth the frame is handed for the ball and the depth of the platform's body cell under the
    ball's centre, each as the frame last drew them; a cell sorts at its corner. */
const rideDepths = (page) =>
  page.evaluate(async () => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ depth }, { draw, overlayWith }, P, { FACE_NORMAL }] = await Promise.all(
      ["viewer/state.js", "viewer/draw/render.js", "play/play.js", "format/lattice.js"].map(at),
    );
    const bodies = [];
    let drawing = true;
    overlayWith({
      block: (ctx, c) => {
        if (drawing && c.body) bodies.push([c.x, c.y, c.z]);
      },
    });
    draw();
    drawing = false;
    const g = P.handed();
    const n = FACE_NORMAL[g.w.face];
    const centre = [g.w.c.x, g.w.c.y, g.w.c.z].map((v, i) => v + 0.5 + 0.5 * n[i] + g.offset[i]);
    const under = bodies.find((b) =>
      b.every((v, i) => n[i] !== 0 || Math.abs(centre[i] - v - 0.5) < 0.5),
    );
    return { ball: g.depth, cell: under ? depth(...under) : null };
  });

// a platform of two blocks along x, under the cell a jump from the start lands on as it lands
const SHORT_RUN = [[14, 15, 17], { kind: 5, far: [17, 15, 17], length: 2, speed: 30 }];

/** The ball jumped onto `SHORT_RUN`'s platform and carried to its far end, the clock held. */
async function carriedFar(page) {
  await arcadeDraft(page, { blocks: [SHORT_RUN] });
  const { hz, play } = await table(page);
  await startPlay(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press(" ");
  await stepUntil(page, { moving: true }, hz);
  await page.keyboard.up("ArrowUp");
  await stepUntil(page, { status: "^The ball rides" }, clock);
  const far = await stepUntil(page, { block: [18, 15, 17], moving: false }, clock);
  expect(far.at(-1).station).toMatchObject({ block: [18, 15, 17], moving: false });
  return clock;
}

test("rolling over a switch throws it, and an on teleporter sends the ball to its far end, the view cutting there and the body keeping its turn", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // the teleporters lead to each other a block apart, and the far one faces across the row, so that
  // the send turns the ball
  await teleportDraft(page, { motion: false });
  const { hz } = await table(page);
  await startPlay(page);
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  await listening(page);
  expect(await presses(page)).toEqual([]);
  expect(await switched(page, [17, 16, 17])).toBe("on");
  await frozen(page);
  // a tap of Up waits for the opening's first read frame and rolls the ball a block on
  const roll = async (block) => {
    await page.keyboard.press("ArrowUp");
    const run = await stepUntil(page, { block, moving: false }, hz);
    expect(run.at(-1).station).toMatchObject({ block, moving: false });
  };
  await roll([17, 16, 17]);
  expect(await switched(page, [17, 16, 17])).toBe("off");
  const pressed = await presses(page);
  expect(pressed.length).toBe(1);
  expect(pressed[0][0]).toBe(0);
  expect(pressed[0][1].length).toBe(1);
  expect((await logged(page)).cut).toBeNull();
  // the stop's sentence carries the throw, which would otherwise be lost to it within the frame
  await expect
    .poll(() => said(page))
    .toContain("17,16,17, top. Switch thrown: the yellow circuit turned over.");
  // onto the teleporter the ball stops at the middle, and with Motion off and no key held the
  // level stands mid-send
  await roll([17, 15, 17]);
  await expect(status(page)).toHaveText(SENDING);
  // the roll has turned the body, which the send carries onto the far face as it stands within the
  // frame, the body in the world turning with the frame
  const held = await bodyHanded(page);
  expect(held.body).not.toEqual(UNTURNED);
  // with Motion on the level runs at rest, so the count runs out as the frames step; the view is
  // read on the first frame the ball stands at the far end, where a target eased after the ball
  // rather than cut would still be on its way from the near one
  await page.keyboard.press("v");
  await expect(page.locator("#showMotion")).toBeChecked();
  const sent = await stepUntil(page, { block: [17, 14, 17], moving: false }, hz);
  expect(sent.at(-1).station).toEqual({
    block: [17, 14, 17],
    face: 0,
    heading: "+x",
    moving: false,
  });
  const far = await probe(page);
  expect(far.frame).toEqual(await frameFor(page, [1, 0, 0], [0, 0, -1]));
  expect(far.target).toEqual([17.5, 14.5, 16.805]);
  expect(far.fitted).toBe(true);
  const landed = await bodyHanded(page);
  expect(landed.body).toEqual(held.body);
  expect(landed.world).not.toEqual(held.world);
  await expect(line(page)).toHaveText("Playing · on the top of 17,14,17, facing +x");
  await expect.poll(() => said(page)).toContain("Sent to the top of 17,14,17.");
  await page.evaluate(() => window.__thaw());
  await page.keyboard.press("Escape");
  await expect(page.locator("#play")).toBeHidden();
  expect(errors).toEqual([]);
});

test("a hop the moving platform carries sorts the ball nearer than the body cell under it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await hopping(page);
  const depths = await rideDepths(page);
  expect(depths.cell).not.toBeNull();
  expect(depths.ball).toBeLessThan(depths.cell);
  expect(errors).toEqual([]);
});

test("the ride again after a hop the moving platform carries says nothing in the live region", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await rodeAgain(page);
  expect(await said(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test("a hop the moving platform carries adds no stop to the way Keep hands over", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await rodeAgain(page);
  await page.locator("#keepBtn").click();
  expect((await route(page)).stations).toEqual([
    { cell: [17, 17, 17], face: 0 },
    { cell: [17, 15, 17], face: 0 },
  ]);
  expect(errors).toEqual([]);
});

test("a jump onto a moving platform rides it: the strip says so, the ball stands where the platform has carried it, the station follows the platform to and fro, and the ball sorts nearer than the body cell under it", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const { hz, clock } = await boarded(page);
  await expect(status(page)).toHaveText(RIDING);
  await expect(say(page)).toHaveText(`17,15,17, top. ${RIDING}`);
  // the platform goes back to its cell and comes again, the ball standing on it meanwhile
  const carried = await stepUntil(page, { block: [16, 15, 17], moving: false }, clock);
  expect(carried.at(-1).station).toMatchObject({ block: [16, 15, 17], moving: false });
  await expect(line(page)).toHaveText("Playing · on the top of 16,15,17, facing -y");
  await expect(status(page)).toHaveText(RIDING);
  const { target } = await probe(page);
  expect(target[1]).toBeCloseTo(15.5, 1);
  expect(target[0]).toBeLessThan(17.5);
  const back = await stepUntil(page, { block: [17, 15, 17], moving: false }, clock);
  expect(back.at(-1).station).toMatchObject({ block: [17, 15, 17], moving: false });
  // the ball must sort nearer than the body cell under it, or the cell's top paints over the ball
  await facingOn(page, hz);
  await expect(status(page)).toHaveText(RIDING);
  const depths = await rideDepths(page);
  expect(depths.cell).not.toBeNull();
  expect(depths.ball).toBeLessThan(depths.cell);
  expect(errors).toEqual([]);
});

test("an edit made while a jump off a moving platform is in the air keeps play running, the block the ball left lying along the platform's run", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await carriedFar(page);
  await jumped(page);
  await onward(page, 7);
  await laid(page, [20, 20, 17], { kind: 0 });
  await expect(page.locator("#chipLine")).toContainText("4 blocks");
  expect((await logged(page)).cut).toMatchObject({ why: "level" });
  expect((await probe(page)).playing).toBe(true);
  await onward(page, 1);
  expect((await probe(page)).station.moving).toBe(true);
  expect(errors).toEqual([]);
});

test("a hop off a moving platform that an edit leaves past the platform's body at its end falls uncarried, and the strip stops saying the ball rides", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const clock = await carriedFar(page);
  await page.keyboard.press(" ");
  await onward(page, 8);
  await expect(status(page)).toHaveText(RIDING);
  await laid(page, SHORT_RUN[0], { ...SHORT_RUN[1], length: 1 });
  const fell = await stepUntil(page, { status: "^$" }, clock, { station: true });
  expect(fell.at(-1)).toMatchObject({ status: "", station: { moving: true } });
  expect(fell.length).toBeLessThan(30);
  expect((await probe(page)).playing).toBe(true);
  expect(errors).toEqual([]);
});

test("a boost button launches the ball three blocks on, and a landing on another launches it again on the frame after, the strip and the live region saying so and dust rising at the launch", async ({
  page,
}) => {
  const errors = trackErrors(page);
  // a row of blocks with a boost button two on and another three past it, so the first launch
  // comes down on the second
  const row = [];
  for (let y = 16; y >= 9; y--) row.push([[17, y, 17], { kind: 0 }]);
  await arcadeDraft(page, {
    blocks: row,
    faces: [
      [[17, 15, 17], 0, { type: 10 }],
      [[17, 12, 17], 0, { type: 10 }],
    ],
    motion: false,
  });
  const { play } = await table(page);
  await startPlay(page);
  await expect(line(page)).toHaveText("Playing · on the top of 17,17,17, facing -y");
  await listening(page);
  await frozen(page);
  const clock = await clockOf(page, play);
  // held on until the strip says the ball is launched, which it does through the flight
  await page.keyboard.down("ArrowUp");
  await stepUntil(page, { status: "^Launched" }, clock);
  await expect(status(page)).toHaveText(LAUNCHED);
  await page.keyboard.up("ArrowUp");
  expect(await dustOver(page, [17, 15, 17])).toBeGreaterThan(0);
  // the second button launches the ball again as it comes down, and the second flight comes to
  // rest three blocks on, where the strip and the live region are read
  await stepUntil(page, { block: [17, 9, 17], moving: false }, clock);
  await expect(status(page)).toHaveText("");
  await expect(line(page)).toHaveText("Playing · on the top of 17,9,17, facing -y");
  await expect.poll(async () => (await said(page)).filter((t) => t === LAUNCHED)).toHaveLength(2);
  await expect.poll(() => said(page)).toContain(`17,12,17, top. ${LAUNCHED}`);
  await expect.poll(() => said(page)).toContain(`17,9,17, top. ${LAUNCHED}`);
  expect(errors).toEqual([]);
});
