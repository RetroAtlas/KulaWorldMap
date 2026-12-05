// The page's sound: one context, its named buses through a master with headroom and a limiter, its
// sends, and voices each a source panned by two gains; with no Web Audio every call does nothing.
import { emit } from "./dom.js";

const HEADROOM = 0.5;
const LIMITER = { threshold: -3, knee: 0, ratio: 20, attack: 0.001, release: 0.1 };
// seconds a level change is eased over, a voice begun past its buffer's start rises from nothing
// over, and a stop faded over unless it says otherwise
const EASE = 0.01;
const RISE = 0.002;
const FADE = 0.03;

/** Milliseconds a press's resume may take to run the context and still count as waking it. */
export const WAKE = 3000;

const PRESSES = ["pointerup", "touchend", "click", "keydown"];

let context = null;
let refused = false;
let master = null;
const buses = new Map();
const sends = new Map();
let woken = false;
let wanted = false;
let armed = false;
// when the wait a press began ends, null with none begun since the state last changed
let wakeBy = null;
// what the end of that wait settles
const ends = [];

const Context = () => globalThis.AudioContext ?? globalThis.webkitAudioContext;

/** Whether the page can sound at all: it has Web Audio, and its context was not refused. */
export const canSound = () => !refused && Boolean(Context());

/** Whether the context runs, so that a voice started now sounds now. */
export const running = () => context?.state === "running";

/** Whether a press's resume has yet to run the context, a voice started now sounding as it does. */
export const waking = () => wakeBy !== null && performance.now() < wakeBy;

/** The end of the wait a press began, as its resume settles, the context's state changes or `WAKE`
    passes: a promise, settled already with no wait on. */
export function wakeOver() {
  if (!waking()) return Promise.resolve();
  return new Promise((end) => {
    ends.push(end);
    setTimeout(end, wakeBy - performance.now());
  });
}

// End the wait a press began, `by` standing in its place.
function ended(by) {
  wakeBy = by;
  for (const end of ends.splice(0)) end();
}

function made() {
  if (context || !canSound()) return context;
  // set before the context is made, so its sound mixes with what else plays
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
  } catch {
    /* an audio session that refuses the type keeps its own */
  }
  try {
    context = new (Context())();
  } catch {
    refused = true;
    emit("sound-refused");
    return null;
  }
  master = context.createGain();
  master.gain.value = HEADROOM;
  const limiter = context.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name].value = value;
  master.connect(limiter);
  limiter.connect(context.destination);
  watch();
  if (wanted && context.state !== "running") arm();
  return context;
}

// A hidden page is suspended, and woken as it shows again where it was running; a context that
// stops running while sound is wanted, as one a phone's call leaves interrupted, waits on a press.
function watch() {
  const hide = () => {
    if (context.state !== "running") return;
    woken = true;
    context.suspend().catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return hide();
    if (woken) {
      woken = false;
      context.resume().catch(() => {});
    }
    if (wanted && context.state !== "running") arm();
  });
  addEventListener("pagehide", hide);
  context.addEventListener("statechange", () => {
    ended(null);
    if (context.state === "running") disarm();
    else if (wanted && !document.hidden) arm();
  });
}

// A resume that settles ends the wait a press began.
function settled() {
  if (wakeBy !== null) ended(0);
}

/** Make the context or wake it, run within a press before anything is awaited, since a browser
    starts a page's sound only from one; whether there is a context to sound through. A context
    the browser refuses is said once, as `sound-refused`. */
export function unlock() {
  const c = made();
  if (c && c.state !== "running" && !document.hidden) {
    // one wait for each state the context stands in, begun by a press the browser counts as one
    if (navigator.userActivation?.hasBeenActive !== false) wakeBy ??= performance.now() + WAKE;
    c.resume().then(settled, settled);
  }
  return c !== null;
}

function wake() {
  if (document.hidden) return;
  unlock();
  if (context.state === "running") disarm();
}

function arm() {
  if (armed) return;
  armed = true;
  for (const type of PRESSES) addEventListener(type, wake, true);
}

function disarm() {
  if (!armed) return;
  armed = false;
  for (const type of PRESSES) removeEventListener(type, wake, true);
}

/** While `on`, any press on the page wakes the context, once made, whenever it is not running. */
export function wantSound(on) {
  wanted = on;
  if (on && context && context.state !== "running") arm();
  else disarm();
}

