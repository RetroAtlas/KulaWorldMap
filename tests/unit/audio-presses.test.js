import { test } from "node:test";
import assert from "node:assert/strict";
import { unlock, wantSound } from "../../public/js/viewer/ui/audio.js";

// A browser of the test's own: what listens on its window, and a context the test turns.
const heard = new Map();
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
globalThis.document = { hidden: false, addEventListener() {} };
globalThis.addEventListener = (type, press) => heard.set(type, press);
globalThis.removeEventListener = (type) => heard.delete(type);
const node = () => new Proxy({ connect() {} }, { get: (t, k) => (t[k] ??= { value: 0 }) });
const made = [];
globalThis.AudioContext = class {
  state = "suspended";
  destination = node();
  resumes = 0;
  constructor() {
    made.push(this);
  }
  addEventListener(type, heard) {
    this[type] = heard;
  }
  createGain() {
    return node();
  }
  createDynamicsCompressor() {
    return node();
  }
  resume() {
    this.resumes += 1;
    return new Promise(() => {});
  }
  turn(state) {
    this.state = state;
    this.statechange();
  }
};

const listens = () => heard.has("keydown");

test("wanting sound listens for no press and asks the browser for no context until an unlock makes one, and from then a press on the window wakes it while it does not run and sound is wanted", () => {
  wantSound(true);
  assert.deepEqual([listens(), made.length], [false, 0]);
  unlock();
  const [context] = made;
  assert.deepEqual([listens(), made.length, context.resumes], [true, 1, 1]);
  heard.get("keydown")();
  assert.deepEqual([made.length, context.resumes], [1, 2]);
  context.turn("running");
  assert.equal(listens(), false);
  context.turn("interrupted");
  assert.equal(listens(), true);
  wantSound(false);
  assert.equal(listens(), false);
  wantSound(true);
  assert.equal(listens(), true);
});
