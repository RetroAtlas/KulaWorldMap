import { test } from "node:test";
import assert from "node:assert/strict";
import { WAKE, running, unlock, wakeOver, waking } from "../../public/js/viewer/ui/audio.js";

// The browser the module expects, its clock stepped, its timers kept and its context turned by the
// tests.
let now = 0;
performance.now = () => now;
const timers = [];
globalThis.setTimeout = (run, ms) => timers.push({ run, ms });
const browser = { userActivation: { hasBeenActive: true } };
Object.defineProperty(globalThis, "navigator", { value: browser, configurable: true });
globalThis.document = { hidden: false, addEventListener() {} };
globalThis.addEventListener = () => {};
const node = () => new Proxy({ connect() {} }, { get: (t, k) => (t[k] ??= { value: 0 }) });
let context = null;
globalThis.AudioContext = class {
  state = "suspended";
  destination = node();
  asked = [];
  constructor() {
    context = this;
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
    return new Promise((run, refuse) => this.asked.push({ run, refuse }));
  }
  turn(state) {
    this.state = state;
    this.statechange();
  }
};

/** Stand the page's context suspended afresh, as one that has just stopped, no wait begun: the
    resumes asked of it. */
function stopped() {
  unlock();
  context.turn("suspended");
  return context.asked;
}

test("a press's resume counts as waking a context that does not run until its time is up, and a press that asks again begins no second wait", () => {
  const asked = stopped();
  const before = asked.length;
  assert.equal(waking(), false);
  unlock();
  assert.equal(asked.length, before + 1);
  now += WAKE - 1;
  assert.equal(waking(), true);
  unlock();
  now += 1;
  assert.equal(waking(), false);
  unlock();
  assert.equal(asked.length, before + 3);
  assert.equal(waking(), false);
});

test("a change of the context's state ends the wait, the next press's resume begins another, and a context that runs is not waking", () => {
  stopped();
  unlock();
  context.turn("interrupted");
  assert.equal(waking(), false);
  unlock();
  assert.equal(waking(), true);
  context.turn("running");
  assert.deepEqual([running(), waking()], [true, false]);
});

test("a resume that settles ends the wait, whether the browser ran the context or refused, and the next press's resume begins no second wait", async () => {
  for (const settle of ["run", "refuse"]) {
    const asked = stopped();
    unlock();
    assert.equal(waking(), true, settle);
    asked.at(-1)[settle]();
    await null;
    assert.equal(waking(), false, settle);
    unlock();
    assert.equal(waking(), false, settle);
  }
});

test("a resume asked before the browser has counted a press begins no wait and leaves it for the press it counts, and a browser that does not say counts every press", async () => {
  const asked = stopped();
  browser.userActivation.hasBeenActive = false;
  unlock();
  assert.equal(waking(), false);
  asked.at(-1).refuse();
  await null;
  browser.userActivation.hasBeenActive = true;
  unlock();
  assert.equal(waking(), true);
  stopped();
  delete browser.userActivation;
  unlock();
  assert.equal(waking(), true);
});

/** Whether `promise` has settled by now. */
async function over(promise) {
  let done = false;
  promise.then(() => (done = true));
  await null;
  return done;
}

test("the end of a press's wait is promised, settled already with no wait on, and settling as the resume settles, as the context's state changes, or by a timer of what is left of the time a resume may take", async () => {
  stopped();
  assert.equal(await over(wakeOver()), true, "no wait on");
  for (const end of ["run", "refuse", "turn", "timer"]) {
    const asked = stopped();
    unlock();
    now += 1000;
    const waited = wakeOver();
    assert.equal(await over(waited), false, end);
    assert.equal(timers.at(-1).ms, WAKE - 1000, end);
    if (end === "turn") context.turn("interrupted");
    else if (end === "timer") timers.at(-1).run();
    else asked.at(-1)[end]();
    await null;
    assert.equal(await over(waited), true, end);
  }
  now += WAKE;
  assert.equal(await over(wakeOver()), true, "the time up");
});