function bus(name) {
  if (!buses.has(name)) {
    const gain = context.createGain();
    gain.connect(master);
    buses.set(name, gain);
  }
  return buses.get(name);
}

// The send `respond` lays, made the first time: a bus into a convolver of its response,
// unnormalised.
function laid(respond) {
  if (!sends.has(respond)) {
    const { channels, gain } = respond(context.sampleRate);
    const response = context.createBuffer(channels.length, channels[0].length, context.sampleRate);
    channels.forEach((c, i) => response.copyToChannel(c, i));
    const input = context.createGain();
    const convolver = context.createConvolver();
    convolver.normalize = false;
    convolver.buffer = response;
    const output = context.createGain();
    output.gain.value = gain;
    input.connect(convolver);
    convolver.connect(output);
    output.connect(master);
    sends.set(respond, { input, output, gain, hushed: false });
  }
  return sends.get(respond);
}

/** Lay the send `respond` makes ahead of the first voice sent to it; whether there was a context to
    lay it in. */
export function laySend(respond) {
  if (context) laid(respond);
  return context !== null;
}

// The input of the send `respond` lays, faded back in where it was hushed.
function sendOf(respond) {
  const send = laid(respond);
  if (send.hushed) {
    send.hushed = false;
    send.output.gain.cancelScheduledValues(context.currentTime);
    send.output.gain.setTargetAtTime(send.gain, context.currentTime, EASE);
  }
  return send.input;
}

/** Fade every send out, what rings in it with it, until a voice is next sent to it. */
export function hushSends() {
  for (const send of sends.values()) {
    send.hushed = true;
    send.output.gain.cancelScheduledValues(context.currentTime);
    send.output.gain.setTargetAtTime(0, context.currentTime, FADE / 5);
  }
}

/** A buffer of `pcm`, mono samples of full scale at `rate`, against which a voice's playback rate
    is its pitch, or null with no context. */
export function bufferOf(pcm, rate) {
  if (!context) return null;
  const buffer = context.createBuffer(1, pcm.length, rate);
  buffer.getChannelData(0).set(pcm);
  return buffer;
}

/** A voice of `buffer` on the bus named at a playback rate and two gains, looping over `loop`'s
    samples, from `offset` and for `length` seconds of the buffer where given, and through the send
    `send` makes as well where given; null with no context. Begun past the buffer's start, its gains
    rise from nothing. Its `level` eases the gains, its `stop` fades them over `fade` seconds from
    `from` and ends it, and its `stands` says whether the context's clock stands where the voice
    began, nothing of it heard yet. */
export function voice(
  buffer,
  { bus: name, rate = 1, left = 1, right = 1, loop, offset = 0, length, send },
) {
  if (!context || !buffer) return null;
  const at = context.currentTime;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  if (loop) {
    source.loop = true;
    source.loopStart = loop.start / buffer.sampleRate;
    source.loopEnd = loop.end / buffer.sampleRate;
  }
  const sides = [left, right].map((level) => {
    const gain = context.createGain();
    gain.gain.value = offset > 0 ? 0 : level;
    if (offset > 0) gain.gain.setTargetAtTime(level, at, RISE);
    return gain;
  });
  const merger = context.createChannelMerger(2);
  sides.forEach((gain, i) => {
    source.connect(gain);
    gain.connect(merger, 0, i);
  });
  merger.connect(bus(name));
  if (send) merger.connect(sendOf(send));
  if (length === undefined) source.start(at, offset);
  else source.start(at, offset, length);
  const ended = new Promise((done) => source.addEventListener("ended", done, { once: true }));
  ended.then(() => {
    for (const node of [source, ...sides, merger]) node.disconnect();
  });
  return {
    at,
    ended,
    stands: () => context.currentTime <= at,
    level(l, r) {
      [l, r].forEach((level, i) => sides[i].gain.setTargetAtTime(level, context.currentTime, EASE));
    },
    stop(fade = FADE, from = context.currentTime) {
      for (const { gain } of sides) {
        gain.cancelScheduledValues(from);
        gain.setTargetAtTime(0, from, fade / 5);
      }
      try {
        source.stop(from + fade);
      } catch {
        /* an engine that takes one stop keeps the first */
      }
    },
  };
}
