import { test } from "node:test";
import assert from "node:assert/strict";
import { PRESSES, browser } from "./audio-browser.js";

/** A browser whose page wants sound and has unlocked its context, which runs. */
async function sounding() {
  const page = await browser();
  page.audio.wantSound(true);
  page.audio.unlock();
  const [context] = page.contexts;
  context.turn("running");
  return { ...page, context };
}

test("a hidden page suspends a context that runs and listens for no press, and shown again it wakes the context and listens for a press until the context runs", async () => {
  const { context, presses, hide, show } = await sounding();
  hide();
  assert.deepEqual(context.asked, ["resume", "suspend"]);
  context.turn("suspended");
  assert.deepEqual(presses(), []);
  show();
  assert.deepEqual([context.asked, presses()], [["resume", "suspend", "resume"], PRESSES]);
  context.turn("running");
  assert.deepEqual(presses(), []);
});

test("a page shown again while its context still runs listens for no press, and a page hidden while its context does not run suspends nothing and wakes nothing as it shows", async () => {
  const { context, presses, hide, show } = await sounding();
  hide();
  show();
  assert.deepEqual([context.asked, presses()], [["resume", "suspend", "resume"], []]);
  context.turn("interrupted");
  hide();
  show();
  assert.deepEqual([context.asked, presses()], [["resume", "suspend", "resume"], PRESSES]);
});

test("a page that wants no sound suspends and wakes its context as it hides and shows, and listens for no press", async () => {
  const { audio, context, presses, hide, show } = await sounding();
  audio.wantSound(false);
  hide();
  context.turn("suspended");
  show();
  assert.deepEqual([context.asked, presses()], [["resume", "suspend", "resume"], []]);
});

test("a page left suspends a context that runs as a hidden page does, and wakes it as it shows", async () => {
  const { context, leave, show } = await sounding();
  leave();
  assert.deepEqual(context.asked, ["resume", "suspend"]);
  show();
  assert.deepEqual(context.asked, ["resume", "suspend", "resume"]);
});

test("an unlock and a press on a hidden page ask nothing of its context", async () => {
  const { audio, contexts, press, hide } = await browser();
  audio.wantSound(true);
  audio.unlock();
  const [context] = contexts;
  hide();
  audio.unlock();
  press("keydown");
  assert.deepEqual(context.asked, ["resume"]);
});

test("a suspend and a resume the browser refuses raise no error", async () => {
  const { context, hide, show } = await sounding();
  hide();
  context.refuse(new Error("no suspend"));
  show();
  context.refuse(new Error("no resume"));
  // a refusal nothing handles fails the test that waits it out
  await new Promise((done) => setTimeout(done, 0));
});
