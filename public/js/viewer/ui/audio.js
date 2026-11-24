// The page's sound: one context, its named buses through a master with headroom and a limiter, and
// voices each a source panned by two gains; with no Web Audio every call does nothing.

// buffers keep the SPU's rate, a voice's pitch being its playback rate against it
const RATE = 44100;
const HEADROOM = 0.5;
const LIMITER = { threshold: -3, knee: 0, ratio: 20, attack: 0.001, release: 0.1 };
// seconds a level change is eased over, and a stop faded over unless it says otherwise
const EASE = 0.01;
const FADE = 0.03;

const PRESSES = ["pointerup", "touchend", "click", "keydown"];

let context = null;
let master = null;
const buses = new Map();
let woken = false;
let wanted = false;
let armed = false;

function made() {
  if (context) return context;
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context) return null;
  // set before the context is made, so its sound mixes with what else plays
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
  } catch {
    /* an audio session that refuses the type keeps its own */
  }
  try {
    context = new Context();
  } catch {
    return null;
  }
  master = context.createGain();
  master.gain.value = HEADROOM;
  const limiter = context.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name].value = value;
  master.connect(limiter);
  limiter.connect(context.destination);
  watch();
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
    if (context.state === "running") disarm();
    else if (wanted && !document.hidden) arm();
  });
}

/** Make the context or wake it, run within a press before anything is awaited, since a browser
    starts a page's sound only from one; whether there is a context to sound through. */
export function unlock() {
  const c = made();
  if (c && c.state !== "running" && !document.hidden) c.resume().catch(() => {});
  return c !== null;
}

function wake() {
  if (document.hidden) return;
  if (!unlock() || context.state === "running") disarm();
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

/** Keep the context awake while `on`: any press on the page makes or wakes it until it runs, and
    again whenever it stops running. */
export function wantSound(on) {
  wanted = on;
  if (on && context?.state !== "running") arm();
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

/** A buffer of `pcm`, mono samples of full scale at the SPU's rate, or null with no context. */
export function bufferOf(pcm) {
  if (!context) return null;
  const buffer = context.createBuffer(1, pcm.length, RATE);
  buffer.getChannelData(0).set(pcm);
  return buffer;
}

/** A voice of `buffer` on the bus named at a playback rate and two gains, looping over `loop`'s
    samples, from `offset` and for `length` seconds of the buffer where given; null with no context.
    Its `level` eases the gains, its `stop` fades them over `fade` seconds from `from` and ends it. */
export function voice(
  buffer,
  { bus: name, rate = 1, left = 1, right = 1, loop, offset = 0, length },
) {
  if (!context || !buffer) return null;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  if (loop) {
    source.loop = true;
    source.loopStart = loop.start / RATE;
    source.loopEnd = loop.end / RATE;
  }
  const sides = [left, right].map((level) => {
    const gain = context.createGain();
    gain.gain.value = level;
    return gain;
  });
  const merger = context.createChannelMerger(2);
  sides.forEach((gain, i) => {
    source.connect(gain);
    gain.connect(merger, 0, i);
  });
  merger.connect(bus(name));
  const at = context.currentTime;
  if (length === undefined) source.start(at, offset);
  else source.start(at, offset, length);
  const ended = new Promise((done) => source.addEventListener("ended", done, { once: true }));
  ended.then(() => {
    for (const node of [source, ...sides, merger]) node.disconnect();
  });
  return {
    at,
    ended,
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
