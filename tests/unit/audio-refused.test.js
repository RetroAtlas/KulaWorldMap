import { test } from "node:test";
import assert from "node:assert/strict";
import { on } from "../../public/js/viewer/ui/dom.js";
import { canSound, unlock, wantSound } from "../../public/js/viewer/ui/audio.js";

// A browser of the test's own that refuses every context asked of it, and what listens on its
// window for a press.
const listening = new Map();
globalThis.document = { hidden: false };
globalThis.addEventListener = (type, heard) => listening.set(type, heard);
globalThis.removeEventListener = (type) => listening.delete(type);
let asked = 0;
globalThis.AudioContext = class {
  constructor() {
    asked += 1;
    throw new Error("refused");
  }
};

test("a context the browser refuses at the unlock that first asks for one is said once on the bus, after which the page cannot sound, no press is listened for and none asks for another", () => {
  let said = 0;
  on("sound-refused", () => (said += 1));
  wantSound(true);
  assert.deepEqual([canSound(), listening.size, asked, said], [true, 0, 0, 0]);
  assert.equal(unlock(), false);
  assert.deepEqual([canSound(), listening.size, asked, said], [false, 0, 1, 1]);
  assert.equal(unlock(), false);
  assert.deepEqual([asked, said], [1, 1]);
});
