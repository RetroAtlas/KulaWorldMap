import { test } from "node:test";
import assert from "node:assert/strict";
import { browser } from "./audio-browser.js";

test("the browser's audio session is set to mix with what else plays before the context is asked for", async () => {
  const { audio, contexts } = await browser();
  const set = [];
  navigator.audioSession = {
    set type(type) {
      set.push([type, contexts.length]);
    },
  };
  audio.unlock();
  assert.deepEqual([set, contexts.length], [[["ambient", 0]], 1]);
});

test("an audio session that refuses its type leaves the context to be made all the same", async () => {
  const { audio, contexts } = await browser();
  navigator.audioSession = {
    set type(type) {
      throw new Error(`no ${type}`);
    },
  };
  assert.deepEqual([audio.unlock(), contexts.length], [true, 1]);
});

test("a browser that has its audio context under the prefixed name alone is asked for it there", async () => {
  const { audio, contexts } = await browser({ under: "webkitAudioContext" });
  assert.deepEqual([audio.canSound(), audio.unlock(), contexts.length], [true, true, 1]);
});

test("with no Web Audio the page cannot sound, asks for no context and listens for no press, and every call does nothing", async () => {
  const { audio, presses } = await browser({ under: null });
  audio.wantSound(true);
  assert.deepEqual([audio.canSound(), audio.unlock(), audio.running()], [false, false, false]);
  assert.deepEqual(presses(), []);
  const respond = () => ({});
  assert.equal(audio.bufferOf(new Float32Array(1), 44100), null);
  assert.equal(audio.voice({}, { bus: "previews" }), null);
  assert.equal(audio.laySend(respond), false);
  audio.hushSends();
});
