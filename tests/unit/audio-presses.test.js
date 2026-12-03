import { test } from "node:test";
import assert from "node:assert/strict";
import { PRESSES, browser } from "./audio-browser.js";

test("wanting sound listens for no press and asks the browser for no context until an unlock makes one, and from then a press on the window wakes it while it does not run and sound is wanted", async () => {
  const { audio, contexts, presses, press } = await browser();
  audio.wantSound(true);
  assert.deepEqual([presses(), contexts.length], [[], 0]);
  audio.unlock();
  const [context] = contexts;
  assert.deepEqual([presses(), contexts.length, context.asked], [PRESSES, 1, ["resume"]]);
  for (const type of PRESSES) press(type);
  assert.deepEqual([presses(), contexts.length], [PRESSES, 1]);
  assert.deepEqual(context.asked, ["resume", ...PRESSES.map(() => "resume")]);
  context.turn("running");
  assert.deepEqual(presses(), []);
  context.turn("interrupted");
  assert.deepEqual(presses(), PRESSES);
  audio.wantSound(false);
  assert.deepEqual(presses(), []);
  audio.wantSound(true);
  assert.deepEqual(presses(), PRESSES);
});

test("an unlock while sound is not wanted makes the context and listens for no press, whatever the context then does, until sound is wanted", async () => {
  const { audio, contexts, presses } = await browser();
  assert.equal(audio.unlock(), true);
  const [context] = contexts;
  assert.deepEqual([contexts.length, presses()], [1, []]);
  context.turn("interrupted");
  assert.deepEqual(presses(), []);
  audio.wantSound(true);
  assert.deepEqual(presses(), PRESSES);
});

test("a press heard on the window counts as waking a context that has stopped, as an unlock does", async () => {
  const { audio, contexts, press } = await browser();
  audio.wantSound(true);
  audio.unlock();
  const [context] = contexts;
  context.turn("interrupted");
  assert.equal(audio.waking(), false);
  press("keydown");
  assert.equal(audio.waking(), true);
});

test("a context that runs as it is made is listened for by no press and asked nothing, and one a press finds running, the browser having said nothing of it, is asked nothing and listened for no more", async () => {
  const { audio, contexts, presses, press } = await browser({ born: "running" });
  audio.wantSound(true);
  audio.unlock();
  const [context] = contexts;
  assert.deepEqual([audio.running(), context.asked, presses()], [true, [], []]);
  audio.wantSound(true);
  assert.deepEqual(presses(), []);
  context.turn("suspended");
  assert.deepEqual([audio.running(), presses()], [false, PRESSES]);
  context.state = "running";
  press("click");
  assert.deepEqual([context.asked, presses()], [[], []]);
});
